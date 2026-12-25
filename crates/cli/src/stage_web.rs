//! File-based React Stage Practice: session export and local host server.

use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Component, Path, PathBuf};

use sp_uno_audio::{read_wav_mono_48k, SpscRing};
use sp_uno_dsp::{estimate_tempo, PitchMethod, Transcriber};
use sp_uno_proto::{Instrument, HOP, SAMPLE_RATE};
use sp_uno_solver::{advise_scale, finger, render_tab, stage_session_json, StageSessionExport};

pub const DEFAULT_PORT: u16 = 8770;
pub const SESSION_DIR: &str = ".sp-uno-stage";

pub struct StageWebOptions {
    pub wav: PathBuf,
    pub bpm: Option<f32>,
    pub meter: (u8, u8),
    pub port: u16,
    pub serve: bool,
}

pub fn run(options: StageWebOptions) -> Result<(), String> {
    let session_dir = PathBuf::from(SESSION_DIR);
    write_session(&options, &session_dir)?;
    println!("wrote: {}", session_dir.join("session.json").display());
    println!("wrote: {}", session_dir.join("audio.wav").display());
    if options.serve {
        serve(&session_dir, dist_dir().as_deref(), options.port);
    }
    Ok(())
}

pub fn write_session(options: &StageWebOptions, session_dir: &Path) -> Result<(), String> {
    let samples = read_wav_mono_48k(&options.wav)?;
    let notes = transcribe_hops(&samples);
    let tabbed = finger(&notes);
    let tab = render_tab(&tabbed);
    let tempo = estimate_tempo(&notes, options.bpm, options.meter);
    let advice = advise_scale(&notes, &tabbed);
    let tempo_line = tempo_line(&tempo);
    let scale_line = scale_line(&advice);
    let title = options
        .wav
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("clip.wav");
    let id = options
        .wav
        .file_stem()
        .and_then(|name| name.to_str())
        .unwrap_or("session");
    let meter = format!("{}/{}", options.meter.0, options.meter.1);
    let duration_s = samples.len() as f32 / SAMPLE_RATE as f32;
    let json = stage_session_json(&StageSessionExport {
        id,
        title,
        duration_s,
        bpm: if tempo.bpm > 0.0 { tempo.bpm } else { 120.0 },
        bpm_confidence: tempo.conf,
        bpm_locked: tempo.user_locked,
        meter: &meter,
        ascii_tab: &tab,
        scale_line: &scale_line,
        tempo_line: &tempo_line,
        notes: &tabbed,
    });
    fs::create_dir_all(session_dir).map_err(|e| e.to_string())?;
    fs::copy(&options.wav, session_dir.join("audio.wav")).map_err(|e| e.to_string())?;
    fs::write(session_dir.join("session.json"), json).map_err(|e| e.to_string())?;
    println!("{tab}");
    println!("{tempo_line}");
    println!("{scale_line}");
    Ok(())
}

fn transcribe_hops(samples: &[f32]) -> Vec<sp_uno_proto::NoteEvent> {
    let mut ring = SpscRing::with_capacity(16384);
    let mut hop = [0.0f32; HOP];
    let mut engine = Transcriber::prepare_for(PitchMethod::Pyin, Instrument::Guitar, samples.len());
    let mut offset = 0usize;
    while offset < samples.len() {
        let end = (offset + HOP).min(samples.len());
        let chunk = &samples[offset..end];
        let mut written = 0usize;
        while written < chunk.len() {
            written += ring.push_slice(&chunk[written..]);
            let n = ring.pop_slice(&mut hop);
            if n > 0 && !engine.process_hop(&hop[..n]) {
                return engine.finish();
            }
        }
        offset = end;
    }
    while ring.available() > 0 {
        let n = ring.pop_slice(&mut hop);
        if n > 0 && !engine.process_hop(&hop[..n]) {
            break;
        }
    }
    engine.finish()
}

fn tempo_line(tempo: &sp_uno_dsp::TempoGuess) -> String {
    if tempo.user_locked || tempo.conf >= 0.9 {
        format!(
            "{:.0} BPM  {}/{}",
            tempo.bpm, tempo.beats_per_bar, tempo.beat_unit
        )
    } else {
        format!("free-time  conf {:.2}", tempo.conf)
    }
}

fn scale_line(advice: &sp_uno_solver::ScaleAdvice) -> String {
    let leftover = if advice.leftover.is_empty() {
        "none".to_string()
    } else {
        advice.leftover.join(", ")
    };
    format!(
        "{}  span {}  leftover {}",
        advice.name, advice.hand_span, leftover
    )
}

fn dist_dir() -> Option<PathBuf> {
    let candidates = [
        PathBuf::from("web/dist"),
        PathBuf::from("dist"),
        std::env::current_exe()
            .ok()
            .and_then(|exe| exe.parent().map(|dir| dir.join("web/dist")))
            .unwrap_or_default(),
    ];
    candidates
        .into_iter()
        .find(|path| path.join("index.html").is_file())
}

pub fn serve(session_dir: &Path, dist: Option<&Path>, port: u16) {
    let listener = TcpListener::bind(("127.0.0.1", port)).unwrap_or_else(|e| {
        eprintln!("{e}");
        std::process::exit(1);
    });
    println!("stage-web: http://127.0.0.1:{port}/");
    for stream in listener.incoming() {
        let Ok(stream) = stream else { continue };
        handle(stream, session_dir, dist);
    }
}

fn handle(mut stream: TcpStream, session_dir: &Path, dist: Option<&Path>) {
    let mut buf = vec![0u8; 65536];
    let n = stream.read(&mut buf).unwrap_or(0);
    if n == 0 {
        return;
    }
    let req = &buf[..n];
    let header_end = find_header_end(req).unwrap_or(n);
    let head = String::from_utf8_lossy(&req[..header_end]);
    let mut lines = head.lines();
    let start = lines.next().unwrap_or("");
    let mut parts = start.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("/");
    let mut range_header = None;
    for line in lines {
        if let Some(v) = line.to_ascii_lowercase().strip_prefix("range:") {
            range_header = Some(v.trim().to_string());
        }
    }
    if method != "GET" && method != "HEAD" {
        let _ = write_response(&mut stream, 405, "text/plain", b"method not allowed");
        return;
    }
    match resolve_request(path, session_dir, dist) {
        Some((bytes, mime)) => {
            let _ = write_static(&mut stream, mime, &bytes, range_header.as_deref());
        }
        None => {
            let _ = write_response(&mut stream, 404, "text/plain", b"not found");
        }
    }
}

pub fn resolve_request(
    url_path: &str,
    session_dir: &Path,
    dist: Option<&Path>,
) -> Option<(Vec<u8>, &'static str)> {
    let path = url_path.split('?').next().unwrap_or(url_path);
    if path == "/api/session" {
        let bytes = fs::read(session_dir.join("session.json")).ok()?;
        return Some((bytes, "application/json"));
    }
    if path == "/api/audio" {
        let bytes = fs::read(session_dir.join("audio.wav")).ok()?;
        return Some((bytes, "audio/wav"));
    }
    if path == "/" {
        if let Some(dist) = dist {
            let bytes = fs::read(dist.join("index.html")).ok()?;
            return Some((bytes, "text/html; charset=utf-8"));
        }
        return Some((
            b"Build web/ with npm run build, then restart sp-uno stage-web. Mock UI: open Vite with ?mock=1.".to_vec(),
            "text/plain; charset=utf-8",
        ));
    }
    let dist = dist?;
    let rel = safe_rel(path)?;
    let file = dist.join(rel);
    if !file.starts_with(dist) {
        return None;
    }
    let bytes = fs::read(&file).ok()?;
    Some((bytes, mime_for(&file)))
}

pub fn safe_rel(url_path: &str) -> Option<PathBuf> {
    let rel = url_path.trim_start_matches('/');
    if rel.is_empty() || rel.contains("..") {
        return None;
    }
    let path = Path::new(rel);
    if path.components().any(|part| {
        matches!(
            part,
            Component::ParentDir | Component::RootDir | Component::Prefix(_)
        )
    }) {
        return None;
    }
    Some(path.to_path_buf())
}

fn mime_for(path: &Path) -> &'static str {
    match path.extension().and_then(|ext| ext.to_str()) {
        Some("html") => "text/html; charset=utf-8",
        Some("js") => "text/javascript",
        Some("css") => "text/css",
        Some("wav") => "audio/wav",
        Some("json") => "application/json",
        Some("woff2") => "font/woff2",
        Some("svg") => "image/svg+xml",
        _ => "application/octet-stream",
    }
}

fn find_header_end(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n").map(|i| i + 4)
}

fn write_static(
    stream: &mut TcpStream,
    mime: &str,
    body: &[u8],
    range_header: Option<&str>,
) -> std::io::Result<()> {
    if let Some((start, end)) = range_header.and_then(|h| parse_range(h, body.len())) {
        let slice = &body[start..=end];
        let header = format!(
            "HTTP/1.1 206 Partial Content\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nContent-Range: bytes {start}-{end}/{}\r\nAccept-Ranges: bytes\r\nConnection: close\r\n\r\n",
            slice.len(),
            body.len()
        );
        stream.write_all(header.as_bytes())?;
        stream.write_all(slice)?;
        return Ok(());
    }
    write_response(stream, 200, mime, body)
}

pub fn parse_range(header: &str, len: usize) -> Option<(usize, usize)> {
    let spec = header.strip_prefix("bytes=")?;
    let (start_s, end_s) = spec.split_once('-')?;
    let start = start_s.parse::<usize>().ok()?;
    let end = if end_s.is_empty() {
        len.saturating_sub(1)
    } else {
        end_s.parse::<usize>().ok()?
    };
    if len == 0 || start >= len || end < start {
        return None;
    }
    Some((start, end.min(len - 1)))
}

fn write_response(
    stream: &mut TcpStream,
    code: u16,
    mime: &str,
    body: &[u8],
) -> std::io::Result<()> {
    let reason = match code {
        200 => "OK",
        404 => "Not Found",
        405 => "Method Not Allowed",
        _ => "Error",
    };
    let header = format!(
        "HTTP/1.1 {code} {reason}\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nAccept-Ranges: bytes\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(header.as_bytes())?;
    stream.write_all(body)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn rejects_parent_paths() {
        assert!(safe_rel("/../secret").is_none());
        assert!(safe_rel("/assets/../../etc/passwd").is_none());
        assert_eq!(
            safe_rel("/assets/app.js"),
            Some(PathBuf::from("assets/app.js"))
        );
    }

    #[test]
    fn parses_wav_ranges() {
        assert_eq!(parse_range("bytes=0-3", 10), Some((0, 3)));
        assert_eq!(parse_range("bytes=4-", 10), Some((4, 9)));
        assert!(parse_range("bytes=20-21", 10).is_none());
    }

    #[test]
    fn writes_session_from_fixture() {
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("sp-uno-stage-web-{stamp}"));
        let wav = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../../tests/fixtures/u1/clip2_phrase.wav");
        if !wav.is_file() {
            return;
        }
        write_session(
            &StageWebOptions {
                wav,
                bpm: Some(120.0),
                meter: (4, 4),
                port: DEFAULT_PORT,
                serve: false,
            },
            &dir,
        )
        .unwrap();
        let json = fs::read_to_string(dir.join("session.json")).unwrap();
        assert!(json.contains("\"schemaVersion\":1"));
        assert!(json.contains("\"source\":\"engine\""));
        assert!(dir.join("audio.wav").is_file());
        let session = resolve_request("/api/session", &dir, None).unwrap();
        assert_eq!(session.1, "application/json");
        let audio = resolve_request("/api/audio", &dir, None).unwrap();
        assert_eq!(audio.1, "audio/wav");
        assert!(resolve_request("/../session.json", &dir, None).is_none());
        let _ = fs::remove_dir_all(dir);
    }
}

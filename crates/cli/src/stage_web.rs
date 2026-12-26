//! File-based React Stage Practice: session export and local host server.

use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex};

use sp_uno_audio::{read_wav_mono_48k, SpscRing};
use sp_uno_dsp::{estimate_tempo, PitchMethod, Transcriber};
use sp_uno_proto::{guitar_tuning_from_id, Instrument, NoteEvent, HOP, SAMPLE_RATE};
use sp_uno_solver::{
    advise_scale, finger_guitar_with_setup, render_tab_setup, stage_notes_json_for,
    stage_session_json, StageSessionExport,
};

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
    let runtime = write_session(&options, &session_dir)?;
    println!("wrote: {}", session_dir.join("session.json").display());
    println!("wrote: {}", session_dir.join("audio.wav").display());
    if options.serve {
        serve(
            &session_dir,
            dist_dir().as_deref(),
            options.port,
            Arc::new(Mutex::new(runtime)),
        );
    }
    Ok(())
}

#[derive(Clone)]
pub struct SessionRuntime {
    pub events: Vec<NoteEvent>,
    pub id: String,
    pub title: String,
    pub duration_s: f32,
    pub bpm: f32,
    pub bpm_confidence: f32,
    pub bpm_locked: bool,
    pub meter: String,
    pub tempo_line: String,
}

pub fn write_session(
    options: &StageWebOptions,
    session_dir: &Path,
) -> Result<SessionRuntime, String> {
    let samples = read_wav_mono_48k(&options.wav)?;
    let notes = transcribe_hops(&samples);
    let tabbed = finger_guitar_with_setup(&notes, &sp_uno_proto::STANDARD_TUNING, 0);
    let tab = render_tab_setup(&tabbed, "standard", 0, &sp_uno_proto::STANDARD_TUNING);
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
        tuning_id: "standard",
        capo: 0,
        tuning: &sp_uno_proto::STANDARD_TUNING,
    });
    fs::create_dir_all(session_dir).map_err(|e| e.to_string())?;
    fs::copy(&options.wav, session_dir.join("audio.wav")).map_err(|e| e.to_string())?;
    persist_session_json(session_dir, &json)?;
    println!("{tab}");
    println!("{tempo_line}");
    println!("{scale_line}");
    Ok(SessionRuntime {
        events: notes,
        id: id.to_string(),
        title: title.to_string(),
        duration_s,
        bpm: if tempo.bpm > 0.0 { tempo.bpm } else { 120.0 },
        bpm_confidence: tempo.conf,
        bpm_locked: tempo.user_locked,
        meter,
        tempo_line,
    })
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

pub fn serve(
    session_dir: &Path,
    dist: Option<&Path>,
    port: u16,
    runtime: Arc<Mutex<SessionRuntime>>,
) {
    let listener = TcpListener::bind(("127.0.0.1", port)).unwrap_or_else(|e| {
        eprintln!("{e}");
        std::process::exit(1);
    });
    println!("stage-web: http://127.0.0.1:{port}/");
    for stream in listener.incoming() {
        let Ok(stream) = stream else { continue };
        handle(stream, session_dir, dist, &runtime);
    }
}

const MAX_FINGERING_BODY: usize = 1024;

fn handle(
    mut stream: TcpStream,
    session_dir: &Path,
    dist: Option<&Path>,
    runtime: &Arc<Mutex<SessionRuntime>>,
) {
    let Some(req) = read_http_request(&mut stream) else {
        return;
    };
    let method = req.method.as_str();
    let path = req.path.as_str();
    let range_header = req.range;
    if method == "POST" && path.split('?').next() == Some("/api/fingering") {
        let (code, body) = apply_fingering_request(session_dir, runtime, &req.body);
        let _ = write_response(&mut stream, code, "application/json", body.as_bytes());
        return;
    }
    if method != "GET" && method != "HEAD" {
        let _ = write_response(&mut stream, 405, "text/plain", b"method not allowed");
        return;
    }
    let head_only = method == "HEAD";
    match resolve_target(path, session_dir, dist) {
        Some(ServeTarget::Bytes { bytes, mime }) => {
            let _ = write_static(
                &mut stream,
                mime,
                &bytes,
                range_header.as_deref(),
                head_only,
            );
        }
        Some(ServeTarget::File { path, mime }) => {
            let _ = write_file(&mut stream, mime, &path, range_header.as_deref(), head_only);
        }
        None => {
            let _ = write_response(&mut stream, 404, "text/plain", b"not found");
        }
    }
}

enum ServeTarget {
    Bytes { bytes: Vec<u8>, mime: &'static str },
    File { path: PathBuf, mime: &'static str },
}

fn resolve_target(url_path: &str, session_dir: &Path, dist: Option<&Path>) -> Option<ServeTarget> {
    let path = url_path.split('?').next().unwrap_or(url_path);
    if path == "/api/audio" {
        let file = session_dir.join("audio.wav");
        if file.is_file() {
            return Some(ServeTarget::File {
                path: file,
                mime: "audio/wav",
            });
        }
        return None;
    }
    resolve_request(url_path, session_dir, dist)
        .map(|(bytes, mime)| ServeTarget::Bytes { bytes, mime })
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

struct HttpRequest {
    method: String,
    path: String,
    range: Option<String>,
    body: Vec<u8>,
}

fn read_http_request(stream: &mut TcpStream) -> Option<HttpRequest> {
    let mut buf = Vec::new();
    let mut tmp = [0u8; 1024];
    let header_end = loop {
        let n = stream.read(&mut tmp).ok()?;
        if n == 0 {
            return None;
        }
        buf.extend_from_slice(&tmp[..n]);
        if let Some(end) = find_header_end(&buf) {
            break end;
        }
        if buf.len() > 8192 {
            return None;
        }
    };
    let head = String::from_utf8_lossy(&buf[..header_end]);
    let mut lines = head.lines();
    let start = lines.next().unwrap_or("");
    let mut parts = start.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let path = parts.next().unwrap_or("/").to_string();
    let mut range = None;
    let mut content_len = 0usize;
    for line in lines {
        let lower = line.to_ascii_lowercase();
        if let Some(v) = lower.strip_prefix("range:") {
            range = Some(v.trim().to_string());
        }
        if let Some(v) = lower.strip_prefix("content-length:") {
            content_len = v.trim().parse().unwrap_or(0);
        }
    }
    if content_len > MAX_FINGERING_BODY && method == "POST" {
        return Some(HttpRequest {
            method,
            path,
            range,
            body: vec![0; MAX_FINGERING_BODY + 1],
        });
    }
    let mut body = buf[header_end..].to_vec();
    while body.len() < content_len {
        let n = stream.read(&mut tmp).ok()?;
        if n == 0 {
            break;
        }
        body.extend_from_slice(&tmp[..n]);
    }
    if body.len() > content_len {
        body.truncate(content_len);
    }
    Some(HttpRequest {
        method,
        path,
        range,
        body,
    })
}

pub fn apply_fingering_request(
    session_dir: &Path,
    runtime: &Arc<Mutex<SessionRuntime>>,
    body: &[u8],
) -> (u16, String) {
    if body.len() > MAX_FINGERING_BODY {
        return (413, "{\"error\":\"request too large\"}".to_string());
    }
    let parsed: serde_json::Value = match serde_json::from_slice(body) {
        Ok(value) => value,
        Err(_) => return (400, "{\"error\":\"malformed JSON\"}".to_string()),
    };
    let Some(tuning_id) = parsed.get("tuningId").and_then(|v| v.as_str()) else {
        return (400, "{\"error\":\"tuningId is required\"}".to_string());
    };
    let Some(tuning) = guitar_tuning_from_id(tuning_id) else {
        return (400, "{\"error\":\"unsupported tuningId\"}".to_string());
    };
    let Some(capo_value) = parsed.get("capo").and_then(|v| v.as_u64()) else {
        return (
            400,
            "{\"error\":\"capo must be an integer 0-7\"}".to_string(),
        );
    };
    if capo_value > 7 {
        return (
            400,
            "{\"error\":\"capo must be an integer 0-7\"}".to_string(),
        );
    }
    let capo = capo_value as u8;
    let Ok(guard) = runtime.lock() else {
        return (500, "{\"error\":\"session unavailable\"}".to_string());
    };
    if guard.events.is_empty() && !session_dir.join("session.json").is_file() {
        return (404, "{\"error\":\"no session\"}".to_string());
    }
    let tabbed = finger_guitar_with_setup(&guard.events, &tuning, capo);
    let tab = render_tab_setup(&tabbed, tuning_id, capo, &tuning);
    let advice = advise_scale(&guard.events, &tabbed);
    let leftover = if advice.leftover.is_empty() {
        "none".to_string()
    } else {
        advice.leftover.join(", ")
    };
    let scale_line = format!(
        "{}  span {}  leftover {}",
        advice.name, advice.hand_span, leftover
    );
    let json = stage_session_json(&StageSessionExport {
        id: &guard.id,
        title: &guard.title,
        duration_s: guard.duration_s,
        bpm: guard.bpm,
        bpm_confidence: guard.bpm_confidence,
        bpm_locked: guard.bpm_locked,
        meter: &guard.meter,
        ascii_tab: &tab,
        scale_line: &scale_line,
        tempo_line: &guard.tempo_line,
        notes: &tabbed,
        tuning_id,
        capo,
        tuning: &tuning,
    });
    if persist_session_json(session_dir, &json).is_err() {
        return (500, "{\"error\":\"session persist failed\"}".to_string());
    }
    let notes = stage_notes_json_for(&tabbed, &tuning, capo);
    (
        200,
        format!(
            "{{\"schemaVersion\":1,\"tuningId\":\"{tuning_id}\",\"capo\":{capo},\"notes\":{notes}}}"
        ),
    )
}

fn persist_session_json(session_dir: &Path, json: &str) -> Result<(), String> {
    fs::create_dir_all(session_dir).map_err(|e| e.to_string())?;
    let dest = session_dir.join("session.json");
    let tmp = session_dir.join("session.json.tmp");
    let backup = session_dir.join("session.json.bak");
    {
        let mut file = File::create(&tmp).map_err(|e| e.to_string())?;
        file.write_all(json.as_bytes()).map_err(|e| e.to_string())?;
        file.sync_all().map_err(|e| e.to_string())?;
    }
    if dest.exists() {
        if backup.exists() {
            fs::remove_file(&backup).map_err(|e| e.to_string())?;
        }
        fs::rename(&dest, &backup).map_err(|e| e.to_string())?;
    }
    match fs::rename(&tmp, &dest) {
        Ok(()) => {
            let _ = fs::remove_file(&backup);
            Ok(())
        }
        Err(error) => {
            if backup.exists() {
                let _ = fs::rename(&backup, &dest);
            }
            let _ = fs::remove_file(&tmp);
            Err(error.to_string())
        }
    }
}

fn write_static(
    stream: &mut TcpStream,
    mime: &str,
    body: &[u8],
    range_header: Option<&str>,
    head_only: bool,
) -> std::io::Result<()> {
    if let Some(header) = range_header {
        return match parse_range(header, body.len()) {
            Some((start, end)) => {
                let slice = &body[start..=end];
                write_partial(stream, mime, slice, start, end, body.len(), head_only)
            }
            None => write_unsatisfied(stream, body.len()),
        };
    }
    write_headers(stream, 200, mime, body.len(), None)?;
    if !head_only {
        stream.write_all(body)?;
    }
    Ok(())
}

fn write_file(
    stream: &mut TcpStream,
    mime: &str,
    path: &Path,
    range_header: Option<&str>,
    head_only: bool,
) -> std::io::Result<()> {
    let mut file = File::open(path)?;
    let len = file.metadata()?.len() as usize;
    if let Some(header) = range_header {
        return match parse_range(header, len) {
            Some((start, end)) => {
                let count = end - start + 1;
                let mut slice = vec![0u8; count];
                file.seek(SeekFrom::Start(start as u64))?;
                file.read_exact(&mut slice)?;
                write_partial(stream, mime, &slice, start, end, len, head_only)
            }
            None => write_unsatisfied(stream, len),
        };
    }
    write_headers(stream, 200, mime, len, None)?;
    if !head_only {
        std::io::copy(&mut file, stream)?;
    }
    Ok(())
}

fn write_partial(
    stream: &mut TcpStream,
    mime: &str,
    slice: &[u8],
    start: usize,
    end: usize,
    total: usize,
    head_only: bool,
) -> std::io::Result<()> {
    let range = format!("bytes {start}-{end}/{total}");
    write_headers(stream, 206, mime, slice.len(), Some(&range))?;
    if !head_only {
        stream.write_all(slice)?;
    }
    Ok(())
}

fn write_unsatisfied(stream: &mut TcpStream, len: usize) -> std::io::Result<()> {
    let header = format!(
        "HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */{len}\r\nContent-Length: 0\r\nAccept-Ranges: bytes\r\nConnection: close\r\n\r\n"
    );
    stream.write_all(header.as_bytes())
}

fn write_headers(
    stream: &mut TcpStream,
    code: u16,
    mime: &str,
    len: usize,
    content_range: Option<&str>,
) -> std::io::Result<()> {
    let reason = match code {
        200 => "OK",
        206 => "Partial Content",
        400 => "Bad Request",
        404 => "Not Found",
        405 => "Method Not Allowed",
        413 => "Payload Too Large",
        500 => "Internal Server Error",
        _ => "Error",
    };
    let range_line = content_range
        .map(|value| format!("Content-Range: {value}\r\n"))
        .unwrap_or_default();
    let header = format!(
        "HTTP/1.1 {code} {reason}\r\nContent-Type: {mime}\r\nContent-Length: {len}\r\n{range_line}Accept-Ranges: bytes\r\nConnection: close\r\n\r\n"
    );
    stream.write_all(header.as_bytes())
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

pub fn read_file_range(path: &Path, start: usize, end: usize) -> std::io::Result<Vec<u8>> {
    let mut file = File::open(path)?;
    let count = end - start + 1;
    let mut slice = vec![0u8; count];
    file.seek(SeekFrom::Start(start as u64))?;
    file.read_exact(&mut slice)?;
    Ok(slice)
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
        assert!(parse_range("bytes=abc", 10).is_none());
    }

    #[test]
    fn reads_only_the_requested_wav_slice() {
        let wav = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../../tests/fixtures/u1/clip2_phrase.wav");
        if !wav.is_file() {
            return;
        }
        let slice = read_file_range(&wav, 0, 15).unwrap();
        assert_eq!(slice.len(), 16);
        assert_eq!(&slice[..4], b"RIFF");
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
        let runtime = write_session(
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
        let runtime = std::sync::Arc::new(std::sync::Mutex::new(runtime));
        let (code, body) =
            apply_fingering_request(&dir, &runtime, br#"{"tuningId":"dropd","capo":0}"#);
        assert_eq!(code, 200);
        assert!(body.contains("\"tuningId\":\"dropd\""));
        let first: serde_json::Value = serde_json::from_str(&body).unwrap();
        let (code_again, body_again) =
            apply_fingering_request(&dir, &runtime, br#"{"tuningId":"dropd","capo":0}"#);
        assert_eq!(code_again, 200);
        assert_eq!(body, body_again);
        let (bad, _) =
            apply_fingering_request(&dir, &runtime, br#"{"tuningId":"open-g","capo":0}"#);
        assert_eq!(bad, 400);
        let (bad_capo, _) =
            apply_fingering_request(&dir, &runtime, br#"{"tuningId":"standard","capo":9}"#);
        assert_eq!(bad_capo, 400);
        let (bad_json, _) = apply_fingering_request(&dir, &runtime, b"{");
        assert_eq!(bad_json, 400);
        let original_midi = runtime.lock().unwrap().events[0].midi;
        let returned_midi = first["notes"][0]["midi"].as_u64().unwrap() as u8;
        assert_eq!(original_midi, returned_midi);
        let json = fs::read_to_string(dir.join("session.json")).unwrap();
        assert!(json.contains("\"schemaVersion\":1"));
        assert!(json.contains("\"source\":\"engine\""));
        assert!(json.contains("\"tuningId\":\"dropd\""));
        assert!(json.contains("tuning: Drop D, no capo"));
        assert!(dir.join("audio.wav").is_file());
        let session = resolve_request("/api/session", &dir, None).unwrap();
        assert_eq!(session.1, "application/json");
        let session_text = String::from_utf8(session.0).unwrap();
        assert!(session_text.contains("\"tuningId\":\"dropd\""));
        let audio = resolve_request("/api/audio", &dir, None).unwrap();
        assert_eq!(audio.1, "audio/wav");
        assert!(resolve_request("/../session.json", &dir, None).is_none());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn persist_failure_keeps_previous_session() {
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("sp-uno-stage-web-persist-{stamp}"));
        let wav = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("../../tests/fixtures/u1/clip2_phrase.wav");
        if !wav.is_file() {
            return;
        }
        let runtime = write_session(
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
        let original = fs::read_to_string(dir.join("session.json")).unwrap();
        let original_midi = runtime.events[0].midi;
        fs::create_dir(dir.join("session.json.tmp")).unwrap();
        let runtime = std::sync::Arc::new(std::sync::Mutex::new(runtime));
        let (code, body) =
            apply_fingering_request(&dir, &runtime, br#"{"tuningId":"dadgad","capo":2}"#);
        assert_eq!(code, 500);
        assert!(body.contains("session persist failed"));
        let kept = fs::read_to_string(dir.join("session.json")).unwrap();
        assert_eq!(kept, original);
        assert!(kept.contains("\"tuningId\":\"standard\""));
        assert_eq!(runtime.lock().unwrap().events[0].midi, original_midi);
        let _ = fs::remove_dir_all(dir);
    }
}

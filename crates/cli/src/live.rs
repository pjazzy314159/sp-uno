//! Local Live server: browser mic hops in, stage notes out.

use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::Path;
use std::sync::{Arc, Mutex};

use sp_uno_dsp::{PitchMethod, Transcriber};
use sp_uno_proto::{Instrument, HOP};
use sp_uno_solver::{finger, render_stage_page, stage_notes_json};

struct LiveState {
    engine: Transcriber,
}

pub fn serve(root: &Path, port: u16) {
    let listener = TcpListener::bind(("127.0.0.1", port)).unwrap_or_else(|e| {
        eprintln!("{e}");
        std::process::exit(1);
    });
    let state = Arc::new(Mutex::new(LiveState {
        engine: Transcriber::prepare_for(PitchMethod::Pyin, Instrument::Guitar, 48_000 * 30),
    }));
    println!("stage-live: http://127.0.0.1:{port}/");
    for stream in listener.incoming() {
        let Ok(stream) = stream else { continue };
        let state = Arc::clone(&state);
        let root = root.to_path_buf();
        std::thread::spawn(move || handle(stream, &root, &state));
    }
}

fn handle(mut stream: TcpStream, root: &Path, state: &Mutex<LiveState>) {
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
    let mut content_len = 0usize;
    let mut range_header = None;
    for line in lines {
        let lower = line.to_ascii_lowercase();
        if let Some(v) = lower.strip_prefix("content-length:") {
            content_len = v.trim().parse().unwrap_or(0);
        }
        if let Some(v) = lower.strip_prefix("range:") {
            range_header = Some(v.trim().to_string());
        }
    }
    let mut body = req[header_end.min(n)..].to_vec();
    while body.len() < content_len {
        let mut more = vec![0u8; content_len - body.len()];
        let got = stream.read(&mut more).unwrap_or(0);
        if got == 0 {
            break;
        }
        body.extend_from_slice(&more[..got]);
    }
    if body.len() > content_len {
        body.truncate(content_len);
    }

    if method == "OPTIONS" {
        let _ = write_response(&mut stream, 204, "text/plain", b"");
        return;
    }
    if method == "POST" && path == "/api/live/reset" {
        if let Ok(mut guard) = state.lock() {
            guard.engine =
                Transcriber::prepare_for(PitchMethod::Pyin, Instrument::Guitar, 48_000 * 30);
        }
        let _ = write_response(&mut stream, 200, "application/json", b"{\"ok\":true}");
        return;
    }
    if method == "POST" && path == "/api/live/hop" {
        let json = ingest_hop(state, &body);
        let _ = write_response(&mut stream, 200, "application/json", json.as_bytes());
        return;
    }
    if method == "GET" && (path == "/" || path == "/live.html") {
        let html = render_stage_page("", &[], "120 BPM  4/4", "incomplete", "");
        let _ = write_response(
            &mut stream,
            200,
            "text/html; charset=utf-8",
            html.as_bytes(),
        );
        return;
    }
    if method == "GET" {
        if let Some((bytes, mime)) = read_static(root, path) {
            let _ = write_static(&mut stream, mime, &bytes, range_header.as_deref());
            return;
        }
    }
    let _ = write_response(&mut stream, 404, "text/plain", b"not found");
}

fn ingest_hop(state: &Mutex<LiveState>, body: &[u8]) -> String {
    let mut hop = [0.0f32; HOP];
    let n = (body.len() / 4).min(HOP);
    for i in 0..n {
        let b = [
            body[i * 4],
            body[i * 4 + 1],
            body[i * 4 + 2],
            body[i * 4 + 3],
        ];
        hop[i] = f32::from_le_bytes(b);
    }
    let notes = {
        let mut guard = match state.lock() {
            Ok(g) => g,
            Err(_) => return "{\"notes\":[]}".to_string(),
        };
        let _ = guard.engine.process_hop(&hop);
        guard.engine.emit_ready();
        finger(guard.engine.notes())
    };
    format!("{{\"notes\":{}}}", stage_notes_json(&notes))
}

fn read_static(root: &Path, url_path: &str) -> Option<(Vec<u8>, &'static str)> {
    let rel = url_path.trim_start_matches('/');
    if rel.contains("..") {
        return None;
    }
    let path = root.join(rel);
    let bytes = std::fs::read(&path).ok()?;
    let mime = match path.extension().and_then(|e| e.to_str()) {
        Some("html") => "text/html; charset=utf-8",
        Some("js") => "text/javascript",
        Some("css") => "text/css",
        Some("wav") => "audio/wav",
        Some("woff2") => "font/woff2",
        Some("json") => "application/json",
        _ => "application/octet-stream",
    };
    Some((bytes, mime))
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
            "HTTP/1.1 206 Partial Content\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nContent-Range: bytes {start}-{end}/{}\r\nAccept-Ranges: bytes\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
            slice.len(),
            body.len()
        );
        stream.write_all(header.as_bytes())?;
        stream.write_all(slice)?;
        return Ok(());
    }
    write_response(stream, 200, mime, body)
}

fn parse_range(header: &str, len: usize) -> Option<(usize, usize)> {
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
    let reason = if code == 200 {
        "OK"
    } else if code == 204 {
        "No Content"
    } else {
        "Not Found"
    };
    let header = format!(
        "HTTP/1.1 {code} {reason}\r\nContent-Type: {mime}\r\nContent-Length: {}\r\nAccept-Ranges: bytes\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Headers: content-type\r\nAccess-Control-Allow-Methods: GET,POST,OPTIONS\r\nConnection: close\r\n\r\n",
        body.len()
    );
    stream.write_all(header.as_bytes())?;
    stream.write_all(body)?;
    Ok(())
}

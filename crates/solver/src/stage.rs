//! Stage page: graphic fretboard plus tab, tempo, scale, and notes.

use sp_uno_proto::{
    guitar_positions, guitar_positions_setup, midi_name, midi_to_hz, TabNote, MAX_FRET,
    STANDARD_TUNING,
};

const TEMPLATE: &str = include_str!("stage.html");

pub fn render_stage_page(
    tab: &str,
    notes: &[TabNote],
    tempo_line: &str,
    scale_line: &str,
    audio_src: &str,
) -> String {
    let staff = tab
        .lines()
        .filter(|line| line.contains('|') || line.starts_with("    "))
        .collect::<Vec<_>>()
        .join("\n");
    let (_tempo, meter_raw) = split_tempo(tempo_line);
    let meter = if meter_raw.is_empty() {
        "4/4".to_string()
    } else {
        meter_raw
    };
    let (scale, scale_sub) = split_scale(scale_line);
    let (beats, beat_unit) = parse_meter_pair(&meter);
    let frame = "rect";
    TEMPLATE
        .replace("{{TAB}}", &escape_html(&staff))
        .replace("{{BPM}}", &format!("{:.0}", parse_bpm(tempo_line)))
        .replace("{{METER}}", &escape_html(&meter))
        .replace("{{BEATS}}", &beats.to_string())
        .replace("{{BEAT_UNIT}}", &beat_unit.to_string())
        .replace("{{FRAME}}", frame)
        .replace("{{SCALE}}", &escape_html(&scale))
        .replace("{{SCALE_SUB}}", &escape_html(&scale_sub))
        .replace("{{TEMPO_RAW}}", &escape_html(tempo_line))
        .replace("{{SCALE_RAW}}", &escape_html(scale_line))
        .replace("{{AUDIO_SRC}}", &escape_html(audio_src))
        .replace("{{STAFF}}", &staff_html(notes, &staff))
        .replace("{{NOTES}}", &note_buttons(notes))
        .replace("{{NOTE_DATA}}", &note_json(notes, &STANDARD_TUNING, 0))
        .replace("{{FRETBOARD}}", &fretboard_svg(notes))
        .replace("{{NOW}}", &now_label(notes))
        .replace("{{NOW_NAME}}", &now_name(notes))
        .replace("{{NOW_SUB}}", &now_sub(notes))
}

fn parse_bpm(line: &str) -> f32 {
    line.split_whitespace()
        .find_map(|tok| tok.parse::<f32>().ok())
        .filter(|bpm| *bpm >= 40.0 && *bpm <= 240.0)
        .unwrap_or(120.0)
}

fn split_tempo(line: &str) -> (String, String) {
    if let Some((head, tail)) = line.rsplit_once("  ") {
        if tail.contains('/') {
            return (head.trim().to_string(), tail.trim().to_string());
        }
    }
    if let Some((head, tail)) = line.rsplit_once(' ') {
        if tail.contains('/') {
            return (head.trim().to_string(), tail.trim().to_string());
        }
    }
    (line.to_string(), String::new())
}

fn parse_meter_pair(meter: &str) -> (u8, u8) {
    let Some((a, b)) = meter.split_once('/') else {
        return (4, 4);
    };
    let beats = a.trim().parse().unwrap_or(4);
    let unit = b.trim().parse().unwrap_or(4);
    (beats, unit)
}

fn split_scale(line: &str) -> (String, String) {
    if let Some(idx) = line.find("  span ") {
        let name = line[..idx].trim().to_string();
        let rest = line[idx..].trim().replace("  ", " · ");
        return (name, rest);
    }
    (line.to_string(), String::new())
}

fn now_name(notes: &[TabNote]) -> String {
    match first_playable(notes) {
        Some(note) => midi_name(note.event.midi),
        None => "?".to_string(),
    }
}

fn now_label(notes: &[TabNote]) -> String {
    match first_playable(notes) {
        Some(note) => {
            let pos = note.pos.expect("playable");
            format!("s{}  f{}", 6 - pos.string, pos.fret)
        }
        None => "?".to_string(),
    }
}

fn now_sub(notes: &[TabNote]) -> String {
    match first_playable(notes) {
        Some(note) => format!(
            "{:.2} Hz · {:.2}s · confidence {:.2}",
            midi_to_hz(note.event.midi),
            note.event.t_on_s,
            note.event.conf
        ),
        None => String::new(),
    }
}

fn first_playable(notes: &[TabNote]) -> Option<&TabNote> {
    notes
        .iter()
        .find(|note| note.event.conf >= 0.5 && note.pos.is_some())
}

fn playable(note: &TabNote) -> bool {
    note.event.conf >= 0.5 && note.pos.is_some()
}

pub fn stage_notes_json(notes: &[TabNote]) -> String {
    stage_notes_json_for(notes, &STANDARD_TUNING, 0)
}

pub fn stage_notes_json_for(notes: &[TabNote], tuning: &[u8], capo: u8) -> String {
    note_json(notes, tuning, capo)
}

fn staff_html(notes: &[TabNote], ascii: &str) -> String {
    if notes.is_empty() {
        return format!("<pre class=\"tab\">{}</pre>", escape_html(ascii));
    }
    let labels = ["e", "B", "G", "D", "A", "E"];
    let cols = 8usize;
    let mut out = String::from("<div class=\"staff\" id=\"staff\">");
    let mut start = 0usize;
    let mut line = 0usize;
    while start < notes.len() {
        let end = (start + cols).min(notes.len());
        out.push_str(&format!("<div class=\"staff-line\" data-line=\"{line}\">"));
        out.push_str("<div class=\"staff-names\"><span class=\"sn\"></span><div class=\"lane\">");
        for (i, note) in notes.iter().enumerate().take(end).skip(start) {
            let name = if playable(note) {
                midi_name(note.event.midi)
            } else {
                "?".to_string()
            };
            out.push_str(&format!(
                "<span class=\"cell\" data-col=\"{i}\">{}</span>",
                escape_html(&name)
            ));
        }
        out.push_str("</div></div>");
        for (row, label) in labels.iter().enumerate() {
            out.push_str(&format!(
                "<div class=\"staff-row\"><span class=\"sn\">{label}</span><div class=\"lane\">"
            ));
            for (i, note) in notes.iter().enumerate().take(end).skip(start) {
                let cell = match note.pos {
                    Some(pos) if playable(note) && (5 - pos.string) as usize == row => {
                        pos.fret.to_string()
                    }
                    Some(_) | None if !playable(note) && row == 0 => "?".to_string(),
                    _ => "-".to_string(),
                };
                out.push_str(&format!(
                    "<span class=\"cell\" data-col=\"{i}\">{cell}</span>"
                ));
            }
            out.push_str("</div></div>");
        }
        out.push_str("</div>");
        start = end;
        line += 1;
    }
    out.push_str("</div>");
    out
}

fn note_buttons(notes: &[TabNote]) -> String {
    if notes.is_empty() {
        return "<p class=\"empty\">No notes on this pass.</p>".to_string();
    }
    let mut out = String::from("<ol class=\"events\">");
    for (i, note) in notes.iter().enumerate() {
        let name = if playable(note) {
            midi_name(note.event.midi)
        } else {
            "?".to_string()
        };
        let chosen = match note.pos {
            Some(pos) if playable(note) => format!("s{} f{}", 6 - pos.string, pos.fret),
            _ => "?".to_string(),
        };
        out.push_str(&format!(
            "<li><button type=\"button\" class=\"note\" data-index=\"{i}\"><span class=\"when\">{:.2}s</span><strong>{}</strong><span class=\"hz\">{:.2} Hz</span><span class=\"pos\">{}</span><span class=\"conf\">{:.2}</span></button></li>",
            note.event.t_on_s,
            escape_html(&name),
            midi_to_hz(note.event.midi),
            escape_html(&chosen),
            note.event.conf
        ));
    }
    out.push_str("</ol>");
    out
}

fn note_json(notes: &[TabNote], tuning: &[u8], capo: u8) -> String {
    let mut out = String::from("[");
    for (i, note) in notes.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        let name = if playable(note) {
            midi_name(note.event.midi)
        } else {
            "?".to_string()
        };
        let (string, fret) = match note.pos {
            Some(pos) if playable(note) => (6 - pos.string, pos.fret),
            _ => (0, 0),
        };
        let alts = guitar_positions_setup(note.event.midi, tuning, capo)
            .iter()
            .map(|(s, f)| format!("[{},{}]", 6 - s, f))
            .collect::<Vec<_>>()
            .join(",");
        out.push_str(&format!(
            "{{\"name\":\"{}\",\"midi\":{},\"string\":{},\"fret\":{},\"ok\":{},\"hz\":\"{:.2}\",\"when\":\"{:.2}s\",\"conf\":\"{:.2}\",\"t_on_s\":{:.3},\"dur_s\":{:.3},\"alts\":[{}]}}",
            name,
            note.event.midi,
            string,
            fret,
            playable(note),
            midi_to_hz(note.event.midi),
            note.event.t_on_s,
            note.event.conf,
            note.event.t_on_s,
            note.event.dur_s.max(0.05),
            alts
        ));
    }
    out.push(']');
    out
}

fn fretboard_svg(notes: &[TabNote]) -> String {
    let mut svg = String::from(
        r##"<svg class="neck" viewBox="0 0 1240 196" role="img" aria-label="Graphic guitar fretboard, high E at the top">
<rect x="0" y="0" width="1240" height="196" fill="#241f1a"/>
<rect x="86" y="28" width="1110" height="144" fill="#1c1814"/>
<rect x="80" y="28" width="6" height="144" fill="#f3ead8"/>
"##,
    );
    for fret in 1..=MAX_FRET {
        let x = fret_wire_x(fret);
        let stroke = if fret == 12 { "#b7aa96" } else { "#5a5046" };
        let width = if fret == 12 { 1.6 } else { 1.0 };
        svg.push_str(&format!(
            "<line x1=\"{x:.1}\" y1=\"28\" x2=\"{x:.1}\" y2=\"172\" stroke=\"{stroke}\" stroke-width=\"{width}\"/>"
        ));
        if matches!(fret, 1 | 3 | 5 | 7 | 9 | 12 | 15 | 17 | 19) {
            let label_x = (fret_wire_x(fret - 1) + x) * 0.5;
            let fill = if matches!(fret, 3 | 5 | 7 | 9 | 12 | 15 | 17 | 19) {
                "#f3ead8"
            } else {
                "#b7aa96"
            };
            svg.push_str(&format!(
                "<text x=\"{label_x:.1}\" y=\"188\" text-anchor=\"middle\" fill=\"{fill}\" font-size=\"11\" font-family=\"Barlow, sans-serif\">{fret}</text>"
            ));
        }
    }
    svg.push_str(
        "<text x=\"58\" y=\"188\" text-anchor=\"middle\" fill=\"#f3ead8\" font-size=\"11\" font-family=\"Barlow, sans-serif\">0</text>",
    );
    for fret in [3_u8, 5, 7, 9, 15, 17, 19] {
        let (x, _) = dot_xy(1, fret);
        svg.push_str(&diamond(x, 102.0));
    }
    let (x12, _) = dot_xy(1, 12);
    svg.push_str(&diamond(x12, 78.0));
    svg.push_str(&diamond(x12, 126.0));
    let labels = ["E", "B", "G", "D", "A", "E"];
    for (i, label) in labels.iter().enumerate() {
        let y = string_y(i as u8 + 1);
        let width = 1.25 + i as f32 * 0.38;
        svg.push_str(&format!(
            "<line class=\"string\" data-string=\"{}\" x1=\"28\" y1=\"{y:.1}\" x2=\"1212\" y2=\"{y:.1}\" stroke=\"#cbbba4\" stroke-width=\"{width:.2}\"/>",
            i + 1
        ));
        svg.push_str(&format!(
            "<text x=\"16\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"#f3ead8\" font-size=\"13\" font-weight=\"600\" font-family=\"Barlow, sans-serif\">{label}</text>",
            y + 4.0
        ));
    }
    svg.push_str("<g id=\"marks\">");
    if let Some(note) = first_playable(notes) {
        svg.push_str(&marks_for(note));
    }
    svg.push_str("</g></svg>");
    svg
}

fn diamond(x: f32, y: f32) -> String {
    format!(
        "<polygon points=\"{x:.2},{:.2} {:.2},{y:.2} {x:.2},{:.2} {:.2},{y:.2}\" fill=\"none\" stroke=\"#8f8374\" stroke-width=\"1.2\"/>",
        y - 5.0,
        x + 5.0,
        y + 5.0,
        x - 5.0
    )
}

fn marks_for(note: &TabNote) -> String {
    let mut out = String::new();
    let chosen = note.pos.expect("playable");
    let chosen_s = 6 - chosen.string;
    for (string, fret) in guitar_positions(note.event.midi) {
        let display = 6 - string;
        if display == chosen_s && fret == chosen.fret {
            continue;
        }
        let (x, y) = dot_xy(display, fret);
        out.push_str(&square(x, y, 10.0, false));
    }
    let (x, y) = dot_xy(chosen_s, chosen.fret);
    out.push_str(&square(x, y, 16.0, true));
    out
}

fn square(x: f32, y: f32, size: f32, filled: bool) -> String {
    let half = size / 2.0;
    if filled {
        format!(
            "<rect x=\"{:.2}\" y=\"{:.2}\" width=\"{size}\" height=\"{size}\" fill=\"#e0b15a\"/><rect x=\"{:.2}\" y=\"{:.2}\" width=\"{:.2}\" height=\"{:.2}\" fill=\"none\" stroke=\"#f3ead8\" stroke-width=\"1\"/>",
            x - half,
            y - half,
            x - half - 1.5,
            y - half - 1.5,
            size + 3.0,
            size + 3.0
        )
    } else {
        format!(
            "<rect x=\"{:.2}\" y=\"{:.2}\" width=\"{size}\" height=\"{size}\" fill=\"none\" stroke=\"#d4a054\" stroke-width=\"1.4\"/>",
            x - half,
            y - half
        )
    }
}

fn string_y(display_string: u8) -> f32 {
    42.0 + f32::from(display_string.saturating_sub(1)) * 24.0
}

fn fret_wire_x(fret: u8) -> f32 {
    let nut = 86.0;
    let end = 1196.0;
    let scale = end - nut;
    let span = 1.0 - 2f32.powf(-f32::from(MAX_FRET) / 12.0);
    nut + scale * (1.0 - 2f32.powf(-f32::from(fret) / 12.0)) / span
}

fn dot_xy(display_string: u8, fret: u8) -> (f32, f32) {
    let y = string_y(display_string);
    if fret == 0 {
        (58.0, y)
    } else {
        ((fret_wire_x(fret - 1) + fret_wire_x(fret)) * 0.5, y)
    }
}

fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}

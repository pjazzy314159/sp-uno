//! Stage page: illustrated fretboard plus tab, tempo, scale, and notes.

use sp_uno_proto::{guitar_positions, midi_name, midi_to_hz, TabNote, MAX_FRET};

const TEMPLATE: &str = include_str!("stage.html");

pub fn render_stage_page(
    tab: &str,
    notes: &[TabNote],
    tempo_line: &str,
    scale_line: &str,
) -> String {
    let staff = tab
        .lines()
        .filter(|line| line.contains('|') || line.starts_with("    "))
        .collect::<Vec<_>>()
        .join("\n");
    TEMPLATE
        .replace("{{TAB}}", &escape_html(&staff))
        .replace("{{TEMPO}}", &escape_html(tempo_line))
        .replace("{{SCALE}}", &escape_html(scale_line))
        .replace("{{NOTES}}", &note_buttons(notes))
        .replace("{{NOTE_DATA}}", &note_json(notes))
        .replace("{{FRETBOARD}}", &fretboard_svg(notes))
        .replace("{{NOW}}", &now_label(notes))
}

fn now_label(notes: &[TabNote]) -> String {
    match first_playable(notes) {
        Some(note) => {
            let pos = note.pos.expect("playable");
            format!(
                "{}  s{} f{}",
                midi_name(note.event.midi),
                6 - pos.string,
                pos.fret
            )
        }
        None => "?".to_string(),
    }
}

fn first_playable(notes: &[TabNote]) -> Option<&TabNote> {
    notes
        .iter()
        .find(|note| note.event.conf >= 0.5 && note.pos.is_some())
}

fn note_buttons(notes: &[TabNote]) -> String {
    if notes.is_empty() {
        return "<p class=\"empty\">No notes on this pass.</p>".to_string();
    }
    let mut out = String::from("<ol class=\"notes\">");
    for (i, note) in notes.iter().enumerate() {
        let playable = note.event.conf >= 0.5 && note.pos.is_some();
        let name = if playable {
            midi_name(note.event.midi)
        } else {
            "?".to_string()
        };
        let chosen = match note.pos {
            Some(pos) if playable => format!("s{}f{}", 6 - pos.string, pos.fret),
            _ => "?".to_string(),
        };
        out.push_str(&format!(
            "<li><button type=\"button\" class=\"note\" data-index=\"{i}\"><span class=\"when\">{:.2}s</span><strong>{}</strong><span>{:.2} Hz</span><span>{}</span><span class=\"conf\">{:.2}</span></button></li>",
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

fn note_json(notes: &[TabNote]) -> String {
    let mut out = String::from("[");
    for (i, note) in notes.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        let playable = note.event.conf >= 0.5 && note.pos.is_some();
        let name = if playable {
            midi_name(note.event.midi)
        } else {
            "?".to_string()
        };
        let (string, fret) = match note.pos {
            Some(pos) if playable => (6 - pos.string, pos.fret),
            _ => (0, 0),
        };
        let alts = guitar_positions(note.event.midi)
            .iter()
            .map(|(s, f)| format!("[{},{}]", 6 - s, f))
            .collect::<Vec<_>>()
            .join(",");
        out.push_str(&format!(
            "{{\"name\":\"{}\",\"string\":{},\"fret\":{},\"ok\":{},\"alts\":[{}]}}",
            name, string, fret, playable, alts
        ));
    }
    out.push(']');
    out
}

fn fretboard_svg(notes: &[TabNote]) -> String {
    let mut svg = String::from(
        r##"<svg class="neck" viewBox="0 0 1120 292" role="img" aria-label="Illustrated guitar fretboard, high E at the top">
<defs>
  <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5a341c"/>
    <stop offset="0.45" stop-color="#3b2112"/>
    <stop offset="1" stop-color="#24140b"/>
  </linearGradient>
  <linearGradient id="board" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#6a4326"/>
    <stop offset="0.18" stop-color="#4a2c18"/>
    <stop offset="1" stop-color="#2c190e"/>
  </linearGradient>
  <linearGradient id="stringHi" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f4efe4"/>
    <stop offset="1" stop-color="#b7aa90"/>
  </linearGradient>
  <linearGradient id="stringLo" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#d7c39a"/>
    <stop offset="1" stop-color="#8a7044"/>
  </linearGradient>
</defs>
<rect x="18" y="28" width="1084" height="236" rx="18" fill="#120c09"/>
<rect x="28" y="38" width="1064" height="216" rx="12" fill="url(#wood)"/>
<rect x="78" y="48" width="962" height="196" fill="url(#board)"/>
<rect x="64" y="46" width="16" height="200" rx="2" fill="#efe6d2"/>
<rect x="1036" y="46" width="10" height="200" fill="#c4b08a"/>
"##,
    );
    for fret in 1..=MAX_FRET {
        let x = fret_wire_x(fret);
        svg.push_str(&format!(
            "<line x1=\"{x:.1}\" y1=\"48\" x2=\"{x:.1}\" y2=\"244\" stroke=\"#d9c7a2\" stroke-width=\"2.2\"/>"
        ));
        let label_x = (fret_wire_x(fret - 1) + x) * 0.5;
        svg.push_str(&format!(
            "<text x=\"{label_x:.1}\" y=\"272\" text-anchor=\"middle\" fill=\"#c4c9d4\" font-size=\"12\" font-family=\"Poppins, sans-serif\">{fret}</text>"
        ));
    }
    for fret in [3_u8, 5, 7, 9, 15, 17, 19] {
        let (x, _) = dot_xy(1, fret);
        svg.push_str(&format!(
            "<circle cx=\"{x:.1}\" cy=\"146\" r=\"7\" fill=\"#e8d7b0\" opacity=\"0.88\"/>"
        ));
    }
    let (x12, _) = dot_xy(1, 12);
    svg.push_str(&format!(
        "<circle cx=\"{x12:.1}\" cy=\"118\" r=\"7\" fill=\"#e8d7b0\" opacity=\"0.88\"/><circle cx=\"{x12:.1}\" cy=\"174\" r=\"7\" fill=\"#e8d7b0\" opacity=\"0.88\"/>"
    ));
    let labels = ["E", "B", "G", "D", "A", "E"];
    for (i, label) in labels.iter().enumerate() {
        let y = string_y(i as u8 + 1);
        let width = 1.2 + i as f32 * 0.55;
        let stroke = if i < 3 {
            "url(#stringHi)"
        } else {
            "url(#stringLo)"
        };
        svg.push_str(&format!(
            "<line x1=\"52\" y1=\"{y:.1}\" x2=\"1048\" y2=\"{y:.1}\" stroke=\"{stroke}\" stroke-width=\"{width:.2}\"/>"
        ));
        svg.push_str(&format!(
            "<text x=\"40\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"#f8fafc\" font-size=\"13\" font-family=\"Poppins, sans-serif\">{label}</text>",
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
        out.push_str(&format!(
            "<circle cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"7\" fill=\"#22c55e\" opacity=\"0.28\"/>"
        ));
    }
    let (x, y) = dot_xy(chosen_s, chosen.fret);
    let name = midi_name(note.event.midi);
    out.push_str(&format!(
        "<circle cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"15\" fill=\"#22c55e\"/><text x=\"{x:.1}\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"#0f0f23\" font-size=\"11\" font-weight=\"700\" font-family=\"Poppins, sans-serif\">{name}</text>",
        y + 4.0
    ));
    out
}

fn string_y(display_string: u8) -> f32 {
    68.0 + f32::from(display_string.saturating_sub(1)) * 31.2
}

fn fret_wire_x(fret: u8) -> f32 {
    let nut = 80.0;
    let end = 1036.0;
    let scale = end - nut;
    let span = 1.0 - 2f32.powf(-f32::from(MAX_FRET) / 12.0);
    nut + scale * (1.0 - 2f32.powf(-f32::from(fret) / 12.0)) / span
}

fn dot_xy(display_string: u8, fret: u8) -> (f32, f32) {
    let y = string_y(display_string);
    if fret == 0 {
        (70.0, y)
    } else {
        ((fret_wire_x(fret - 1) + fret_wire_x(fret)) * 0.5, y)
    }
}

fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}

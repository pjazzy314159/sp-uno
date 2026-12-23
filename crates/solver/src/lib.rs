//! Monophonic Viterbi fingering and ASCII tab.

mod scale;
mod stage;

pub use scale::{advise_scale, ScaleAdvice};
pub use stage::{render_stage_page, stage_notes_json};

use sp_uno_proto::{
    guitar_positions, midi_name, midi_to_hz, NoteEvent, TabNote, TabPos, BASS_MAX_FRET,
    BASS_TUNING, MAX_FRET, STANDARD_TUNING,
};

#[derive(Clone, Copy)]
struct Cand {
    string: u8,
    fret: u8,
}

pub fn finger(notes: &[NoteEvent]) -> Vec<TabNote> {
    finger_tuning(notes, &STANDARD_TUNING, MAX_FRET)
}

pub fn finger_bass(notes: &[NoteEvent]) -> Vec<TabNote> {
    finger_tuning(notes, &BASS_TUNING, BASS_MAX_FRET)
}

fn finger_tuning(notes: &[NoteEvent], tuning: &[u8], max_fret: u8) -> Vec<TabNote> {
    let cands: Vec<Vec<Cand>> = notes
        .iter()
        .map(|n| candidates(n.midi, tuning, max_fret))
        .collect();
    let chosen = viterbi(&cands);
    notes
        .iter()
        .enumerate()
        .map(|(i, event)| TabNote {
            event: event.clone(),
            pos: chosen[i].map(|c| TabPos {
                string: c.string,
                fret: c.fret,
                conf: event.conf,
            }),
        })
        .collect()
}

fn candidates(midi: u8, tuning: &[u8], max_fret: u8) -> Vec<Cand> {
    let mut out = Vec::new();
    for (string, open) in tuning.iter().enumerate() {
        if midi >= *open {
            let fret = midi - *open;
            if fret <= max_fret {
                out.push(Cand {
                    string: string as u8,
                    fret,
                });
            }
        }
    }
    out
}

fn viterbi(cands: &[Vec<Cand>]) -> Vec<Option<Cand>> {
    if cands.is_empty() {
        return Vec::new();
    }
    let n = cands.len();
    let mut dp: Vec<Vec<f32>> = cands
        .iter()
        .map(|c| vec![f32::INFINITY; c.len().max(1)])
        .collect();
    let mut prev: Vec<Vec<usize>> = cands.iter().map(|c| vec![0; c.len().max(1)]).collect();
    if cands[0].is_empty() {
        dp[0][0] = 0.0;
    } else {
        for (j, c) in cands[0].iter().enumerate() {
            dp[0][j] = emit(*c);
        }
    }
    for i in 1..n {
        if cands[i].is_empty() {
            dp[i][0] = dp[i - 1].iter().copied().fold(f32::INFINITY, f32::min);
            continue;
        }
        for (j, cur) in cands[i].iter().enumerate() {
            if cands[i - 1].is_empty() {
                dp[i][j] = dp[i - 1][0] + emit(*cur);
                prev[i][j] = 0;
                continue;
            }
            for (k, prv) in cands[i - 1].iter().enumerate() {
                let cost = dp[i - 1][k] + transition(*prv, *cur) + emit(*cur);
                if cost < dp[i][j] {
                    dp[i][j] = cost;
                    prev[i][j] = k;
                }
            }
        }
    }
    let mut idx = vec![0usize; n];
    let last = n - 1;
    idx[last] = argmin(&dp[last]);
    for i in (1..n).rev() {
        idx[i - 1] = prev[i][idx[i]];
    }
    (0..n)
        .map(|i| {
            if cands[i].is_empty() {
                None
            } else {
                Some(cands[i][idx[i].min(cands[i].len() - 1)])
            }
        })
        .collect()
}

fn emit(c: Cand) -> f32 {
    let mut cost = 0.05 * f32::from(c.fret);
    if c.fret > 7 {
        cost += 1.0;
    }
    cost
}

fn transition(a: Cand, b: Cand) -> f32 {
    let fret_jump = (i16::from(a.fret) - i16::from(b.fret)).unsigned_abs() as f32;
    let string_jump = (i16::from(a.string) - i16::from(b.string)).unsigned_abs() as f32;
    fret_jump + 0.25 * string_jump
}

fn argmin(v: &[f32]) -> usize {
    let mut best = 0usize;
    for i in 1..v.len() {
        if v[i] < v[best] {
            best = i;
        }
    }
    best
}

pub fn render_tab(notes: &[TabNote]) -> String {
    let mut out = String::new();
    out.push_str("tuning: standard EADGBE, no capo\n");
    out.push_str("string choice is inferred, not observed\n");
    let labels = ["e", "B", "G", "D", "A", "E"];
    let mut lines = vec![String::new(); 6];
    let mut names = String::new();
    for note in notes {
        for line in &mut lines {
            line.push_str("--");
        }
        names.push_str("  ");
        match note.pos {
            Some(pos) if note.event.conf >= 0.5 => {
                let row = 5usize.saturating_sub(pos.string as usize);
                let fret = pos.fret.to_string();
                let cell = if fret.len() == 1 {
                    format!("{fret}-")
                } else {
                    fret
                };
                let start = lines[row].len() - 2;
                lines[row]
                    .replace_range(start..start + cell.len().min(2), &cell[..cell.len().min(2)]);
                names.push_str(&midi_name(note.event.midi));
            }
            Some(_) | None => {
                lines[0].push('?');
                names.push('?');
            }
        }
    }
    for (i, line) in lines.iter().enumerate() {
        out.push_str(labels[i]);
        out.push('|');
        out.push_str(line);
        out.push_str("--|\n");
    }
    out.push_str("  ");
    out.push_str(names.trim_end());
    out.push('\n');
    for note in notes {
        let hz = midi_to_hz(note.event.midi);
        let positions = guitar_positions(note.event.midi)
            .iter()
            .map(|(string, fret)| format!("s{}f{}", 6 - string, fret))
            .collect::<Vec<_>>()
            .join(",");
        let positions = if positions.is_empty() {
            "none".to_string()
        } else {
            positions
        };
        out.push_str(&format!(
            "{} {:.2}Hz pos {}\n",
            midi_name(note.event.midi),
            hz,
            positions
        ));
    }
    out
}

pub fn render_bass_tab(notes: &[TabNote]) -> String {
    let mut out = String::new();
    out.push_str("tuning: standard bass EADG, no capo\n");
    out.push_str("string choice is inferred, not observed\n");
    let labels = ["G", "D", "A", "E"];
    let mut lines = vec![String::new(); 4];
    let mut names = String::new();
    for note in notes {
        for line in &mut lines {
            line.push_str("--");
        }
        names.push_str("  ");
        match note.pos {
            Some(pos) if note.event.conf >= 0.5 => {
                let row = 3usize.saturating_sub(pos.string as usize);
                let fret = pos.fret.to_string();
                let cell = if fret.len() == 1 {
                    format!("{fret}-")
                } else {
                    fret
                };
                let start = lines[row].len() - 2;
                lines[row]
                    .replace_range(start..start + cell.len().min(2), &cell[..cell.len().min(2)]);
                names.push_str(&midi_name(note.event.midi));
            }
            Some(_) | None => {
                lines[0].push('?');
                names.push('?');
            }
        }
    }
    for (i, line) in lines.iter().enumerate() {
        out.push_str(labels[i]);
        out.push('|');
        out.push_str(line);
        out.push_str("--|\n");
    }
    out.push_str("  ");
    out.push_str(names.trim_end());
    out.push('\n');
    out
}

pub fn render_stage_html(tab: &str, tempo_line: &str, scale_line: &str) -> String {
    render_stage_page(tab, &[], tempo_line, scale_line, "")
}

pub fn render_screen_html(title: &str, body: &str) -> String {
    let escaped = body
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;");
    format!(
        "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<title>{title}</title>\n<style>\nbody {{ background:#111; color:#f2f2f2; font-family:Consolas,monospace; padding:24px; }}\nh1 {{ font-size:20px; }}\npre {{ font-size:22px; line-height:1.35; }}\n</style>\n</head>\n<body>\n<h1>{title}</h1>\n<pre>{escaped}</pre>\n</body>\n</html>\n"
    )
}

pub fn render_piano(notes: &[NoteEvent]) -> String {
    let mut out = String::from("instrument: piano, monophonic\n");
    for note in notes {
        if note.conf < 0.5 {
            out.push_str(&format!("{:.3} ?\n", note.t_on_s));
        } else {
            out.push_str(&format!("{:.3} {}\n", note.t_on_s, midi_name(note.midi)));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn open_low_e() {
        let notes = [NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 40,
            conf: 1.0,
        }];
        let tabbed = finger(&notes);
        let pos = tabbed[0].pos.expect("placed");
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 0);
    }

    #[test]
    fn low_confidence_is_marked() {
        let notes = finger(&[NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 64,
            conf: 0.2,
        }]);
        let text = render_tab(&notes);
        assert!(text.contains('?'));
    }

    #[test]
    fn tab_has_six_lines() {
        let notes = finger(&[NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 64,
            conf: 1.0,
        }]);
        let text = render_tab(&notes);
        let staff: Vec<_> = text.lines().filter(|l| l.contains('|')).collect();
        assert_eq!(staff.len(), 6);
        assert!(text.contains("inferred"));
    }

    #[test]
    fn open_bass_e() {
        let notes = finger_bass(&[NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 28,
            conf: 1.0,
        }]);
        let pos = notes[0].pos.expect("placed");
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 0);
        let text = render_bass_tab(&notes);
        assert_eq!(text.lines().filter(|l| l.contains('|')).count(), 4);
    }

    #[test]
    fn piano_prints_a4() {
        let text = render_piano(&[NoteEvent {
            t_on_s: 0.1,
            dur_s: 0.3,
            midi: 69,
            conf: 1.0,
        }]);
        assert!(text.contains("A4"));
    }

    #[test]
    fn screen_html_keeps_tab() {
        let notes = finger(&[NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 64,
            conf: 1.0,
        }]);
        let html = render_screen_html("SP-Uno", &render_tab(&notes));
        assert!(html.contains("inferred"));
        assert!(html.contains("e|"));
        assert!(html.contains("<pre>"));
    }

    #[test]
    fn e2_maps_to_open_low_e() {
        let pos = guitar_positions(40);
        assert!(pos.contains(&(0, 0)));
        assert!((midi_to_hz(40) - 82.41).abs() < 0.02);
        let notes = finger(&[NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 40,
            conf: 1.0,
        }]);
        let text = render_tab(&notes);
        assert!(text.contains("E2 82.41Hz pos s6f0"));
    }

    #[test]
    fn a4_has_two_guitar_positions() {
        let pos = guitar_positions(69);
        assert!(pos.len() >= 2);
        assert!((midi_to_hz(69) - 440.0).abs() < 0.01);
    }

    #[test]
    fn stage_html_has_tempo_and_scale() {
        let html = render_stage_html("e|--0--|", "tempo: 96 BPM 4/4", "scale: E minor pentatonic");
        assert!(html.contains("tempo: 96 BPM 4/4"));
        assert!(html.contains("scale: E minor pentatonic"));
        assert!(html.contains("e|--0--|"));
        assert!(html.contains("inferred"));
        assert!(html.contains("SP-Uno stage"));
        assert!(html.contains("Live input: waiting for Q Uno"));
        assert!(html.contains("Graphic guitar fretboard"));
        assert!(html.contains("id=\"play\""));
        assert!(html.contains("id=\"seek\""));
        assert!(html.contains("id=\"playhead\""));
        assert!(html.contains("id=\"live\""));
        assert!(html.contains("id=\"loop\""));
        assert!(html.contains("id=\"speed\""));
        assert!(html.contains("id=\"player\""));
        assert!(!html.contains("<header class=\"rail\">\n    <p class=\"brand\">SP-Uno</p>\n    <button type=\"button\" class=\"ctrl\" id=\"play\">Play</button>"));
        assert!(html.contains("id=\"tempo-down\""));
        assert!(html.contains("id=\"tempo-up\""));
        assert!(html.contains("id=\"tune-toggle\""));
        assert!(html.contains("id=\"dev-toggle\""));
        assert!(html.contains(">19</text>"));
        assert!(!html.contains("events-block"));
    }

    #[test]
    fn stage_page_marks_open_e_on_the_neck() {
        let notes = finger(&[sp_uno_proto::NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 64,
            conf: 1.0,
        }]);
        let html = render_stage_page("e|--0--|", &notes, "120 BPM  4/4", "C major", "clip.wav");
        assert!(html.contains("E4"));
        assert!(html.contains("s1  f0") || html.contains("s1f0"));
        assert!(html.contains("id=\"marks\""));
        assert!(html.contains("\"t_on_s\":"));
        assert!(html.contains("\"dur_s\":"));
        assert!(html.contains("src=\"clip.wav\""));
        assert!(html.contains("id=\"dev-panel\""));
    }
}

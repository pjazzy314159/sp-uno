//! Monophonic Viterbi fingering and ASCII tab.

mod scale;
mod session;
mod stage;

pub use scale::{advise_scale, scale_steps, ScaleAdvice};
pub use session::{escape_json, stage_session_json, StageSessionExport, SESSION_SCHEMA_VERSION};
pub use stage::{render_stage_page, stage_notes_json, stage_notes_json_for};

use sp_uno_proto::{
    midi_name, midi_to_hz, NoteEvent, TabNote, TabPos, BASS_MAX_FRET, BASS_TUNING, GUITAR_CAPO_MAX,
    MAX_FRET, STANDARD_TUNING,
};

#[derive(Clone, Copy)]
struct Cand {
    string: u8,
    fret: u8,
}

pub fn finger(notes: &[NoteEvent]) -> Vec<TabNote> {
    finger_guitar_with_setup(notes, &STANDARD_TUNING, 0)
}

pub fn finger_guitar_with_setup(notes: &[NoteEvent], tuning: &[u8], capo: u8) -> Vec<TabNote> {
    if capo > GUITAR_CAPO_MAX || tuning.len() != 6 {
        return notes
            .iter()
            .map(|event| TabNote {
                event: event.clone(),
                pos: None,
            })
            .collect();
    }
    let effective: Vec<u8> = tuning
        .iter()
        .map(|open| open.saturating_add(capo))
        .collect();
    let max_rel = MAX_FRET - capo;
    let plain = finger_tuning(notes, &effective, max_rel);
    let advice = advise_scale(notes, &plain);
    if !advice.complete {
        return plain;
    }
    let Some((root, steps)) = scale_steps(&advice.name) else {
        return plain;
    };
    finger_tuning_scale(notes, &effective, max_rel, root, steps)
}

pub fn finger_bass(notes: &[NoteEvent]) -> Vec<TabNote> {
    finger_tuning(notes, &BASS_TUNING, BASS_MAX_FRET)
}

fn finger_tuning(notes: &[NoteEvent], tuning: &[u8], max_fret: u8) -> Vec<TabNote> {
    finger_with(notes, tuning, max_fret, None)
}

fn finger_tuning_scale(
    notes: &[NoteEvent],
    tuning: &[u8],
    max_fret: u8,
    root: u8,
    steps: &[u8],
) -> Vec<TabNote> {
    let cands: Vec<Vec<Cand>> = notes
        .iter()
        .map(|n| candidates(n.midi, tuning, max_fret))
        .collect();
    let chosen = viterbi_boxes(&cands, (root, steps), tuning, max_fret);
    assemble(notes, &chosen)
}

fn in_box(fret: u8, box_lo: u8) -> bool {
    fret == 0 || (fret >= box_lo && fret <= box_lo.saturating_add(4))
}

fn start_box(fret: u8, box_lo: u8) -> bool {
    if fret == 0 {
        box_lo == 0
    } else {
        box_lo == fret.saturating_sub(4)
    }
}

fn shift_box(fret: u8, box_lo: u8, max_fret: u8) -> u8 {
    if fret == 0 {
        return box_lo;
    }
    fret.saturating_sub(4).min(max_fret.saturating_sub(4))
}

fn viterbi_boxes(
    cands: &[Vec<Cand>],
    scale: (u8, &[u8]),
    tuning: &[u8],
    max_fret: u8,
) -> Vec<Option<Cand>> {
    if cands.is_empty() {
        return Vec::new();
    }
    let n = cands.len();
    let boxes = usize::from(max_fret.saturating_sub(4)) + 1;
    let stride = |len: usize| len.max(1) * boxes;
    let mut dp: Vec<Vec<f32>> = cands
        .iter()
        .map(|c| vec![f32::INFINITY; stride(c.len())])
        .collect();
    let mut prev: Vec<Vec<usize>> = cands.iter().map(|c| vec![0; stride(c.len())]).collect();
    if cands[0].is_empty() {
        dp[0][0] = 0.0;
    } else {
        for (j, cand) in cands[0].iter().enumerate() {
            for box_lo in 0..boxes {
                let b = box_lo as u8;
                if !start_box(cand.fret, b) {
                    continue;
                }
                dp[0][j * boxes + box_lo] = emit(*cand, Some(scale), tuning);
            }
        }
    }
    for i in 1..n {
        if cands[i].is_empty() {
            let best = dp[i - 1].iter().copied().fold(f32::INFINITY, f32::min);
            dp[i][0] = best;
            continue;
        }
        for (j, cur) in cands[i].iter().enumerate() {
            for box_lo in 0..boxes {
                let next_box = shift_box(cur.fret, box_lo as u8, max_fret);
                if usize::from(next_box) != box_lo && !in_box(cur.fret, next_box) {
                    continue;
                }
                let slot = j * boxes + usize::from(next_box);
                if cands[i - 1].is_empty() {
                    let cost = dp[i - 1][0] + emit(*cur, Some(scale), tuning);
                    if cost < dp[i][slot] {
                        dp[i][slot] = cost;
                        prev[i][slot] = 0;
                    }
                    continue;
                }
                for (k, prv) in cands[i - 1].iter().enumerate() {
                    let prev_slot = k * boxes + box_lo;
                    if !dp[i - 1][prev_slot].is_finite() {
                        continue;
                    }
                    let mut cost = dp[i - 1][prev_slot]
                        + transition(*prv, *cur)
                        + emit(*cur, Some(scale), tuning);
                    if usize::from(next_box) != box_lo {
                        cost += 1.2;
                    }
                    if !in_box(cur.fret, box_lo as u8) {
                        cost += 1.6;
                    }
                    if cost < dp[i][slot] {
                        dp[i][slot] = cost;
                        prev[i][slot] = prev_slot;
                    }
                }
            }
        }
    }
    let last = n - 1;
    let mut slot = argmin(&dp[last]);
    let mut chosen = vec![None; n];
    for i in (0..n).rev() {
        if !cands[i].is_empty() {
            let j = slot / boxes;
            chosen[i] = Some(cands[i][j.min(cands[i].len() - 1)]);
        }
        if i > 0 {
            slot = prev[i][slot.min(prev[i].len() - 1)];
        }
    }
    chosen
}

fn finger_with(
    notes: &[NoteEvent],
    tuning: &[u8],
    max_fret: u8,
    scale: Option<(u8, &[u8])>,
) -> Vec<TabNote> {
    let cands: Vec<Vec<Cand>> = notes
        .iter()
        .map(|n| candidates(n.midi, tuning, max_fret))
        .collect();
    let (chosen, _) = viterbi(&cands, scale, tuning);
    assemble(notes, &chosen)
}

fn assemble(notes: &[NoteEvent], chosen: &[Option<Cand>]) -> Vec<TabNote> {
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

fn viterbi(
    cands: &[Vec<Cand>],
    scale: Option<(u8, &[u8])>,
    tuning: &[u8],
) -> (Vec<Option<Cand>>, f32) {
    if cands.is_empty() {
        return (Vec::new(), 0.0);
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
            dp[0][j] = emit(*c, scale, tuning);
        }
    }
    for i in 1..n {
        if cands[i].is_empty() {
            dp[i][0] = dp[i - 1].iter().copied().fold(f32::INFINITY, f32::min);
            continue;
        }
        for (j, cur) in cands[i].iter().enumerate() {
            if cands[i - 1].is_empty() {
                dp[i][j] = dp[i - 1][0] + emit(*cur, scale, tuning);
                prev[i][j] = 0;
                continue;
            }
            for (k, prv) in cands[i - 1].iter().enumerate() {
                let cost = dp[i - 1][k] + transition(*prv, *cur) + emit(*cur, scale, tuning);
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
    let cost = dp[last][idx[last]];
    for i in (1..n).rev() {
        idx[i - 1] = prev[i][idx[i]];
    }
    let chosen = (0..n)
        .map(|i| {
            if cands[i].is_empty() {
                None
            } else {
                Some(cands[i][idx[i].min(cands[i].len() - 1)])
            }
        })
        .collect();
    (chosen, cost)
}

fn emit(c: Cand, scale: Option<(u8, &[u8])>, tuning: &[u8]) -> f32 {
    let mut cost = 0.05 * f32::from(c.fret);
    if c.fret > 7 {
        cost += 1.0;
    }
    if let Some((root, steps)) = scale {
        let open = tuning[c.string as usize];
        let pc = (open + c.fret) % 12;
        let rel = (pc + 12 - root) % 12;
        if !steps.contains(&rel) {
            cost += 2.0;
        }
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

pub fn guitar_tab_header(tuning_id: &str, capo: u8) -> String {
    let name = match tuning_id {
        "dropd" => "Drop D",
        "dadgad" => "DADGAD",
        _ => "standard EADGBE",
    };
    if capo == 0 {
        format!("tuning: {name}, no capo")
    } else {
        format!("tuning: {name}, capo {capo}")
    }
}

pub fn render_tab(notes: &[TabNote]) -> String {
    render_tab_setup(notes, "standard", 0, &STANDARD_TUNING)
}

pub fn render_tab_setup(notes: &[TabNote], tuning_id: &str, capo: u8, tuning: &[u8]) -> String {
    let mut out = String::new();
    out.push_str(&guitar_tab_header(tuning_id, capo));
    out.push('\n');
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
        let positions = sp_uno_proto::guitar_positions_setup(note.event.midi, tuning, capo)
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
    use sp_uno_proto::guitar_positions;

    fn event(midi: u8) -> NoteEvent {
        NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi,
            conf: 1.0,
        }
    }

    fn placed(notes: &[TabNote]) -> TabPos {
        notes[0].pos.expect("placed")
    }

    #[test]
    fn d2_standard_has_no_position() {
        let tabbed = finger_guitar_with_setup(&[event(38)], &STANDARD_TUNING, 0);
        assert!(tabbed[0].pos.is_none());
    }

    #[test]
    fn d2_drop_d_is_open_low_string() {
        let tabbed = finger_guitar_with_setup(&[event(38)], &sp_uno_proto::DROP_D_TUNING, 0);
        let pos = placed(&tabbed);
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 0);
    }

    #[test]
    fn e2_drop_d_is_low_string_fret_2() {
        let tabbed = finger_guitar_with_setup(&[event(40)], &sp_uno_proto::DROP_D_TUNING, 0);
        let pos = placed(&tabbed);
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 2);
    }

    #[test]
    fn fsharp2_standard_capo_2_is_open_low_string() {
        let tabbed = finger_guitar_with_setup(&[event(42)], &STANDARD_TUNING, 2);
        let pos = placed(&tabbed);
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 0);
    }

    #[test]
    fn dadgad_open_strings() {
        let tuning = sp_uno_proto::DADGAD_TUNING;
        for (midi, string) in [(38, 0), (45, 1), (50, 2), (55, 3), (57, 4), (62, 5)] {
            let tabbed = finger_guitar_with_setup(&[event(midi)], &tuning, 0);
            let pos = placed(&tabbed);
            assert_eq!(pos.string, string);
            assert_eq!(pos.fret, 0);
        }
    }

    #[test]
    fn capo_7_rejects_relative_fret_above_12() {
        let tabbed = finger_guitar_with_setup(&[event(40 + 7 + 13)], &STANDARD_TUNING, 7);
        assert!(tabbed[0].pos.is_none() || tabbed[0].pos.unwrap().fret <= 12);
        if let Some(pos) = finger_guitar_with_setup(&[event(52)], &STANDARD_TUNING, 7)[0].pos {
            assert!(pos.fret <= 12);
            assert!(7 + pos.fret <= MAX_FRET);
        }
    }

    #[test]
    fn physical_fret_never_exceeds_19() {
        let tabbed = finger_guitar_with_setup(&[event(64)], &STANDARD_TUNING, 7);
        if let Some(pos) = tabbed[0].pos {
            assert!(7 + pos.fret <= MAX_FRET);
        }
    }

    #[test]
    fn empty_notes_stay_empty() {
        assert!(finger_guitar_with_setup(&[], &STANDARD_TUNING, 0).is_empty());
    }

    #[test]
    fn drop_d_and_capo_together() {
        let tabbed = finger_guitar_with_setup(&[event(40)], &sp_uno_proto::DROP_D_TUNING, 2);
        let pos = placed(&tabbed);
        assert_eq!(pos.string, 0);
        assert_eq!(pos.fret, 0);
    }

    #[test]
    fn weak_event_keeps_metadata() {
        let note = NoteEvent {
            t_on_s: 1.25,
            dur_s: 0.3,
            midi: 38,
            conf: 0.2,
        };
        let tabbed = finger_guitar_with_setup(std::slice::from_ref(&note), &STANDARD_TUNING, 0);
        assert_eq!(tabbed[0].event, note);
        assert!(tabbed[0].pos.is_none());
    }

    #[test]
    fn standard_setup_matches_finger() {
        let notes = [event(40), event(43), event(45)];
        assert_eq!(
            finger(&notes)
                .iter()
                .map(|n| n.pos.map(|p| (p.string, p.fret)))
                .collect::<Vec<_>>(),
            finger_guitar_with_setup(&notes, &STANDARD_TUNING, 0)
                .iter()
                .map(|n| n.pos.map(|p| (p.string, p.fret)))
                .collect::<Vec<_>>()
        );
    }

    #[test]
    fn phrase_keeps_a_coherent_hand() {
        let notes = [event(40), event(43), event(45), event(47)];
        let tabbed = finger_guitar_with_setup(&notes, &STANDARD_TUNING, 0);
        let frets: Vec<u8> = tabbed
            .iter()
            .filter_map(|n| n.pos.map(|p| p.fret))
            .collect();
        let lo = *frets.iter().min().unwrap();
        let hi = *frets.iter().max().unwrap();
        assert!(hi - lo <= 5);
    }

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
    fn standard_tab_header_stays_unchanged() {
        let notes = finger(&[event(40)]);
        let text = render_tab(&notes);
        assert!(text.starts_with("tuning: standard EADGBE, no capo\n"));
    }

    #[test]
    fn setup_tab_header_matches_drop_d_and_dadgad_capo() {
        let dropd = finger_guitar_with_setup(&[event(38)], &sp_uno_proto::DROP_D_TUNING, 0);
        let dropd_text = render_tab_setup(&dropd, "dropd", 0, &sp_uno_proto::DROP_D_TUNING);
        assert!(dropd_text.starts_with("tuning: Drop D, no capo\n"));
        let dadgad = finger_guitar_with_setup(&[event(38)], &sp_uno_proto::DADGAD_TUNING, 2);
        let dadgad_text = render_tab_setup(&dadgad, "dadgad", 2, &sp_uno_proto::DADGAD_TUNING);
        assert!(dadgad_text.starts_with("tuning: DADGAD, capo 2\n"));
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
    fn scale_phrase_stays_in_one_box() {
        let notes = [
            NoteEvent {
                t_on_s: 0.0,
                dur_s: 0.2,
                midi: 40,
                conf: 1.0,
            },
            NoteEvent {
                t_on_s: 0.2,
                dur_s: 0.2,
                midi: 43,
                conf: 1.0,
            },
            NoteEvent {
                t_on_s: 0.4,
                dur_s: 0.2,
                midi: 45,
                conf: 1.0,
            },
            NoteEvent {
                t_on_s: 0.6,
                dur_s: 0.2,
                midi: 47,
                conf: 1.0,
            },
            NoteEvent {
                t_on_s: 0.8,
                dur_s: 0.2,
                midi: 50,
                conf: 1.0,
            },
        ];
        let tabbed = finger(&notes);
        let frets: Vec<u8> = tabbed
            .iter()
            .filter_map(|n| n.pos.map(|p| p.fret))
            .collect();
        let lo = *frets.iter().min().unwrap();
        let hi = *frets.iter().max().unwrap();
        assert!(hi - lo <= 5, "span {}", hi - lo);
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
        assert!(html.contains("id=\"staff-window\""));
        assert!(html.contains("staff-line"));
        assert!(html.contains("\"midi\":"));
        assert!(html.contains("#1a1612"));
        assert!(!html.contains("background: var(--paper); color: var(--ink); }\nbody { font-family: Barlow, \"Segoe UI\", sans-serif; min-height: 100vh; color-scheme: light;"));
        assert!(html.contains("id=\"scale-card\""));
        assert!(html.contains("id=\"scale-notes\""));
        assert!(html.contains("id=\"loop-bar\""));
        assert!(html.contains("id=\"mirror\""));
        assert!(html.contains("id=\"capo\""));
        assert!(html.contains("id=\"tuning\""));
        assert!(html.contains("id=\"practice\""));
        assert!(html.contains("id=\"save-line\""));
        assert!(!html.contains("#f4efe4"));
    }

    #[test]
    fn stage_page_meter_trials_differ() {
        let notes = finger(&[sp_uno_proto::NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.4,
            midi: 64,
            conf: 1.0,
        }]);
        let a = render_stage_page(
            "e|--0--|",
            &notes,
            "152 BPM  3/4",
            "E minor pentatonic",
            "a.wav",
        );
        let b = render_stage_page(
            "e|--0--|",
            &notes,
            "152 BPM  6/8",
            "E minor pentatonic",
            "b.wav",
        );
        assert!(a.contains("3/4"));
        assert!(a.contains("data-frame=\"rect\""));
        assert!(b.contains("6/8"));
        assert!(b.contains("data-frame=\"rect\""));
        assert!(a.contains("scale-frame") || a.contains("frameRect"));
        assert!(a.contains("id=\"scale-card\""));
    }

    #[test]
    fn stage_page_wraps_tab_lines() {
        let notes: Vec<NoteEvent> = (0..10)
            .map(|i| NoteEvent {
                t_on_s: i as f32 * 0.25,
                dur_s: 0.2,
                midi: 64,
                conf: 1.0,
            })
            .collect();
        let tabbed = finger(&notes);
        let html = render_stage_page(
            "e|--0--|",
            &tabbed,
            "120 BPM  4/4",
            "E minor pentatonic",
            "clip.wav",
        );
        assert!(html.matches("staff-line").count() >= 2);
    }
}

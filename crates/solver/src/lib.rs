//! Monophonic Viterbi fingering and ASCII tab.

use sp_uno_proto::{midi_name, NoteEvent, TabNote, TabPos, MAX_FRET, STANDARD_TUNING};

#[derive(Clone, Copy)]
struct Cand {
    string: u8,
    fret: u8,
}

pub fn finger(notes: &[NoteEvent]) -> Vec<TabNote> {
    let cands: Vec<Vec<Cand>> = notes.iter().map(|n| candidates(n.midi)).collect();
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

fn candidates(midi: u8) -> Vec<Cand> {
    let mut out = Vec::new();
    for (string, open) in STANDARD_TUNING.iter().enumerate() {
        if midi >= *open {
            let fret = midi - *open;
            if fret <= MAX_FRET {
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
}

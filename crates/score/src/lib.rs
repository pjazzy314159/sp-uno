//! Onset and note F1 scoring.

use sp_uno_proto::{NoteEvent, ONSET_TOLERANCE_S};

#[derive(Clone, Copy, Debug)]
pub struct Label {
    pub onset_s: f32,
    pub midi: u8,
}

#[derive(Clone, Copy, Debug)]
pub struct Scores {
    pub f1_onset: f32,
    pub f1_note: f32,
    pub precision_onset: f32,
    pub recall_onset: f32,
}

pub fn parse_labels(csv: &str) -> Result<Vec<Label>, String> {
    let mut out = Vec::new();
    for (i, line) in csv.lines().enumerate() {
        let line = line.trim();
        if line.is_empty() || line.starts_with("onset") {
            continue;
        }
        let mut parts = line.split(',');
        let onset = parts
            .next()
            .ok_or_else(|| format!("line {i}: missing onset"))?
            .trim()
            .parse::<f32>()
            .map_err(|e| format!("line {i}: {e}"))?;
        let midi = parts
            .next()
            .ok_or_else(|| format!("line {i}: missing midi"))?
            .trim()
            .parse::<u8>()
            .map_err(|e| format!("line {i}: {e}"))?;
        out.push(Label {
            onset_s: onset,
            midi,
        });
    }
    Ok(out)
}

pub fn score(detected: &[NoteEvent], labels: &[Label]) -> Scores {
    let onset_matches = match_onsets(detected, labels, false);
    let note_matches = match_onsets(detected, labels, true);
    Scores {
        f1_onset: f1(onset_matches, detected.len(), labels.len()),
        f1_note: f1(note_matches, detected.len(), labels.len()),
        precision_onset: ratio(onset_matches, detected.len()),
        recall_onset: ratio(onset_matches, labels.len()),
    }
}

fn match_onsets(detected: &[NoteEvent], labels: &[Label], require_pitch: bool) -> usize {
    let mut used = vec![false; detected.len()];
    let mut hits = 0usize;
    for label in labels {
        let mut best: Option<(usize, f32)> = None;
        for (i, det) in detected.iter().enumerate() {
            if used[i] {
                continue;
            }
            let err = (det.t_on_s - label.onset_s).abs();
            if err <= ONSET_TOLERANCE_S
                && (!require_pitch || det.midi == label.midi)
                && best.map(|(_, e)| err < e).unwrap_or(true)
            {
                best = Some((i, err));
            }
        }
        if let Some((i, _)) = best {
            used[i] = true;
            hits += 1;
        }
    }
    hits
}

fn ratio(hits: usize, total: usize) -> f32 {
    if total == 0 {
        0.0
    } else {
        hits as f32 / total as f32
    }
}

fn f1(hits: usize, detected: usize, labels: usize) -> f32 {
    let p = ratio(hits, detected);
    let r = ratio(hits, labels);
    if p + r == 0.0 {
        0.0
    } else {
        2.0 * p * r / (p + r)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn note(t: f32, midi: u8) -> NoteEvent {
        NoteEvent {
            t_on_s: t,
            dur_s: 0.2,
            midi,
            conf: 1.0,
        }
    }

    #[test]
    fn perfect_match() {
        let det = [note(0.10, 40)];
        let lab = [Label {
            onset_s: 0.10,
            midi: 40,
        }];
        let s = score(&det, &lab);
        assert!((s.f1_onset - 1.0).abs() < 1e-6);
        assert!((s.f1_note - 1.0).abs() < 1e-6);
    }

    #[test]
    fn late_onset_misses() {
        let det = [note(0.16, 40)];
        let lab = [Label {
            onset_s: 0.10,
            midi: 40,
        }];
        let s = score(&det, &lab);
        assert_eq!(s.f1_onset, 0.0);
    }

    #[test]
    fn pitch_error_keeps_onset_f1() {
        let det = [note(0.10, 41)];
        let lab = [Label {
            onset_s: 0.10,
            midi: 40,
        }];
        let s = score(&det, &lab);
        assert!((s.f1_onset - 1.0).abs() < 1e-6);
        assert_eq!(s.f1_note, 0.0);
    }
}

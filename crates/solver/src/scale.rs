use sp_uno_proto::{guitar_positions, midi_name, NoteEvent, TabNote};

#[derive(Clone, Debug)]
pub struct ScaleAdvice {
    pub complete: bool,
    pub name: String,
    pub score: f32,
    pub leftover: Vec<String>,
    pub hand_span: u8,
    pub positions: Vec<String>,
}

pub fn advise_scale(notes: &[NoteEvent], tabbed: &[TabNote]) -> ScaleAdvice {
    let mut classes = [false; 12];
    let mut count = 0usize;
    for note in notes {
        let pc = (note.midi % 12) as usize;
        if !classes[pc] {
            classes[pc] = true;
            count += 1;
        }
    }
    let frets: Vec<u8> = tabbed
        .iter()
        .filter_map(|n| n.pos.map(|p| p.fret))
        .collect();
    let hand_span = match (frets.iter().min(), frets.iter().max()) {
        (Some(lo), Some(hi)) => hi - lo,
        _ => 0,
    };
    let positions = notes
        .iter()
        .map(|n| {
            let opts = guitar_positions(n.midi)
                .iter()
                .map(|(s, f)| format!("s{}f{}", s + 1, f))
                .collect::<Vec<_>>()
                .join("/");
            format!("{} {}", midi_name(n.midi), opts)
        })
        .collect();
    if count < 3 {
        return ScaleAdvice {
            complete: false,
            name: "incomplete".into(),
            score: 0.0,
            leftover: Vec::new(),
            hand_span,
            positions,
        };
    }
    let templates: &[(&str, &[u8])] = &[
        ("major", &[0, 2, 4, 5, 7, 9, 11]),
        ("natural minor", &[0, 2, 3, 5, 7, 8, 10]),
        ("major pentatonic", &[0, 2, 4, 7, 9]),
        ("minor pentatonic", &[0, 3, 5, 7, 10]),
        ("blues", &[0, 3, 5, 6, 7, 10]),
        ("dorian", &[0, 2, 3, 5, 7, 9, 10]),
        ("mixolydian", &[0, 2, 4, 5, 7, 9, 10]),
    ];
    let names = [
        "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
    ];
    let mut best_name = String::from("unknown");
    let mut best_score = -1.0f32;
    let mut best_left = Vec::new();
    for root in 0..12u8 {
        for (label, steps) in templates {
            let mut hit = 0usize;
            let mut leftover = Vec::new();
            for (pc, present) in classes.iter().enumerate() {
                if !*present {
                    continue;
                }
                let rel = (pc as u8 + 12 - root) % 12;
                if steps.contains(&rel) {
                    hit += 1;
                } else {
                    leftover.push(names[pc].to_string());
                }
            }
            let score = hit as f32 / count as f32;
            if score > best_score {
                best_score = score;
                best_name = format!("{} {}", names[root as usize], label);
                best_left = leftover;
            }
        }
    }
    ScaleAdvice {
        complete: true,
        name: best_name,
        score: best_score,
        leftover: best_left,
        hand_span,
        positions,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn note(midi: u8) -> NoteEvent {
        NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.2,
            midi,
            conf: 1.0,
        }
    }

    #[test]
    fn c_e_g_matches_c_major_family() {
        let notes = [note(60), note(64), note(67)];
        let advice = advise_scale(&notes, &[]);
        assert!(advice.complete);
        assert!(advice.name.contains('C'));
        assert!(advice.score >= 0.99);
    }

    #[test]
    fn two_classes_are_incomplete() {
        let notes = [note(60), note(64)];
        let advice = advise_scale(&notes, &[]);
        assert!(!advice.complete);
        assert_eq!(advice.name, "incomplete");
    }
}

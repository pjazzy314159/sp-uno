use sp_uno_proto::NoteEvent;

#[derive(Clone, Copy, Debug)]
pub struct TempoGuess {
    pub bpm: f32,
    pub conf: f32,
    pub beats_per_bar: u8,
    pub beat_unit: u8,
    pub user_locked: bool,
}

impl TempoGuess {
    pub fn free_time() -> Self {
        Self {
            bpm: 0.0,
            conf: 0.0,
            beats_per_bar: 4,
            beat_unit: 4,
            user_locked: false,
        }
    }
}

pub fn estimate_tempo(notes: &[NoteEvent], user_bpm: Option<f32>, meter: (u8, u8)) -> TempoGuess {
    if let Some(bpm) = user_bpm {
        return TempoGuess {
            bpm,
            conf: 1.0,
            beats_per_bar: meter.0,
            beat_unit: meter.1,
            user_locked: true,
        };
    }
    if notes.len() < 3 {
        return TempoGuess {
            beats_per_bar: meter.0,
            beat_unit: meter.1,
            ..TempoGuess::free_time()
        };
    }
    let mut iois: Vec<f32> = notes
        .windows(2)
        .map(|w| w[1].t_on_s - w[0].t_on_s)
        .filter(|d| *d > 0.12 && *d < 2.0)
        .collect();
    if iois.is_empty() {
        return TempoGuess::free_time();
    }
    iois.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let median = iois[iois.len() / 2];
    let bpm = (60.0 / median).clamp(40.0, 220.0);
    let mut close = 0usize;
    for ioi in &iois {
        if (*ioi - median).abs() / median < 0.12 {
            close += 1;
        }
    }
    let conf = close as f32 / iois.len() as f32;
    TempoGuess {
        bpm,
        conf,
        beats_per_bar: meter.0,
        beat_unit: meter.1,
        user_locked: false,
    }
}

pub fn parse_meter(text: &str) -> Option<(u8, u8)> {
    let (a, b) = text.split_once('/')?;
    Some((a.parse().ok()?, b.parse().ok()?))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn even_onsets_are_120_bpm() {
        let notes: Vec<NoteEvent> = (0..6)
            .map(|i| NoteEvent {
                t_on_s: i as f32 * 0.5,
                dur_s: 0.3,
                midi: 64,
                conf: 1.0,
            })
            .collect();
        let guess = estimate_tempo(&notes, None, (4, 4));
        assert!((guess.bpm - 120.0).abs() < 1.0, "bpm {}", guess.bpm);
        assert!(guess.conf > 0.9);
    }

    #[test]
    fn typed_bpm_wins() {
        let notes = [NoteEvent {
            t_on_s: 0.0,
            dur_s: 0.2,
            midi: 64,
            conf: 1.0,
        }];
        let guess = estimate_tempo(&notes, Some(96.0), (3, 4));
        assert_eq!(guess.bpm, 96.0);
        assert!(guess.user_locked);
        assert_eq!(guess.beats_per_bar, 3);
    }
}

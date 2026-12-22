use sp_uno_proto::{NoteEvent, HOP, MIN_NOTE_MS, PITCH_WINDOW, SAMPLE_RATE, SETTLE_MS};

use crate::apply_default_highpass;
use crate::onset::{pick_onsets, SuperFlux};
use crate::pitch::{pyin_midi, yin_midi, Yin};

#[derive(Clone, Copy, Debug)]
pub enum PitchMethod {
    Pyin,
    Yin,
}

pub fn transcribe(samples: &[f32], method: PitchMethod) -> Vec<NoteEvent> {
    if samples.len() < PITCH_WINDOW {
        return Vec::new();
    }
    let mut work = samples.to_vec();
    apply_default_highpass(&mut work);

    let hop_s = HOP as f32 / SAMPLE_RATE as f32;
    let mut flux_engine = SuperFlux::new();
    let mut flux = Vec::new();
    let mut history = vec![0.0f32; sp_uno_proto::FFT_SIZE];
    let mut offset = 0usize;
    while offset < work.len() {
        let end = (offset + HOP).min(work.len());
        let hop = &work[offset..end];
        history.drain(0..hop.len().min(history.len()));
        history.extend_from_slice(hop);
        if history.len() > sp_uno_proto::FFT_SIZE {
            let extra = history.len() - sp_uno_proto::FFT_SIZE;
            history.drain(0..extra);
        }
        flux.push(flux_engine.flux_for_history(&history));
        offset += HOP;
    }
    let onsets = pick_onsets(&flux, hop_s);

    let mut yin = Yin::new();
    let mut notes = Vec::new();
    for (i, &onset) in onsets.iter().enumerate() {
        let settle = onset + SETTLE_MS / 1000.0;
        let start = (settle * SAMPLE_RATE as f32).round() as usize;
        if start + 64 >= work.len() {
            continue;
        }
        let end = (start + PITCH_WINDOW).min(work.len());
        let frame = &work[start..end];
        let pitched = match method {
            PitchMethod::Pyin => pyin_midi(&mut yin, frame),
            PitchMethod::Yin => yin_midi(&mut yin, frame),
        };
        let Some((midi, conf)) = pitched else {
            continue;
        };
        let next = onsets
            .get(i + 1)
            .copied()
            .unwrap_or(work.len() as f32 / SAMPLE_RATE as f32);
        let mut offset_s = next;
        let search_from = ((onset + 0.05) * SAMPLE_RATE as f32) as usize;
        let search_to = ((next) * SAMPLE_RATE as f32).min(work.len() as f32) as usize;
        if search_to > search_from + HOP {
            let mut quiet = 0usize;
            let mut t = search_from;
            while t + HOP <= search_to {
                let rms = rms(&work[t..t + HOP]);
                if rms < 0.01 {
                    quiet += 1;
                    if quiet >= 4 {
                        offset_s = t as f32 / SAMPLE_RATE as f32;
                        break;
                    }
                } else {
                    quiet = 0;
                }
                t += HOP;
            }
        }
        let dur = (offset_s - onset).max(0.0);
        if dur * 1000.0 < MIN_NOTE_MS {
            continue;
        }
        notes.push(NoteEvent {
            t_on_s: onset,
            dur_s: dur,
            midi,
            conf,
        });
    }
    notes
}

fn rms(buf: &[f32]) -> f32 {
    if buf.is_empty() {
        return 0.0;
    }
    (buf.iter().map(|s| s * s).sum::<f32>() / buf.len() as f32).sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;
    use sp_uno_audio::synth_pluck;

    #[test]
    fn silence_has_no_notes() {
        let buf = vec![0.0f32; SAMPLE_RATE as usize];
        let notes = transcribe(&buf, PitchMethod::Pyin);
        assert!(notes.is_empty());
    }

    #[test]
    fn open_e_pluck_pitch() {
        let (buf, label) = synth_pluck(40, 0.5, 0.05, 0.7);
        let notes = transcribe(&buf, PitchMethod::Pyin);
        assert!(!notes.is_empty(), "expected a note");
        let midi = notes[0].midi;
        assert!(
            midi.abs_diff(label.midi) <= 1,
            "got midi {midi}, expected {}",
            label.midi
        );
    }

    #[test]
    fn a2_and_e4_plucks() {
        for midi in [45u8, 64u8] {
            let (buf, label) = synth_pluck(midi, 0.5, 0.05, 0.7);
            let notes = transcribe(&buf, PitchMethod::Pyin);
            assert!(!notes.is_empty(), "expected a note for {midi}");
            assert!(notes[0].midi.abs_diff(label.midi) <= 1);
        }
    }

    #[test]
    fn two_spaced_plucks() {
        let (a, _) = synth_pluck(64, 0.30, 0.05, 0.90);
        let (b, _) = synth_pluck(67, 0.30, 0.50, 0.90);
        let mut buf = a;
        for (i, s) in b.iter().enumerate() {
            buf[i] += *s;
        }
        let notes = transcribe(&buf, PitchMethod::Pyin);
        assert!(notes.len() >= 2, "got {} notes", notes.len());
    }
}

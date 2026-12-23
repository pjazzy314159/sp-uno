use sp_uno_proto::{Instrument, NoteEvent, HOP, MIN_NOTE_MS, PITCH_WINDOW, SAMPLE_RATE, SETTLE_MS};

use crate::onset::{pick_onsets, SuperFlux};
use crate::pitch::{pyin_midi, viterbi_midi, yin_midi, Yin};
use crate::Highpass;

#[derive(Clone, Copy, Debug)]
pub enum PitchMethod {
    Pyin,
    Yin,
}

const SEGMENT_S: f32 = 10.0;
const OVERLAP_S: f32 = 0.25;

pub struct Transcriber {
    method: PitchMethod,
    highpass: Highpass,
    flux_engine: SuperFlux,
    history: Vec<f32>,
    flux: Vec<f32>,
    work: Vec<f32>,
    hop_buf: Vec<f32>,
    yin: Yin,
    notes: Vec<NoteEvent>,
    samples_seen: usize,
    segment_start: usize,
}

impl Transcriber {
    pub fn prepare(method: PitchMethod, max_samples: usize) -> Self {
        Self::prepare_for(method, Instrument::Guitar, max_samples)
    }

    pub fn prepare_for(method: PitchMethod, instrument: Instrument, _max_samples: usize) -> Self {
        let segment_samples =
            ((SEGMENT_S + OVERLAP_S) * SAMPLE_RATE as f32) as usize + PITCH_WINDOW;
        let max_hops = segment_samples.div_ceil(HOP).max(1);
        let (fmin, fmax) = instrument.pitch_range();
        Self {
            method,
            highpass: Highpass::new(sp_uno_proto::HIGHPASS_HZ),
            flux_engine: SuperFlux::new(),
            history: vec![0.0; sp_uno_proto::FFT_SIZE],
            flux: Vec::with_capacity(max_hops),
            work: Vec::with_capacity(segment_samples),
            hop_buf: vec![0.0; HOP],
            yin: Yin::new(fmin, fmax),
            notes: Vec::new(),
            samples_seen: 0,
            segment_start: 0,
        }
    }

    pub fn work_samples(&self) -> usize {
        self.work.len()
    }

    pub fn process_hop(&mut self, hop: &[f32]) -> bool {
        let n = hop.len().min(HOP);
        self.hop_buf[..n].copy_from_slice(&hop[..n]);
        self.highpass.process_in_place(&mut self.hop_buf[..n]);
        if self.work.len() + n > self.work.capacity() {
            self.flush_segment(false);
        }
        if self.work.len() + n > self.work.capacity() {
            return false;
        }
        self.work.extend_from_slice(&self.hop_buf[..n]);
        self.history.drain(0..n.min(self.history.len()));
        self.history.extend_from_slice(&self.hop_buf[..n]);
        self.flux
            .push(self.flux_engine.flux_for_history(&self.history));
        self.samples_seen += n;
        let segment_s = self.work.len() as f32 / SAMPLE_RATE as f32;
        if segment_s >= SEGMENT_S + OVERLAP_S {
            self.flush_segment(false);
        }
        true
    }

    pub fn notes(&self) -> &[NoteEvent] {
        &self.notes
    }

    /// Emit notes from the current live buffer without waiting for a 10 s segment.
    pub fn emit_ready(&mut self) {
        let min = (0.75 * SAMPLE_RATE as f32) as usize;
        if self.work.len() >= min {
            self.flush_segment(false);
        }
    }

    pub fn finish(mut self) -> Vec<NoteEvent> {
        self.flush_segment(true);
        self.notes
    }

    fn flush_segment(&mut self, last: bool) {
        if self.work.is_empty() {
            return;
        }
        let mut found = notes_from_work(&self.work, &self.flux, self.method, &mut self.yin);
        let t0 = self.segment_start as f32 / SAMPLE_RATE as f32;
        for note in &mut found {
            note.t_on_s += t0;
        }
        for note in found {
            if self
                .notes
                .last()
                .is_some_and(|prev| (note.t_on_s - prev.t_on_s).abs() < 0.050)
            {
                continue;
            }
            self.notes.push(note);
        }
        if last {
            self.work.clear();
            self.flux.clear();
            return;
        }
        let overlap = (OVERLAP_S * SAMPLE_RATE as f32) as usize;
        if self.work.len() > overlap {
            let drop = self.work.len() - overlap;
            self.work.drain(0..drop);
            let drop_hops = drop / HOP;
            if drop_hops < self.flux.len() {
                self.flux.drain(0..drop_hops);
            } else {
                self.flux.clear();
            }
            self.segment_start += drop;
        }
    }
}

pub fn transcribe(samples: &[f32], method: PitchMethod) -> Vec<NoteEvent> {
    if samples.len() < PITCH_WINDOW {
        return Vec::new();
    }
    transcribe_instrument(samples, method, Instrument::Guitar)
}

pub fn transcribe_instrument(
    samples: &[f32],
    method: PitchMethod,
    instrument: Instrument,
) -> Vec<NoteEvent> {
    if samples.len() < PITCH_WINDOW {
        return Vec::new();
    }
    let mut engine = Transcriber::prepare_for(method, instrument, samples.len());
    let mut offset = 0usize;
    while offset < samples.len() {
        let end = (offset + HOP).min(samples.len());
        if !engine.process_hop(&samples[offset..end]) {
            break;
        }
        offset = end;
    }
    engine.finish()
}

pub fn transcribe_streaming(
    samples: &[f32],
    method: PitchMethod,
    instrument: Instrument,
) -> Vec<NoteEvent> {
    transcribe_instrument(samples, method, instrument)
}

fn notes_from_work(
    work: &[f32],
    flux: &[f32],
    method: PitchMethod,
    yin: &mut Yin,
) -> Vec<NoteEvent> {
    let hop_s = HOP as f32 / SAMPLE_RATE as f32;
    let onsets = pick_onsets(flux, hop_s);
    let mut notes = Vec::new();
    for (i, &onset) in onsets.iter().enumerate() {
        let settle = onset + SETTLE_MS / 1000.0;
        let start = (settle * SAMPLE_RATE as f32).round() as usize;
        if start + 64 >= work.len() {
            continue;
        }
        let mut guesses = Vec::new();
        for k in 0..3 {
            let frame_start = start + k * HOP;
            if frame_start + 64 >= work.len() {
                break;
            }
            let frame_end = (frame_start + PITCH_WINDOW).min(work.len());
            let frame = &work[frame_start..frame_end];
            let pitched = match method {
                PitchMethod::Pyin => pyin_midi(yin, frame),
                PitchMethod::Yin => yin_midi(yin, frame),
            };
            if let Some(guess) = pitched {
                guesses.push(guess);
            }
        }
        let pitched = match method {
            PitchMethod::Pyin => viterbi_midi(&guesses),
            PitchMethod::Yin => guesses.first().copied(),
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
    fn bass_e1_pluck() {
        let (buf, label) = synth_pluck(28, 0.6, 0.05, 0.9);
        let notes = transcribe_instrument(&buf, PitchMethod::Pyin, Instrument::Bass);
        assert!(!notes.is_empty(), "expected a bass note");
        assert!(notes[0].midi.abs_diff(label.midi) <= 1);
    }

    #[test]
    fn piano_a4_pluck() {
        let (buf, label) = synth_pluck(69, 0.5, 0.05, 0.7);
        let notes = transcribe_instrument(&buf, PitchMethod::Pyin, Instrument::Piano);
        assert!(!notes.is_empty(), "expected a piano note");
        assert!(notes[0].midi.abs_diff(label.midi) <= 1);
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

    #[test]
    fn emit_ready_finds_a_pluck_before_finish() {
        let (buf, label) = synth_pluck(64, 0.40, 0.05, 1.10);
        let mut engine = Transcriber::prepare(PitchMethod::Pyin, buf.len());
        let mut offset = 0usize;
        while offset < buf.len() {
            let end = (offset + HOP).min(buf.len());
            assert!(engine.process_hop(&buf[offset..end]));
            engine.emit_ready();
            offset = end;
        }
        assert!(
            engine
                .notes()
                .iter()
                .any(|n| n.midi.abs_diff(label.midi) <= 1),
            "live flush missed the pluck"
        );
    }

    #[test]
    fn hop_order_matches_file_path() {
        let (buf, _) = synth_pluck(40, 0.5, 0.05, 0.7);
        let file_notes = transcribe(&buf, PitchMethod::Pyin);
        let mut engine = Transcriber::prepare(PitchMethod::Pyin, buf.len());
        let mut offset = 0usize;
        while offset < buf.len() {
            let end = (offset + HOP).min(buf.len());
            assert!(engine.process_hop(&buf[offset..end]));
            offset = end;
        }
        let hop_notes = engine.finish();
        assert_eq!(hop_notes.len(), file_notes.len());
        for (a, b) in hop_notes.iter().zip(file_notes.iter()) {
            assert_eq!(a.midi, b.midi);
            assert!((a.t_on_s - b.t_on_s).abs() < 1e-4);
        }
    }

    #[test]
    fn long_clip_keeps_bounded_work() {
        let buf = vec![0.0f32; SAMPLE_RATE as usize * 12];
        let mut engine = Transcriber::prepare(PitchMethod::Pyin, buf.len());
        let mut offset = 0usize;
        let mut peak = 0usize;
        while offset < buf.len() {
            let end = (offset + HOP).min(buf.len());
            assert!(engine.process_hop(&buf[offset..end]));
            peak = peak.max(engine.work_samples());
            offset = end;
        }
        let notes = engine.finish();
        assert!(notes.is_empty());
        let bound = ((SEGMENT_S + OVERLAP_S) * SAMPLE_RATE as f32) as usize + PITCH_WINDOW + HOP;
        assert!(peak <= bound, "peak work {peak} exceeded {bound}");
    }
}

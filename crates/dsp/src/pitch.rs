use realfft::RealFftPlanner;
use rustfft::num_complex::Complex;
use sp_uno_proto::{hz_to_midi, PITCH_WINDOW, SAMPLE_RATE};

pub struct Yin {
    fft_len: usize,
    fft: std::sync::Arc<dyn realfft::RealToComplex<f32>>,
    ifft: std::sync::Arc<dyn realfft::ComplexToReal<f32>>,
    time: Vec<f32>,
    spec: Vec<Complex<f32>>,
    corr: Vec<f32>,
    yin: Vec<f32>,
    fmin: f32,
    fmax: f32,
}

impl Yin {
    pub fn new(fmin: f32, fmax: f32) -> Self {
        let fft_len = PITCH_WINDOW * 2;
        let mut planner = RealFftPlanner::<f32>::new();
        let fft = planner.plan_fft_forward(fft_len);
        let ifft = planner.plan_fft_inverse(fft_len);
        Self {
            spec: fft.make_output_vec(),
            time: fft.make_input_vec(),
            corr: ifft.make_output_vec(),
            fft,
            ifft,
            fft_len,
            yin: vec![0.0; PITCH_WINDOW],
            fmin,
            fmax,
        }
    }

    pub fn estimate(&mut self, frame: &[f32], threshold: f32) -> Option<(f32, f32)> {
        let n = frame.len().min(PITCH_WINDOW);
        if n < 64 {
            return None;
        }
        self.time.fill(0.0);
        self.time[..n].copy_from_slice(&frame[..n]);
        let _ = self.fft.process(&mut self.time, &mut self.spec);
        for c in &mut self.spec {
            *c = Complex::new(c.norm_sqr(), 0.0);
        }
        let _ = self.ifft.process(&mut self.spec, &mut self.corr);
        let scale = 1.0 / self.fft_len as f32;
        for v in &mut self.corr {
            *v *= scale;
        }
        let max_tau = ((SAMPLE_RATE as f32) / self.fmin).ceil() as usize;
        let min_tau = ((SAMPLE_RATE as f32) / self.fmax).floor() as usize;
        let max_tau = max_tau.min(n / 2).min(self.yin.len() - 1);
        let min_tau = min_tau.max(2);
        if max_tau <= min_tau {
            return None;
        }
        self.yin[0] = 1.0;
        let mut running = 0.0f32;
        for tau in 1..=max_tau {
            let mut diff = 0.0f32;
            for i in 0..(n - tau) {
                let d = frame[i] - frame[i + tau];
                diff += d * d;
            }
            running += diff;
            self.yin[tau] = if running > 0.0 {
                diff * tau as f32 / running
            } else {
                1.0
            };
        }
        let mut tau = min_tau;
        while tau < max_tau {
            if self.yin[tau] < threshold {
                while tau < max_tau && self.yin[tau + 1] < self.yin[tau] {
                    tau += 1;
                }
                let better = parabolic(&self.yin, tau);
                let hz = SAMPLE_RATE as f32 / better;
                let conf = (1.0 - self.yin[tau]).clamp(0.0, 1.0);
                return Some((hz, conf));
            }
            tau += 1;
        }
        let mut best = min_tau;
        for t in min_tau..=max_tau {
            if self.yin[t] < self.yin[best] {
                best = t;
            }
        }
        if self.yin[best] < 0.45 {
            let better = parabolic(&self.yin, best);
            let hz = SAMPLE_RATE as f32 / better;
            let conf = (1.0 - self.yin[best]).clamp(0.0, 1.0);
            Some((hz, conf * 0.7))
        } else {
            None
        }
    }
}

fn parabolic(yin: &[f32], tau: usize) -> f32 {
    if tau == 0 || tau + 1 >= yin.len() {
        return tau as f32;
    }
    let s0 = yin[tau - 1];
    let s1 = yin[tau];
    let s2 = yin[tau + 1];
    let denom = 2.0 * (2.0 * s1 - s2 - s0);
    if denom.abs() < 1e-12 {
        tau as f32
    } else {
        tau as f32 + (s2 - s0) / denom
    }
}

pub fn pyin_midi(yin: &mut Yin, frame: &[f32]) -> Option<(u8, f32)> {
    let thresholds = [0.10f32, 0.15, 0.20, 0.25];
    let mut votes: Vec<(u8, f32)> = Vec::new();
    for t in thresholds {
        if let Some((hz, conf)) = yin.estimate(frame, t) {
            if let Some(midi) = hz_to_midi(hz) {
                votes.push((midi, conf));
            }
        }
    }
    if votes.is_empty() {
        return None;
    }
    votes.sort_by_key(|a| a.0);
    let mut best_midi = votes[0].0;
    let mut best_score = 0.0f32;
    for (midi, _) in &votes {
        let score: f32 = votes
            .iter()
            .filter(|(m, _)| *m == *midi)
            .map(|(_, c)| *c)
            .sum();
        if score > best_score {
            best_score = score;
            best_midi = *midi;
        }
    }
    let conf = (best_score / thresholds.len() as f32).clamp(0.0, 1.0);
    Some((best_midi, conf))
}

pub fn yin_midi(yin: &mut Yin, frame: &[f32]) -> Option<(u8, f32)> {
    let (hz, conf) = yin.estimate(frame, 0.15)?;
    Some((hz_to_midi(hz)?, conf))
}

/// Viterbi over settle-window pitch guesses. Emission is 1 - confidence.
/// A MIDI jump costs 0.35. The returned MIDI is the last state of the best path.
pub fn viterbi_midi(frames: &[(u8, f32)]) -> Option<(u8, f32)> {
    if frames.is_empty() {
        return None;
    }
    let mut states: Vec<u8> = frames.iter().map(|f| f.0).collect();
    states.sort_unstable();
    states.dedup();
    let n = states.len();
    let mut cost = vec![f32::INFINITY; n];
    for (s, midi) in states.iter().enumerate() {
        cost[s] = emit_cost(frames[0], *midi);
    }
    for frame in frames.iter().skip(1) {
        let mut next = vec![f32::INFINITY; n];
        for (s, midi) in states.iter().enumerate() {
            let emit = emit_cost(*frame, *midi);
            let mut best_cost = f32::INFINITY;
            for (p, prev_midi) in states.iter().enumerate() {
                let jump = if prev_midi == midi { 0.0 } else { 0.35 };
                let cand = cost[p] + jump + emit;
                if cand < best_cost {
                    best_cost = cand;
                }
            }
            next[s] = best_cost;
        }
        cost = next;
    }
    let mut best = 0usize;
    for s in 1..n {
        if cost[s] < cost[best] {
            best = s;
        }
    }
    let midi = states[best];
    let matched: Vec<f32> = frames.iter().filter(|f| f.0 == midi).map(|f| f.1).collect();
    let conf = if matched.is_empty() {
        frames.iter().map(|f| f.1).sum::<f32>() / frames.len() as f32
    } else {
        matched.iter().sum::<f32>() / matched.len() as f32
    };
    Some((midi, conf.clamp(0.0, 1.0)))
}

fn emit_cost(frame: (u8, f32), midi: u8) -> f32 {
    if frame.0 == midi {
        1.0 - frame.1
    } else {
        1.2
    }
}

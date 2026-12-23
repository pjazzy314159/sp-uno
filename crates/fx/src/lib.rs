//! Conditioner for guitar with amp or effects.

use realfft::RealFftPlanner;
use rustfft::num_complex::Complex;
use sp_uno_proto::{FFT_SIZE, HOP, SAMPLE_RATE};

const HIGHPASS_HZ: f32 = 70.0;
const LOWPASS_HZ: f32 = 5000.0;
const HARM_MEDIAN: usize = 17;
const PERC_MEDIAN: usize = 17;

pub fn condition(samples: &[f32]) -> Vec<f32> {
    condition_parts(samples).0
}

pub fn condition_parts(samples: &[f32]) -> (Vec<f32>, Vec<f32>) {
    let mut work = samples.to_vec();
    highpass(&mut work, HIGHPASS_HZ);
    lowpass(&mut work, LOWPASS_HZ);
    let (harmonic, perc) = hpss(&work);
    (spectral_gate(&harmonic), perc)
}

pub fn hpss(samples: &[f32]) -> (Vec<f32>, Vec<f32>) {
    if samples.len() < FFT_SIZE {
        return (samples.to_vec(), vec![0.0; samples.len()]);
    }
    let mut planner = RealFftPlanner::<f32>::new();
    let fft = planner.plan_fft_forward(FFT_SIZE);
    let ifft = planner.plan_fft_inverse(FFT_SIZE);
    let bins = FFT_SIZE / 2 + 1;
    let mut window = vec![0.0f32; FFT_SIZE];
    for (i, w) in window.iter_mut().enumerate() {
        *w = 0.5 - 0.5 * (2.0 * std::f32::consts::PI * i as f32 / FFT_SIZE as f32).cos();
    }
    let n_frames = samples.len().saturating_sub(FFT_SIZE) / HOP + 1;
    let mut mag = vec![0.0f32; n_frames * bins];
    let mut specs = Vec::with_capacity(n_frames);
    let mut input = fft.make_input_vec();
    for frame in 0..n_frames {
        let start = frame * HOP;
        input.fill(0.0);
        for i in 0..FFT_SIZE {
            input[i] = samples[start + i] * window[i];
        }
        let mut spec = fft.make_output_vec();
        let _ = fft.process(&mut input, &mut spec);
        for (b, c) in spec.iter().enumerate() {
            mag[frame * bins + b] = c.norm();
        }
        specs.push(spec);
    }
    let mut harm = mag.clone();
    let mut perc = mag.clone();
    let half_t = HARM_MEDIAN / 2;
    let half_f = PERC_MEDIAN / 2;
    let mut scratch = vec![0.0f32; HARM_MEDIAN.max(PERC_MEDIAN)];
    for b in 0..bins {
        for f in 0..n_frames {
            let mut n = 0usize;
            for dt in 0..HARM_MEDIAN {
                let src = f as isize + dt as isize - half_t as isize;
                if src >= 0 && (src as usize) < n_frames {
                    scratch[n] = mag[src as usize * bins + b];
                    n += 1;
                }
            }
            harm[f * bins + b] = median(&mut scratch[..n]);
        }
    }
    for f in 0..n_frames {
        for b in 0..bins {
            let mut n = 0usize;
            for df in 0..PERC_MEDIAN {
                let src = b as isize + df as isize - half_f as isize;
                if src >= 0 && (src as usize) < bins {
                    scratch[n] = mag[f * bins + src as usize];
                    n += 1;
                }
            }
            perc[f * bins + b] = median(&mut scratch[..n]);
        }
    }
    let harmonic = istft(&specs, &harm, &perc, &window, samples.len(), &ifft, true);
    let percussive = istft(&specs, &harm, &perc, &window, samples.len(), &ifft, false);
    (harmonic, percussive)
}

fn istft(
    specs: &[Vec<Complex<f32>>],
    harm: &[f32],
    perc: &[f32],
    window: &[f32],
    out_len: usize,
    ifft: &std::sync::Arc<dyn realfft::ComplexToReal<f32>>,
    harmonic: bool,
) -> Vec<f32> {
    let bins = FFT_SIZE / 2 + 1;
    let mut out = vec![0.0f32; out_len];
    let mut norm = vec![0.0f32; out_len];
    let mut spec = ifft.make_input_vec();
    let mut time = ifft.make_output_vec();
    for (frame, src) in specs.iter().enumerate() {
        for b in 0..bins {
            let h = harm[frame * bins + b];
            let p = perc[frame * bins + b];
            let mask = if harmonic {
                (h * h) / (h * h + p * p + 1e-8)
            } else {
                (p * p) / (h * h + p * p + 1e-8)
            };
            spec[b] = src[b] * mask;
        }
        let _ = ifft.process(&mut spec, &mut time);
        let start = frame * HOP;
        for i in 0..FFT_SIZE {
            if start + i >= out_len {
                break;
            }
            let w = window[i];
            out[start + i] += time[i] * w / FFT_SIZE as f32;
            norm[start + i] += w * w;
        }
    }
    for (s, n) in out.iter_mut().zip(norm.iter()) {
        if *n > 1e-6 {
            *s /= *n;
        }
    }
    out
}

fn median(vals: &mut [f32]) -> f32 {
    if vals.is_empty() {
        return 0.0;
    }
    vals.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    vals[vals.len() / 2]
}

fn highpass(samples: &mut [f32], cutoff: f32) {
    if samples.is_empty() {
        return;
    }
    let rc = 1.0 / (2.0 * std::f32::consts::PI * cutoff);
    let dt = 1.0 / SAMPLE_RATE as f32;
    let alpha = rc / (rc + dt);
    let mut prev_x = samples[0];
    let mut prev_y = 0.0f32;
    samples[0] = 0.0;
    for x in samples.iter_mut().skip(1) {
        let y = alpha * (prev_y + *x - prev_x);
        prev_x = *x;
        prev_y = y;
        *x = y;
    }
}

fn lowpass(samples: &mut [f32], cutoff: f32) {
    if samples.is_empty() {
        return;
    }
    let rc = 1.0 / (2.0 * std::f32::consts::PI * cutoff);
    let dt = 1.0 / SAMPLE_RATE as f32;
    let alpha = dt / (rc + dt);
    let mut y = samples[0];
    for x in samples.iter_mut() {
        y += alpha * (*x - y);
        *x = y;
    }
}

fn spectral_gate(samples: &[f32]) -> Vec<f32> {
    let mut out = samples.to_vec();
    let peak = out.iter().fold(0.0f32, |a, s| a.max(s.abs()));
    let floor = peak * 0.02;
    for s in &mut out {
        if s.abs() < floor {
            *s *= 0.25;
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clean_pluck_keeps_energy() {
        let mut buf = vec![0.0f32; 4800];
        for (i, s) in buf.iter_mut().enumerate() {
            let t = i as f32 / SAMPLE_RATE as f32;
            *s = (2.0 * std::f32::consts::PI * 220.0 * t).sin() * 0.4;
        }
        let out = condition(&buf);
        let energy: f32 = out.iter().map(|s| s.abs()).sum();
        assert!(energy > 10.0, "energy {energy}");
    }

    #[test]
    fn distorted_delayed_tone_keeps_energy() {
        let mut buf = vec![0.0f32; 9600];
        for (i, s) in buf.iter_mut().enumerate() {
            let t = i as f32 / SAMPLE_RATE as f32;
            let dry = (2.0 * std::f32::consts::PI * 196.0 * t).sin() * 0.5;
            *s = dry.tanh();
        }
        let delay = 2400usize;
        for i in delay..buf.len() {
            buf[i] += 0.35 * buf[i - delay];
        }
        let out = condition(&buf);
        let energy: f32 = out.iter().map(|s| s.abs()).sum();
        assert!(energy > 8.0, "energy {energy}");
    }
}

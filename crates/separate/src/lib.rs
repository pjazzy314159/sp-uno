//! DSP stem split: guitar, bass, percussive.

use sp_uno_fx::condition_parts;
use sp_uno_proto::SAMPLE_RATE;

#[derive(Clone, Debug)]
pub struct Stems {
    pub guitar: Vec<f32>,
    pub bass: Vec<f32>,
    pub perc: Vec<f32>,
}

#[derive(Clone, Copy, Debug)]
pub struct Bleed {
    pub guitar_share: f32,
    pub perc_in_guitar: f32,
}

pub fn separate(samples: &[f32]) -> Stems {
    let (harmonic, perc) = condition_parts(samples);
    let mut guitar = harmonic.clone();
    band_keep(&mut guitar, 70.0, 5000.0);
    let harmonic_ref = guitar.clone();
    mute_perc_hops(&mut guitar, &harmonic_ref, &perc);
    let mix_e = energy(samples).max(1e-8);
    if energy(&guitar) / mix_e < 0.05 {
        silence_weak_hops(&mut guitar, samples);
    }
    let mut bass = vec![0.0f32; samples.len()];
    let mut low = harmonic;
    band_keep(&mut low, 40.0, 250.0);
    let low_e = energy(&low);
    let guitar_e = energy(&guitar).max(1e-8);
    if low_e > 0.35 * guitar_e {
        bass = low;
        attenuate_below(&mut guitar, 90.0);
    }
    Stems { guitar, bass, perc }
}

pub fn bleed(mix: &[f32], stems: &Stems) -> Bleed {
    let mix_e = energy(mix).max(1e-8);
    let guitar_e = energy(&stems.guitar);
    let _perc_e = energy(&stems.perc);
    Bleed {
        guitar_share: guitar_e / mix_e,
        perc_in_guitar: correlation_share(&stems.guitar, &stems.perc),
    }
}

fn correlation_share(a: &[f32], b: &[f32]) -> f32 {
    let n = a.len().min(b.len());
    if n == 0 {
        return 0.0;
    }
    let mut dot = 0.0f32;
    let mut aa = 0.0f32;
    let mut bb = 0.0f32;
    for i in 0..n {
        dot += a[i] * b[i];
        aa += a[i] * a[i];
        bb += b[i] * b[i];
    }
    (dot.abs()) / (aa.sqrt() * bb.sqrt() + 1e-8)
}

fn silence_weak_hops(guitar: &mut [f32], mix: &[f32]) {
    const HOP: usize = sp_uno_proto::HOP;
    let mut start = 0usize;
    while start < guitar.len() {
        let end = (start + HOP).min(guitar.len());
        let mix_end = end.min(mix.len());
        let ge = energy(&guitar[start..end]);
        let me = if start < mix_end {
            energy(&mix[start..mix_end])
        } else {
            0.0
        };
        if me > 0.0 && ge < 0.06 * me {
            for sample in &mut guitar[start..end] {
                *sample = 0.0;
            }
        }
        start = end;
    }
}

fn mute_perc_hops(guitar: &mut [f32], harmonic: &[f32], perc: &[f32]) {
    const HOP: usize = sp_uno_proto::HOP;
    let mut start = 0usize;
    let mut gain = 1.0f32;
    while start < guitar.len() {
        let end = (start + HOP).min(guitar.len());
        let he = energy(&harmonic[start..end.min(harmonic.len())]);
        let pe = energy(&perc[start..end.min(perc.len())]);
        let target = if pe > he * 1.2 { 0.12 } else { 1.0 };
        for sample in &mut guitar[start..end] {
            gain += 0.08 * (target - gain);
            *sample *= gain;
        }
        start = end;
    }
}

fn energy(buf: &[f32]) -> f32 {
    buf.iter().map(|s| s * s).sum()
}

fn band_keep(samples: &mut [f32], low_hz: f32, high_hz: f32) {
    highpass(samples, low_hz);
    lowpass(samples, high_hz);
}

fn attenuate_below(samples: &mut [f32], cutoff: f32) {
    highpass(samples, cutoff);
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn harmonic_tone_goes_to_guitar() {
        let mut buf = vec![0.0f32; 9600];
        for (i, s) in buf.iter_mut().enumerate() {
            let t = i as f32 / SAMPLE_RATE as f32;
            *s = (2.0 * std::f32::consts::PI * 220.0 * t).sin() * 0.5;
        }
        let stems = separate(&buf);
        assert!(energy(&stems.guitar) > energy(&stems.perc));
    }

    #[test]
    fn clicks_go_to_percussive() {
        let mut buf = vec![0.0f32; 9600];
        for i in (0..buf.len()).step_by(480) {
            buf[i] = 0.9;
        }
        let stems = separate(&buf);
        assert!(energy(&stems.perc) > 0.0);
    }
}

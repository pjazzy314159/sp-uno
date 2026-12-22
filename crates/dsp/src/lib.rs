//! Fixed DSP chain: high-pass, SuperFlux, pYIN/YIN, note tracker.

mod onset;
mod pitch;
mod tracker;

pub use tracker::{transcribe, PitchMethod};

use sp_uno_proto::{HIGHPASS_HZ, SAMPLE_RATE};

pub fn highpass_in_place(samples: &mut [f32], cutoff_hz: f32) {
    if samples.is_empty() {
        return;
    }
    let rc = 1.0 / (2.0 * std::f32::consts::PI * cutoff_hz);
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

pub fn apply_default_highpass(samples: &mut [f32]) {
    highpass_in_place(samples, HIGHPASS_HZ);
}

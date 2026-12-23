//! Fixed DSP chain: high-pass, SuperFlux, pYIN/YIN, note tracker.

mod onset;
mod pitch;
mod tracker;

mod tempo;

pub use tempo::{estimate_tempo, parse_meter, TempoGuess};
pub use tracker::{
    transcribe, transcribe_instrument, transcribe_streaming, PitchMethod, Transcriber,
};

use sp_uno_proto::{HIGHPASS_HZ, SAMPLE_RATE};

pub struct Highpass {
    alpha: f32,
    prev_x: f32,
    prev_y: f32,
    primed: bool,
}

impl Highpass {
    pub fn new(cutoff_hz: f32) -> Self {
        let rc = 1.0 / (2.0 * std::f32::consts::PI * cutoff_hz);
        let dt = 1.0 / SAMPLE_RATE as f32;
        Self {
            alpha: rc / (rc + dt),
            prev_x: 0.0,
            prev_y: 0.0,
            primed: false,
        }
    }

    pub fn process_in_place(&mut self, samples: &mut [f32]) {
        for x in samples.iter_mut() {
            if !self.primed {
                self.prev_x = *x;
                self.prev_y = 0.0;
                self.primed = true;
                *x = 0.0;
                continue;
            }
            let y = self.alpha * (self.prev_y + *x - self.prev_x);
            self.prev_x = *x;
            self.prev_y = y;
            *x = y;
        }
    }
}

pub fn highpass_in_place(samples: &mut [f32], cutoff_hz: f32) {
    Highpass::new(cutoff_hz).process_in_place(samples);
}

pub fn apply_default_highpass(samples: &mut [f32]) {
    highpass_in_place(samples, HIGHPASS_HZ);
}

//! Shared types and signal constants for the SP-Uno MVP.

pub const SAMPLE_RATE: u32 = 48_000;
pub const HOP: usize = 480;
pub const FFT_SIZE: usize = 2048;
pub const PITCH_WINDOW: usize = 2048;
pub const HIGHPASS_HZ: f32 = 40.0;
pub const SETTLE_MS: f32 = 30.0;
pub const MIN_NOTE_MS: f32 = 40.0;
pub const ONSET_TOLERANCE_S: f32 = 0.050;
pub const GUITAR_FMIN_HZ: f32 = 82.0;
pub const GUITAR_FMAX_HZ: f32 = 1319.0;
pub const MAX_FRET: u8 = 19;
pub const STANDARD_TUNING: [u8; 6] = [40, 45, 50, 55, 59, 64];

#[derive(Clone, Debug, PartialEq)]
pub struct NoteEvent {
    pub t_on_s: f32,
    pub dur_s: f32,
    pub midi: u8,
    pub conf: f32,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct TabPos {
    pub string: u8,
    pub fret: u8,
    pub conf: f32,
}

#[derive(Clone, Debug, PartialEq)]
pub struct TabNote {
    pub event: NoteEvent,
    pub pos: Option<TabPos>,
}

pub fn midi_to_hz(midi: u8) -> f32 {
    440.0 * (2.0f32).powf((f32::from(midi) - 69.0) / 12.0)
}

pub fn hz_to_midi(hz: f32) -> Option<u8> {
    if !hz.is_finite() || hz <= 0.0 {
        return None;
    }
    let midi = 69.0 + 12.0 * (hz / 440.0).log2();
    let rounded = midi.round();
    if (0.0..=127.0).contains(&rounded) {
        Some(rounded as u8)
    } else {
        None
    }
}

pub fn midi_name(midi: u8) -> String {
    const NAMES: [&str; 12] = [
        "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B",
    ];
    let name = NAMES[(midi % 12) as usize];
    let octave = i32::from(midi) / 12 - 1;
    format!("{name}{octave}")
}

//! Shared types and signal constants for the SP-Uno MVP.

pub const SAMPLE_RATE: u32 = 48_000;
pub const HOP: usize = 480;
pub const FFT_SIZE: usize = 2048;
pub const PITCH_WINDOW: usize = 4096;
pub const HIGHPASS_HZ: f32 = 40.0;
pub const SETTLE_MS: f32 = 30.0;
pub const MIN_NOTE_MS: f32 = 40.0;
pub const ONSET_TOLERANCE_S: f32 = 0.050;
pub const GUITAR_FMIN_HZ: f32 = 82.0;
pub const GUITAR_FMAX_HZ: f32 = 1319.0;
pub const MAX_FRET: u8 = 19;
pub const STANDARD_TUNING: [u8; 6] = [40, 45, 50, 55, 59, 64];
pub const DROP_D_TUNING: [u8; 6] = [38, 45, 50, 55, 59, 64];
pub const DADGAD_TUNING: [u8; 6] = [38, 45, 50, 55, 57, 62];
pub const GUITAR_CAPO_MAX: u8 = 7;
pub const BASS_TUNING: [u8; 4] = [28, 33, 38, 43];
pub const BASS_MAX_FRET: u8 = 20;
pub const BASS_FMIN_HZ: f32 = 41.0;
pub const BASS_FMAX_HZ: f32 = 392.0;
pub const PIANO_FMIN_HZ: f32 = 27.5;
pub const PIANO_FMAX_HZ: f32 = 4186.0;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Instrument {
    Guitar,
    Bass,
    Piano,
}

impl Instrument {
    pub fn parse(name: &str) -> Option<Self> {
        match name {
            "guitar" => Some(Self::Guitar),
            "bass" => Some(Self::Bass),
            "piano" => Some(Self::Piano),
            _ => None,
        }
    }

    pub fn pitch_range(self) -> (f32, f32) {
        match self {
            Self::Guitar => (GUITAR_FMIN_HZ, GUITAR_FMAX_HZ),
            Self::Bass => (BASS_FMIN_HZ, BASS_FMAX_HZ),
            Self::Piano => (PIANO_FMIN_HZ, PIANO_FMAX_HZ),
        }
    }
}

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

pub fn guitar_positions(midi: u8) -> Vec<(u8, u8)> {
    guitar_positions_setup(midi, &STANDARD_TUNING, 0)
}

pub fn guitar_tuning_from_id(id: &str) -> Option<[u8; 6]> {
    match id {
        "standard" => Some(STANDARD_TUNING),
        "dropd" => Some(DROP_D_TUNING),
        "dadgad" => Some(DADGAD_TUNING),
        _ => None,
    }
}

pub fn guitar_positions_setup(midi: u8, tuning: &[u8], capo: u8) -> Vec<(u8, u8)> {
    let mut out = Vec::new();
    if capo > GUITAR_CAPO_MAX {
        return out;
    }
    let max_rel = MAX_FRET.saturating_sub(capo);
    for (string, open) in tuning.iter().enumerate() {
        let effective = open.saturating_add(capo);
        if midi >= effective {
            let fret = midi - effective;
            if fret <= max_rel {
                out.push((string as u8, fret));
            }
        }
    }
    out
}

//! WAV I/O, resampling, SPSC ring, and synthetic guitar plucks.

mod ring;
mod wav;

pub use ring::SpscRing;
pub use wav::{read_wav_mono_48k, write_wav_mono_i16};

use sp_uno_proto::{midi_to_hz, NoteEvent, SAMPLE_RATE};

/// Karplus-Strong pluck with a known onset and MIDI pitch.
pub fn synth_pluck(midi: u8, duration_s: f32, onset_s: f32, total_s: f32) -> (Vec<f32>, NoteEvent) {
    let n = (total_s * SAMPLE_RATE as f32).round() as usize;
    let mut out = vec![0.0f32; n.max(1)];
    let start = (onset_s * SAMPLE_RATE as f32).round() as usize;
    let len = (duration_s * SAMPLE_RATE as f32).round() as usize;
    let freq = midi_to_hz(midi);
    let period = ((SAMPLE_RATE as f32) / freq).round().max(2.0) as usize;
    let mut delay = vec![0.0f32; period];
    let mut seed = 0x1234_5678u32 ^ u32::from(midi);
    for sample in &mut delay {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        *sample = ((seed >> 16) as f32 / 32768.0) - 1.0;
    }
    let mut idx = 0usize;
    for i in 0..len {
        if start + i >= out.len() {
            break;
        }
        let next = (idx + 1) % period;
        let value = 0.996 * 0.5 * (delay[idx] + delay[next]);
        delay[idx] = value;
        out[start + i] = value * 0.6;
        idx = next;
    }
    (
        out,
        NoteEvent {
            t_on_s: onset_s,
            dur_s: duration_s,
            midi,
            conf: 1.0,
        },
    )
}

pub fn write_u1_fixtures(dir: &std::path::Path) -> std::io::Result<()> {
    std::fs::create_dir_all(dir)?;
    write_clip(
        dir,
        "clip1_open_strings",
        &[40, 45, 50, 55, 59, 64],
        0.20,
        0.45,
        0.15,
        0.60,
    )?;
    write_clip(
        dir,
        "clip2_phrase",
        &[64, 65, 67, 59, 60, 62],
        0.10,
        0.30,
        0.05,
        0.60,
    )?;
    write_clip(
        dir,
        "clip3_phrase_quiet",
        &[64, 65, 67, 59, 60, 62],
        0.10,
        0.30,
        0.05,
        0.18,
    )?;
    let (clip4, note) = synth_pluck(52, 0.50, 22.00, 23.00);
    write_wav_mono_i16(&dir.join("clip4_silence_note.wav"), &clip4, SAMPLE_RATE)?;
    std::fs::write(
        dir.join("clip4_silence_note.labels.csv"),
        format!("onset_s,midi\n{:.3},{}\n", note.t_on_s, note.midi),
    )?;
    Ok(())
}

fn write_clip(
    dir: &std::path::Path,
    stem: &str,
    midis: &[u8],
    first_onset: f32,
    dur: f32,
    gap: f32,
    amp: f32,
) -> std::io::Result<()> {
    let step = dur + gap;
    let total = first_onset + step * midis.len() as f32 + 0.10;
    let mut buf = vec![0.0f32; (total * SAMPLE_RATE as f32).round() as usize];
    let mut labels = String::from("onset_s,midi\n");
    for (i, midi) in midis.iter().enumerate() {
        let onset = first_onset + step * i as f32;
        let (pluck, note) = synth_pluck(*midi, dur, 0.0, dur + 0.01);
        mix_at(&mut buf, &pluck, onset);
        labels.push_str(&format!("{:.3},{}\n", onset, note.midi));
    }
    if (amp - 0.60).abs() > f32::EPSILON {
        for s in &mut buf {
            *s *= amp / 0.60;
        }
    }
    write_wav_mono_i16(&dir.join(format!("{stem}.wav")), &buf, SAMPLE_RATE)?;
    std::fs::write(dir.join(format!("{stem}.labels.csv")), labels)?;
    Ok(())
}

pub fn mix_at(dst: &mut [f32], src: &[f32], onset_s: f32) {
    let start = (onset_s * SAMPLE_RATE as f32).round() as usize;
    for (i, sample) in src.iter().enumerate() {
        if start + i >= dst.len() {
            break;
        }
        dst[start + i] += *sample;
    }
}

pub fn resample_linear(input: &[f32], src_rate: u32, dst_rate: u32) -> Vec<f32> {
    if src_rate == dst_rate || input.is_empty() {
        return input.to_vec();
    }
    let ratio = f64::from(dst_rate) / f64::from(src_rate);
    let out_len = ((input.len() as f64) * ratio).round().max(1.0) as usize;
    let mut out = vec![0.0f32; out_len];
    for (i, sample) in out.iter_mut().enumerate() {
        let src = (i as f64) / ratio;
        let i0 = src.floor() as usize;
        let i1 = (i0 + 1).min(input.len() - 1);
        let frac = (src - i0 as f64) as f32;
        *sample = input[i0] * (1.0 - frac) + input[i1] * frac;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    #[test]
    fn wav_round_trip_mono() {
        let dir = env::temp_dir();
        let path = dir.join("sp_uno_roundtrip.wav");
        let samples: Vec<f32> = (0..480).map(|i| (i as f32 / 480.0) * 0.2).collect();
        write_wav_mono_i16(&path, &samples, SAMPLE_RATE).unwrap();
        let loaded = read_wav_mono_48k(&path).unwrap();
        assert_eq!(loaded.len(), samples.len());
        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn wav_reads_pcm24() {
        let dir = env::temp_dir();
        let path = dir.join("sp_uno_pcm24.wav");
        let mut bytes = Vec::new();
        bytes.extend_from_slice(b"RIFF");
        bytes.extend_from_slice(&40u32.to_le_bytes());
        bytes.extend_from_slice(b"WAVE");
        bytes.extend_from_slice(b"fmt ");
        bytes.extend_from_slice(&16u32.to_le_bytes());
        bytes.extend_from_slice(&1u16.to_le_bytes());
        bytes.extend_from_slice(&1u16.to_le_bytes());
        bytes.extend_from_slice(&SAMPLE_RATE.to_le_bytes());
        bytes.extend_from_slice(&(SAMPLE_RATE * 3).to_le_bytes());
        bytes.extend_from_slice(&3u16.to_le_bytes());
        bytes.extend_from_slice(&24u16.to_le_bytes());
        bytes.extend_from_slice(b"data");
        bytes.extend_from_slice(&6u32.to_le_bytes());
        bytes.extend_from_slice(&[0x00, 0x00, 0x40, 0x00, 0x00, 0xC0]);
        std::fs::write(&path, bytes).unwrap();
        let loaded = read_wav_mono_48k(&path).unwrap();
        assert_eq!(loaded.len(), 2);
        assert!(loaded[0] > 0.4 && loaded[0] < 0.6);
        assert!(loaded[1] < -0.4 && loaded[1] > -0.6);
        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn synth_pluck_has_energy() {
        let (buf, note) = synth_pluck(40, 0.4, 0.1, 0.6);
        assert_eq!(note.midi, 40);
        let start = (0.1 * SAMPLE_RATE as f32) as usize;
        let energy: f32 = buf[start..start + 1000].iter().map(|s| s.abs()).sum();
        assert!(energy > 1.0);
    }
}

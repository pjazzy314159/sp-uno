use std::fs::File;
use std::io::{Read, Write};
use std::path::Path;

use sp_uno_proto::SAMPLE_RATE;

use crate::resample_linear;

pub fn write_wav_mono_i16(path: &Path, samples: &[f32], sample_rate: u32) -> std::io::Result<()> {
    let mut file = File::create(path)?;
    let data_bytes = (samples.len() * 2) as u32;
    let riff_size = 36 + data_bytes;
    file.write_all(b"RIFF")?;
    file.write_all(&riff_size.to_le_bytes())?;
    file.write_all(b"WAVE")?;
    file.write_all(b"fmt ")?;
    file.write_all(&16u32.to_le_bytes())?;
    file.write_all(&1u16.to_le_bytes())?;
    file.write_all(&1u16.to_le_bytes())?;
    file.write_all(&sample_rate.to_le_bytes())?;
    let byte_rate = sample_rate * 2;
    file.write_all(&byte_rate.to_le_bytes())?;
    file.write_all(&2u16.to_le_bytes())?;
    file.write_all(&16u16.to_le_bytes())?;
    file.write_all(b"data")?;
    file.write_all(&data_bytes.to_le_bytes())?;
    for &s in samples {
        let v = (s.clamp(-1.0, 1.0) * 32767.0) as i16;
        file.write_all(&v.to_le_bytes())?;
    }
    Ok(())
}

pub fn read_wav_mono_48k(path: &Path) -> Result<Vec<f32>, String> {
    let mut file = File::open(path).map_err(|e| e.to_string())?;
    let mut bytes = Vec::new();
    file.read_to_end(&mut bytes).map_err(|e| e.to_string())?;
    if bytes.len() < 44 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WAVE" {
        return Err("not a WAVE file".into());
    }
    let mut offset = 12usize;
    let mut channels = 0u16;
    let mut sample_rate = 0u32;
    let mut bits = 0u16;
    let mut format = 0u16;
    let mut data: Option<&[u8]> = None;
    while offset + 8 <= bytes.len() {
        let id = &bytes[offset..offset + 4];
        let size = u32::from_le_bytes(bytes[offset + 4..offset + 8].try_into().unwrap()) as usize;
        let start = offset + 8;
        let end = start.saturating_add(size).min(bytes.len());
        if id == b"fmt " && size >= 16 {
            format = u16::from_le_bytes(bytes[start..start + 2].try_into().unwrap());
            channels = u16::from_le_bytes(bytes[start + 2..start + 4].try_into().unwrap());
            sample_rate = u32::from_le_bytes(bytes[start + 4..start + 8].try_into().unwrap());
            bits = u16::from_le_bytes(bytes[start + 14..start + 16].try_into().unwrap());
        } else if id == b"data" {
            data = Some(&bytes[start..end]);
        }
        offset = end + (size % 2);
    }
    let data = data.ok_or_else(|| "WAV has no data chunk".to_string())?;
    if channels == 0 || sample_rate == 0 {
        return Err("WAV fmt chunk missing".into());
    }
    let mono = decode_mono(data, format, channels, bits)?;
    if mono.is_empty() {
        return Err("empty WAV".into());
    }
    Ok(resample_linear(&mono, sample_rate, SAMPLE_RATE))
}

fn decode_mono(data: &[u8], format: u16, channels: u16, bits: u16) -> Result<Vec<f32>, String> {
    let ch = channels as usize;
    match (format, bits) {
        (1, 24) => {
            let frames = data.len() / (3 * ch);
            let mut out = Vec::with_capacity(frames);
            for i in 0..frames {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let o = (i * ch + c) * 3;
                    let v = i32::from_le_bytes([data[o], data[o + 1], data[o + 2], 0]);
                    let signed = if v & 0x80_0000 != 0 {
                        v | !0xFF_FFFF
                    } else {
                        v
                    };
                    acc += signed as f32 / 8_388_608.0;
                }
                out.push(acc / ch as f32);
            }
            Ok(out)
        }
        (1, 16) => {
            let frames = data.len() / (2 * ch);
            let mut out = Vec::with_capacity(frames);
            for i in 0..frames {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let o = (i * ch + c) * 2;
                    let v = i16::from_le_bytes(data[o..o + 2].try_into().unwrap());
                    acc += f32::from(v) / 32768.0;
                }
                out.push(acc / ch as f32);
            }
            Ok(out)
        }
        (1, 32) => {
            let frames = data.len() / (4 * ch);
            let mut out = Vec::with_capacity(frames);
            for i in 0..frames {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let o = (i * ch + c) * 4;
                    let v = i32::from_le_bytes(data[o..o + 4].try_into().unwrap());
                    acc += v as f32 / 2147483648.0;
                }
                out.push(acc / ch as f32);
            }
            Ok(out)
        }
        (3, 32) => {
            let frames = data.len() / (4 * ch);
            let mut out = Vec::with_capacity(frames);
            for i in 0..frames {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let o = (i * ch + c) * 4;
                    acc += f32::from_le_bytes(data[o..o + 4].try_into().unwrap());
                }
                out.push(acc / ch as f32);
            }
            Ok(out)
        }
        _ => Err(format!("unsupported WAV format {format} / {bits} bit")),
    }
}

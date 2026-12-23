use std::env;
use std::fs;
use std::path::Path;
use std::process;
use std::time::Instant;

use sp_uno_audio::{read_wav_mono_48k, write_u1_fixtures, SpscRing};
use sp_uno_dsp::{transcribe_instrument, PitchMethod};
use sp_uno_proto::{Instrument, HOP};
use sp_uno_score::{parse_labels, score};
use sp_uno_solver::{
    finger, finger_bass, render_bass_tab, render_piano, render_screen_html, render_tab,
};

fn main() {
    let mut args = env::args().skip(1);
    let cmd = args.next().unwrap_or_else(|| usage_and_exit());
    match cmd.as_str() {
        "transcribe" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let mut instrument = Instrument::Guitar;
            let mut method = PitchMethod::Pyin;
            for arg in args.by_ref() {
                if arg == "yin" {
                    method = PitchMethod::Yin;
                } else if arg == "pyin" {
                    method = PitchMethod::Pyin;
                } else if let Some(parsed) = Instrument::parse(&arg) {
                    instrument = parsed;
                }
            }
            transcribe_cmd(Path::new(&wav), method, instrument);
        }
        "display" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let out = args.next().unwrap_or_else(|| usage_and_exit());
            let mut instrument = Instrument::Guitar;
            for arg in args.by_ref() {
                if let Some(parsed) = Instrument::parse(&arg) {
                    instrument = parsed;
                }
            }
            display_cmd(Path::new(&wav), Path::new(&out), instrument);
        }
        "score" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let labels = args.next().unwrap_or_else(|| usage_and_exit());
            score_cmd(Path::new(&wav), Path::new(&labels));
        }
        "write-u1-fixtures" => {
            let dir = args.next().unwrap_or_else(|| usage_and_exit());
            write_u1_fixtures(Path::new(&dir)).unwrap_or_else(|e| fail(&e.to_string()));
        }
        _ => usage_and_exit(),
    }
}

fn load_through_ring(wav: &Path) -> Vec<f32> {
    let samples = read_wav_mono_48k(wav).unwrap_or_else(|e| fail(&e));
    let mut ring = SpscRing::with_capacity(16384);
    let mut out = Vec::with_capacity(samples.len());
    let mut hop = [0.0f32; HOP];
    let mut offset = 0usize;
    while offset < samples.len() {
        let end = (offset + HOP).min(samples.len());
        let chunk = &samples[offset..end];
        let mut written = 0usize;
        while written < chunk.len() {
            written += ring.push_slice(&chunk[written..]);
            let n = ring.pop_slice(&mut hop);
            out.extend_from_slice(&hop[..n]);
        }
        offset = end;
    }
    while ring.available() > 0 {
        let n = ring.pop_slice(&mut hop);
        out.extend_from_slice(&hop[..n]);
    }
    out
}

fn transcribe_cmd(wav: &Path, method: PitchMethod, instrument: Instrument) {
    let samples = load_through_ring(wav);
    let t0 = Instant::now();
    let notes = transcribe_instrument(&samples, method, instrument);
    let rendered = render_for(&notes, instrument);
    let elapsed = t0.elapsed().as_secs_f32();
    let dur = samples.len() as f32 / sp_uno_proto::SAMPLE_RATE as f32;
    println!("{rendered}");
    println!("notes: {}", notes.len());
    println!("R: {:.3}", if dur > 0.0 { elapsed / dur } else { 0.0 });
}

fn render_for(notes: &[sp_uno_proto::NoteEvent], instrument: Instrument) -> String {
    match instrument {
        Instrument::Guitar => render_tab(&finger(notes)),
        Instrument::Bass => render_bass_tab(&finger_bass(notes)),
        Instrument::Piano => render_piano(notes),
    }
}

fn display_cmd(wav: &Path, out: &Path, instrument: Instrument) {
    let samples = load_through_ring(wav);
    let notes = transcribe_instrument(&samples, PitchMethod::Pyin, instrument);
    let rendered = render_for(&notes, instrument);
    let html = render_screen_html("SP-Uno tab", &rendered);
    fs::write(out, html).unwrap_or_else(|e| fail(&e.to_string()));
    println!("{rendered}");
    println!("wrote: {}", out.display());
}

fn score_cmd(wav: &Path, labels_path: &Path) {
    let samples = load_through_ring(wav);
    let csv = fs::read_to_string(labels_path).unwrap_or_else(|e| fail(&e.to_string()));
    let labels = parse_labels(&csv).unwrap_or_else(|e| fail(&e));
    let t0 = Instant::now();
    let notes = transcribe_instrument(&samples, PitchMethod::Pyin, Instrument::Guitar);
    let elapsed = t0.elapsed().as_secs_f32();
    let dur = samples.len() as f32 / sp_uno_proto::SAMPLE_RATE as f32;
    let scores = score(&notes, &labels);
    for note in &notes {
        println!(
            "note: t={:.3} midi={} conf={:.3}",
            note.t_on_s, note.midi, note.conf
        );
    }
    println!("detected: {}", notes.len());
    println!("labels: {}", labels.len());
    println!("F1_onset: {:.3}", scores.f1_onset);
    println!("F1_note: {:.3}", scores.f1_note);
    println!("R: {:.3}", if dur > 0.0 { elapsed / dur } else { 0.0 });
}

fn usage_and_exit() -> ! {
    eprintln!("usage:");
    eprintln!("  sp-uno transcribe <clip.wav> [guitar|bass|piano] [pyin|yin]");
    eprintln!("  sp-uno display <clip.wav> <out.html> [guitar|bass|piano]");
    eprintln!("  sp-uno score <clip.wav> <clip.labels.csv>");
    eprintln!("  sp-uno write-u1-fixtures <dir>");
    process::exit(2);
}

fn fail(msg: &str) -> ! {
    eprintln!("{msg}");
    process::exit(1);
}

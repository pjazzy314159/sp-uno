mod live;
use sp_uno_cli::stage_web;

use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process;
use std::time::Instant;

use sp_uno_audio::{read_wav_mono_48k, write_u1_fixtures, write_wav_mono_i16, SpscRing};
use sp_uno_dsp::{estimate_tempo, parse_meter, PitchMethod, Transcriber};
use sp_uno_proto::{Instrument, HOP};
use sp_uno_score::{parse_labels, score};
use sp_uno_separate::{bleed, separate};
use sp_uno_solver::{
    advise_scale, finger, finger_bass, render_bass_tab, render_piano, render_screen_html,
    render_stage_page, render_tab,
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
        "stage" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let out = args.next().unwrap_or_else(|| usage_and_exit());
            let mut bpm = None;
            let mut meter = (4u8, 4u8);
            let rest: Vec<String> = args.collect();
            let mut i = 0usize;
            while i < rest.len() {
                if rest[i] == "--bpm" {
                    bpm = rest.get(i + 1).and_then(|v| v.parse().ok());
                    i += 2;
                } else if rest[i] == "--meter" {
                    if let Some(text) = rest.get(i + 1) {
                        if let Some(parsed) = parse_meter(text) {
                            meter = parsed;
                        }
                    }
                    i += 2;
                } else {
                    i += 1;
                }
            }
            stage_cmd(Path::new(&wav), Path::new(&out), bpm, meter);
        }
        "separate" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let out = args.next().unwrap_or_else(|| usage_and_exit());
            separate_cmd(Path::new(&wav), Path::new(&out));
        }
        "tab-live" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            tab_live_cmd(Path::new(&wav));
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
        "stage-live" => {
            let port = args.next().and_then(|v| v.parse().ok()).unwrap_or(8766);
            let root = env::current_dir().unwrap_or_else(|e| fail(&e.to_string()));
            live::serve(&root, port);
        }
        "stage-web" => {
            let wav = args.next().unwrap_or_else(|| usage_and_exit());
            let mut bpm = None;
            let mut meter = (4u8, 4u8);
            let mut port = stage_web::DEFAULT_PORT;
            let mut serve = true;
            let rest: Vec<String> = args.collect();
            let mut i = 0usize;
            while i < rest.len() {
                if rest[i] == "--bpm" {
                    bpm = rest.get(i + 1).and_then(|v| v.parse().ok());
                    i += 2;
                } else if rest[i] == "--meter" {
                    if let Some(text) = rest.get(i + 1) {
                        if let Some(parsed) = parse_meter(text) {
                            meter = parsed;
                        }
                    }
                    i += 2;
                } else if rest[i] == "--port" {
                    port = rest
                        .get(i + 1)
                        .and_then(|v| v.parse().ok())
                        .unwrap_or(stage_web::DEFAULT_PORT);
                    i += 2;
                } else if rest[i] == "--no-serve" {
                    serve = false;
                    i += 1;
                } else {
                    i += 1;
                }
            }
            stage_web::run(stage_web::StageWebOptions {
                wav: PathBuf::from(wav),
                bpm,
                meter,
                port,
                serve,
            })
            .unwrap_or_else(|e| fail(&e));
        }
        _ => usage_and_exit(),
    }
}

fn load_through_ring(wav: &Path) -> Vec<f32> {
    read_wav_mono_48k(wav).unwrap_or_else(|e| fail(&e))
}

fn transcribe_hops(
    samples: &[f32],
    method: PitchMethod,
    instrument: Instrument,
) -> Vec<sp_uno_proto::NoteEvent> {
    let mut ring = SpscRing::with_capacity(16384);
    let mut hop = [0.0f32; HOP];
    let mut engine = Transcriber::prepare_for(method, instrument, samples.len());
    let mut offset = 0usize;
    while offset < samples.len() {
        let end = (offset + HOP).min(samples.len());
        let chunk = &samples[offset..end];
        let mut written = 0usize;
        while written < chunk.len() {
            written += ring.push_slice(&chunk[written..]);
            let n = ring.pop_slice(&mut hop);
            if n > 0 && !engine.process_hop(&hop[..n]) {
                return engine.finish();
            }
        }
        offset = end;
    }
    while ring.available() > 0 {
        let n = ring.pop_slice(&mut hop);
        if n > 0 && !engine.process_hop(&hop[..n]) {
            break;
        }
    }
    engine.finish()
}

fn transcribe_cmd(wav: &Path, method: PitchMethod, instrument: Instrument) {
    let samples = load_through_ring(wav);
    let t0 = Instant::now();
    let notes = transcribe_hops(&samples, method, instrument);
    let rendered = render_for(&notes, instrument);
    let tempo = estimate_tempo(&notes, None, (4, 4));
    let elapsed = t0.elapsed().as_secs_f32();
    let dur = samples.len() as f32 / sp_uno_proto::SAMPLE_RATE as f32;
    println!("{rendered}");
    if tempo.conf >= 0.9 {
        println!(
            "tempo: {:.1} BPM {}/{} conf={:.2}",
            tempo.bpm, tempo.beats_per_bar, tempo.beat_unit, tempo.conf
        );
    } else {
        println!("tempo: free-time conf={:.2}", tempo.conf);
    }
    if instrument == Instrument::Guitar {
        let advice = advise_scale(&notes, &finger(&notes));
        println!(
            "scale: {} score={:.2} span={} complete={}",
            advice.name, advice.score, advice.hand_span, advice.complete
        );
    }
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
    let notes = transcribe_hops(&samples, PitchMethod::Pyin, instrument);
    let rendered = render_for(&notes, instrument);
    let html = render_screen_html("SP-Uno tab", &rendered);
    fs::write(out, html).unwrap_or_else(|e| fail(&e.to_string()));
    println!("{rendered}");
    println!("wrote: {}", out.display());
}

fn stage_cmd(wav: &Path, out: &Path, bpm: Option<f32>, meter: (u8, u8)) {
    let samples = load_through_ring(wav);
    let notes = transcribe_hops(&samples, PitchMethod::Pyin, Instrument::Guitar);
    let tab = render_tab(&finger(&notes));
    let tempo = estimate_tempo(&notes, bpm, meter);
    let advice = advise_scale(&notes, &finger(&notes));
    let tempo_line = if tempo.user_locked || tempo.conf >= 0.9 {
        format!(
            "{:.0} BPM  {}/{}",
            tempo.bpm, tempo.beats_per_bar, tempo.beat_unit
        )
    } else {
        format!("free-time  conf {:.2}", tempo.conf)
    };
    let leftover = if advice.leftover.is_empty() {
        "none".to_string()
    } else {
        advice.leftover.join(", ")
    };
    let scale_line = format!(
        "{}  span {}  leftover {}",
        advice.name, advice.hand_span, leftover
    );
    let audio_name = sibling_wav_name(out);
    let audio_path = out.with_file_name(&audio_name);
    if wav != audio_path.as_path() {
        fs::copy(wav, &audio_path).unwrap_or_else(|e| fail(&e.to_string()));
    }
    let html = render_stage_page(&tab, &finger(&notes), &tempo_line, &scale_line, &audio_name);
    fs::write(out, html).unwrap_or_else(|e| fail(&e.to_string()));
    println!("{tab}");
    println!("{tempo_line}");
    println!("{scale_line}");
    println!("wrote: {}", out.display());
}

fn separate_cmd(wav: &Path, out_dir: &Path) {
    let samples = load_through_ring(wav);
    let stems = separate(&samples);
    let stats = bleed(&samples, &stems);
    fs::create_dir_all(out_dir).unwrap_or_else(|e| fail(&e.to_string()));
    write_wav_mono_i16(
        &out_dir.join("guitar.wav"),
        &stems.guitar,
        sp_uno_proto::SAMPLE_RATE,
    )
    .unwrap_or_else(|e| fail(&e.to_string()));
    write_wav_mono_i16(
        &out_dir.join("bass.wav"),
        &stems.bass,
        sp_uno_proto::SAMPLE_RATE,
    )
    .unwrap_or_else(|e| fail(&e.to_string()));
    write_wav_mono_i16(
        &out_dir.join("perc.wav"),
        &stems.perc,
        sp_uno_proto::SAMPLE_RATE,
    )
    .unwrap_or_else(|e| fail(&e.to_string()));
    println!("guitar_share: {:.3}", stats.guitar_share);
    println!("perc_in_guitar: {:.3}", stats.perc_in_guitar);
}

fn tab_live_cmd(wav: &Path) {
    let samples = load_through_ring(wav);
    let t0 = Instant::now();
    let stems = separate(&samples);
    let mut ring = SpscRing::with_capacity(16384);
    let mut hop = [0.0f32; HOP];
    let mut engine =
        Transcriber::prepare_for(PitchMethod::Pyin, Instrument::Guitar, stems.guitar.len());
    let mut printed = 0usize;
    let mut offset = 0usize;
    while offset < stems.guitar.len() {
        let end = (offset + HOP).min(stems.guitar.len());
        let chunk = &stems.guitar[offset..end];
        let mut written = 0usize;
        while written < chunk.len() {
            written += ring.push_slice(&chunk[written..]);
            let n = ring.pop_slice(&mut hop);
            if n > 0 && engine.process_hop(&hop[..n]) {
                printed = print_new_notes(engine.notes(), printed);
            }
        }
        offset = end;
    }
    while ring.available() > 0 {
        let n = ring.pop_slice(&mut hop);
        if n > 0 && engine.process_hop(&hop[..n]) {
            printed = print_new_notes(engine.notes(), printed);
        }
    }
    let notes = engine.finish();
    let _ = print_new_notes(&notes, printed);
    let elapsed = t0.elapsed().as_secs_f32();
    let rendered = render_tab(&finger(&notes));
    println!("{rendered}");
    println!("notes: {}", notes.len());
    println!("latency_s: {:.3}", elapsed);
    let file_notes = transcribe_hops(&stems.guitar, PitchMethod::Pyin, Instrument::Guitar);
    let same = notes.len() == file_notes.len()
        && notes
            .iter()
            .zip(file_notes.iter())
            .all(|(a, b)| a.midi == b.midi && (a.t_on_s - b.t_on_s).abs() < 1e-4);
    println!("match_file_path: {same}");
}

fn print_new_notes(notes: &[sp_uno_proto::NoteEvent], printed: usize) -> usize {
    for note in notes.iter().skip(printed) {
        println!(
            "live: t={:.3} midi={} conf={:.3}",
            note.t_on_s, note.midi, note.conf
        );
    }
    notes.len()
}

fn score_cmd(wav: &Path, labels_path: &Path) {
    let samples = load_through_ring(wav);
    let csv = fs::read_to_string(labels_path).unwrap_or_else(|e| fail(&e.to_string()));
    let labels = parse_labels(&csv).unwrap_or_else(|e| fail(&e));
    let t0 = Instant::now();
    let notes = transcribe_hops(&samples, PitchMethod::Pyin, Instrument::Guitar);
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
    eprintln!("  sp-uno stage <clip.wav> <out.html> [--bpm N] [--meter 4/4]");
    eprintln!("  sp-uno separate <clip.wav> <out_dir>");
    eprintln!("  sp-uno tab-live <clip.wav>");
    eprintln!("  sp-uno score <clip.wav> <clip.labels.csv>");
    eprintln!("  sp-uno write-u1-fixtures <dir>");
    eprintln!("  sp-uno stage-live [port]");
    eprintln!("  sp-uno stage-web <clip.wav> [--bpm N] [--meter 4/4] [--port 8770] [--no-serve]");
    process::exit(2);
}

fn sibling_wav_name(out: &Path) -> String {
    let stem = out
        .file_stem()
        .and_then(|s| s.to_str())
        .filter(|s| !s.is_empty())
        .unwrap_or("stage");
    format!("{stem}.wav")
}

fn fail(msg: &str) -> ! {
    eprintln!("{msg}");
    process::exit(1);
}

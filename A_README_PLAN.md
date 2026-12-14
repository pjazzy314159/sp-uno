# A — Second Ear: Automatic TAB for Musicians

> Technical summary of v0.1 dated 8 December 2026. This is a plan, not an implementation report.

## 1. Goals and scope

Record the musical phrase just played, convert audio into note events and then into string/fret TAB within 30–120 seconds. Musicians can continue playing during processing. V1 prioritizes electric guitar or bass, clean DI input, a single instrument and a laptop; hard real-time processing, full-band polyphony, dedicated hardware and grooveboxes are out of scope.

- Continuous recording, take segmentation, markers, waveform, playback, looping, slow-down, note editing and MIDI/MusicXML/Guitar Pro export.
- Proposed differentiators: fingering solver, hex pickup data and rehearsal/stage experience.
- Intended users: experienced musicians, cover bands and teachers.

## 2. Architecture

```mermaid
flowchart TD
  A[Pre-pedal DI] --> B[USB audio interface]
  B --> C[Capture: callback / ring buffer / writer]
  C --> D[Immutable FLAC segments]
  D --> E[SQLite job queue]
  E --> F[Worker: Pass 1]
  F --> G[Worker: Pass 2]
  F --> H[UI: Draft TAB]
  G --> I[Beat grid / quantize / fingering solver]
  I --> J[UI: Final TAB / edit / export]
  D --> J
```

Capture, worker and UI run in separate processes. No malloc, locks or I/O in the callback; a separate writer flushes data. Use a 10–30s ring buffer and report overflow. Workers read only closed segments, use at most N-1 cores, run at low priority and retry twice. Queue >6: prioritize pass 1; GPU busy: fall back; disk <2GB: warn and block new takes. Never sacrifice capture to rescue transcription.

Segments: 10–30s, 1.5s overlap, deduplicate by pitch/onset ±40ms; silence gate searches ±2s for a cut point; markers take priority. States: RECORDING → CLOSED → P1_QUEUED → P1_DONE → P2_QUEUED → P2_DONE; FAILED supports retries.

| Pass | Processing | Target for 60s audio |
|---|---|---|
| 1 | pYIN or Basic Pitch ONNX, note events, draft TAB | 5–15s |
| 2 | CREPE, onset refinement, velocity, beat grid, quantization, DP solver | 30–120s |
| 3 (post-v1) | Stem separation for mixed audio | Undecided |

## 3. Hardware and models

Pre-pedal DI; USB interface at the proposed 48kHz/24bit configuration. Original cost estimates: interface €60–120, DI €25–40, cable €10, total €95–170 (unverified). Existing laptop; optional GPU. After v1: mini PC/Pi 5; six-channel hex pickup for ground truth and polyphonic support.

| Model | Role | License stated in source |
|---|---|---|
| pYIN/librosa | Lightweight monophonic pitch | BSD-3 |
| Basic Pitch | Note events/polyphony | Apache-2.0 |
| CREPE | Monophonic pitch refinement | MIT |
| Onsets & Frames / MT3 | Keys / multiple instruments (future) | Apache-2.0 |
| Demucs / BS-RoFormer | Stems | MIT / verification required |

Audit code, weights and data licenses separately; maintain LICENSES.txt before commercialization.

## 4. Fingering solver

Input: note events (pitch, onset, duration, velocity). Output: string/fret, confidence and optional finger. A candidate is valid when pitch = open_pitch + fret; fret 0–24; chord notes cannot share a string; maximum span 4–5 frets. Tuning/capo are mandatory parameters.

DP/Viterbi minimizes hand movement, high frets, string jumps, open-string costs, barre and unplayable positions. State must include hand position, not just fret; chords are processed in onset groups. Mark fallback as `?` when no path exists. Solver is independent of audio/model/UI; test at least 50 phrases. Monophonic formula: `cost(t,s) = min(cost(t-1,s_prev) + transition(s_prev,s))`.

Dataset: record six separate channels plus mix, verify pitch/string/fret; 10–20h initially, 50–100h long term. Record scales, licks, chords, improvisation and noise. Use for evaluation, solver refinement and research.

## 5. Data contract and UX

Each take retains `audio.flac`, `audio_22k.wav` (cache), `notes_pass1.json`, `notes_final.json`, `tab.musicxml`, `tab.gp` (if supported), `meta.json`. Sessions contain `session.json`; SQLite stores jobs/takes/edits. Original audio is immutable; retain manual edit diffs and model versions.

Note schema: take_id, instrument, tuning (MIDI low→high), capo, tempo_bpm, beat_grid_source, time_signature, offset_ms; notes contain onset, dur, pitch, velocity, confidence, string (1 = highest string), fret, finger, flags; unresolved entries contain onset/reason. Metadata: sample rate, bit depth, channels, gain, peak, clipping, marks, model versions, edits.

UI: recording status + take list, waveform/markers, alphaTab TAB, clear draft/final distinction, dim and underline confidence <0.6, `?` when uncertain. Loop/slow-down/highlight, edit by dragging between strings, export MIDI/MusicXML/GP/PNG/PDF and practice kit ZIP.

## 6. Acceptance criteria

| Metric | V1 gate |
|---|---:|
| Note F1 (pitch, onset ±50ms) | ≥0.85 |
| Onset F1 | ≥0.90 |
| String / fret accuracy (hex GT) | ≥0.85 each |
| Readability (5 musicians) | ≥3.8/5 |
| Pass 1 / Pass 2 for 60s | ≤15s / ≤120s |
| Capture drop | 0 |
| User edit rate | ≤8/100 notes |
| CPU | 1 core available for UI |

Week 2 gate: F1 ≥0.75; week 6: ≥0.85; week 9: fix solver if readability is below 3.5. Capture drop >0: stop other work and fix capture.

## 7. Repository and configuration

```text
tai-thu-hai/
  README.md  LICENSES.txt  pyproject.toml
  config/default.yaml
  src/
    capture/    # device, ring, writer, segmenter
    queue/      # db, worker_pool
    transcribe/ # pass1, pass2, beatgrid, quantize
    tab/        # tuning, solver, render
    export/     # midi, musicxml, gp, png
    ui/         # main, tabview
  scripts/      # fetch_models, make_dataset, eval
  tests/        # solver, segmenter, quantize
  models/       # gitignore weights
  data/         # gitignore recordings
```

Original config: 48kHz/24bit mono, gain 6dB, segment 30s, overlap 1.5s, silence -45dB; standard guitar/capo 0/fret 24; worker N-1 cores/nice 10/2 jobs/retry 2; Basic Pitch ONNX + CREPE full, auto CPU/GPU; confidence 0.6, quantization 1/16, span 5; FLAC, min disk 2GB, UI poll 500ms. Proposed desktop stack: Tauri/Rust capture + Python worker; undecided.

Planned commands (no repository available to run them yet): `uv venv`, `uv pip install -e .`, `bash scripts/fetch_models.sh`, `python -m src.capture.device --list`, `python -m src.ui.main --config config/default.yaml`, `python scripts/eval.py --gt dataset/hex/gt.jsonl --pred out/`, `pytest tests/test_solver.py -q`.

## 8. 12-week plan

| Week | Deliverable |
|---|---|
| 1 | Select instrument, record 10–20h dataset, ground truth |
| 2 | pYIN/Basic Pitch baseline, error classification, 0.75 gate |
| 3 | Capture/segmenter, 30-minute recording test with no drops |
| 4 | SQLite queue, worker isolation, retries |
| 5 | Pass 1 + draft TAB ≤15s |
| 6 | Pass 2 + F1 0.85 gate |
| 7 | Beat grid, click/tap/estimate, quantization |
| 8 | DP solver, 50 test cases, string/fret metrics |
| 9 | Refine readability |
| 10 | Loop, slow-down, highlight, edit, export |
| 11 | Windows/macOS installer, onboarding |
| 12 | Trial with 5 musicians, measure behavior, decide whether to sell/publish/stop |

12 weeks full-time; source A estimates 16–18 weeks alongside other work.

## 9. Business and research

Free: 3 takes/day; Pro €7–9/month or €69/year; Studio €149; DIY kit €29 (proposed). Demo videos, guitar/bass communities, teachers. Publish methods and dataset in HardwareX/Journal of Open Hardware, ISMIR/AES or arXiv; these are not completed achievements.

## 10. Decisions and verification required before coding

- Select electric guitar DI or bass; buy/borrow a hex pickup or build one; desktop stack; session mode; UI language.
- Monophonic v1 does not imply support for guitar chords/polyphony; CREPE is monophonic. Define scope separately and benchmark.
- A hex pickup does not automatically guarantee correct labels: check crosstalk, pitch, bends and fret mapping. A mono mix cannot uniquely identify string/fret; distinguish actual played positions from playable TAB.
- Source A has a conflict between the W_open penalty sign and the stated preference for open strings; pseudocode lacks DP initialization and hand state. The JSON example pitch 45/string 5/fret 3 does not match standard tuning. Fix before using as tests.
- Solver speed, FLAC 700KB/min, latency, licenses, market and costs are unverified estimates. Raw 48kHz/24bit mono PCM is approximately 8.64MB/min before compression.
- Pass 1 produces TAB in week 5 but the full solver arrives in week 8: define a preliminary solver. Do not overwrite user edits when pass 2 completes.
- A and ABC schedules differ regarding the dataset and B; see [overall strategy](ABC_MUSIC_CORE_STRATEGY.md).

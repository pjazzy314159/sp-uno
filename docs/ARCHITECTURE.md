# Architecture

**Date:** 2026-12-23
**Engine:** native Rust workspace
**Sample rate:** 48 kHz
**Dtype:** f32
**Hop:** 480 samples (10 ms at 48 kHz)
**FFT:** 2048-point real FFT

## Runtime

```mermaid
flowchart TB
  src[WavSourceOrLaterAlsa] --> ring[SpscRing]
  ring --> worker[WorkerChain]
  worker --> notes[NoteEvents]
  notes --> finger[ViterbiFingering]
  finger --> tab[AsciiTab]
  notes --> score[F1_R_RSS]
```

File path: one process. The MVP loads the WAV, copies hops through the ring, then `Transcriber::process_hop()` consumes those hops. Live capture is later. The same source builds on Windows and as an aarch64 Linux binary for the UNO Q.

Live path, only at U4: a capture thread copies ALSA periods into the ring and never runs onset or pitch.

Worker `prepare()` allocates FFT plans, windows, and YIN buffers. `process_hop()` does not allocate.

## Fixed chain

1. Decode to mono f32. Resample to 48 kHz only if needed.
2. High-pass near 40 Hz.
3. SuperFlux onset.
4. Settle delay, then pYIN. YIN is the fallback.
5. Note event: start, duration, MIDI, confidence.
6. Viterbi fingering for guitar or bass. Piano skips fingering.
7. Guitar tab, bass tab, or piano note names.

## Crates

| Crate | Role |
|---|---|
| `sp-uno-proto` | `NoteEvent`, `TabPos`, tuning, signal constants |
| `sp-uno-audio` | WAV source, SPSC ring, synthetic fixtures |
| `sp-uno-dsp` | High-pass, SuperFlux, pYIN/YIN, note tracker |
| `sp-uno-solver` | Viterbi fingering |
| `sp-uno-score` | F1, R |
| `sp-uno-cli` | `sp-uno transcribe`, `sp-uno score`, `sp-uno display`, and `sp-uno stage` |

## Out of the MVP binary

`ort`, Basic Pitch, sqlite, DRM UI, stem separation, FretNet, hex capture, Python transcription.

## Memory

Hop buffers are fixed. A 10 s mono f32 segment is 48000 * 10 * 4 = 1.92 MB if held whole. The streaming path keeps hop windows, not the whole clip, except for short unit-test buffers.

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
  ring --> fx[FxConditioner]
  fx --> sep[DspSeparator]
  sep --> worker[Tracker]
  worker --> notes[NoteEvents]
  notes --> finger[ViterbiFingering]
  finger --> tab[AsciiTab]
  notes --> score[F1_R_RSS]
```

File path: one process. Clean DI can go straight to the tracker. Mix files go through `sp-uno-fx` and `sp-uno-separate` first.

Hop-order path: the same chain runs as hops arrive. Live capture is later.

## Fixed chain

1. Decode to mono f32. Resample to 48 kHz only if needed. PCM 24-bit is supported.
2. Optional FX conditioner and DSP separation.
3. High-pass near 40 Hz inside the tracker.
4. SuperFlux onset.
5. Settle delay, then pYIN. YIN is the fallback.
6. Note event: start, duration, MIDI, confidence.
7. Viterbi fingering for guitar or bass. Piano skips fingering.
8. Guitar tab, bass tab, or piano note names.

## Crates

| Crate | Role |
|---|---|
| `sp-uno-proto` | `NoteEvent`, `TabPos`, tuning, signal constants |
| `sp-uno-audio` | WAV source, SPSC ring, synthetic fixtures |
| `sp-uno-fx` | Band limit, HPSS harmonic mask, spectral gate |
| `sp-uno-separate` | Guitar, bass, and percussive stems |
| `sp-uno-dsp` | High-pass, SuperFlux, pYIN/YIN, note tracker |
| `sp-uno-solver` | Viterbi fingering |
| `sp-uno-score` | F1, R |
| `sp-uno-cli` | `transcribe`, `score`, `display`, `stage`, `stage-web`, `separate`, `tab-live` |

## Host UI

`sp-uno stage` still writes one HTML file. `sp-uno stage-web` writes a versioned session and serves the React shell on `127.0.0.1`. `web/` holds the React, Vite, Tailwind, Lucide, and shadcn/ui shell. Visual rules for that shell are in `style.md`. Engine playback follows WAV `currentTime`.

## Out of the product binary

Neural stem weights, Basic Pitch, sqlite, stem models with unclear licenses, hex capture, Python transcription.

## Memory

Hop buffers are fixed. HPSS for a file may hold one spectrogram of that file. The tracker still consumes hops.

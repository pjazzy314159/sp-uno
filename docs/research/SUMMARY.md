# Research summary

**Date:** 2026-12-22
**Also see:** notes 21-25 and `PRODUCT_DIRECTION.md`
**Status:** Literature and architecture survey. No board measurement in this file.

## Decision

The MVP is a native Rust workspace, not a Python plus librosa script. The hot path is one release binary, `sp-uno`. Python, aubio, FFTW, Basic Pitch, FretNet, and stem separation stay off that path.

## Algorithm

| Stage | Choice | Why |
|---|---|---|
| Condition | High-pass near 40 Hz | Drop rumble, keep low E |
| Onset | SuperFlux | Vibrato false onsets; guitar attacks |
| Pitch | pYIN, YIN fallback | Stronger track than plain YIN; fallback if R misses |
| Notes | Onset, settle, pitch, offset | Melodyne-style split; pitch after attack |
| Finger | Viterbi, fret-7 penalty | Sayegh path; Robotaba cost idea |
| Output | ASCII tab | Readable on SSH |

## System

- Fixed chain, not a plugin graph.
- File path uses the same hop engine as later live capture.
- Live capture, when it exists, only copies samples into an SPSC ring.
- `realfft` / `rustfft` for the spectrum.
- Measure F1, R, peak RSS, and binary size. A number that was not measured is not a result.

## Data

- Synthetic plucks for unit tests.
- GuitarSet and IDMT stay local and gitignored.
- U1 cannot close on synthetic audio alone.

## What this changes in the plans

- PLAN_UNO moves to v0.2 and names SuperFlux, pYIN, Viterbi, the scoring protocol, and host-then-board measurement.
- PLAN_A_01 moves to v3.6. The product board and Rust product core stay. The current algorithm experiment is the UNO Q / host Rust slice. Product gates stay unpassed until measured on the product board.

## Limits

- Clean single-note DI is the MVP. Vibrato, bend, chords, and distortion are later.
- Songsterr and YouTube are not crawled.
- UNO Q numbers do not stand in for Orange Pi gates.

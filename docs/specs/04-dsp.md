# Spec: conditioner, SuperFlux, pitch, notes

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 04 / 05
**Updated:** 2026-12-22

## 1. Goal

Turn 48 kHz mono hops into note events: start, duration, MIDI, confidence.

## 2. Chain

High-pass 40 Hz -> SuperFlux onset -> 30 ms settle -> pYIN on a 2048-sample window -> offset at next onset or energy drop.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| FFT | 2048 |
| High-pass | 40 Hz, one-pole |
| SuperFlux lag | 2 frames |
| SuperFlux max filter | 3 bins |
| Pitch window | 2048 samples |
| Guitar range | 82 Hz to 1319 Hz |
| YIN threshold | 0.15 fallback |
| Confidence mark | confidence < 0.5, shown as `?` on the tab |

pYIN votes four YIN thresholds (0.10, 0.15, 0.20, 0.25) on the settle window and keeps the MIDI with the highest confidence sum. If pYIN is disabled, YIN runs alone. A full HMM pitch track is later work.

Pitch is read after the settle delay, not on the first attack cycles.

## 4. Edge cases

- Silence: no notes.
- Unvoiced window: skip or mark low confidence.
- Note shorter than 40 ms: drop.

## 5. Tests

- Synthetic E2, A2, E4 plucks recover MIDI within 1 semitone.
- Silence yields no notes.
- Two spaced plucks yield two onsets.
- A single decaying pluck should not retrigger inside 180 ms.

## 6. Checklist

- [x] Spec written before code.

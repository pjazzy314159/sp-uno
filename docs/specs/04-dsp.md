# Spec: conditioner, SuperFlux, pitch, notes

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 04 / 05
**Updated:** 2026-12-22

## 1. Goal

Turn 48 kHz mono hops into note events: start, duration, MIDI, confidence.

## 2. Chain

High-pass 40 Hz -> SuperFlux onset -> 30 ms settle -> pYIN on a 4096-sample window -> offset at next onset or energy drop.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| FFT | 2048 |
| High-pass | 40 Hz, one-pole |
| SuperFlux lag | 2 frames |
| SuperFlux max filter | 3 bins |
| Pitch window | 4096 samples |
| Guitar range | 82 Hz to 1319 Hz |
| YIN threshold | 0.15 fallback |
| Confidence mark | confidence < 0.5, shown as `?` on the tab |

pYIN votes four YIN thresholds (0.10, 0.15, 0.20, 0.25) on each of three settle-window frames, then a short Viterbi pass prefers a repeated MIDI over a jump. If pYIN is disabled, YIN runs alone. The worker exposes `prepare()`, `process_hop()`, and `finish()`.

Pitch is read after the settle delay, not on the first attack cycles.

## 4. Edge cases

- Silence: no notes.
- Unvoiced window: skip or mark low confidence.
- Note shorter than 40 ms: drop.

## 5. Tests

- Synthetic E2, A2, E4 plucks recover MIDI within 1 semitone.
- Silence yields no notes.
- Two spaced plucks yield two onsets.
- A single decaying pluck should not retrigger inside 120 ms.
- Onset threshold is `mean + 1.3 * std + 0.05` of the SuperFlux curve.

## 6. Checklist

- [x] Spec written before code.

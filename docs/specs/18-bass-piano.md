# Spec: monophonic bass and piano

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 18
**Updated:** 2026-12-22

## 1. Goal

Reuse the mono onset and pitch engine for bass tab and piano note names.

## 2. Profiles

| Instrument | Range | Output |
|---|---|---|
| Guitar | 82 Hz to 1319 Hz | six-line tab |
| Bass | 41 Hz to 392 Hz | four-line tab, standard EADG |
| Piano | 27.5 Hz to 4186 Hz | timed note names |

Bass tuning MIDI: 28, 33, 38, 43. Max fret 20.
Piano has no string or fret.

Pitch window is 4096 samples so bass E1 has more than two periods at 48 kHz.

## 3. CLI

```text
sp-uno transcribe clip.wav guitar
sp-uno transcribe clip.wav bass
sp-uno transcribe clip.wav piano
```

Default instrument remains guitar.

## 4. Tests

- Bass E1 pluck maps to string 0 fret 0.
- Piano A4 pluck prints A4.
- Guitar path stays the default.

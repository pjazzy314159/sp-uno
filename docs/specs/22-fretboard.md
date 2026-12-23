# Spec: chromatic fretboard map

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 22
**Updated:** 2026-12-23

## Priority requirements

- Full chromatic notes, octave, Hz, and every matching string and fret.
- String choice stays inferred.

## 1. Goal

Map every guitar MIDI note in range to Hz and every playable position.

## 2. Parameters

| Parameter | Value |
|---|---|
| Tuning | E2 A2 D3 G3 B3 E4 |
| A4 | 440 Hz |
| Frets | 0 to 19 |
| Spelling | sharps |

## 3. Tests

- E2 is 82.41 Hz, string 6 fret 0.
- A4 is 440 Hz and has more than one guitar position.

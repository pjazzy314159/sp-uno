# Spec: Viterbi fingering and ASCII tab

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 06 / 07
**Updated:** 2026-12-22

## 1. Goal

Map each MIDI note to a playable string and fret, then print six-line ASCII tab.

## 2. Flow

Note events -> candidate positions in standard tuning -> Viterbi path -> ASCII tab.

## 3. Parameters

| Parameter | Value |
|---|---|
| Tuning | E2 A2 D3 G3 B3 E4, MIDI 40 45 50 55 59 64 |
| Frets | 0 to 19 |
| Cost | abs(fret jump) + 1 if fret > 7 + 0.25 if string jump + 0.05 * fret |
| Capo | none |

String index in the solver is 0 = low E, 5 = high E. Tab print order is high E at the top.

Unplaceable notes print `?`. The header states standard tuning and that string choice is inferred.

## 4. Edge cases

- MIDI outside the neck: `?`
- Empty note list: empty tab with header.

## 5. Tests

- Open low E maps to string 0 fret 0.
- A path of nearby frets stays in first position when possible.
- Tab has six lines.

## 6. Checklist

- [x] Spec written before code.

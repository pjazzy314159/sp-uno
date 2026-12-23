# Spec: scale and finger-position advice

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 24
**Updated:** 2026-12-23

## Priority requirements

- Recommend a scale and finger position from the notes just played.
- If fewer than three pitch classes are present, mark the scale incomplete.

## 1. Goal

Report matching scales, leftover notes, current hand span, and alternate positions.

## 2. Scales

Major, natural minor, major pentatonic, minor pentatonic, blues, Dorian, Mixolydian.

## 3. Tests

- C E G matches C major or C major pentatonic.
- Two pitch classes return incomplete.

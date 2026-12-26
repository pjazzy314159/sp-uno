# Task 43-05 — Tempo and pitch tests

**Status:** done
**Commit:** `9e454dd`
**Depends on:** 43-04
**Spec:** `docs/specs/43-pitch-preserving-practice-tempo.md`

## Scope

Unit-test the rate model. Measure 440 Hz pitch at 0.75x, 1.00x, and 1.25x. Run the clip2 fixture.

## Acceptance

- Pitch stays near 440 Hz.
- Fixture playback slows and speeds without seeking to zero.

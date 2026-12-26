# Task 42-02 — Configuration-aware solver

**Status:** done
**Commit:** `7a56f87`
**Depends on:** 42-01
**Spec:** `docs/specs/42-tuning-capo-fingering.md`

## Scope

Add `finger_guitar_with_setup`. Keep `finger()` as Standard / capo 0. Reuse the existing Viterbi and scale-aware path.

## Acceptance

- Required MIDI/setup table passes.
- Standard / capo 0 matches current `finger()`.

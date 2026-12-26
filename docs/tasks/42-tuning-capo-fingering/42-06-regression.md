# Task 42-06 — Regression and fixture E2E

**Status:** done
**Commit:** `77b4bb2`
**Depends on:** 42-05
**Spec:** `docs/specs/42-tuning-capo-fingering.md`

## Scope

Run Rust and React suites. Drive `stage-web` with `clip2_phrase.wav`. Measure fingering-only latency.

## Acceptance

- Drop D, capo, and revert to Standard agree across tab, readout, neck, and save line.
- MIDI and timestamps stay identical.

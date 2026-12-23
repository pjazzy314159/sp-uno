# PLAN_STAGE_PRACTICE_UI

**Date:** 2026-12-24
**Status:** Epic 39. Design prototype first. Production UI waits for visual approval.
**Language:** English

This plan upgrades `PLAN_UI_ROADMAP.md`. It does not change the Rust engine or the generated `sp-uno stage` HTML.

## Goal

Build a React Stage Practice UI that a guitarist can read while playing: tab, playhead, neck, scale, and transport. The current HTML page stays the fallback.

## Guardrails

- Do not rewrite crates, DSP, fingering, 48 kHz, hop 480, or f32.
- Do not modify `crates/solver/src/stage.html`.
- Mock data stays labeled as mock until an integration task.
- Stop after the design prototype and wait for visual approval.

## Order

1. `39-01` Discovery, inventory, and reference research.
2. `39-02` Master specification and task specs.
3. `39-03` Inspectable React prototype with mock data.
4. Wait for visual-direction approval.
5. After approval: architecture, layout, tab, fretboard, scale, transport, settings, Developer Mode, responsive/a11y, regression.

## Out of this epic start

- Making React the default `sp-uno stage` output
- Live UNO Q jack capture
- New transcription features

# PLAN_STAGE_PRACTICE_UI

**Date:** 2026-12-24
**Status:** Epic 39. Production React UI implemented. Visual polish in progress. Engine wiring remains later.
**Language:** English

This plan upgrades `PLAN_UI_ROADMAP.md`. It does not change the Rust engine or the generated `sp-uno stage` HTML.

## Goal

Build a React Stage Practice UI that a guitarist can read while playing: tab, playhead, neck, scale, and transport. The current HTML page stays the fallback.

## Guardrails

- Do not rewrite crates, DSP, fingering, 48 kHz, hop 480, or f32.
- Do not modify `crates/solver/src/stage.html`.
- Mock data stays labeled as mock until an integration task.
- Transport follows the tablature in normal document flow. Do not use fixed or sticky positioning.
- Do not claim real engine integration while only mock data is available.

## Approved layout

1. Mock banner
2. Header and setup
3. Current note
4. Scale panel
5. Graphic fretboard
6. Tablature
7. Transport in document flow after the tab
8. Developer Mode behind a toggle

## Order

1. `39-01` Discovery, inventory, and reference research.
2. `39-02` Master specification and task specs.
3. `39-03` Inspectable React prototype with mock data.
4. Visual-direction approval. Done.
5. Architecture, layout, tab, fretboard, scale, transport, settings, Developer Mode, responsive/a11y, regression.
6. Visual polish: staff tab, readable neck, scale states, grouped transport, header labels. Spec: `docs/specs/39-stage-practice-polish.md`.

## Out of this epic

- Making React the default `sp-uno stage` output
- Live UNO Q jack capture
- New transcription features
- Wiring the React page to a transcribed WAV

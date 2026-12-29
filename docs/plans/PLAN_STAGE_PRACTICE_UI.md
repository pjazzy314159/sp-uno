# PLAN_STAGE_PRACTICE_UI

**Date:** 2026-12-29
**Status:** Epic 39 UI remains. Epic 40 connects that UI to the native engine. Epic 41 Phase A restyles React Stage Practice for visual approval. React is still not the default `sp-uno stage` output. Task 44 adds seek hit-target, tab click, and keyboard playback on the React page.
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
7. Epic 41 Phase A: acceptance restyle of the React practice surface. Spec: `docs/specs/41-stage-practice-acceptance.md`. Review landscape 844x390 and 1024x768. Wait for visual approval before any default-output migration. Phase B stays locked.
8. Task 44: React seek and playback. Spec: `docs/specs/44-stage-seek-playback.md`. Transport stays in document flow.

## Out of this epic

- Making React the default `sp-uno stage` output
- Live UNO Q jack capture
- New transcription features
- Wiring the React page to a transcribed WAV

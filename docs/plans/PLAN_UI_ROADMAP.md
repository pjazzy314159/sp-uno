# PLAN_UI_ROADMAP

**Date:** 2026-12-26
**Status:** Epic 40 connected React Stage Practice to the engine. Epic 41 Phase A restyles that page for visual approval. React is not the default `sp-uno stage` output.
**Language:** English

This plan upgrades `PLAN_WEB_UI.md`. It does not replace `PLAN_STAGE_UI.md`. The current `sp-uno stage` HTML remains the product page until a later migration is approved.

## Product shape

The host UI is a musician practice surface:

- transcription result and confidence
- guitar or bass fretboard
- readable tablature
- scale and fingering
- playback, seek, loop, and practice mute
- tempo and meter
- playhead sync
- stage readability

## Approved Stage layout

- Dark practice surface, one blue accent.
- Current note and tablature lead.
- Scale and fretboard sit above the tablature.
- Transport follows the tablature in normal document flow. It is not fixed, sticky, or docked over the tab.
- Developer Mode stays behind a toggle.
- Mock data stays labeled until engine integration.

## Order

1. Keep the design workflow and visual QA green.
2. Ship the approved React stage layout.
3. Port the current stage jobs one section at a time: readout, scale, neck, tab, transport.
4. Keep Developer Mode for notes, Hz, confidence, and ASCII tab.
5. Recheck the four viewports after each section.
6. Polish the practice surface: continuous tab staff, readable scrolling neck, honest scale states, grouped transport.
7. Leave UNO Q live jack capture until the host screen is accepted.
8. Connect React Stage Practice to the native engine with `sp-uno stage-web`. Keep HTML `stage` as the fallback.
9. Epic 41 Phase A: make the React practice surface ready for visual approval. Do not change CLI defaults until that approval.

## Out of this roadmap start

- Rewriting the Rust engine
- Replacing stage HTML before a later migration is approved
- A generic project dashboard, settings hub, or marketing site

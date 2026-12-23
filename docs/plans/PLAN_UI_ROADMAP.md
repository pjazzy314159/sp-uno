# PLAN_UI_ROADMAP

**Date:** 2026-12-23
**Status:** Future host UI path. No product screen is built in the tooling pass.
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

## Order

1. Keep the design workflow and visual QA green.
2. Propose the React stage layout. Do not start that screen until the user approves the plan.
3. Port the current stage jobs one section at a time: readout, scale, neck, tab, transport.
4. Keep Developer Mode for notes, Hz, confidence, and ASCII tab.
5. Recheck the four viewports after each section.
6. Leave UNO Q live jack capture until the host screen is accepted.

## Out of this roadmap start

- Rewriting the Rust engine
- Replacing stage HTML before the React sections exist
- A generic project dashboard, settings hub, or marketing site

# PLAN_STAGE_UI

**Date:** 2026-12-23
**Status:** Plan for the professional host stage screen with a graphic fretboard.
**Language:** English

This plan stands beside `PLAN_UNO.md` and `PLAN_FX_SEPARATE_TAB.md`. It does not change the transcription engine.

## Goal

Give the guitarist a stage page whose main picture is the neck. WAV remains the input. Live guitar jack capture on the UNO Q is later.

## Screen

- Graphic SVG fretboard, six strings, high E at the top, no wood grain
- Selected note lit on the inferred string and fret
- Alternate positions of the same MIDI shown as hollow squares
- Tab staff on the page, with the ASCII tab kept as the measured record
- Tempo, scale, note list, and confidence
- `?` kept for weak notes, with no invented fretboard dot
- A line that string choice is inferred
- Status: `Live input: waiting for Q Uno`

## Order

1. Update this plan and `docs/specs/30-stage-ui.md`.
2. Render the fretboard from `TabNote` data.
3. Rebuild the stage layout around the neck.
4. Serve locally and check the page in the host browser.
5. Keep fmt, clippy, and test green. Update README, USAGE, and TASK_OVERALL.

## Out of this pass

- Guitar jack capture or ALSA on the UNO Q
- Onset, pitch, or separation changes
- Phone layout as a gate
- Returning to the FX task until asked

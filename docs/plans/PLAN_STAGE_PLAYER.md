# PLAN_STAGE_PLAYER

**Date:** 2026-12-23
**Status:** Plan for a Songsterr-style host stage player.
**Language:** English

This plan stands beside `PLAN_STAGE_DEMO.md`. It does not change file-path transcription.

## Goal

Keep the tab still, move a playhead with the recording, and put Play and seek on a bottom bar. Add host Live mode from the browser mic.

## Screen

- Still tab with a time playhead
- Scroll only near the window edge
- Bottom player: Play, seek, loop, speed, tempo, Metro, Live
- Click a tab column to seek
- Neck holds the last placed note across `?`

## Live

- `sp-uno stage-live` on `127.0.0.1:8766`
- Browser mic, hop 480, f32, 48 kHz
- Status: `Live input: browser mic. Q Uno jack not connected.`

## Order

1. Write this plan, spec 32, and task 32.
2. Rebuild the tab and playhead.
3. Add the bottom player.
4. Add Live mode.
5. Check the page in the host browser.
6. Keep fmt, clippy, and test green. Update README, USAGE, and TASK_OVERALL.

## Out of this pass

- Q Uno ALSA capture
- YouTube download
- Multi-track mixer

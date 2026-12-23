# PLAN_STAGE_DEMO

**Date:** 2026-12-23
**Status:** Plan for the compact host stage demo with WAV playback.
**Language:** English

This plan stands beside `PLAN_STAGE_UI.md`. It does not change the transcription engine.

## Goal

Give the guitarist a small stage page that plays a longer WAV and moves the tab and the 19-fret neck with the recording. Notes stay in Developer Mode.

## Screen

- Musician view: Play/Pause, time, tempo `-` `+`, Tune, current note, full fretboard, scrolling tab, scale
- Developer Mode: Notes, Hz, confidence, ASCII tab, raw tempo and scale
- Open-string reference tones for E2 A2 D3 G3 B3 E4
- Tempo buttons change displayed BPM and metronome; WAV rate stays 1
- `?` kept for weak notes, with no invented fretboard mark
- Status: `Live input: waiting for Q Uno`

## Samples

- Primary: `data/datasets/song-samples/cc0-spanish-chords-01.wav`
- Mono reel: local concat of existing single-note guitar WAVs under `data/datasets/`
- Audio stays gitignored

## Order

1. Write this plan, `docs/specs/31-stage-demo.md`, and task 31.
2. Measure note counts on the two demo WAVs.
3. Rebuild the musician layout and Developer Mode.
4. Sync the page to `audio.currentTime`.
5. Check both samples in the host browser.
6. Keep fmt, clippy, and test green. Update README, USAGE, and TASK_OVERALL.

## Out of this pass

- Guitar jack capture or ALSA on the UNO Q
- Live pitch measurement for the tuner
- Onset, pitch, or separation changes
- YouTube download

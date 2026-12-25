# Task 40-06 — Practice controls and session states

**Status:** pending
**Depends on:** 40-05
**Spec:** `docs/specs/40-stage-engine-integration.md`

## Scope

Keep count-in, metronome, practice mute, and Developer Mode on the active clock. Show loading and error states. Distinguish transcription BPM, practice BPM, and speed.

## Files

- `web/src/stage/StagePage.tsx`
- `web/src/stage/components/TransportBar.tsx`
- `web/src/stage/components/DeveloperPanel.tsx`

## Acceptance

- Count-in precedes engine audio.
- Errors do not load mock notes.
- Developer Mode shows engine timestamps, MIDI, Hz, confidence, duration, and session metadata.

## Test plan

React tests and browser check of error and engine banners.

## Done

Practice controls work on the authoritative clock.

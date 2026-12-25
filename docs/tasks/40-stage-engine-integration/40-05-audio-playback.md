# Task 40-05 — WAV playback and sync

**Status:** pending
**Depends on:** 40-04
**Spec:** `docs/specs/40-stage-engine-integration.md`

## Scope

Drive engine sessions from `HTMLAudioElement.currentTime`. Implement play, pause, seek, speed, completion, and loop against the real WAV.

## Files

- `web/src/stage/use-playback.ts`
- `web/src/stage/audio-playback.ts`
- `web/src/stage/playback-clock.ts`

## Acceptance

- Engine playhead follows audio time.
- Seek moves audio and the displayed note.
- Loop A/B and loop bar wrap audio.
- Mock mode keeps the mock clock.

## Test plan

Unit tests for loop wrap, speed, and note index from time.

## Done

Engine playback is audio-driven.

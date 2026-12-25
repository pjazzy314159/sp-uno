# PLAN_STAGE_ENGINE_INTEGRATION

**Date:** 2026-12-25
**Status:** Epic 40. Connect React Stage Practice to the native engine.
**Language:** English

This plan follows Epic 39. It does not replace `sp-uno stage` or `stage-live`.

## Goal

A musician can run one host command on a WAV, open the React Stage Practice page, read real engine notes, and play the original audio. The WAV `currentTime` is the playback clock.

## Architecture

```mermaid
flowchart LR
  wav[WAV] --> engine[Existing Rust pipeline]
  engine --> session[session.json plus audio.wav]
  session --> server[127.0.0.1 stage-web server]
  server --> react[React Stage Practice]
  react --> audio[HTMLAudioElement currentTime]
```

- Command: `sp-uno stage-web <clip.wav> [--bpm N] [--meter 4/4] [--port 8770] [--no-serve]`
- Session directory: `.sp-uno-stage/`
- Server binds `127.0.0.1` only.
- `stage-live` stays the live-mic HTML path. This epic does not extend it.
- React mock mode stays available at `?mock=1`.

## Guardrails

- 48 kHz, hop 480, f32.
- Do not rewrite onset, pYIN/YIN, Viterbi, FX, or separation.
- Do not change `crates/solver/src/stage.html`.
- Do not make React the default `sp-uno stage` output.
- Do not invent meter confidence, observed string numbers, or live capture.
- A missing note is better than a wrong note.

## Order

1. Spec and tasks.
2. Versioned session JSON from existing `TabNote` values.
3. `stage-web` CLI and local asset server.
4. React session loading with explicit mock and engine modes.
5. Real WAV playback, seek, speed, loop, and sync.
6. Practice controls, Developer diagnostics, error states.
7. End-to-end fixture run, visual QA, docs, PR.

## Out of this epic

- Browser microphone capture
- Live hop streaming
- UNO Q jack capture
- Default CLI migration to React

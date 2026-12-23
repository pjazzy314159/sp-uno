# Task 39-09 — Playback transport

**Status:** ready
**Depends on:** 39-06
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Add Play/Pause, count-in, seek, loop, loop bar, speed, BPM, metronome, and display-only meter. Drive a mock clock. Do not claim WAV playback from the engine.

## Files

- `web/src/stage/components/TransportBar.tsx`
- `web/src/stage/playback-clock.ts`
- `web/src/stage/StagePage.tsx`
- `web/visual-qa.config.json`

## Acceptance

- Transport sits after the tablature in normal document flow.
- Transport is not `fixed` or `sticky` and never covers the tab.
- Play starts a one-bar count-in, then Pause. A second click during count-in returns to Play.
- Visual QA waits until Play becomes Pause.
- Seek moves the mock clock, current note, and playhead.
- Loop repeats between A and B. Loop bar repeats the current bar.
- Speed offers 0.75x, 1x, and 1.25x on the mock clock.
- BPM plus and minus stay in 40-240.
- Metronome clicks follow BPM and meter.
- Meter is text only.
- Page states that playback is a mock clock pending engine integration.
- Missing engine audio does not disable tab reading.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-transport
```

Play interaction timeout must cover count-in at the mock BPM.

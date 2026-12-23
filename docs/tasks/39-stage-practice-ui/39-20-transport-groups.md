# Task 39-20 — Transport grouping

**Status:** pending
**Depends on:** 39-15
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Group transport into playback, loop, tempo, and practice controls. Keep the bar after the tab in normal document flow.

## Files

- `web/src/stage/components/TransportBar.tsx`
- `web/src/stage/components/PracticeSettings.tsx`
- `web/src/stage/StagePage.tsx`
- `web/src/stage/components/PracticeLayout.tsx`

## Acceptance

- Four labeled groups: playback and seeking, loop, tempo and speed, metronome and practice.
- Loop A/B uses one range control with two thumbs.
- Practice mute lives with metronome and practice controls.
- Transport is not `fixed` or `sticky` and never covers the tab.
- Mobile groups wrap without shrinking targets below 32px.
- Mock clock labeling stays.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5175/ --name stage-polish-transport
```

Play must still reach Pause after count-in. Inspect mobile wrapping.

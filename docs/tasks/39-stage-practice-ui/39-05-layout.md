# Task 39-05 — Stage layout foundation

**Status:** ready
**Depends on:** 39-04
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Replace the prototype page with a production `StagePage` and `PracticeLayout`. Keep mock labeling. Leave section internals for later tasks if needed, but the reading order must match the approved layout.

## Files

- `web/src/App.tsx`
- `web/src/stage/StagePage.tsx`
- `web/src/stage/components/PracticeLayout.tsx`
- `web/src/stage/components/PracticeHeader.tsx`
- `web/src/stage/components/NowReadout.tsx`

## Layout order

1. Mock banner: data is mock and not connected to the Rust engine.
2. Header: brand, Tune, Mirror, Developer.
3. Current note readout with inferred string/fret.
4. Scale panel slot.
5. Fretboard slot.
6. Tab slot.
7. Transport slot after the tab.
8. Developer slot, hidden until toggled.

## Acceptance

- `App.tsx` renders `StagePage`.
- Page uses `.dark` practice tokens.
- Transport region follows the tab in normal document flow.
- No `fixed` or `sticky` positioning on the transport.
- Transport does not overlay the tab at 1440x900, 1280x800, 768x1024, or 390x844.
- Current note is the visual lead, 24px to 32px.
- Mock banner remains visible.
- Header toggles have accessible names and `aria-pressed` where they are toggles.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-layout
```

Inspect the four baseline screenshots. Confirm transport sits below the tab and does not cover it.

# Task 39-17 — Tablature staff redesign

**Status:** done
**Depends on:** 39-15
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Render real guitar tablature: six continuous string lines, fret numbers on the lines, bar edges from timing data, playhead, weak notes, and wrapping.

## Files

- `web/src/stage/tab-model.ts`
- `web/src/stage/tab-model.test.ts`
- `web/src/stage/components/TabViewer.tsx`
- `web/src/stage/types.ts`
- `web/src/stage/StagePage.tsx`
- `web/src/stage/save-line.ts`

## Acceptance

- Six continuous string lines. Empty positions keep the line.
- Weak notes render `?` on the top displayed string.
- Current column uses the accent. Playhead crosses the staff.
- Bar edges appear when consecutive notes cross a bar computed from BPM and meter.
- Wrap at 8 columns, and at a bar boundary once a line holds 4 notes.
- Every staff line keeps the same eight-column measure. A short line leaves empty string.
- No invented stems, flags, or durations.
- Tab type stays Geist Mono and readable on mobile.
- Page does not overflow. Tab may scroll inside its own region if needed.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5174/ --name stage-polish-tab
```

Inspect the four baseline screenshots. Confirm the staff reads as tablature.

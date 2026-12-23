# Task 39-07 — Guitar fretboard

**Status:** ready
**Depends on:** 39-05
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Draw a graphic six-string fretboard for frets 0-19. Show the current inferred position, alternate positions, nut, inlays, and string labels.

## Files

- `web/src/stage/components/GuitarFretboard.tsx`
- `web/src/stage/guitar.ts`

## Acceptance

- SVG diagram, high E at the top by default.
- Frets 0-19 with nut at 0 and inlays at 3, 5, 7, 9, 12, 15, 17, 19.
- Current note is a filled accent mark. Alternates are outlined marks.
- Weak notes light no fret.
- Mirror flips string order and labels.
- Capo and tuning remap displayed positions without changing stored MIDI.
- Scale frame and next-box hint can be drawn from the scale task.
- Diagram has an accessible name.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-fretboard
```

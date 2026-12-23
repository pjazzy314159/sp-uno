# Task 39-08 — Scale and fingering panel

**Status:** ready
**Depends on:** 39-05
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Show the scale that follows notes already reached by the playhead. Include name, note badges, hand-box text, leftover notes, and next-position hint.

## Files

- `web/src/stage/components/ScalePanel.tsx`
- `web/src/stage/scale.ts`

## Acceptance

- Fewer than three pitch classes shows an incomplete state. Do not invent a scale name.
- Named scale lists pitch-class badges with scale degrees.
- Hand box is frets `boxLo` to `boxLo+4` from the current fretted note.
- Next hint names the upcoming box when a later note leaves the current box.
- Clicking or pressing Enter/Space on the card plays the scale tones through Web Audio. This is local synthesis, not engine audio.
- Scale notes inside the current box can light on the fretboard.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-scale
```

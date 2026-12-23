# Task 39-18 — Fretboard clarity

**Status:** pending
**Depends on:** 39-15
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Improve string, fret, current-note, scale-tone, and alternate-position visibility. Keep a readable diagram on mobile through a minimum width and horizontal scrolling.

## Files

- `web/src/stage/fretboard-geometry.ts`
- `web/src/stage/fretboard-geometry.test.ts`
- `web/src/stage/components/GuitarFretboard.tsx`

## Acceptance

- Strings, frets, nut, and inlays stay visible.
- Current note is a filled accent mark with the fret number.
- Scale tones are filled dots. Alternates are outlined squares.
- Fret labels 0, 1, 3, 5, 7, 9, 12, 15, 17, 19 stay readable.
- Tuning, capo, and mirror still remap the diagram.
- SVG minimum width is 880 px. The neck scrolls horizontally on small screens.
- The page itself does not overflow.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5174/ --name stage-polish-fretboard
```

Inspect desktop and mobile screenshots. Confirm the mobile neck is not a miniature.

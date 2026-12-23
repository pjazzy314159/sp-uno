# Task 39-21 — Responsive polish and screenshot review

**Status:** done
**Depends on:** 39-16, 39-17, 39-18, 39-19, 39-20
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Treat desktop, laptop, tablet, and mobile as distinct practice layouts. Fix remaining wrap, density, and overlap issues after the section refinements.

## Files

- `web/src/stage/components/*.tsx`
- `web/src/index.css`
- `web/visual-qa.config.json`

## Acceptance

- No page overflow at 1440x900, 1280x800, 768x1024, 390x844.
- Mobile fretboard stays readable and scrolls horizontally.
- Tab type stays readable.
- Transport groups wrap. Transport stays below the tab.
- Instrument settings wrap without colliding with live status.
- Manual screenshot review at all four viewports. Zero automated findings alone is not a pass.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5174/ --name stage-polish-responsive
```

Inspect all four screenshots and record remaining limitations.

## Done

- Desktop 1440x900, laptop 1280x800, tablet 768x1024, and mobile 390x844 keep transport static and below the tab.
- Mobile neck stays 880px wide and scrolls inside the diagram. The page does not overflow.
- Tab type stays 16px. Wrapped lines keep the eight-column measure.
- Manual review also covered the named scale, Tuner, Developer, and a scrolled mobile neck.
- Remaining limits: mock data, mock clock, and no invented rhythm marks.

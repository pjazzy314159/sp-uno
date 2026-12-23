# Task 39-12 — Responsive layout and accessibility

**Status:** ready
**Depends on:** 39-09, 39-10, 39-11
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Polish the four viewports, keyboard path, focus rings, and touch targets. Confirm transport never covers the tab.

## Acceptance

- No horizontal page overflow at 1440x900, 1280x800, 768x1024, 390x844.
- Transport remains below the tab in document flow at every viewport.
- Controls are at least 32px. Primary actions prefer 36px.
- Tab reaches header, settings, scale card, transport, and Developer.
- Focus rings stay visible.
- Play/Pause, toggles, and selects have accessible names.
- `prefers-reduced-motion` does not hide state changes.
- Mock banner remains readable.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-a11y
```

Manual review of the four baseline screenshots: spacing, alignment, hierarchy, element contrast, and transport placement.

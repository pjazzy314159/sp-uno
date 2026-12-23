# Task 39-15 — Visual system and page rhythm

**Status:** pending
**Depends on:** 39-14
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Tighten typography, spacing, surfaces, and section hierarchy. Reduce nested card borders. Keep the dark practice surface and one blue accent.

## Files

- `web/src/index.css`
- `web/src/stage/components/PracticeLayout.tsx`
- `web/src/stage/components/NowReadout.tsx`
- `web/src/stage/StagePage.tsx`
- `style.md`

## Acceptance

- Current note stays the type lead, at most 32px.
- Tab remains the primary reading surface.
- Banner stays labeled as mock data, with quieter chrome.
- Sections separate by spacing and hairlines more than nested cards.
- Focus rings stay visible.
- No decorative gradients or extra hues.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5175/ --name stage-polish-system
```

Inspect the four baseline screenshots.

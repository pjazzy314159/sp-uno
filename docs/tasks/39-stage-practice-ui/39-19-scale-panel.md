# Task 39-19 — Scale panel states

**Status:** pending
**Depends on:** 39-15
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Make the incomplete scale state compact and honest. When a scale is named, highlight the root and keep hand-position guidance short.

## Files

- `web/src/stage/scale.ts`
- `web/src/stage/scale.test.ts`
- `web/src/stage/types.ts`
- `web/src/stage/components/ScalePanel.tsx`
- `web/src/stage/StagePage.tsx`

## Acceptance

- Fewer than 3 pitch classes: pending copy and heard count. No fabricated scale name.
- Named scale: root highlighted, notes listed with degrees.
- Hand box and next box stay one short line.
- Hear scale is an explicit button. Incomplete state does not play a scale.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5174/ --name stage-polish-scale
```

Inspect the four baseline screenshots for both pending and named states if playback can reach them.

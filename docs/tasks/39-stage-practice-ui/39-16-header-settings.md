# Task 39-16 — Header and instrument settings

**Status:** pending
**Depends on:** 39-15
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Separate identity, Tuner, Developer, instrument tuning, capo, practice settings, and live-input status. Open Tuner and Developer next to the controls that toggle them.

## Files

- `web/src/stage/components/PracticeHeader.tsx`
- `web/src/stage/components/PracticeSettings.tsx`
- `web/src/stage/components/TunerPanel.tsx`
- `web/src/stage/components/DeveloperPanel.tsx`
- `web/src/stage/components/PracticeLayout.tsx`
- `web/src/stage/StagePage.tsx`

## Acceptance

- Header toggle reads `Tuner`, with `aria-pressed`.
- Settings select is labeled `Instrument tuning`.
- Tuner panel appears directly under the header when open.
- Developer panel appears directly under the header when open.
- Live-input status is not mixed into the tuning selects.
- Mirror, tuning remap, and capo still work.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5175/ --name stage-polish-header
```

Inspect the four baseline screenshots. Open Tuner and Developer and confirm panel placement.

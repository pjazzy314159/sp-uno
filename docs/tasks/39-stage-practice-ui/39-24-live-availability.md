# Task 39-24 — Live availability

**Status:** pending
**Depends on:** 39-20
**Spec:** `docs/specs/39-stage-practice-review-fixes.md`

## Scope

The React Live control currently changes only local UI state. Replace it with a non-interactive availability note. Do not start microphone capture. Do not simulate a connection.

## Files

- `web/src/stage/components/TransportBar.tsx`
- `web/src/stage/StagePage.tsx`
- `web/src/stage/components/NowReadout.tsx`

## Acceptance

- No Live toggle remains.
- The page states that React hops are not connected and points to the generated HTML `stage-live` path.
- Status text does not claim a live connection.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5174/ --name stage-review-live
```

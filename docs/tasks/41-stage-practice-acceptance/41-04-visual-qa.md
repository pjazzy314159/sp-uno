# Task 41-04 — Visual and responsive QA

**Status:** pending
**Depends on:** 41-03
**Spec:** `docs/specs/41-stage-practice-acceptance.md`

## Scope

Run visual QA and manually inspect the four locked viewports. Fix visual defects found in review.

## Files

- `web/src/stage/` as needed for visual fixes

## Acceptance

- No unexpected page overflow.
- Tab, neck, and transport remain readable and usable.
- Keyboard focus remains visible.
- No browser console errors.

## Test plan

`npm run visual-qa -- --url http://127.0.0.1:5173/?mock=1 --name epic-41-review`

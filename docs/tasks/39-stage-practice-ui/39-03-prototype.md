# Task 39-03 — Design prototype

**Status:** done
**Depends on:** 39-02
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Build a React prototype with labeled mock data. Show workspace, tab, fretboard, scale, transport, responsive layout, and Developer Mode. Do not connect the Rust engine.

## Files

- `web/src/App.tsx`
- `web/src/prototype/*`
- `web/index.html`

## Acceptance

- Page states that data is mock.
- Four viewport screenshots exist locally.
- Play becomes Pause. Developer sets `aria-pressed=true`.
- Visual direction approved on 2026-12-24.

## Testing

`npm run lint`, `npm run build`, visual QA, screenshot review.

## Done

Prototype shipped in PR #3. Production tasks replace `App.tsx` after this approval.

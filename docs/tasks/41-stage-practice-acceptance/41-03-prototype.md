# Task 41-03 — Implement the UI prototype

**Status:** pending
**Depends on:** 41-02
**Spec:** `docs/specs/41-stage-practice-acceptance.md`

## Scope

Implement the approved Phase A layout in the existing React Stage Practice page. Keep mock and engine session behavior.

## Files

- `web/src/stage/`
- `style.md` only if the full-bleed Stage canvas needs a clarifying sentence

## Acceptance

- Current note, neck, tab, and transport lead.
- Setup no longer sits between the current note and the scale.
- Idle, weak, loading, error, and empty states are distinct.
- Existing controls keep working.
- CLI defaults and HTML fallback stay unchanged.

## Test plan

From `web/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

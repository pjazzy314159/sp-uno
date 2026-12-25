# Task 40-04 — React engine session loading

**Status:** pending
**Depends on:** 40-03
**Spec:** `docs/specs/40-stage-engine-integration.md`

## Scope

Load `/api/session` into the existing Stage Practice page. Keep mock mode explicit. Do not fall back to mock data after an engine load failure.

## Files

- `web/src/stage/engine-boundary.ts`
- `web/src/stage/load-session.ts`
- `web/src/stage/StagePage.tsx`
- `web/src/App.tsx`

## Acceptance

- Engine sessions are labeled engine-backed.
- `?mock=1` loads labeled mock data.
- Invalid payloads throw.

## Test plan

`npm test` for validation and source distinction.

## Done

React can render a real session payload.

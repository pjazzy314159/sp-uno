# Task 39-23 — Scale playback pitch

**Status:** done
**Depends on:** 39-19
**Spec:** `docs/specs/39-stage-practice-review-fixes.md`

## Scope

Hear scale must play the named pitches. Pitch-class indexes are C-based. MIDI 48 is C3.

## Files

- `web/src/stage/scale.ts`
- `web/src/stage/scale.test.ts`
- `web/src/stage/components/ScalePanel.tsx`
- `web/src/stage/constants.ts`

## Acceptance

- C major playback starts at C3.
- E minor pentatonic playback starts at E3 and plays E, G, A, B, D.
- A pure helper returns the MIDI list. Unit tests cover both examples.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
```

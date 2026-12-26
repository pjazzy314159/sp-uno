# Task 43-02 — Tempo model

**Status:** done
**Commit:** `adce9d1`
**Depends on:** 43-01
**Spec:** `docs/specs/43-pitch-preserving-practice-tempo.md`

## Scope

Define source BPM reliability, practice BPM, speed multiplier, and the 0.50-1.50 rate range.

## Acceptance

- Fallback 120 is not treated as a known source tempo.
- Out-of-range rates are rejected, not silently clamped.

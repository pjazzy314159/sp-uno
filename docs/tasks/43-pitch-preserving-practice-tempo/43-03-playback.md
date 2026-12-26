# Task 43-03 — Pitch-preserving playback

**Status:** done
**Commit:** `adce9d1`
**Depends on:** 43-02
**Spec:** `docs/specs/43-pitch-preserving-practice-tempo.md`

## Scope

Apply `preservesPitch` and the effective playback rate on the existing audio element.

## Acceptance

- BPM changes during playback do not reset `currentTime`.
- Unsupported pitch preservation is reported honestly.

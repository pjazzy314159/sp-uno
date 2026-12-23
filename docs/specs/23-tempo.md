# Spec: tempo, meter, bar, beat

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 23
**Updated:** 2026-12-23

## Priority requirements

- User-typed BPM wins.
- Free improvisation stays free-time unless tempo is typed or confidence is high.

## 1. Goal

Estimate or accept tempo, then mark beat, bar, and meter.

## 2. CLI

```text
sp-uno transcribe clip.wav --bpm 96 --meter 4/4
```

## 3. Tests

- Evenly spaced onsets at 0.5 s estimate 120 BPM.
- Typed BPM overrides the estimate.

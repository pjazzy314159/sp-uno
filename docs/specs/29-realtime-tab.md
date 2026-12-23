# Spec: hop-order tab

**Status:** Approved
**Related:** `docs/plans/PLAN_FX_SEPARATE_TAB.md`, task 29
**Updated:** 2026-12-23

## Priority requirements

- Accuracy first. Latency is recorded, not optimized.
- Same notes as the file path on the same WAV.

## 1. Goal

Print tab as hops are processed from the guitar stem.

## 2. CLI

```text
sp-uno tab-live clip.wav
sp-uno separate clip.wav out_dir
```

## 3. Tests

- Hop-order notes match file-path notes on a synthetic pluck.

## 4. Checklist

- [x] Spec written before code.
- [x] Latency is recorded and is not a fail gate.

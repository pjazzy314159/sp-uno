# Spec: DSP stem separation

**Status:** Approved
**Related:** `docs/plans/PLAN_FX_SEPARATE_TAB.md`, task 28
**Updated:** 2026-12-23

## Priority requirements

- Separate before guitar transcription on a mix.
- No neural weights in this pass.

## 1. Goal

Split a conditioned mix into guitar, bass, and percussive stems.

## 2. Rules

- Guitar stem: harmonic energy from 70 Hz to 5000 Hz.
- Bass stem: harmonic energy from 40 Hz to 250 Hz when that band dominates the low end.
- Percussive stem: HPSS percussive part.
- Tracker reads the guitar stem only.

## 3. Measures

- Guitar-stem energy divided by mix energy.
- Correlation between the guitar stem and the percussive stem.

## 4. Tests

- A harmonic tone lands mostly in the guitar stem.
- A click train lands mostly in the percussive stem.

## 5. Checklist

- [x] Spec written before code.
- [x] No neural weights in the binary.

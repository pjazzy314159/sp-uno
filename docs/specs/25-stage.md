# Spec: professional stage interface

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 25
**Updated:** 2026-12-23

## Priority requirements

- Show rolling tab, full note names, fret positions, tempo, scale advice, and confidence.
- Verify the page in the browser.

## 1. Goal

Give the host a stage screen for improvising review.

## 2. CLI

```text
sp-uno stage clip.wav out.html --bpm 96
```

## 3. Tests

- Stage HTML contains the tab, a tempo field, and a scale panel.

# Spec: on-screen tab display

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 20
**Updated:** 2026-12-23

## 1. Goal

Show the same ASCII tab on this PC screen when the UNO Q has no monitor.

## 2. Flow

WAV -> existing transcription -> HTML page with the tab text -> browser on the host screen.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Output | one HTML file, monospace tab |

## 4. CLI

```text
sp-uno display clip.wav out.html [guitar|bass|piano]
```

The page states tuning or instrument, and states that string choice is inferred when tab is used.

## 5. Tests

- Guitar HTML contains the six tab lines and `inferred`.
- Low-confidence notes still appear as `?`.

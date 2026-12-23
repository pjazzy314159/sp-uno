# Spec: stage practice tools

**Status:** Approved
**Related:** `docs/plans/PLAN_STAGE_PRACTICE.md`, task 36
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- No YouTube download.

## 1. Goal

Add the deferred stage tools: mirror neck, capo and tuning, weak-note fade, scale playback, next-box hint, tab-line export, and a one-bar practice mute.

## 2. Flow

Page controls -> remap display positions -> neck, tab, scale card, and practice mute.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Capo | 0 to 7 |
| Tunings | Standard EADGBE, Drop D, DADGAD |
| Weak fade | confidence 0.50 to 1.00 maps to opacity 0.45 to 1.00 |
| Practice mute | one bar |

## 4. Display and tools

- Mirror flips string order on the neck and tab. High E stays labeled.
- Capo and tuning sit in the header. Display frets follow the chosen tuning and capo. A note that cannot be played shows `?`.
- Notes with confidence at least 0.50 stay placed. Lower confidence stays `?`. Placed notes fade with confidence.
- Clicking the scale card plays the scale degrees slowly from the tonic.
- A dashed frame marks the next hand box when upcoming notes leave the current box.
- Save line downloads a PNG of the current tab line and the scale card.
- Practice hides frets and mutes the recording for one bar. Tap a hidden cell to reveal that note.

## 5. Tests

- Stage HTML contains mirror, capo, tuning, practice, and save-line controls.
- Browser check on a narrow viewport, then desktop.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] Stage HTML contains the practice controls.
- [x] Host fmt, clippy, and test.

# Spec: dark scale stage

**Status:** Approved
**Related:** `docs/plans/PLAN_DARK_SCALE_STAGE.md`, task 35
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- No YouTube download.

## 1. Goal

Restyle the stage page as a warm dark instrument, describe the current scale above the neck, and draw one clear scale frame with the scale notes inside it.

## 2. Flow

Notes up to the playhead -> scale match -> scale card -> one hand-box frame -> scale notes on the neck.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Page ground | `#1a1612` |
| Neck face | `#241f1a` |
| Ink | `#f3ead8` |
| Mute | `#b7aa96` |
| Accent | `#d4a054` |
| Sounding note | `#e0b15a` |
| Hand box | 5 frets |
| Text contrast | at least 4.5:1 |

## 4. Display

- Warm dark ground. The page ground is not `#f4efe4`.
- A scale card sits above the neck: scale name, one description line, the scale note row, and leftover notes when present.
- The tonic in the note row uses the brass accent.
- One rectangular frame surrounds the current 5-fret box. Both 3/4 and 6/8 pages use this frame.
- Inside the frame, only scale notes are drawn. The tonic has a ring. The sounding note is a large brass square. The next note is a faint ring.
- Degree labels stay off the strings. Degrees belong on the scale card.
- Tab wrap, playhead, bar loop, and count-in stay.

## 5. Tests

- Stage CSS contains `#1a1612`.
- Stage HTML contains the scale card and the scale note row.
- Page ground CSS does not use `#f4efe4`.
- Browser check on a narrow viewport, then desktop.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] Stage CSS contains `#1a1612`.
- [x] Scale card and scale note row are on the page.
- [x] Host fmt, clippy, and test.

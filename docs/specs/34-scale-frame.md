# Spec: scale frame, meter trials, and vanilla stage

**Status:** Approved
**Related:** `docs/plans/PLAN_SCALE_FRAME.md`, task 34
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- No YouTube download.

## 1. Goal

Draw a moving scale frame on the fretboard, restyle the stage page as vanilla paper, and render two trial pages with assumed meters 3/4 and 6/8.

## 2. Flow

WAV -> notes -> scale window -> hand box -> scale frame. Meter -> bar lines, beat marks, count-in, and bar loop.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Page ground | `#f4efe4` |
| Neck face | `#e7dcc8` |
| Ink | `#2b241c` |
| Mute | `#6a5f52` |
| Accent | `#9a4e0c` |
| Trial A | 152 BPM, 3/4, rectangular frame |
| Trial B | 152 BPM, 6/8, stair frame |
| Hand box | 5 frets |

## 4. Display

- Vanilla paper ground, dark brown ink, larger fret numbers.
- Rectangular frame on trial A. Stair frame on trial B.
- Scale dots carry degree labels when the box is wide enough.
- The next playable note is a faint ghost on the neck.
- Tab shows bar lines for the chosen meter. Wrap prefers a bar end.
- Beat marks follow the meter. The current beat lights.
- Loop bar repeats the current bar. Count-in plays one bar of clicks before Play.
- Live mode draws the frame once three pitch classes are present.

## 5. Tests

- Stage CSS contains `#f4efe4`.
- A 3/4 page contains `3/4` and `data-frame="rect"`.
- A 6/8 page contains `6/8` and `data-frame="stair"`.
- Browser check on a narrow viewport, then desktop.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] Stage CSS contains `#f4efe4`.
- [x] 3/4 and 6/8 pages differ in meter and frame style.
- [x] Host fmt, clippy, and test.

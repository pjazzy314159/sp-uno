# Spec: scale match and compact vertical layout

**Status:** Approved
**Related:** `docs/plans/PLAN_SCALE_LAYOUT.md`, task 33
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- No YouTube download.

## 1. Goal

Show a compact vertical stage page. Match a scale to the notes heard so far, move that scale with the phrase, wrap the tab onto new lines, scroll vertically with the playhead, and choose fingering that stays in the current scale box.

## 2. Flow

Notes up to the playhead -> scale rank -> hand box -> fingering -> wrapped tab and scale dots.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| First layout width | 390 to 720 px |
| Hand box | 5 frets |
| Scale window | notes with `t_on_s` at or before the playhead |

## 4. Display and fingering

- Rank scales by leftover count, then coverage of the scale, then tonic.
- Prefer pentatonic or blues when every heard pitch class fits that smaller scale.
- E2 G2 A2 B2 D3 names E minor pentatonic.
- Fretboard draws small scale dots in the current hand box. The sounding note stays an amber square.
- Tab lines wrap when the next column would pass the window width. Frets still read left to right on a line.
- The page scrolls vertically so the current tab line stays in view.
- Fingering prefers a position inside the current scale box and near the previous fret.
- Weak notes stay `?`.

## 5. Tests

- E minor pentatonic notes do not report C major.
- A scale phrase keeps chosen frets inside one hand box when a box exists.
- Stage HTML contains wrapped tab lines.
- Browser check on a narrow viewport, then desktop.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] E minor pentatonic notes do not report C major.
- [x] Scale phrase stays in one hand box.
- [x] Stage HTML contains wrapped tab lines.
- [x] Host fmt, clippy, and test.

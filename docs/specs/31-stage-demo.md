# Spec: stage demo playback

**Status:** Approved
**Related:** `docs/plans/PLAN_STAGE_DEMO.md`, task 31. Player and Live mode are task 32.
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- Live Q Uno input is not part of this pass.
- No YouTube download. Dataset audio stays out of git.

## 1. Goal

Give the guitarist a compact stage demo: play a longer WAV, follow the current tab and the 19-fret neck from the audio clock, change displayed tempo, and sound open-string reference tones. Notes, Hz, and confidence live in Developer Mode.

## 2. Flow

WAV -> existing stage transcription -> HTML plus a sibling WAV -> local HTTP browser.

```mermaid
flowchart LR
  wav[DemoWav] --> stageCmd[stageCmd]
  stageCmd --> html[StageHtml]
  stageCmd --> audioRef[SiblingWav]
  html --> player[AudioClock]
  player --> nowNote[CurrentNote]
  nowNote --> neck[Fretboard19]
  nowNote --> tabWin[TabWindow]
```

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Output | one HTML file and one sibling WAV |
| Frets drawn | 0 to 19 |
| Strings | 6, high E at the top |
| Current note size | 40 to 48 px |
| Tab window | 8 to 12 columns |
| Tab type | 16 px |
| Demo WAV | CC0 `cc0-spanish-chords-01.wav` and a local mono reel |

## 4. Display

- Musician view: Play/Pause, time, tempo `-` `+`, Tune, Developer, current note, 19-fret board, scrolling tab, scale.
- Developer Mode holds Notes, Hz, confidence, ASCII tab, raw tempo and scale, and the inferred/`?` sentence. It starts closed.
- Play follows `audio.currentTime`. The active note is the event with `t_on_s <= t < t_on_s + dur_s`.
- Tempo `-`/`+` changes the displayed BPM and the metronome. WAV playback rate stays 1.
- Tune plays reference sines for E2 A2 D3 G3 B3 E4. It does not measure a live string.
- Weak notes stay `?` and light no fret.
- Status text: `Live input: waiting for Q Uno`.
- Open the page over local HTTP.

## 5. Tests

- Stage HTML contains Play, tempo `-`/`+`, Tune, Developer, `inferred`, fretboard SVG, 19 frets, and the waiting live-input line.
- Musician markup does not present the Notes list as the main view.
- Note JSON includes `t_on_s` and `dur_s`.
- Browser check of playback, pause, tempo, tune, and Developer Mode.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] Musician view, Developer Mode, playback, tempo, and tune landed.
- [x] Browser check of both demo samples.

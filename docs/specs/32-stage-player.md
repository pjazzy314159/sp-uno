# Spec: Songsterr-style stage player

**Status:** Approved
**Related:** `docs/plans/PLAN_STAGE_PLAYER.md`, task 32
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- No YouTube download. Dataset audio stays out of git.

## 1. Goal

Make the stage page readable while a solo plays: the tab stays still, a playhead moves with time, and a bottom player holds Play, seek, loop, and speed. Add a host Live mode from the browser mic. Keep Q Uno jack capture later.

## 2. Flow

WAV page -> bottom player -> playhead on a still tab.

Live: browser mic -> 480-sample hops -> `sp-uno stage-live` -> existing hop transcriber -> page.

```mermaid
flowchart LR
  wav[DemoWav] --> player[BottomPlayer]
  player --> head[Playhead]
  head --> tab[StillTab]
  mic[BrowserMic] --> live[stageLive]
  live --> tab
```

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Playhead edge scroll | 15% of the tab window |
| Speeds | 0.75, 1, 1.25 |
| Live flush | 0.75 s of hop audio |
| Live bind | `127.0.0.1:8766` |

## 4. Display

- Tab columns follow note time. A vertical playhead interpolates between onsets.
- The tab scrolls only when the playhead enters the outer 15% of the window.
- Manual tab scroll stops follow until Pause then Play.
- Click a tab column to seek. Space toggles Play. Arrow keys move one note.
- Bottom player: Play/Pause, seek bar, time, loop handles, speed, tempo, Metro, Live.
- Neck holds the last placed note across a `?`. The tab still shows `?`.
- Live stops WAV playback and shows `Live input: browser mic. Q Uno jack not connected.`
- Weak live notes stay `?`.

## 5. Tests

- Stage HTML contains the bottom player, seek bar, playhead, Live, loop, and speed.
- Play is not in the top rail.
- Browser check of playhead, seek, loop, and Live if the mic is allowed.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist

- [x] Spec written before code.
- [x] Still tab, playhead, bottom player, and Live mode landed.
- [x] Browser check of seek, loop, and Live.

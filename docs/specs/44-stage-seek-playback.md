# Spec: Stage seek and playback

**Status:** Approved for this slice
**Related:** `docs/specs/32-stage-player.md`, `docs/specs/41-stage-practice-acceptance.md`, `docs/specs/43-pitch-preserving-practice-tempo.md`, `docs/benchmarks/SONGSTERR_PARITY.md`, task 44
**Updated:** 2026-12-29

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current `sp-uno stage` HTML fallback unchanged.
- Transport stays in document flow. Never fixed or sticky.
- Keep pitch-preserving tempo, tuning, and capo behavior.

## 1. Goal

Make React Stage Practice seek and playback usable on a real WAV session.

The current seek track is 4 px tall, tab clicks do nothing, and Space / Arrow keys do nothing unless a slider thumb is focused. A musician must be able to click or drag the timeline, click a tab note, and use Space and arrows.

Success: on an engine WAV session, click seek, drag seek, tab click seek, Space, and arrows all move `audio.currentTime`, the time readout, and the tab cursor together. Seeking stays correct at 0.75x and 1.25x and does not break loop.

## 2. Architecture and data flow

Keep `StagePage`, `usePlayback`, and the existing transport groups. Add a seeking lock so the animation frame does not overwrite a drag. Drive the tab cursor from playback time.

```mermaid
flowchart TD
  SeekBar[Seek control] --> SeekRatio[seekRatio]
  TabClick[Tab note click] --> SeekTime[seekTime]
  Keys[Space and arrows] --> SeekTime
  Keys --> Play[togglePlay]
  SeekRatio --> Audio[audio.currentTime]
  SeekTime --> Audio
  Audio --> Clock[playback timeS]
  Clock --> Cursor[tab cursor]
  Drag[pointer drag] --> Lock[seeking lock]
  Lock --> Clock
```

No new backend. The Rust `stage-web` server already serves the session and WAV.

## 3. Signal and hardware parameters

| Parameter | Value / constraint |
|---|---|
| Sample rate | 48000 Hz |
| Frame / hop | 480 samples |
| Dtype | f32 |
| Seek ratio | clamp to `[0, 1]` |
| Seek time | `clampTime(ratio * durationS, durationS)` |
| Seek hit target | at least 32 px tall |
| Speeds | 0.75, 1, 1.25 |
| Source timeline | `audio.currentTime` stays on the WAV timeline |

## 4. Design proposal

Musician task: jump to a time or a note, then keep reading the tab.

- Keep the current page layout, colors, and transport groups.
- Enlarge the existing Seek slider hit target to at least 32 px. Keep the visible track thin.
- Make each tab column a click target that seeks to that note's `t_on_s`.
- Add Space play/pause and ArrowLeft / ArrowRight note steps when focus is on the non-interactive practice surface. Do not capture native keyboard use on buttons, sliders, tab notes, typing fields, or contenteditable hosts.
- Do not add a sticky transport. Do not redesign the page.
- If Play remains below the fold, record that separately. Do not move transport to fix it.

## 5. Required behavior

1. The Seek control hit target is at least 32 px tall. A click on the control, not only the 32 px thumb, changes time.
2. Clicking or dragging the timeline sets `audio.currentTime` while paused and while playing. Displayed time and the tab cursor follow.
3. Clicking a tab note or beat seeks to that note's `t_on_s`.
4. Space toggles play/pause and ArrowLeft / ArrowRight step notes when focus is on the non-interactive practice surface. Focused buttons, tab notes, sliders, `input`, `select`, `textarea`, and contenteditable keep their native keyboard behavior. Held Space does not retrigger. Ctrl, Alt, and Meta combinations do not trigger player shortcuts.
5. While the user is dragging the seek control, the animation frame must not overwrite the drag with stale playback time.
6. Seeking near the start, middle, and end works. Seeking stays correct at 0.75x and 1.25x. Loop still wraps after a seek.
7. Pitch-preserving tempo, tuning/capo, and the legacy HTML fallback stay unchanged.
8. Transport stays in document flow.

## 6. Edge cases

- Ratio below 0 or above 1 clamps.
- Duration `<= 0` seeks to 0.
- ArrowLeft on the first note stays on the first note.
- ArrowRight on the last note stays on the last note.
- Before the first onset, ArrowRight seeks to the first note.
- Empty notes: arrows do nothing.
- Keyboard handlers ignore native interactive targets, including nested content inside buttons and `[role=slider]`.
- Missing WAV duration: do not invent a duration. Seek stays disabled until duration is known, matching current engine load behavior.
- Count-in still runs on Play. Space uses the same Play path.
- When loop wrap lands on the media end, resume WAV playback from the loop start.

## 7. Acceptance criteria

- [x] Seek control computed height is at least 32 px.
- [x] Paused click and drag change both the readout and `audio.currentTime`.
- [x] Playing click and drag change `audio.currentTime` and the playhead does not snap back on the next frame.
- [x] Tab click seeks to that note's `t_on_s`.
- [x] Space toggles play/pause. Arrows step notes.
- [x] Focused Loop, Play, tab notes, and the seek slider keep native Space, Enter, and arrow behavior.
- [x] Held Space and Ctrl/Alt/Meta combinations do not retrigger player shortcuts.
- [x] Seek at start, middle, and end clamps and stays consistent.
- [x] 0.75x and 1.25x do not reset `currentTime`. Loop still wraps.
- [x] Transport is not sticky.
- [x] Legacy `crates/solver/src/stage.html` is unchanged.
- [x] Unit tests cover seek ratio clamping and note-step seek.
- [x] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass in `web/`.

## 8. Test plan

- [x] Unit: `clampSeekRatio`, `seekTimeFromRatio`, `noteStepIndex`, `noteSeekTime`.
- [x] Unit: native keyboard target guard for typing fields, contenteditable, buttons, nested button content, `[role=button]`, `[role=slider]`, and tab notes.
- [x] Browser: Chromium against a rebuilt `stage-web` WAV session. Record actual `currentTime` values.
- [x] Browser: Chromium keyboard coverage for Loop, Play, tab notes, seek slider, practice surface, key repeat, modifiers, and typing fields.
- [x] Two newly added samples: BLOCKED if the files are absent. Do not invent notes.
- [x] UNO Q hardware audio: BLOCKED if the board is not visible.

## 9. Checklist before code

- [x] Spec written.
- [x] Dependencies and toolchain named: existing React, Vite, Radix slider, Node test runner, Chromium/Playwright already in `web/`.
- [x] Implementation follows this spec.

## 10. Remaining product note

Play and Seek stay below the fold at 1440x900, 1280x800, and 390x844 because transport remains in document flow. Tablet 768x1024 shows Play and Seek without scrolling. This slice does not make transport sticky.

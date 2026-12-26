# Spec: Pitch-preserving practice tempo

**Status:** Implemented
**Related:** Epic 43, `docs/specs/40-stage-engine-integration.md`, `docs/specs/42-tuning-capo-fingering.md`
**Updated:** 2026-12-26

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- Keep `sp-uno stage` HTML as the default CLI output.
- Changing practice BPM must not retranscribe or rewrite the WAV.

## 1. Goal

Practice BPM changes the real WAV tempo while guitar pitch stays the same. Tab, readout, fretboard, loops, count-in, and metronome stay on the original media timeline.

Success: at source 120 BPM, practice 60 plays at 0.50x and a 440 Hz tone stays near 440 Hz. `audio.currentTime` is not reset.

## 2. Algorithm decision

Use browser-native `HTMLMediaElement.playbackRate` with `preservesPitch = true`.

Reasons:

- Stage already plays the original WAV through `HTMLAudioElement`.
- `preservesPitch` is widely available and exists to compensate pitch when rate changes.
- Rate can change during playback without reloading or seeking.
- No new Rust DSP dependency, no regenerated audio file, no retranscription.

WSOLA, phase vocoder, and Rust stretch libraries stay unused unless a concrete pitch or rate acceptance test fails.

If the browser cannot keep `preservesPitch` true, do not claim pitch preservation and do not map practice BPM onto the WAV.

## 3. Architecture and data flow

```mermaid
flowchart TD
  Session[Engine session] --> Source[Reliable source BPM]
  Practice[Practice BPM] --> Rate[tempoRatio times speed]
  Source --> Rate
  Speed[Speed multiplier] --> Rate
  Rate --> Audio[audio.playbackRate]
  Audio --> Clock[audio.currentTime source timeline]
  Clock --> Notes[Tab readout fretboard]
  Clock --> Metro[Source beat grid]
```

- Source BPM stays `session.bpm` when reliable.
- Practice BPM is the user target.
- `audio.currentTime` remains original WAV seconds.
- Note timestamps are never scaled.

## 4. Tempo model

Reliable source BPM:

```text
bpmLocked || bpmConfidence >= 0.9
```

and `session.bpm` is finite and greater than 0.

`stage-web` may write fallback `bpm: 120` when tempo is unknown. That fallback is not a reliable source BPM when `bpmLocked` is false and `bpmConfidence < 0.9`.

```text
tempoRatio = practiceBpm / sourceBpm
effectivePlaybackRate = tempoRatio * speedMultiplier
effectivePracticeBpm = sourceBpm * effectivePlaybackRate
```

| Source | Practice | Speed | Rate |
|---:|---:|---:|---:|
| 120 | 60 | 1.00 | 0.50 |
| 120 | 90 | 1.00 | 0.75 |
| 120 | 120 | 1.00 | 1.00 |
| 120 | 150 | 1.00 | 1.25 |
| 120 | 180 | 1.00 | 1.50 |
| 120 | 120 | 0.75 | 0.75 |
| 120 | 120 | 1.25 | 1.25 |

Supported playback-rate range: **0.50 to 1.50**. Outside that range, reject the BPM or speed change and keep the last valid practice BPM. Do not clamp silently while showing a different BPM.

When source BPM is unreliable:

- Do not treat fallback 120 as the recording tempo.
- Do not map practice BPM onto WAV rate.
- Keep a stable display-only timeline grid of 120 BPM for tab wrapping, practice mute, and loop-bar bounds. Changing Practice BPM must not move that grid.
- Practice BPM may still drive the metronome.
- Speed multiplier may still change `playbackRate`.
- Explain that tempo matching needs `--bpm N` on `stage-web`.
- Validate the prospective matching rate while pitch capability is still unknown, and never apply a rate outside 0.50x-1.50x.

Mock mode stays labeled mock and never claims WAV time stretching.

## 5. Playback behavior

For a reliable engine session:

```text
audio.preservesPitch = true
audio.playbackRate = effectivePlaybackRate
```

Do not recreate the audio element, reload the WAV, seek to zero, or pause/restart when BPM changes.

If `preservesPitch` is missing or stays false after assignment, refuse BPM-to-audio matching and show a compatibility message.

## 6. Synchronization

- Notes, tab, readout, fretboard, and scale use original timestamps and `audio.currentTime`.
- Tab wrapping and practice-mute bars use the timeline grid BPM, not practice BPM. When source BPM is unreliable, that grid stays a stable display-only 120 BPM.
- Loop bar bounds use the source beat grid. Changing practice BPM does not move a locked bar.
- A/B loop start and end stay source-time ratios.
- Engine metronome ticks from the source beat grid against `audio.currentTime`. Real-time cadence then follows the stretched audio.
- Count-in uses `effectivePracticeBpm` before `audio.play()`.

## 7. UI

Keep the current transport. Add only the status needed to show source BPM, practice BPM, effective rate, pitch-preservation state, and why matching is unavailable.

Verify 844 x 390 and 1024 x 768 only if the transport text changes.

## 8. Pitch verification

Use a short 440 Hz WAV. Play it in Chromium at 1.00x, 0.75x, and 1.25x with `preservesPitch`. Capture output with an AnalyserNode and measure dominant frequency. Tolerance: within 15 Hz of 440 Hz.

Also confirm wall-clock advance of `currentTime` slows near 0.75 and speeds near 1.25.

## 9. Test plan

- [x] Rate formula, combined speed, unsupported rates, reliable vs unreliable source BPM.
- [x] BPM change while playing does not reset `currentTime`.
- [x] Source timestamps and tab wrapping stay on the source grid.
- [x] Pitch measurement at 0.75x, 1.00x, 1.25x. Dominant frequency stayed 441.43 Hz.
- [x] Fixture E2E on `clip2_phrase.wav`.
- [x] Web lint, typecheck, test, build.
- [x] Rust files unchanged, so Rust checks were not required.

## 10. Out of scope

- UI redesign
- Rust time-stretch dependency unless browser-native fails
- Live mic, UNO Q, bass/piano Stage
- Changing transcription, fingering, or CLI defaults

## 11. Checklist before code

- [x] Browser-native approach chosen.
- [x] Fallback 120 is not treated as reliable source BPM.
- [x] Rate range 0.50-1.50 named.
- [x] Source timeline kept for notes, loops, and metronome.

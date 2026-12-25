# Spec: Stage engine integration

**Status:** Implemented
**Related:** `docs/plans/PLAN_STAGE_ENGINE_INTEGRATION.md`, Epic 40
**Updated:** 2026-12-25

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current generated stage HTML.
- Transport follows the tablature in normal document flow.

## 1. Goal

Connect the Epic 39 React Stage Practice page to the existing Rust transcription pipeline so a real WAV becomes a playable practice session.

Success: `sp-uno stage-web tests/fixtures/u1/clip2_phrase.wav` writes a validated session, serves it on `127.0.0.1`, React shows engine notes, and the original WAV drives the playhead.

## 2. Architecture and data flow

```mermaid
flowchart TD
  Wav[WAV file] --> Decode[read_wav_mono_48k]
  Decode --> Track[Transcriber hops]
  Track --> Finger[finger]
  Finger --> Session[stage_session_json]
  Session --> Files[session.json and audio.wav]
  Files --> Http[stage-web 127.0.0.1]
  Http --> Ui[React]
  Ui --> Clock[audio.currentTime]
```

Reuse:

- Existing decode, tracker, fingering, tempo, and scale advice.
- Existing `stage_notes_json` note shape.
- Existing React tab, fretboard, scale, and transport components.
- Existing `stage-live` range-request pattern, in a separate server.

Change:

- Add a versioned session export.
- Add `stage-web`. Do not change `stage` or `stage-live` behavior.
- Replace the mock clock for engine sessions.
- Keep mock mode explicit.

`stage-live` is a live hop server for the HTML page. It is the wrong owner for file sessions.

## 3. Signal and hardware parameters

| Parameter | Value / constraint |
|---|---|
| Sample rate | 48000 Hz |
| Frame / hop | 480 samples |
| Dtype | f32 |
| Confidence gate | 0.5, same as HTML stage |
| Bind address | 127.0.0.1 |
| Default port | 8770 |
| Schema version | 1 |

## 4. CLI

```text
sp-uno stage-web <clip.wav> [--bpm N] [--meter 4/4] [--port 8770] [--no-serve]
```

- Process the WAV with the same guitar path as `sp-uno stage`.
- Copy the original WAV to `.sp-uno-stage/audio.wav`.
- Write `.sp-uno-stage/session.json`.
- Serve React assets, the session, and the WAV unless `--no-serve` is set.
- Print the local URL.
- `sp-uno stage` keeps writing HTML.

If `web/dist` is missing, the server still serves `/api/session` and `/api/audio`. `/` returns a short error that tells the user to build `web/` or open the Vite mock page.

## 5. Session contract

Schema version 1:

- `schemaVersion`: 1
- `source`: `"engine"`
- `id`: filename stem
- `title`: source filename
- `sampleRate`: 48000
- `hop`: 480
- `dtype`: `"f32"`
- `durationS`: WAV duration in seconds
- `audioUrl`: `"/api/audio"`
- `bpm`, `bpmConfidence`, `bpmLocked`
- `meter`: user or default meter string. The engine does not emit meter confidence.
- `instrument`: `"guitar"`
- `tuningId`: `"standard"`
- `capo`: 0
- `asciiTab`
- `scaleLine`: Rust `advise_scale` text
- `tempoLine`
- `notes`: existing stage note objects

Note fields stay `name`, `midi`, `string`, `fret`, `ok`, `hz`, `when`, `conf`, `t_on_s`, `dur_s`, `alts`.

Weak notes keep `ok: false`, `string: 0`, `fret: 0`. Do not invent a position.

JSON strings are escaped. Do not concatenate unescaped filenames.

## 6. Server safety

- Bind `127.0.0.1` only.
- Serve only `/`, built React assets under the dist root, `/api/session`, and `/api/audio`.
- Reject `..` and absolute path tricks.
- Support WAV `Range` requests.
- Missing session returns 404 with a plain error.
- No directory listing.

## 7. React loading

- `?mock=1` loads the labeled mock session and mock clock.
- Otherwise fetch `/api/session`.
- `/api/session` requires `schemaVersion` 1, `source` `engine`, a valid `audioUrl`, `durationS`, `sampleRate` 48000, and `hop` 480.
- Engine load failure shows an error. Do not fall back to mock data.
- Banner states mock or engine-backed playback.

## 8. Playback

Engine sessions:

- Load `/api/audio` into `HTMLAudioElement`.
- Show loading, missing, and decode errors.
- Play, pause, resume, seek, duration, speed, completion.
- Set `preservesPitch` when the browser exposes it. Document the observed behavior.
- `audio.currentTime` drives note index, tab, fretboard, scale, and Developer timing.
- Loop A/B and loop bar seek the audio element.
- Loop bar locks the bar that contains the playhead when the mode starts or when the user seeks. Crossing that bar end wraps to the locked start.
- Count-in happens before `audio.play()`.
- Metronome follows audio time.
- Changing the BPM display does not rewrite the WAV. Label transcription BPM, practice BPM, and speed separately.

Mock sessions keep the existing mock clock and say so.

## 9. Display authority

- Transcription and fingering: Rust session notes.
- Scale panel: existing browser `scaleAt()` on engine notes up to the playhead. Rust `scaleLine` is shown in Developer Mode.
- Tuning and capo: display remapping only. They do not re-run Viterbi.

## 10. Edge cases

- Empty note list: show no notes. Do not invent frets.
- Weak note: `?`.
- Missing WAV or session: explicit error.
- Loop end too close to loop start: ignore the loop window.
- Audio ended: pause at duration unless loop is on.
- Vite without a session server: mock only when `?mock=1`. Otherwise show that no engine session is loaded.

## 11. Test plan

- [ ] Rust: session JSON, empty notes, weak notes, escaping, WAV duration.
- [ ] CLI: `stage-web --no-serve` writes session and audio. `stage` still writes HTML.
- [ ] Server: session, audio range, path traversal rejected.
- [ ] React: payload validation, mock/engine distinction, audio state, seek, loop, speed, note index from time.
- [ ] End-to-end on `tests/fixtures/u1/clip2_phrase.wav`.
- [ ] Four-viewport visual QA.
- [ ] `cargo fmt --check`, `clippy -D warnings`, `cargo test --workspace`.
- [ ] `stage.html` blob stays unchanged.

## 12. Checklist before code

- [x] Spec written from the repository audit.
- [x] `stage-live` inspected and left in place.
- [x] Engine constants unchanged.

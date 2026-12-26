# Spec: Tuning and capo-aware Viterbi fingering

**Status:** Implemented
**Related:** Epic 42, `docs/specs/40-stage-engine-integration.md`, `docs/plans/PLAN_UNO.md`
**Updated:** 2026-12-26

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep `sp-uno stage` HTML as the default CLI output.
- Do not retranscribe audio when only tuning or capo changes.

## 1. Goal

When the React Stage Practice user changes guitar tuning or capo, Rust reruns the existing Viterbi fingering on the original note events. Tab, fretboard, current note, alternates, and Save line stay consistent.

Success: Drop D and capo changes produce solver positions, not a TypeScript remap. MIDI, timestamps, duration, confidence, and WAV playback stay unchanged.

## 2. Architecture and data flow

```mermaid
flowchart TD
  Wav[WAV] --> Transcribe[pYIN once]
  Transcribe --> Events[Immutable NoteEvent list]
  Events --> Finger[finger_guitar_with_setup]
  Setup[tuningId + capo] --> Finger
  Finger --> Session[session notes]
  React[React setup change] --> Api[POST /api/fingering]
  Api --> Finger
  Api --> React
```

- `finger()` stays Standard / capo 0 and calls the new API.
- `stage-web` keeps the original `NoteEvent` list in memory for the process lifetime.
- Each POST fingers from those original events, never from the previous `TabNote` positions.
- Successful POST also rewrites `.sp-uno-stage/session.json` so a refresh keeps the last setup. Original events are not stored in that file; a process restart retranscribes the WAV.
- React does not implement production Viterbi.
- Mock mode uses a labeled fixture adapter. It does not claim Rust recalculation.

No Express.js, MongoDB, live input, or CLI default change.

## 3. Signal and setup parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Tunings | Standard `[40,45,50,55,59,64]`, Drop D `[38,45,50,55,59,64]`, DADGAD `[38,45,50,55,57,62]` |
| Capo | 0-7 |
| Physical max fret | 19 |
| Relative max fret | `19 - capo` |
| Stage string numbers | high E = 1, low E = 6 |
| Solver string index | low E = 0 |

## 4. Fret conventions

Tab frets are relative to the capo. Fretboard frets are physical neck frets.

```text
effectiveOpenMidi = tuningOpenMidi + capo
tabFret = noteMidi - effectiveOpenMidi
physicalFret = capo + tabFret
```

Capo 2, tab 0 is the open string behind the capo and sits at physical fret 2. Capo 2, tab 3 sits at physical fret 5.

A candidate is legal only when `0 <= tabFret <= 19 - capo`. Physical fret never exceeds 19.

The fretboard draws a capo marker at the physical capo fret. Scale dots use physical coordinates and the selected tuning. Tab shows relative numbers.

## 5. Solver rules

`finger_guitar_with_setup(notes, tuning, capo)`:

- Accepts original `NoteEvent` values.
- Builds effective open MIDI by adding capo to each tuning open string.
- Uses relative max fret `MAX_FRET - capo`.
- Reuses `candidates`, `viterbi`, `finger_with`, and `finger_tuning_scale`.
- Runs the same scale-aware path as `finger()`: plain Viterbi, `advise_scale` from MIDI pitch classes, then scale-biased Viterbi when the scale is complete.
- Scale name does not change because tuning changed. Hand span may change because positions changed.
- Unplaceable notes stay `pos: None`.
- Weak notes keep their event data. JSON still serializes them as `ok: false`, `string: 0`, `fret: 0`.

`advise_scale()` identifies the scale from MIDI pitch classes. Alternate-position text in that helper may stay Standard-oriented; Stage alternates come from the fingering response.

`finger()` remains compatible and must match `finger_guitar_with_setup(notes, STANDARD_TUNING, 0)`.

## 6. Fingering API

`POST /api/fingering`

Request:

```json
{ "tuningId": "dropd", "capo": 2 }
```

Response:

```json
{
  "schemaVersion": 1,
  "tuningId": "dropd",
  "capo": 2,
  "notes": []
}
```

`notes` uses the existing Stage note JSON shape. `string` and `fret` are the new solver positions. `fret` is relative to the capo. `alts` are configuration-aware `[string, relativeFret]` pairs.

Errors:

- 400 malformed JSON, missing fields, unsupported tuning, capo outside 0-7
- 404 no in-memory session events
- 405 other methods
- 413 body larger than 1024 bytes

The server still binds `127.0.0.1`. GET/HEAD, `/api/session`, `/api/audio`, Range, and 416 stay. The body reader uses `Content-Length` and does not assume one `read()` fills the request. `serde_json` parses the request and can serialize the response notes through the existing note JSON helper.

## 7. React behavior

Engine session:

1. Setup change posts `/api/fingering`.
2. Show a recalculating status.
3. On success, replace notes, alts, tuning, and capo from the response.
4. Tab uses returned relative frets. Do not call the old `displayPosition()` heuristic for engine notes.
5. Fretboard uses `physicalFret = capo + relativeFret`.
6. Playback time and WAV continue.
7. On failure, keep the last valid fingering and setup, show an error, allow retry.
8. Ignore stale responses with a request id.

Mock mode stays labeled. A fixture adapter returns precomputed positions for the mock phrase. The banner still says mock data.

## 8. Edge cases

- MIDI 38 Standard capo 0: unplaced.
- MIDI 38 Drop D capo 0: string 6 fret 0.
- MIDI 40 Drop D capo 0: string 6 fret 2.
- MIDI 42 Standard capo 2: string 6 fret 0.
- Capo 7: relative fret max 12.
- Empty note list returns empty notes.
- Repeated POST of the same setup returns the same positions.

## 9. Test plan

- [x] Solver unit tests for the table above, DADGAD, capo 7, weak notes, empty list, phrase coherence, Standard compatibility.
- [x] API validation, malformed JSON, unsupported tuning, invalid capo, repeated POST, Range/HEAD, atomic persist, and persist failure.
- [x] React tests for setup mapping, relative tab, physical neck, mock honesty, rapid setup changes, and response contract checks.
- [x] E2E: `stage-web` on `tests/fixtures/u1/clip2_phrase.wav`, Drop D, capo, revert to Standard. Recalculation latency about 1.2 ms.
- [x] `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.
- [x] From `web/`: lint, typecheck, test, build.
- [x] Landscape check at 844 x 390 and 1024 x 768 after the capo marker.

## 10. Out of scope

- UI redesign
- Live mic or UNO Q capture
- Bass/piano Stage
- BPM time-stretch
- Extra tunings
- Changing `sp-uno stage` defaults

## 11. Checklist before code

- [x] Spec written from the current solver and Stage audit.
- [x] Capo-relative versus physical frets named.
- [x] `serde_json` accepted for the POST body.
- [x] Session refresh persistence chosen: rewrite `session.json`, keep original events in memory.

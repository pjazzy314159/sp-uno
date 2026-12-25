# Spec: Stage Practice review fixes

**Status:** Approved for implementation
**Related:** `docs/specs/39-stage-practice-ui.md`, PR #4
**Updated:** 2026-12-25

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current generated stage HTML.
- Transport follows the tablature in normal document flow.

## 1. Goal

Fix two functional review findings on the React Stage Practice page: Hear scale plays the named pitches, and Live does not pretend to connect.

Success: C major playback starts at C3. E minor pentatonic playback starts at E3 and plays E, G, A, B, D. The React page states that live hops stay on the generated HTML `stage-live` path.

## 2. Architecture and data flow

```mermaid
flowchart LR
  ScaleMatch --> PlaybackMidis[scalePlaybackMidis]
  PlaybackMidis --> HearScale[Hear scale tones]
  LiveNote[Live availability text] --> Transport
```

Pitch-class indexes are C-based. MIDI 48 is C3. MIDI 52 is E3.

## 3. Signal and hardware parameters

| Parameter | Value / constraint |
|---|---|
| Sample rate | 48000 Hz |
| Frame / hop | 480 samples |
| Dtype | f32 |
| Scale playback root octave | C3 = MIDI 48 |

## 4. Required fixes

### Scale playback

- Replace `52 + scale.root` with a C-based MIDI reference.
- Extract a pure helper that returns the MIDI list for a root and step list.
- Unit tests: C major starts at C3; E minor pentatonic starts at E3 and plays E, G, A, B, D.

### Live input

- React does not capture the microphone or post live hops.
- Replace the Live toggle with a non-interactive availability note that points to the generated HTML `stage-live` path.
- Do not simulate a successful connection.

## 5. Edge cases

- Pending scale does not play.
- Live text stays honest on every viewport.
- `crates/` and `crates/solver/src/stage.html` stay unchanged.

## 6. Test plan

- [ ] Unit: C major and E minor pentatonic playback MIDI lists.
- [ ] From `web/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- [ ] Four-viewport visual QA and manual screenshot review.
- [ ] Stage HTML blob matches `origin/main`.

## 7. Checklist before code

- [x] Spec written from the review findings.
- [x] Engine constants unchanged.

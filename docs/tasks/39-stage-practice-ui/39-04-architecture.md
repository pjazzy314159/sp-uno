# Task 39-04 — React architecture

**Status:** ready
**Depends on:** 39-03 approval
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Define typed domain models, engine JSON contracts, mock fixtures, and pure helpers. Do not wire the Rust engine. Do not replace the prototype page in this task.

## Files

- `web/src/stage/constants.ts`
- `web/src/stage/types.ts`
- `web/src/stage/engine-boundary.ts`
- `web/src/stage/mock-session.ts`
- `web/src/stage/guitar.ts`
- `web/src/stage/scale.ts`
- `web/src/stage/tab-model.ts`
- `web/src/stage/playback-clock.ts`
- `web/src/stage/*.test.ts`
- `web/package.json`

## Data contract

Engine note JSON:

`name`, `midi`, `string`, `fret`, `ok`, `hz`, `when`, `conf`, `t_on_s`, `dur_s`, `alts`.

Session fields: `source`, `title`, `bpm`, `meter`, `beatsPerBar`, `beatUnit`, `tuningId`, `capo`, `audioUrl`, `asciiTab`, `notes`.

`source` is `"mock"` in this epic. `parseEnginePayload` accepts a future payload and returns a typed session. It does not fetch.

Constants: 48000 Hz, hop 480, f32, max fret 19, tab columns 8, BPM 40-240.

## Acceptance

- Types match the engine note fields.
- Mock session is labeled `source: "mock"` and includes a weak `?` note.
- `loadMockSession()` is the only runtime session source.
- Guitar helpers remap Drop D, DADGAD, capo 0-7, and mirror display rows.
- Scale helper names a scale only after three pitch classes.
- Tab helper wraps notes into lines of 8 columns and writes `?` on the high E row for weak notes.
- Playback clock helpers compute duration, note index, bar index, and loop wrap without DOM access.
- Unit tests cover the helpers.
- Prototype page still renders until layout work starts.

## Verification

From `web/`:

```text
npm run lint
npm run typecheck
npm test
npm run build
```

## Out of scope

- React-to-engine fetch
- Changing `crates/` or `stage.html`

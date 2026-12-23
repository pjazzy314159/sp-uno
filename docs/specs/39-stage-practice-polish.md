# Spec: Stage Practice UI polish

**Status:** Implemented. Mock data remains labeled. Engine wiring stays later.
**Related:** `docs/specs/39-stage-practice-ui.md`, epic 39, PR #4
**Updated:** 2026-12-24

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current generated stage HTML.
- Transport follows the tablature in normal document flow. Never fixed or sticky.

## 1. Goal

Move the React Stage Practice page from a generic dark utility layout to a professional guitar practice surface. Keep the approved visual direction, component architecture, mock labeling, and engine fallback.

Success: a guitarist can read the tab as tablature, read the neck without a miniature diagram, and find playback, loop, tempo, and instrument controls without guessing labels.

## 2. Architecture and data flow

Keep `StagePage` and the existing section components. Refine rendering, grouping, and domain helpers. Do not rewrite crates or `crates/solver/src/stage.html`.

```mermaid
flowchart TD
  Session[Mock StageSession] --> TabModel[tab-model bar wrap]
  Session --> Scale[scaleAt]
  Session --> Clock[playback clock]
  TabModel --> TabViewer
  Scale --> ScalePanel
  Scale --> Fretboard
  Clock --> TransportBar
```

Bar lines use note `t_on_s`, session BPM, and meter. They do not invent stems, flags, or quantized durations.

## 3. Signal and hardware parameters

| Parameter | Value / constraint |
|---|---|
| Sample rate | 48000 Hz |
| Frame / hop | 480 samples |
| Dtype | f32 |
| Max fret | 19 |
| Tab columns | 8 |
| Fretboard min width | 880 px |
| BPM range | 40-240 |

## 4. Visual findings from the current page

- Tab is a dash grid in a card, not six continuous string lines.
- Fretboard SVG shrinks to the viewport, so mobile strings and fret numbers become unreadable.
- Scale incomplete occupies a large empty card.
- Header `Tune` and settings `Tuning` are ambiguous.
- Tuner and Developer panels open far from the buttons that control them.
- Transport controls sit in one undifferentiated wrap.
- Nested card borders flatten hierarchy.

## 5. Required refinements

### Tablature

- Six continuous string lines. Fret numbers sit on the line.
- Empty positions keep the line. Do not fill the staff with dash characters.
- Weak notes stay `?` on the top displayed string.
- Practice mute stays `·`.
- Current column uses the accent. Playhead crosses the staff.
- Bar edges appear when consecutive notes cross a bar from BPM and meter.
- Wrap at 8 columns, and also at a bar boundary once a line already holds 4 notes.
- Keep the same eight-column measure on every staff line. A short last line leaves empty string, it does not stretch the remaining notes.
- Do not invent rhythmic stems or beams.

### Fretboard

- Stronger strings, frets, nut, and inlays.
- Current note is a filled mark with the fret number.
- Scale tones are filled dots. Alternate positions are outlined squares.
- Useful fret labels stay visible: 0, 1, 3, 5, 7, 9, 12, 15, 17, 19.
- Tuning, capo, and mirror stay.
- Diagram keeps a minimum width of 880 px and scrolls horizontally. The page itself does not overflow.

### Scale

- Incomplete: compact pending line with heard pitch-class count. No fabricated scale name.
- Complete: highlight the root, list scale notes, show hand-box guidance in one short line.
- Hear-scale is an explicit control.

### Transport

Group into:

1. Playback and seeking
2. Loop configuration
3. Tempo and speed
4. Metronome and practice controls

Stay after the tab in document flow. Never fixed or sticky.

### Header and settings

Separate identity, Tuner, Developer, instrument tuning, capo, practice settings, and live-input status.

- Header button is `Tuner`, not `Tune`.
- Settings label is `Instrument tuning`.
- Tuner panel opens directly under the header.
- Developer panel opens directly under the header when toggled.

### Visual system

- Dark practice surface, one blue accent.
- Fewer nested card borders. Tab is the primary reading surface.
- Type, spacing, selected, active, and focus states follow `style.md`.
- No decorative gradients, glow, or extra hues.

### Responsive

Treat 1440x900, 1280x800, 768x1024, and 390x844 as distinct layouts. Mobile keeps a readable fretboard scroller, readable tab type, wrapped transport groups, and live status that does not collide with selects.

## 6. Edge cases

- No notes: say so. Do not invent frets.
- Weak note: `?`. No fret lights.
- Scale with fewer than 3 pitch classes: pending, unnamed.
- Mock clock only. Page states that playback is simulated.
- Horizontal fretboard scroll must not create page overflow.

## 7. Test plan

- [x] Unit: tab wrap, bar edges, weak notes, scale pending count, fretboard min width, eight-column staff measure.
- [x] From `web/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- [x] Visual QA at four viewports after each UI task.
- [x] Manual screenshot review at four viewports. A zero-finding report is not enough.
- [x] Rust engine and generated HTML stay unchanged.

## 8. Checklist before code

- [x] Spec written from the current page audit.
- [x] Task boundaries named in `docs/tasks/39-stage-practice-ui/`.
- [x] Engine constants unchanged.

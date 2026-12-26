# Spec: Stage Practice UI acceptance

**Status:** Phase A implemented for visual review. Phase B stays locked until the user approves the visual direction.
**Related:** `docs/plans/PLAN_STAGE_PRACTICE_UI.md`, `docs/specs/39-stage-practice-polish.md`, `docs/specs/40-stage-engine-integration.md`, epic 41
**Updated:** 2026-12-26

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current `sp-uno stage` HTML fallback.
- Transport follows the tablature in normal document flow. Never fixed or sticky.
- Phase A does not change CLI defaults, engine contracts, or `crates/solver/src/stage.html`.

## 1. Goal

Make the React Stage Practice page good enough to become the primary host practice surface, without promoting it yet.

Success: a guitarist can open `?mock=1` or a `stage-web` session, read the current note, neck, and tab at arm's length, and find playback without the page feeling like a sparse admin form. The user can inspect the actual UI and approve or reject the visual direction.

## 2. Architecture and data flow

Keep `StagePage` and the existing section components. Change layout, hierarchy, readout states, and staff contrast. Do not rewrite crates, session JSON, or WAV playback.

```mermaid
flowchart TD
  Session[Mock or engine StageSession] --> TabModel[tab-model]
  Session --> Scale[scaleAt]
  Session --> Clock[playback clock]
  TabModel --> TabViewer
  Scale --> ScalePanel
  Scale --> Fretboard
  Clock --> TransportBar
  Load[loadStageSession] --> Status[SessionStatus]
```

No Express.js API, MongoDB, or other persistence is required. The Rust `stage-web` server already serves the session and WAV on localhost. The page is a local practice tool. Adding a second backend would not improve tab reading, playback, or the approval gate.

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
| Phone landscape viewport | 844 x 390 |
| Tablet landscape viewport | 1024 x 768 |

## 4. Audit of the current React page

Inspected `web/src/stage/`, `style.md`, epic 39/40 docs, mock screenshots at the four locked viewports, and the legacy `sp-uno stage` HTML.

### Strengths to keep

- Dark practice surface, one blue accent, Geist and Geist Mono.
- Continuous six-line tab staff with fret numbers on the line.
- Weak notes stay `?`. Scale stays unnamed until three pitch classes.
- Fretboard keeps 880 px minimum width and horizontal scroll.
- Transport groups already exist: Playback, Loop, Tempo, Practice.
- Header labels are Tuner, Mirror, Developer. Settings say Instrument tuning.
- Tuner and Developer open under the header.
- Mock and engine sessions stay labeled. Live input is honestly unavailable.
- Transport is not sticky.

### Problems

| ID | Problem | Priority | Rationale |
|---|---|---|---|
| A1 | Desktop and laptop leave wide unused margins. Tab and neck sit in a 1024 px column. | P1 | Stage is a full-bleed practice tool. Extra width improves scanning. |
| A2 | Instrument settings sit between the current note and the scale. | P1 | Setup interrupts the reading path while playing. |
| A3 | Tab staff lines are faint. The current column is mostly a thin playhead. | P1 | Tablature is the primary reading surface. |
| A4 | Laptop 1280x800 clips the second tab line; transport falls below the fold. | P1 | Practice needs note, neck, and current tab together. |
| A5 | No current note and a weak note both render as `?`. | P1 | Silence before the first note is not a failed transcription. |
| A6 | Loading and error states are a single muted sentence. | P2 | Recovery needs a title and the next action. |
| A7 | Live-input copy is repeated in the readout and the transport. | P2 | Duplicate status competes with the practice surface. |
| A8 | Tempo steppers use `-` and `+` text. Speed and tuning use native selects. | P2 | Controls should share one vocabulary. Selects can stay native if labeled. |
| A9 | Mobile stacks correctly, but the neck, tab, and transport still feel loosely spaced. | P2 | Compact screens need the same hierarchy with less chrome. |
| A10 | Legacy HTML keeps a denser workstation and a compact transport. React is clearer but sparser. | P2 | Borrow density, not the warm HTML palette or sticky transport. |

Automated visual QA on the current mock page reported 0 findings. That is not a visual pass.

## 5. Design research

`ui-ux-pro-max` searches:

- `music practice workstation dark --design-system` returned a vibrant entertainment landing system with red and amber. Rejected. It conflicts with `style.md`.
- `music player practice tool --domain product` matched Music Instrument Learning, then recommended vibrant block styling. Rejected for the same reason. Dark OLED was listed as a secondary style and matches the approved surface.
- `dark professional audio tool --design-system` returned Dark Mode OLED plus a developer-tool mono pairing. OLED darkness is applicable. JetBrains / IBM Plex and green run-state colors are not. Keep Geist and the existing blue accent.
- `minimal dark high contrast --domain style` matched Minimalism and Swiss Style: high contrast, one accent, no decoration. Applicable.
- UX hits for visible focus, error recovery, empty states, and mobile breakpoints apply.
- No verified guitar-tab UX row was found. Music-practice layout comes from product references, not from that database.

Reference patterns that apply:

- Songsterr: keep the playhead on the current tab line; keep Play visible. Do not copy a sticky bottom bar or a collapsing control panel. `style.md` forbids sticky transport, and Songsterr users objected when Play became hard to find.
- Guitar Pro: keep neck and tab as paired instrument views; keep loop, speed, and metronome as practice tools. Do not copy an editor toolbar.

`impeccable` Operate mode: familiar tool chrome, restrained accent, scanability first. The brief wins over a new visual world.

## 6. Design direction

The page is a musician practice workstation.

- Dark, high-contrast surface. One blue accent.
- Quiet chrome. No decorative gradients, glow, or extra hues.
- Current note, neck, tab, and playhead lead.
- Secondary controls stay reachable and quieter than the staff.
- Stage uses the viewport as a full-bleed tool, with page padding. This is already allowed by `style.md`.

### Information architecture

1. Session banner
2. Header: identity, Tuner, Mirror, Developer
3. Tuner and Developer panels when open
4. Instrument setup: tuning, capo, Save line
5. Current note readout
6. Scale
7. Neck
8. Tab
9. Transport in document flow

Setup moves above the current note so tuning and capo are chosen before reading frets. The current note then leads scale, neck, and tab without a form in between.

### Layout

- Full-bleed practice canvas with 16 px padding on small screens and 24 px from `md`.
- Single column. No dashboard grid.
- Current note stays at most 32 px.
- Tab staff lines use a stronger foreground mix. The current column gets a quiet primary wash plus the playhead.
- Neck keeps 880 px minimum width and horizontal scroll. The page itself does not overflow.
- Transport stays grouped and follows the tab.

### States

- Loading: title plus one status line.
- Error: title, the existing recovery sentence, and no mock fallback.
- No current note yet: em dash and "Waiting for the first note."
- Weak note: `?`. No fret lights.
- Empty tab: "No notes on this pass."
- Scale pending: compact unnamed state with heard count.

### Responsive

Phase A review now accepts two landscape viewports:

- Phone landscape 844 x 390: compact vertical chrome so the current note stays readable. Tab type stays 16 px. Controls stay at least 36 px. Neck keeps horizontal scroll. Page scroll is allowed.
- Tablet landscape 1024 x 768: use the available width. Keep the practice surface balanced. Transport stays after the tab.

Portrait and desktop/laptop layouts are not acceptance targets for this review.

The Play button uses `#2563eb` with white text so contrast meets 4.5:1. The global accent token stays unchanged.

### Accessibility

- Visible focus rings stay.
- Icon tempo buttons keep accessible names.
- Tab order follows visual order.
- Status uses text, not color alone.
- `prefers-reduced-motion` stays honored.

### Out of scope

- Making React the default `sp-uno stage` output
- CLI default changes
- Removing the HTML fallback
- Live UNO Q capture
- Engine, DSP, or session-contract changes
- Express.js, MongoDB, or any new persistence
- Sticky or fixed transport
- New transcription features

## 7. Component inventory

| Component | Change |
|---|---|
| `PracticeLayout` | Full-bleed canvas. Setup before readout. |
| `PracticeHeader` | Keep labels. Tighten wrap. |
| `PracticeSettings` | Compact setup strip. |
| `NowReadout` | Distinguish idle, weak, and named notes. Drop duplicate live copy. |
| `ScalePanel` | Keep pending and named states. |
| `GuitarFretboard` | Keep geometry. Keep scroll hint. |
| `TabViewer` | Stronger staff lines and current column. |
| `TransportBar` | Lucide tempo steppers. Keep groups. |
| `SessionStatus` | Loading and error recovery. |
| `TunerPanel`, `DeveloperPanel` | Keep placement under the header. |

## 8. Edge cases

- Clip with silence before the first note: idle readout, not `?`.
- Weak note: `?`.
- Scale with fewer than 3 pitch classes: pending.
- Missing engine session: error with `stage-web` or `?mock=1`.
- Horizontal neck scroll must not create page overflow.

## 9. Test plan

- [x] Unit: existing stage tests still pass. Readout-state tests cover idle, weak, and named notes.
- [x] From `web/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- [x] `npm run visual-qa -- --url http://127.0.0.1:5173/?mock=1 --name epic-41-review`
- [x] Manual screenshot review at four viewports.
- [x] HTML fallback and CLI defaults stay unchanged.

## 10. Checklist before code

- [x] Spec written from the current page audit.
- [x] Task boundaries named in `docs/tasks/41-stage-practice-acceptance/`.
- [x] Engine constants unchanged.
- [x] Phase B documented and locked.

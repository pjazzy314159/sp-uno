# Spec: Stage Practice UI

**Status:** Draft. Visual direction awaits approval.
**Related:** `docs/plans/PLAN_STAGE_PRACTICE_UI.md`, epic 39
**Updated:** 2026-12-24

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Keep the current generated stage HTML.

## 1. Product objectives

Give the guitarist one practice surface: see the tab, follow the playhead, see the neck and scale, loop a bar, and play again. The page is a musician tool, not a dashboard.

## 2. User workflows

1. Open a transcribed clip and read the current note and tab.
2. Play, count in, seek, loop, and change speed or BPM.
3. Check the inferred string and fret on the neck.
4. Read the scale that follows the notes already played.
5. Practice with mute-every-other-bar and hidden frets.
6. Open Developer Mode for MIDI, Hz, confidence, and ASCII tab.

## 3. Feature inventory

| Feature | Current implementation | Required React behavior | Priority |
|---|---|---|---|
| Tab viewer | `stage.rs` `staff_html`, 8 columns, wrap, high E on top | Preserve wrap, bar grouping later if data allows, larger readable type | Critical |
| Fretboard | SVG in `fretboard_svg`, frets 0-19, current + alts | Preserve diagram, current note, alts, scale frame | Critical |
| Scale visualization | Scale card, notes, follows played notes | Preserve name, notes, hand box, next hint | High |
| Playhead | `#playhead` synced to audio time | Sync to tab column | Critical |
| Playback | Play, count-in one bar, Pause | Preserve | Critical |
| Seek | `#seek` range | Interactive | Critical |
| Loop | Loop and loop bar | Preserve | High |
| Practice mute | Practice hides frets, mutes every second bar | Accessible toggle | High |
| BPM | `setBpm` +/- , 40-240 | Interactive | High |
| Meter | Display from CLI `--meter`. No in-page meter editor | Display. Editing is UI-only until engine wiring | High |
| Tuning | standard, Drop D, DADGAD remap display | Configuration | High |
| Capo | 0-7 remap display | Configuration | Medium |
| Mirror neck | Mirror toggle | Configuration | Medium |
| Developer Mode | Hidden panel: notes, Hz, conf, ASCII | Separate panel | Medium |
| Save tab line | PNG download of current line | Preserve export | Medium |
| Open-string tuner | Six reference tones | Preserve | Medium |
| Live mic | Browser mic, Q Uno jack not connected | Preserve status | Medium |

Existing capabilities come from the current HTML and CLI. The prototype may show the same controls with mock data. React-to-engine wiring is a later integration task. Do not invent chord detection, mixer tracks, or Guitar Pro import.

## 4. Functional requirements

- Render guitar tab from typed note events.
- Mark weak notes `?` and do not light a fret for them.
- State that string choice is inferred.
- Keep transport reachable without covering the current tab line.
- Keep Developer Mode off the primary view.

## 5. Non-functional requirements

- Four viewports: 1440x900, 1280x800, 768x1024, 390x844.
- No horizontal overflow.
- Touch targets at least 32px.
- Keyboard and visible focus.
- Dark practice theme for long sessions. One accent.

## 6. UI architecture

```text
StagePage
  PracticeHeader
  NowReadout
  ScalePanel
  GuitarFretboard
  TabViewer
  TransportBar
  DeveloperPanel
```

Prototype may combine these in fewer files. Production splits them.

## 7. State and data contracts

Future engine JSON matches `stage.rs` `note_json`:

`name`, `midi`, `string`, `fret`, `ok`, `hz`, `when`, `conf`, `t_on_s`, `dur_s`, `alts`.

Also: BPM, meter, tuning, capo, audio URL, ASCII tab.

Prototype uses `MOCK_SESSION` and must say so on the page.

## 8. Responsive behavior

- Desktop/laptop: tab and neck share the column, transport docked at the bottom with reserved space.
- Tablet: same stack, larger hit targets.
- Mobile: vertical stack, transport does not overlay the current tab line.

## 9. Accessibility

- Buttons and toggles have names.
- Play exposes Play/Pause.
- Developer uses `aria-pressed`.
- Focus rings stay visible.

## 10. Design system

Follow `style.md`. Stage prototype uses the `.dark` tokens because practice and stage light favor a dark surface. Accent stays `--primary`. Tab uses Geist Mono.

## 11. Error and empty states

- No notes: say so, do not invent a tab.
- Weak note: `?`.
- Audio missing: transport disabled, tab still readable.

## 12. Testing and visual QA

- `npm run lint`, `typecheck`, `build`
- `npm run visual-qa` at four viewports
- Configured interactions only
- Manual review of spacing, alignment, hierarchy, element contrast

## 13. Acceptance criteria

Design milestone: prototype is inspectable, mock-labeled, screenshotted, and waiting for approval.

Epic complete only after approval, production tasks, parity notes, and fallback HTML still working.

## 14. Migration and fallback

`sp-uno stage` keeps writing HTML. React is not the default output in this epic.

## 15. Reference research

| Product | URL | Pattern kept |
|---|---|---|
| Songsterr | https://www.songsterr.com/help | Bottom transport, playhead, loop, speed |
| Soundslice | https://www.soundslice.com/help/en/player/basic/99/overview/ | Tab + lit notes, fretboard lights current and measure, slow without pitch change |
| Guitar Pro 8 | https://www.guitar-pro.com/docs/gp8/audio/playback/play | Play, loop, speed, count-in. Do not copy editor chrome |
| MuseScore Studio | https://handbook.musescore.org/sound-and-playback/playback-controls | Compact playback cluster, loop, metronome |
| TuxGuitar | https://www.tuxguitar.app/files/2.1.0/desktop/help/detail_markers_player.html | Highlight current note, count-in, training speed |

ui-ux-pro-max had no guitar or music-player UX hits. Dark OLED notes supported a dark practice surface, not neon styling. impeccable Operate mode: familiar tool chrome, restrained accent. taste-skill dashboard rule: start inside the task.

## 16. Design direction for approval

- Dark practice surface
- Current note and tab first
- Compact neck and scale above the tab
- Docked transport that reserves space
- Developer Mode behind a toggle
- Mock banner until engine wiring

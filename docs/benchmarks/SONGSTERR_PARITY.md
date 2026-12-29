# Songsterr practice-player parity

**Date:** 2026-12-29
**Source draft:** Songsterr practice-player benchmark, 2026-12-29
**Scope:** Local SP-Uno practice player. Catalogue, accounts, Plus, print, download, and YouTube original audio are not relevant.

Official Songsterr help, hotkeys, Plus, About, and Terms were used. Live player chrome was **not observed**: an automated request to the Songsterr site received HTTP 403. Where a behavior is not in the official pages, the Songsterr cell is **not documented**.

SP-Uno status after this seek slice is recorded in the last column. Host WAV proof uses `tests/fixtures/u1/clip2_phrase.wav`. The two newly added samples are absent (**BLOCKED**). UNO Q hardware audio is **BLOCKED**.

## Matrix

| ID | Feature | Songsterr | Source | Observed | Local match | SP-Uno after this slice |
|---|---|---|---|---|---|---|
| A1 | Play / pause | Space plays or pauses | help, hotkeys, terms | documented | Space toggles WAV play/pause | Implemented on React Stage Practice |
| A2 | Timeline | Help does not document a draggable timeline. About/Terms: player accompanies tab and indicates the current note | about, terms, hotkeys | **not documented** as a seek bar | Visible time readout and seek control tied to WAV duration | Seek control kept; hit target at least 32 px |
| A3 | Seek by drag / click | **Not documented** | help, hotkeys | **not documented** | Click or drag seek bar to set `audio.currentTime` | Implemented on `clip2_phrase.wav` |
| A4 | Seek by tab / beat | Double-click a beat to play from that beat. Left/Right move the cursor | help, hotkeys | documented | Click a tab column to seek to that note time. Arrows move by note | Click seeks to `t_on_s`. Double-click-to-play is not in this slice |
| A5 | Cursor sync | Player indicates the note being played. Green cursor. Bluetooth can lag | about, terms, help | documented | Drive playhead from `audio.currentTime` | Tab cursor follows playback time |
| A6 | Pause / resume | Space is play/pause. Separate resume control **not documented** | help, hotkeys | documented toggle; resume implied | Pause keeps current time | Existing Play/Pause path; Space uses it |
| A7 | Restart | Ctrl+Shift+Space repeats from last start. Shift+Space from beginning. Backspace to start or loop start | help, hotkeys | documented | Restart from beginning and from last start or loop start | Not in this slice |
| A8 | Loop return | Loop selected measures. L toggles loop. Backspace to loop start | plus, help, hotkeys | documented | Return to loop start without stopping | Existing loop wrap kept; seek re-locks loop bar |
| A9 | Auto scroll | Scroll when playback moves to a new line, only if needed | help, about, terms | documented | Follow current tab line | Existing React tab wrap; this slice does not restyle scroll |
| A10 | Manual scroll | Manual scroll does not jump back after five seconds | help | documented | Manual scroll must not fight playback | Not changed in this slice |
| A11 | Seek near end | **Not documented** | help, hotkeys | **not documented** | Clamp to duration; loop wraps | Clamp implemented |
| A12 | Missing duration | **Not documented** | help | **not documented** | Explicit error; do not invent duration | Existing engine error path kept |
| B1 | Speed | Plus. S opens speed. Alt+D / Alt+A / Alt+1-8 | plus, help, hotkeys, terms | documented | Slower and faster local WAV. Speed must not reset playhead | Existing 0.75x / 1x / 1.25x kept |
| B2 | Pitch preservation | Plus: speed without changing pitch | plus | documented | Keep guitar pitch when slowing or speeding | Existing pitch-preserving tempo kept |
| B3 | Loop by measures | Loop measures. L toggles. Shift+arrows move bounds | plus, help, hotkeys | documented | Loop a measure or range on the source timeline | Existing Loop and Loop bar kept |
| B4 | Count-in | C toggles count-in. Click count **not documented** | help, hotkeys | documented toggle; click count **not documented** | Optional count-in at practice tempo | Existing count-in kept |
| B5 | Metronome | N toggles metronome. Click sound **not documented** | help, hotkeys | documented toggle | Metronome follows playback clock | Existing Metro kept |
| B6 | Pitch shift | Shift Pitch / R / K for synth or notation | help, plus, hotkeys | documented | Local WAV stays concert pitch. Tuning/capo is the local control | Tuning and capo kept |
| B7 | Practice vs source tempo | Official pages describe playback speed, not a separate practice-BPM pair | plus, howtoreadtab, hotkeys | **not documented** as two tempos | Show source and practice tempo when source BPM is reliable | Existing epic 43 behavior kept |
| C1 | Track selection | Mixer / T / Alt+Shift+1-9 | help, hotkeys | documented | One local guitar WAV until multi-part sessions exist | One track |
| C2 | Solo | Plus Solo. Alt+M | plus, help, hotkeys, terms | documented | Solo waits for more than one part | Not applicable |
| C3 | Mute | M mutes current track | plus, help, hotkeys | documented | Mute WAV or equivalent practice mute | Existing Practice mute kept |
| C4 | Volume | **Not documented** as a named practice control | plus, hotkeys | **not documented** | Master volume is reasonable | Not in this slice |
| D1 | Readability | Six lines, low E bottom, fret numbers, rhythm, bars | howtoreadtab, help, about, hotkeys | documented | Readable staff, current-note cursor, `?` for weak notes | Existing tab kept; click-to-seek added |
| D2 | Tuning | Tuning shown near first measure | help, howtoreadtab | documented | Show tuning used for the displayed tab | Existing tuning kept |
| D3 | Capo | Player capo control **not documented** | help | **not documented** | If capo is shown, label it and keep frets relative | Existing capo kept |
| D4 | Fretboard | J shows or hides fretboard | howtoreadtab, hotkeys | documented | Fretboard follows current inferred note | Existing fretboard kept |
| D5 | Techniques | Hammer-on, bend, slide, and related marks | howtoreadtab, help | documented | Show techniques only when detected | Not in this slice |
| D6 | Shortcuts | Space, restart, arrows, Backspace, T, S, L, and others | help, hotkeys | documented | At least Space, seek arrows, loop, metronome, count-in, speed | Space and note arrows added |
| D7 | Editing | E toggles Tab Editor | help, hotkeys | documented | Local correction later | Not in this slice |
| E | Overall practice UX | Tab player synced to audio, with practice controls | about, plus, terms, help | documented | One practice surface: tab, cursor, play, seek, loop, pitch-preserving speed | Seek and keyboard parity for this slice |

## Not relevant

Catalogue, search, favorites, playlists, accounts, Plus billing, print, download, AI transcription quota, YouTube original audio, revisions, karaoke, voice control, and mobile offline cache.

## Open observation gaps

These remain **not documented** or not live-observed:

- Whether the website player has a draggable timeline.
- Exact count-in click count and loop-count-in behavior.
- Per-track volume UI.
- Capo marking on a published player page.
- End-of-file and missing-duration handling.
- Live layout of speed, loop, mixer, and fretboard on the current website player.

## Local P0 from this slice

1. Seek hit target at least 32 px.
2. Click and drag seek while paused and playing.
3. Tab click seek.
4. Space and arrow note seek.
5. Drag must not fight the animation frame.
6. Seek at start, middle, end, 0.75x, 1.25x, and with loop.
7. Transport stays in document flow. Play below the fold is recorded separately if it remains.

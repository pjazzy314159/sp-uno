# Spec: professional stage UI

**Status:** Approved
**Related:** `docs/plans/PLAN_STAGE_UI.md`, task 30. Demo playback is task 31.
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first.
- Spec before code.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- First gate is display. Resolution is later.
- Live Q Uno input is not part of this pass.

## 1. Goal

Show a dark stage monitor whose main picture is a graphic fretboard, with tab, notes, tempo, scale, and confidence. The neck is a diagram, not a wood photograph.

## 2. Flow

WAV -> existing stage transcription -> HTML stage page -> local browser.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Output | one HTML file |
| Frets drawn | 0 to 19 |
| Strings | 6, high E at the top |

## 4. Display

- SVG fretboard drawn as a flat diagram: nut, frets, and inlays at 3, 5, 7, 9, 12, 15, 17, 19. No wood grain.
- Selected note marked on the inferred string and fret.
- Other positions of the same MIDI shown as hollow squares.
- Low-confidence or unplaced notes stay `?` and do not light a fret.
- Tab staff, tempo, scale, and note list remain. The ASCII tab stays in the page as the measured record.
- Status text: `Live input: waiting for Q Uno`.
- Choosing a note in the list updates the fretboard. Without script, the first usable note is shown.

## 5. Tests

- Stage HTML contains tab, tempo, scale, `inferred`, fretboard SVG, and the waiting live-input line.
- Browser check of the generated page.

## 6. Checklist

- [x] Spec written before code.

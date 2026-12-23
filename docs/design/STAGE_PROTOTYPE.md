# Stage Practice prototype

**Date:** 2026-12-24
**Status:** Waiting for visual-direction approval
**Language:** English

## Design rationale

The practice job is to read tab, follow the playhead, see the neck, and repeat the phrase. The prototype uses a dark surface, one blue accent, a large current note, a compact scale and neck, a six-string tab, and transport after the tab so it cannot cover the staff.

Mock data is labeled on the page. The Rust engine is not connected.

## Layout

1. Mock banner
2. Header: Tune, Mirror, Developer
3. Current note and inferred string/fret
4. Scale panel
5. Graphic fretboard, frets 0-7
6. Tab with playhead
7. Transport: Play, seek, loop, practice, BPM, meter

## Interactions shown

- Play becomes Pause
- Developer opens a technical panel
- Mirror flips string order
- Practice hides every other column
- BPM plus and minus

## Remaining decisions

- Approve or reject the dark practice theme
- Whether transport should stay in document flow or dock after approval
- Meter editing stays display-only until engine wiring
- Production component split starts only after approval

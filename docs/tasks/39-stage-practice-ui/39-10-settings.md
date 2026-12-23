# Task 39-10 — Practice settings

**Status:** ready
**Depends on:** 39-07
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Add tuning, capo, mirror, practice mute, save line, tuner tones, and live status. Keep meter display-only.

## Files

- `web/src/stage/components/PracticeSettings.tsx`
- `web/src/stage/components/TunerPanel.tsx`
- `web/src/stage/StagePage.tsx`

## Acceptance

- Tuning select: Standard, Drop D, DADGAD. Displayed string/fret remaps. MIDI stays.
- Capo select: 0-7. Displayed fret numbers account for capo.
- Mirror flips tab labels and fretboard strings.
- Practice hides frets on alternating bars and marks those bars muted in the mock clock. Simulated pending engine audio.
- Save line downloads `sp-uno-tab-line.png` of the current tab line.
- Tune opens six open-string reference tones for the current tuning and capo.
- Live toggles status text. React does not post hops to `stage-live`. Status says the Q Uno jack is not connected and live hops stay on the generated HTML page.
- All selects and buttons meet the 32px target.

## Verification

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-settings
```

# Task 39-11 — Developer Mode

**Status:** ready
**Depends on:** 39-05
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Keep technical note data behind the Developer toggle.

## Files

- `web/src/stage/components/DeveloperPanel.tsx`

## Acceptance

- Panel is hidden until Developer is pressed.
- `#dev-toggle` sets `aria-pressed="true"` when open.
- Each note lists time, name, MIDI, Hz, confidence, inferred string/fret, and `ok`.
- ASCII tab is shown in the panel.
- Copy states that string choice is inferred and low confidence stays `?`.
- Weak notes remain `?` in the list.

## Verification

```text
npm run lint
npm run typecheck
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-developer
```

Configured Developer interaction must set `aria-pressed=true`.

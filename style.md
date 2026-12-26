# Style lock

This file is the visual contract for the SP-Uno web UI. Read it before creating or editing any component.

Stack: React, Vite, Tailwind CSS, Lucide, shadcn/ui. Tokens live in `web/src/index.css`.

## Direction

Minimal, clean, high contrast, generous whitespace. Quiet chrome, sharp type, one accent, thin borders.

The product surface is a musician practice tool. Tab, fretboard, playhead, tempo, and transport lead. Do not force a generic SaaS dashboard onto every screen.

- Prefer empty space over decoration.
- Prefer one focal action per view.
- Prefer shadcn/ui primitives over custom controls.
- Prefer Lucide icons at 16px, one color, aligned to the text.
- Keep the current note, tab line, and playhead readable while the musician is playing.

## Color

Neutral surfaces. One brand accent. Semantic red is reserved for errors and destructive actions.

| Role | Light | Dark | Token |
|---|---|---|---|
| Page | `#FFFFFF` | `#0A0A0A` | `--background` |
| Text | `#0A0A0A` | `#FAFAFA` | `--foreground` |
| Muted text | `#737373` | `#A3A3A3` | `--muted-foreground` |
| Hairline | `#E5E5E5` | `#FFFFFF` at 10% | `--border` |
| Accent | `#2563EB` | `#3B82F6` | `--primary` |
| Accent text | `#FFFFFF` | `#FFFFFF` | `--primary-foreground` |
| Danger | `#DC2626` | `#F87171` | `--destructive` |

Rules:

- Use `--primary` for the single accent: primary buttons, focus, selected state, links.
- Keep `--accent` as the shadcn hover surface. It is not a second brand color.
- Do not introduce extra hues for decoration, charts, or badges.
- Borders are 1px and use `--border`.
- Light mode is the default. Dark mode uses the `.dark` class and the same roles.

## Type

- Sans: Geist Variable.
- Mono: Geist Mono Variable, for tab, MIDI, Hz, and code.
- Body: 14px / 20px, weight 400.
- UI labels and buttons: 14px, weight 500.
- Section title: 16px, weight 600.
- Page title: 24px, weight 600, tracking tight.
- Do not use display sizes above 32px on product screens.
- Keep line length readable. Do not center long paragraphs.

## Spacing and shape

- Space on a 4px grid. Prefer 8px steps: 8, 12, 16, 24, 32, 48.
- Page padding: 16px on small screens, 24px from `md` up.
- Gap inside a group: 8px. Gap between groups: 16px or 24px.
- Radius is 8px (`--radius: 0.5rem`, `rounded-lg`). Use `rounded-xl` only for large panels.
- Do not mix pill buttons with square cards on the same screen.
- Shadows stay off unless a floating layer needs separation. Prefer a 1px border.

## Components

1. Read this file.
2. Follow `docs/design/WORKFLOW.md` before proposing a new screen.
3. Use an existing shadcn/ui component when one fits.
4. Add a missing primitive with the shadcn CLI. Do not restyle a raw HTML control to look like shadcn.
5. Build one section at a time.
6. After the section compiles, run the app in a browser and inspect desktop, laptop, tablet, and mobile screenshots before starting the next section.

Icons come from `lucide-react`. Pair an icon with a text label unless the control is a well-known icon button with an accessible name.

## Layout

- Start from a single column. Add columns only when the content needs them.
- Keep the main reading width near 720px to 1120px unless the view is a full-bleed tool.
- Stage Practice is a full-bleed practice tool. Use the viewport width with page padding so tab and neck can be scanned. Keep transport in document flow.
- Stage transport follows the tablature in normal document flow. Do not fix or stick it over the tab.
- Touch targets stay at least 32px. Prefer 36px or 40px for primary actions.
- Compact practice screens stack vertically. Tab and neck stay ahead of secondary controls.
- Stage tab uses six continuous string lines. Fret numbers sit on the line.
- Stage fretboard keeps a minimum diagram width of 880px and scrolls horizontally on small screens.
- Header uses Tuner for open-string tones. Settings use Instrument tuning for the guitar setup.

## Visual QA

A green build is not a visual pass. From `web/`, run:

```text
npm run visual-qa -- --url http://127.0.0.1:5173/ --name web-shell
```

Inspect 1440x900, 1280x800, 768x1024, and 390x844. Automated checks cover overflow, body contrast, control size, keyboard, focus, console errors, and configured interactions. Spacing, alignment, visual hierarchy, and element-level contrast stay manual review of the baseline screenshots. Keep screenshots in `web/.visual-qa/`. Do not commit them.

## Motion

- Use short opacity or color transitions, 150ms or less.
- Honor `prefers-reduced-motion`.
- Do not animate layout for decoration.

## Out of lock

The current `sp-uno stage` HTML page still uses its own warm dark palette. New React screens follow this file.

# Design-first UI workflow

**Date:** 2026-12-23
**Applies to:** React screens in `web/`, and any later restyle of host UI.
**Language:** English

A successful `npm run build` is not evidence of visual quality. Do not skip the browser pass.

## Required sequence

1. **Understand the user and task.** Read `PRODUCT.md`, `docs/USAGE.md`, and the current stage page. Name the musician job: read tab, see the neck, follow the playhead, change tempo, loop a bar, or practice.
2. **Research references.** Look at musician tools, not admin dashboards. Record 2 or 3 layout or interaction patterns that fit practice.
3. **Identify layout and interaction.** Decide what stays visible while playing: tab, neck, transport, tempo, meter. Put internals in Developer Mode.
4. **Write a short design proposal before code.** Include the user task, sections, empty/error states, and acceptance checks. Wait for approval when the change is a new stage plan.
5. **Define tokens and components.** Start from `style.md` and `web/src/index.css`. List needed shadcn primitives before writing custom controls.
6. **Implement with existing components.** Read `style.md`. Add missing primitives with the shadcn CLI. Build one section at a time.
7. **Run the app in a real browser.** Use the Vite server or the generated stage HTML. Do not judge from source alone.
8. **Inspect four viewports.** Desktop 1440x900, laptop 1280x800, tablet 768x1024, mobile 390x844.
9. **Record defects and fix them.** Separate automated checks from collected metrics and manual review.
10. **Repeat until the acceptance criteria pass.** Keep screenshots in `web/.visual-qa/`. Do not commit them.

## Visual QA coverage

Automated checks:

- horizontal overflow
- body contrast
- minimum control dimensions
- keyboard reachability
- focus indicators
- console errors
- explicitly configured interactions and their expected end state

Collected metrics:

- typography
- element dimensions and positions

Manual review of the baseline screenshots:

- spacing
- alignment
- visual hierarchy
- element-level contrast

The script captures the initial-state screenshot before keyboard or click actions. It interacts only with controls listed in `web/visual-qa.config.json`. A missing configured control is skipped. A present control must reach the expected state.

## Musician layout rules

- The page is a practice surface. Tab and fretboard lead. Chrome stays short.
- Playback, seek, loop, speed, and tempo stay reachable without covering the current bar.
- The playhead and current note must remain readable at arm's length.
- Compact screens stack vertically. Do not force a multi-column SaaS dashboard.
- String choice stays labeled as inferred. Low confidence stays `?`.

## Commands

From `web/`:

```text
npm run dev
npm run visual-qa -- --url http://127.0.0.1:5173/ --name web-shell
```

For a generated stage page, serve the repo root so fonts resolve, then point visual QA at that URL. Configured stage interactions are Play, which must become Pause, and Developer, which must set `aria-pressed` to `true`.

Playwright MCP remains the interactive path for click, Tab, and screenshot during agent work.

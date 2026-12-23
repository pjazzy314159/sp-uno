# PLAN_DESIGN_TOOLING

**Date:** 2026-12-23
**Status:** Plan for design workflow and visual QA. Product screens stay later.
**Language:** English

This plan stands beside `PLAN_WEB_UI.md` and `PLAN_STAGE_UI.md`. It does not change the transcription engine or the current stage HTML.

## Goal

Make later UI work design-driven, tool-assisted, and visually verified.

## Order

1. Write this plan and `docs/specs/38-design-tooling.md`.
2. Audit tools that are actually installed or reachable.
3. Write the workflow, audit, and UI roadmap.
4. Add a Playwright visual QA script for four viewports.
5. Run the script against the React shell and, if present, a local stage HTML page.
6. Update `AGENTS.md`, `style.md`, README, TREE, and TASK_OVERALL.

## Out of this pass

- Product stage, tab, or fretboard screens in React
- Replacing `sp-uno stage` HTML
- Engine changes
- Installing Chrome, Figma, axe, or Lighthouse

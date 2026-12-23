# PLAN_WEB_UI

**Date:** 2026-12-23
**Status:** Plan for the host web UI stack. Pages come later.
**Language:** English

This plan stands beside `PLAN_STAGE_UI.md`. Later screen work follows `PLAN_UI_ROADMAP.md` and `docs/design/WORKFLOW.md`. It does not change the transcription engine.

## Goal

Give the host a React UI toolchain and a locked visual system. The current stage page remains generated HTML until a later migration.

## Stack

- React + Vite + TypeScript in `web/`
- Tailwind CSS
- Lucide icons
- shadcn/ui
- Design lock: `style.md`

Vite is the bundler because the host UI is a local app, not a public SSR site.

## Order

1. Write this plan and `docs/specs/37-web-stack.md`.
2. Scaffold `web/` with the stack above.
3. Write `style.md` at the repo root.
4. Leave product pages unbuilt.
5. Update README, TREE, USAGE, and TASK_OVERALL.

## Out of this pass

- Replacing `sp-uno stage` HTML
- Building the stage, tab, or fretboard screens
- UNO Q live input
- Engine, onset, pitch, or fingering changes

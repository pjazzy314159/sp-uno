# Spec: web UI stack and design lock

**Status:** Approved
**Related:** `docs/plans/PLAN_WEB_UI.md`, task 37
**Updated:** 2026-12-23

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust engine stays.
- Spec before code. `cargo fmt`, `clippy`, and `test` must pass when native code changes.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- No YouTube download.

## 1. Goal

Add a host web UI toolchain beside the Rust workspace, and lock the visual system in `style.md`. This pass does not replace the generated stage HTML and does not build product pages.

Success: `web/` installs, typechecks, and builds. `style.md` sits at the repo root. shadcn/ui, Tailwind CSS, and Lucide are wired.

## 2. Architecture and data flow

```mermaid
flowchart LR
  wav[WAV] --> engine[RustEngine]
  engine --> html[GeneratedStageHTML]
  web[webViteApp] --> later[LaterStagePages]
```

- Engine: existing crates and `sp-uno` CLI.
- New UI shell: `web/` with React, Vite, TypeScript, Tailwind CSS, Lucide, shadcn/ui.
- Current `sp-uno stage` HTML path stays until a later task migrates it.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Dtype | f32 |
| Web bundler | Vite |
| UI library | React + shadcn/ui |
| CSS | Tailwind CSS |
| Icons | Lucide |
| Design lock | `style.md` at repo root |

## 4. Edge cases

- Do not convert the repo root into a Node-only project.
- Do not delete `crates/solver/src/stage.html` in this pass.
- Keep `web/node_modules` and `web/dist` out of git.
- Product pages wait for a later request.

## 5. Test plan

- [x] `web/` has React, Vite, Tailwind, Lucide, and shadcn/ui config.
- [x] `style.md` records palette, type, spacing, radius, and component rules.
- [x] From `web/`: install, typecheck, and production build succeed.
- [x] Native workspace still passes `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, and `cargo test --workspace` if native files change.

## 6. Checklist before code

- [x] Spec written before code.
- [x] Dependencies and toolchain named.
- [x] One logical commit.

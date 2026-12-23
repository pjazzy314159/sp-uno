# Task 39-13 — Regression and fallback

**Status:** ready
**Depends on:** 39-12
**Spec:** `docs/specs/39-stage-practice-ui.md`

## Scope

Confirm the Rust engine, CLI, and generated stage HTML still work. React stays an independent host page.

## Acceptance

- `crates/` and `crates/solver/src/stage.html` are unchanged by this epic's production commits.
- `sp-uno stage` still writes the existing HTML player.
- Generated HTML still exposes Play, seek, loop, Developer, and the warm stage page.
- React page remains labeled mock and is not the CLI default output.
- README, plan, spec, and task table record the production status and engine-integration limits.

## Verification

From repo root:

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

From `web/`:

```text
npm run lint
npm run typecheck
npm test
npm run build
npm run visual-qa -- --url http://127.0.0.1:5173/ --name stage-final
```

Generate a stage HTML file from a local fixture if one is available. If no licensed WAV is in git, confirm the renderer tests and that `stage.html` is unmodified.

# Task 39-22 — Polish docs, regression, and PR update

**Status:** pending
**Depends on:** 39-21
**Spec:** `docs/specs/39-stage-practice-polish.md`

## Scope

Update plans, README, epic table, and PR #4. Recheck the React page, Rust gates, and generated HTML fallback. Do not merge.

## Files

- `README.md`
- `docs/TASK_OVERALL.md`
- `docs/plans/PLAN_STAGE_PRACTICE_UI.md`
- `docs/plans/PLAN_UI_ROADMAP.md`
- `docs/tasks/39-stage-practice-ui/README.md`
- `docs/specs/39-stage-practice-ui.md`

## Acceptance

- Docs describe the polished practice surface and remaining mock limits.
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, and `cargo test --workspace` pass.
- `sp-uno stage` still writes the HTML fallback.
- PR #4 is updated. No new PR. No automatic merge.

## Verification

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

From `web/`, rerun lint, typecheck, test, build, and visual QA.

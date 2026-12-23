# Task 39-22 — Polish docs, regression, and PR update

**Status:** done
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

## Done

- Docs describe continuous tab staff, scrolling neck, honest scale states, grouped transport, and remaining mock limits.
- `cargo fmt --check`, `clippy -D warnings`, and `cargo test --workspace` passed.
- `crates/solver/src/stage.html` blob matches `origin/main`.
- `sp-uno stage tests/fixtures/u1/clip2_phrase.wav` still writes Play, seek, loop, and Developer.
- React visual QA at four viewports: 0 findings. Manual screenshot review covered pending scale, named scale, Tuner, Developer, and mobile neck scroll.
- Remaining limits: mock session, mock clock, inferred strings, no rhythmic stems, React is not the CLI default.

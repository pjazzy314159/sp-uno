# Agent Instructions — SP-Uno

Guitar audio to tab. Plans live in `docs/plans/`. Specs live in `docs/specs/`. Tasks live in `docs/TASK_OVERALL.md`.

Stack: native Rust workspace. Host first, then the same binary on Arduino UNO Q.

## Verify

From repo root, after native code changes:

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

Do not mark a task done if those checks fail.

## Guardrails

- State sample rate, hop, and dtype in specs and in code constants.
- WAV fixtures only when the license allows them in git.
- Scratch tests and temp files belong on a `test/...` branch.
- Do not commit `docs/internal/` or dataset audio.

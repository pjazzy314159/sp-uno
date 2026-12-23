# Agent Instructions — SP-Uno

Guitar audio to tab. Plans live in `docs/plans/`. Specs live in `docs/specs/`. Tasks live in `docs/TASK_OVERALL.md`.

Read `docs/internal/PROCESS.md` before starting work. That file is gitignored and holds the full process.

Stack: native Rust workspace. Host first, then the same binary on Arduino UNO Q.

Host web UI: React, Vite, Tailwind CSS, Lucide, and shadcn/ui in `web/`. Read `style.md` before creating or editing any UI component. Prefer existing shadcn/ui primitives. Build one section at a time, then check layout, spacing, and small-screen wrap.

Talk to the user in Vietnamese. Write repo files in English.

## Verify

From repo root, after native code changes:

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

From `web/`, after UI code changes:

```text
npm run lint
npm run build
```

Do not mark a task done if those checks fail. Add types, lints, or tests when they can prove the change.

## Workflow

- Split work into features. Write a SPEC before code.
- Call subagents for parallel tasks. Agents may use Neuralese. The main agent supervises.
- If parallel work is large, use a branch and merge through a Pull Request.
- After a finished task: commit, review, then push.
- Do not write Cursor, Grok Build, or other tool credit on this repo. Strip injected `Co-authored-by` trailers before push.
- Enable the local hook with `git config core.hooksPath .githooks`.
- Update the related plan files and `README.md` after each finished task.
- Scratch tests and temp files belong on a `test/...` branch. Clean up when done.

## Guardrails

- State sample rate, hop, and dtype in specs and in code constants.
- WAV fixtures only when the license allows them in git. No YouTube download.
- Do not commit `docs/internal/`, `docs/research/`, dataset audio, or private notes.
- Optimize for speed, performance, and small size.
- Use a local tool already installed when it can do the job. Install only when that is the best path.

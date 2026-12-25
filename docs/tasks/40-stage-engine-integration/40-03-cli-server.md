# Task 40-03 — stage-web CLI and local server

**Status:** pending
**Depends on:** 40-02
**Spec:** `docs/specs/40-stage-engine-integration.md`

## Scope

Add `sp-uno stage-web`. Write the session directory. Serve session and WAV on `127.0.0.1`. Leave `stage` and `stage-live` unchanged.

## Files

- `crates/cli/src/main.rs`
- `crates/cli/src/stage_web.rs`
- `.gitignore`

## Acceptance

- `--no-serve` writes `.sp-uno-stage/session.json` and `audio.wav`.
- Server binds localhost, supports Range, rejects `..`.
- `sp-uno stage` still writes HTML.

## Test plan

CLI fixture run and server unit tests.

## Done

A real WAV produces a session the browser can fetch.

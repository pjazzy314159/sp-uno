# Task 40-02 — Session JSON export

**Status:** pending
**Depends on:** 40-01
**Spec:** `docs/specs/40-stage-engine-integration.md`

## Scope

Export a versioned engine session from existing fingered notes. Escape JSON strings. Do not change transcription.

## Files

- `crates/solver/src/session.rs`
- `crates/solver/src/lib.rs`
- `crates/solver/src/stage.rs`

## Acceptance

- Schema version 1 includes duration, sample rate, hop, notes, ASCII tab, tempo, and scale line.
- Weak notes stay unplaced.
- Quotes in titles are escaped.

## Test plan

`cargo test -p sp-uno-solver`

## Done

Session JSON tests pass.

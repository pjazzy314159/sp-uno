# Spec: [feature or module name]

**Status:** Draft | Review | Approved
**Related:** `docs/plans/PLAN_UNO.md`, task id
**Updated:** YYYY-MM-DD

## Priority requirements

- Guitar audio to tab. Host first, then UNO Q. Native Rust.
- Spec before code. `cargo fmt`, `clippy`, and `test` must pass.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- No YouTube download. Measure F1, R, RSS, and time-to-first-tab.

---

## 1. Goal

- Problem in one sentence.
- Measurable success (accuracy, offline latency, clip length).

## 2. Architecture and data flow

```mermaid
flowchart LR
  A[Input] --> B[Processing]
  B --> C[Output]
```

- Components (host binary, UNO Q Linux, later ALSA).
- Intermediate formats (WAV, note events, tab text).

## 3. Signal and hardware parameters

| Parameter | Value / constraint |
|---|---|
| Sample rate | 48000 Hz |
| Frame / hop | samples |
| Dtype | f32 |
| Protocol | WAV file, later ALSA |
| Memory budget | board RAM, max buffer |

## 4. Edge cases

- Clip too short, clipping, noise, polyphony, bend.
- Missing USB hub, full eMMC, lost SSH.
- Fail closed versus degrade.

## 5. Test plan

- [ ] Unit: DSP on a known vector.
- [ ] Integration: WAV fixture to expected tab.
- [ ] Device, if applicable: latency and peak RSS.
- [ ] `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`.

## 6. Checklist before code

- [ ] Spec reviewed.
- [ ] Dependencies and toolchain named.
- [ ] One logical commit.

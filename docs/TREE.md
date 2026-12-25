# Folder tree

**Date:** 2026-12-23

```text
SP-Uno/
  crates/
    proto/       shared types, 48 kHz, hop 480, f32
    audio/       WAV decode, ring, fixtures
    fx/          conditioner for effected guitar
    separate/    DSP stem split
    dsp/         onset, pitch, tracker
    solver/      fingering, scale, tab
    score/       F1
    cli/         transcribe, separate, tab-live, stage
  web/           React Stage Practice UI, mock data until engine wiring
  style.md       web UI visual lock
  docs/
    ARCHITECTURE.md
    SYSTEM_DESIGN.md
    TREE.md
    design/      tooling audit, UI workflow, stage prototype notes
    plans/
    specs/
    research/    gitignored research notes
    measurements/
    tasks/
    tasks/39-stage-practice-ui/
    tasks/40-stage-engine-integration/
  data/datasets/ gitignored local audio
```

`fx` and `separate` are separate crates so the current tracker stays unchanged. The CLI chooses the clean path or the stem path.

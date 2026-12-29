# Task index

Each task is one spec-backed change. Scratch work lives on a `test/...` branch.

## Priority requirements

Guitar audio to tab. Host first, then UNO Q. Spec before code. Quality gates are `cargo fmt`, `cargo clippy`, and `cargo test`. 48 kHz, hop 480, f32. A wrong note is worse than a missing note. String choice is inferred. Stage path: immediate tab, full fretboard notes, tempo and meter, scale and finger advice, professional host screen. No YouTube download.

| ID | File | Status |
|---|---|---|
| 00 | [tasks/00-research.md](tasks/00-research.md) | done |
| 01 | [tasks/01-docs.md](tasks/01-docs.md) | done |
| 02 | [tasks/02-spec-audio.md](tasks/02-spec-audio.md) | done |
| 03 | [tasks/03-audio.md](tasks/03-audio.md) | done |
| 04 | [tasks/04-spec-dsp.md](tasks/04-spec-dsp.md) | done |
| 05 | [tasks/05-dsp.md](tasks/05-dsp.md) | done |
| 06 | [tasks/06-spec-tab.md](tasks/06-spec-tab.md) | done |
| 07 | [tasks/07-tab.md](tasks/07-tab.md) | done |
| 08 | [tasks/08-spec-score.md](tasks/08-spec-score.md) | done |
| 09 | [tasks/09-host-u1.md](tasks/09-host-u1.md) | host remeasure F1 1.000 on local real set |
| 10 | [tasks/10-u0-board.md](tasks/10-u0-board.md) | done |
| 11 | [tasks/11-board-u1.md](tasks/11-board-u1.md) | measured on ADB, F1 1.000 on local real set |
| 12 | [tasks/12-u2-u3.md](tasks/12-u2-u3.md) | board tab printed on ADB and SSH terminals |
| 13 | [tasks/13-u4.md](tasks/13-u4.md) | skipped, live hardware not confirmed |
| 14 | [tasks/14-usage.md](tasks/14-usage.md) | done |
| 15 | [tasks/15-u0-setup.md](tasks/15-u0-setup.md) | done |
| 16 | [tasks/16-u1-fix.md](tasks/16-u1-fix.md) | done |
| 17 | [tasks/17-stream-pyin.md](tasks/17-stream-pyin.md) | done |
| 18 | [tasks/18-bass-piano.md](tasks/18-bass-piano.md) | done |
| 19 | [tasks/19-product-direction.md](tasks/19-product-direction.md) | done |
| 20 | [tasks/20-screen.md](tasks/20-screen.md) | done |
| 21 | [tasks/21-stream-scale.md](tasks/21-stream-scale.md) | done |
| 22 | [tasks/22-fretboard.md](tasks/22-fretboard.md) | done |
| 23 | [tasks/23-tempo.md](tasks/23-tempo.md) | done |
| 24 | [tasks/24-scale.md](tasks/24-scale.md) | done |
| 25 | [tasks/25-stage.md](tasks/25-stage.md) | done |
| 26 | [tasks/26-song-samples.md](tasks/26-song-samples.md) | ran on copyright-free replacements |
| 27 | [tasks/27-fx.md](tasks/27-fx.md) | done |
| 28 | [tasks/28-separate.md](tasks/28-separate.md) | measured on copyright-free mixes |
| 29 | [tasks/29-realtime-tab.md](tasks/29-realtime-tab.md) | done |
| 30 | [tasks/30-stage-ui.md](tasks/30-stage-ui.md) | done |
| 31 | [tasks/31-stage-demo.md](tasks/31-stage-demo.md) | done |
| 32 | [tasks/32-stage-player.md](tasks/32-stage-player.md) | done |
| 33 | [tasks/33-scale-layout.md](tasks/33-scale-layout.md) | done |
| 34 | [tasks/34-scale-frame.md](tasks/34-scale-frame.md) | done |
| 35 | [tasks/35-dark-scale-stage.md](tasks/35-dark-scale-stage.md) | done |
| 36 | [tasks/36-stage-practice.md](tasks/36-stage-practice.md) | done |
| 37 | [tasks/37-web-stack.md](tasks/37-web-stack.md) | done |
| 38 | [tasks/38-design-tooling.md](tasks/38-design-tooling.md) | done |
| 39 | [tasks/39-stage-practice-ui/README.md](tasks/39-stage-practice-ui/README.md) | React mock UI polished; HTML fallback kept |
| 40 | [tasks/40-stage-engine-integration/README.md](tasks/40-stage-engine-integration/README.md) | engine session, WAV playback, HTML fallback kept |
| 41 | [tasks/41-stage-practice-acceptance/README.md](tasks/41-stage-practice-acceptance/README.md) | Phase A UI review; default migration locked |
| 42 | [tasks/42-tuning-capo-fingering/README.md](tasks/42-tuning-capo-fingering/README.md) | tuning and capo re-fingering from original events |
| 43 | [tasks/43-pitch-preserving-practice-tempo/README.md](tasks/43-pitch-preserving-practice-tempo/README.md) | pitch-preserving practice tempo |
| 44 | [tasks/44-stage-seek-playback.md](tasks/44-stage-seek-playback.md) | React seek hit target, tab click, Space and arrows without stealing focused controls |

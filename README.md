# SP-Uno

Guitar audio to tablature. The current work is a native Rust MVP: WAV in, note events, ASCII tab out. Bass tab and piano note names use the same mono engine.

Product target: Orange Pi Zero 3, described in [docs/plans/PLAN_A_01.md](docs/plans/PLAN_A_01.md).
Experiment board: Arduino UNO Q, described in [docs/plans/PLAN_UNO.md](docs/plans/PLAN_UNO.md).

A pass on the UNO Q is not a pass of the product gates.

## Layout

| Path | Role |
|---|---|
| `docs/plans/` | Product and MVP plans |
| `docs/research/` | Literature and architecture notes |
| `docs/ARCHITECTURE.md` | Crate map and runtime rules |
| `docs/SYSTEM_DESIGN.md` | File path and hop-order path |
| `docs/TREE.md` | Folder tree and crate split |
| `docs/TASK_OVERALL.md` | Numbered task index |
| `docs/specs/` | Implementation contracts |
| `docs/USAGE.md` | Display examples and host commands |
| `crates/` | Rust workspace |
| `web/` | React + Vite host UI shell |
| `style.md` | Web UI visual lock |
| `docs/design/` | Design tooling audit and UI workflow |

## Host build

Install a stable Rust toolchain, then from the repo root:

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo build --release -p sp-uno-cli
```

On Windows without the MSVC linker, use the `stable-x86_64-pc-windows-gnullvm` toolchain, add `rust-mingw`, put `rust-lld` on `PATH`, and set:

```text
RUSTFLAGS=-C linker=rust-lld -C link-self-contained=yes
```

Transcribe a WAV:

```text
cargo run --release -p sp-uno-cli -- transcribe path/to/clip.wav
```

Score a labeled clip:

```text
cargo run --release -p sp-uno-cli -- score path/to/clip.wav path/to/clip.labels.csv
```

## Board

Build and test on the Windows host first. Then copy an aarch64 build of the same source to the UNO Q and record F1, R, and peak RSS on the board. SSH is `ssh arduino@192.168.0.104`. Do not copy host timings onto the Orange Pi.

Show the tab on this PC screen:

```text
.\target\release\sp-uno.exe display path\to\clip.wav sp-uno-tab.html
```

## Fixtures

Unit tests use synthetic plucks generated in process. Real guitar WAVs stay local unless the license allows redistribution. Dataset audio under `data/datasets/` is gitignored.

## Web shell

From `web/`:

```text
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Read `style.md` and `docs/design/WORKFLOW.md` before changing a UI component. After UI changes, run browser visual QA. The current `web/` screen is the React Stage Practice UI. `?mock=1` loads labeled mock data. `sp-uno stage-web` serves an engine session and the original WAV. Tuning and capo changes call `POST /api/fingering` and do not retranscribe the WAV. Practice BPM changes WAV tempo with pitch preservation when the source BPM is known. The generated `sp-uno stage` HTML remains the fallback.

```text
cd web
npm run visual-qa -- --url http://127.0.0.1:5173/ --name web-shell
```

## Process

Each numbered task has a spec. Quality gates are `cargo fmt`, `cargo clippy`, and `cargo test`. Scratch work lives on a `test/...` branch.

Stage screen:

```text
.\target\release\sp-uno.exe stage path\to\clip.wav sp-uno-tab.html --bpm 120 --meter 4/4
.\target\release\sp-uno.exe stage-web path\to\clip.wav --bpm 120 --meter 4/4
.\target\release\sp-uno.exe stage-live 8766
```

The generated stage page uses a warm dark palette. The React Stage Practice UI lives in `web/` and follows `style.md`. Transport stays in document flow after the tab. Seek, tab click, Space, and arrow keys move the WAV playhead. Space and arrows stay available on the practice surface and do not override focused buttons, sliders, or tab notes. The tab is a six-string staff with continuous lines, bar edges from BPM and meter, and a playhead. A scale panel above the neck stays pending until three pitch classes are heard, then names the scale and highlights the root. Hear scale plays local reference tones. The fretboard keeps a minimum width of 880px, scrolls sideways on small screens, marks the current fret, scale tones, and alternate positions. Header Tuner opens open-string tones. Instrument tuning and capo sit above the neck. Mirror flips string order. Tab lines wrap, and the page scrolls vertically with the playhead. Transport groups playback, loop, tempo, and practice mute. The React page does not capture live input; use the generated HTML with `stage-live` for browser-mic hops. Save line downloads the current tab line. `stage-live` serves the page with byte-range audio and accepts browser-mic hops. Notes, Hz, and confidence sit in Developer Mode. The UNO Q jack is not connected yet. `stage-web` writes `.sp-uno-stage/session.json` and serves React on `127.0.0.1:8770`. Engine playback follows the WAV clock. Mock mode stays at `?mock=1`.

Mix path, after conditioning and DSP separation:

```text
.\target\release\sp-uno.exe separate path\to\clip.wav path\to\stems
.\target\release\sp-uno.exe tab-live path\to\clip.wav
```

The clean DI path stays on `transcribe` and `score`. Full-mix tabs are measurements, not a pass.

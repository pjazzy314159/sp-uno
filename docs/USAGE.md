# Usage and display

**Date:** 2026-12-23
**Engine:** `sp-uno` release binary
**Display:** terminal ASCII, plus an HTML page for this PC screen. The React Stage Practice UI in `web/` can load a labeled mock session or an engine session from `sp-uno stage-web`. It does not replace the HTML output.

## Priority requirements

Guitar audio to tab. Host first, then UNO Q. Spec before code. 48 kHz, hop 480, f32. A wrong note is worse than a missing note. String choice is inferred. No YouTube download.

## What the display shows

- Six tab lines, high E at the top, low E at the bottom.
- Fret numbers on the string chosen by the solver.
- MIDI names under the columns.
- A header that states standard tuning and that the string choice is inferred.
- `?` when a note cannot be placed or confidence is below 0.5.

A synthetic open-string run on this host printed:

```text
tuning: standard EADGBE, no capo
string choice is inferred, not observed
e|----------0---|
B|--------0-----|
G|------0-------|
D|----0---------|
A|--0-----------|
E|0-------------|
    E2  A2  D3  G3  B3  E4

notes: 6
R: 0.041
```

A synthetic phrase run printed:

```text
e|0-1-3---------|
B|--------------|
G|------4-5-7---|
D|--------------|
A|--------------|
E|--------------|
    E4  F4  G4  B3  C4  D4
```

After the onset-threshold change, the same real phrase run printed all six notes, including D4. See `docs/measurements/2026-12-22-u1-host-remeasure.md`.

The UNO Q printed the same real open-string and phrase tabs over ADB. See `docs/measurements/2026-12-23-u1-board.md`.

## Host commands

From the repo root:

```text
cargo fmt --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo build --release -p sp-uno-cli
.\target\release\sp-uno.exe transcribe tests\fixtures\u1\clip1_open_strings.wav
.\target\release\sp-uno.exe transcribe clip.wav bass
.\target\release\sp-uno.exe transcribe clip.wav piano
.\target\release\sp-uno.exe transcribe clip.wav guitar yin
.\target\release\sp-uno.exe score tests\fixtures\u1\clip1_open_strings.wav tests\fixtures\u1\clip1_open_strings.labels.csv
.\target\release\sp-uno.exe display data\datasets\u1-real\clip2_phrase.wav sp-uno-tab.html
.\target\release\sp-uno.exe stage data\datasets\song-samples\cc0-spanish-chords-01.wav sp-uno-tab.html --bpm 120 --meter 4/4
.\target\release\sp-uno.exe stage data\datasets\stage-demo\mono-reel.wav sp-uno-mono.html --bpm 120 --meter 4/4
.\target\release\sp-uno.exe stage data\datasets\stage-demo\em-pent-metal-solo.wav sp-uno-meter-34.html --bpm 152 --meter 3/4
.\target\release\sp-uno.exe stage data\datasets\stage-demo\em-pent-metal-solo.wav sp-uno-meter-68.html --bpm 152 --meter 6/8
.\target\release\sp-uno.exe stage-web tests\fixtures\u1\clip2_phrase.wav --bpm 120 --meter 4/4
.\target\release\sp-uno.exe stage-live 8766
.\target\release\sp-uno.exe separate data\datasets\song-samples\cc0-spanish-chords-14.wav data\datasets\song-samples\stems-cc0-14
.\target\release\sp-uno.exe tab-live data\datasets\song-samples\cc0-spanish-chords-14.wav
```

Open `http://127.0.0.1:8770/` after `stage-web`. That server binds localhost, serves the React build from `web/dist`, and exposes `/api/session`, `/api/audio`, and `POST /api/fingering`. A tuning or capo change posts `{ "tuningId": "dropd", "capo": 2 }` and receives new string/fret positions from the original note events. A successful change rewrites `session.json` atomically. If that write fails, the API returns 500 and the previous session file stays in place. Tab frets stay relative to the capo. The fretboard uses physical frets. WAV Range requests read only the requested slice. Invalid ranges return 416. HEAD returns headers without a body. Mock UI stays at `http://127.0.0.1:5173/?mock=1`. When the source BPM is reliable, Practice BPM changes WAV tempo through `playbackRate` with pitch preservation. If the source BPM is unknown, relaunch `stage-web` with `--bpm N`.

Open `http://127.0.0.1:8766/sp-uno-meter-34.html` or `http://127.0.0.1:8766/sp-uno-meter-68.html` after `stage-live`. That server supports audio seek. The page uses a warm dark palette. A scale card above the neck names the scale and lists its notes. Click the card to hear the scale. Mirror, capo, and tuning remap the displayed frets. The neck draws one scale frame and a dashed next-box hint. Tab lines wrap on bar ends, and the playhead moves the page vertically. Play counts in one bar, then starts. Loop bar repeats the current bar. Practice hides frets and mutes every second bar. Save line downloads a PNG of the current tab line. Live uses the browser mic and prints `Live input: browser mic. Q Uno jack not connected.` Developer Mode holds the note list, Hz, confidence, and ASCII tab.

Bass prints four tab lines. Piano prints timed note names. Guitar remains the default.

`separate` writes `guitar.wav`, `bass.wav`, and `perc.wav`. `tab-live` conditions the file, takes the guitar stem, and prints notes in hop order. Latency is printed and is not a fail gate.

On Windows without the MSVC linker, use the `stable-x86_64-pc-windows-gnullvm` toolchain, add `rust-mingw`, put `rust-lld` on `PATH`, and set:

```text
RUSTFLAGS=-C linker=rust-lld -C link-self-contained=yes
```

## What is not a pass

- A synthetic F1 of 1.000 does not close U1.
- A UNO Q measurement does not pass product gates G0a, G0b, or G0c.
- A number that was not measured is not a result.

## Board

UNO Q is temporary lab hardware. The Windows binary does not run on the board. Build an aarch64 Linux binary from the same source, copy it with ADB or SSH, and print the tab on that terminal.

```text
adb push sp-uno /home/arduino/sp-uno/sp-uno
adb shell "chmod 755 /home/arduino/sp-uno/sp-uno"
adb shell "/home/arduino/sp-uno/sp-uno transcribe /home/arduino/sp-uno/u1-real/clip2_phrase.wav"
```

SSH works as `ssh arduino@192.168.0.104` or `ssh arduino@uno-q.local` after the board password is set. Setup notes live in `docs/measurements/` and `docs/plans/PLAN_UNO.md`.

YouTube download is out of scope. Use a WAV you have the right to use.

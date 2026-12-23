# PLAN_UNO — Guitar audio to tab, MVP on Arduino UNO Q

**Version:** 0.6
**Date:** 2026-12-23
**Language:** English
**Status:** Host and UNO Q file path measured over SSH. Usage: `docs/USAGE.md`. Research summary: `docs/research/SUMMARY.md`.
**Board on hand:** Arduino UNO Q. This is the experiment board, not the product board.
**Parent product plan:** `docs/plans/PLAN_A_01.md` (Orange Pi Zero 3, analog front end, product gates). That plan stays the product target. This file is the path that tests signal processing on hardware already owned.

## Priority requirements

These stay in force for every task.

- Guitar audio to tab. Host first, then UNO Q. Native Rust.
- Spec before code. `cargo fmt`, `clippy`, and `test` must pass.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. String choice is inferred.
- Stage use: immediate tab, full chromatic fretboard notes, tempo and meter, scale and finger advice, professional host screen.
- No YouTube download. Measure F1, R, RSS, and time-to-first-tab.

---

## 1. Goal

Build the smallest loop that proves the idea:

1. Input: electric-guitar audio. A WAV file is enough.
2. Processing: turn that audio into note events, then into string and fret.
3. Output: show the tab.

The first version is asynchronous. The clip is loaded, then transcribed, then drawn. Hard realtime tab, while the note is still sounding, is out of scope.

Success for this MVP is a person loading a short clean phrase and reading a tab that names the right notes, on the host first and then on the UNO Q, with no new purchase required for the file-based path.

---

## 2. What the UNO Q is, and what it is not

Checked against the Arduino UNO Q datasheet and user manual (QRB2210 + STM32U585):

| Item | UNO Q | Why it matters here |
|---|---|---|
| Linux CPU | Qualcomm QRB2210, 4× Cortex-A53, up to 2.0 GHz | Same core family as the product H618, higher clock |
| RAM / storage | 2 GB + 16 GB eMMC, or 4 GB + 32 GB eMMC | Confirm the SKU on the board before any memory gate |
| OS | Debian Linux | SSH, ALSA, and a normal aarch64 userspace are available |
| Real-time MCU | STM32U585, Cortex-M33, up to 160 MHz | Not used for the MVP transcription path |
| Display | USB-C DisplayPort Alt Mode via ANX7625 | A monitor can show the tab. The 8×13 LED matrix cannot |
| USB | One USB-C port, PD sink, host/device role switch | A powered hub is required before a USB audio device and a display can be attached together |
| Product board | Not an Orange Pi Zero 3, and not the analog front end | A pass on UNO Q is not a pass of G0a or G0b in `PLAN_A_01.md` |

On 2026-12-23 the board in hand measured as the 4 GB / 32 GB SKU, Debian 13, aarch64. See `docs/measurements/2026-12-23-u0-board.md`.

SSH is `ssh arduino@uno-q.local` or `ssh arduino@192.168.0.104`. On 2026-12-23 Wi-Fi SSH succeeded. See `docs/measurements/2026-12-23-u0-setup.md`.

---

## 3. Scope

### In scope

- Load a mono guitar WAV, or record one if a class-compliant USB audio device is already owned.
- Detect onsets and pitch.
- Assign a playable string and fret for a declared tuning. Default: guitar, standard tuning, no capo.
- Render the result as ASCII tab, one phrase at a time.
- Measure processing time, peak RAM, binary size, and note accuracy on a small fixed set of clips.
- Keep every measurement in a dated note. A number that was not measured is not a result.

### Out of scope for this MVP

- Buying an Orange Pi Zero 3, PCM1808, TLV2372, or a PCB.
- Analog noise floor, THRU, PAD, and I2S slave on the H618.
- Hex pickup and the bench rig.
- Product UI, touch, session library, MIDI export, Guitar Pro export.
- Stem separation, Basic Pitch, FretNet.
- Using the STM32 ADC, the LED matrix, or the MCU as the guitar input.
- Shipping, pricing, and the 13-week product roadmap.
- YouTube downloaders and Songsterr crawlers.

Single-note phrases are the MVP. Chords are recorded as a later flag, not as a promise of this plan.

Bass and piano may use the same mono engine. Bass prints four-line tab. Piano prints timed note names. Piano chords stay later.

---

## 4. Safety and signal rules

- Do not connect a guitar, especially a humbucker or a boosted signal, to an STM32 analog pin. The MCU ADC is not a guitar front end.
- The file path needs no analog circuit: the WAV is already digital.
- A live guitar path, if used, goes through a class-compliant USB audio interface that Linux ALSA can open with no vendor driver. The interface input must be rated for an instrument-level signal.
- Prefer a clean DI, before distortion. Distortion is a separate, harder test and is not an MVP gate.
- One instrument, one channel. Stereo files are mixed to mono, and the choice is written down.

---

## 5. Pipeline

```
WAV file  ──► decode, mono, f32, 48 kHz
                 │
USB audio ───────┘   (optional, only if the interface is already owned)
                 │
                 ▼
           high-pass ~40 Hz
                 │
                 ▼
           SuperFlux onset
                 │
                 ▼
           settle, then pYIN (YIN fallback)
                 │
                 ▼
           note events: start, duration, MIDI pitch, confidence
                 │
                 ▼
           Viterbi fingering: string + fret, standard tuning
                 │
                 ▼
           ASCII tab on stdout or the SSH terminal
```

Rules carried over from `PLAN_A_01.md`, scaled down to this MVP:

- Capture, if live audio is used, is not blocked by transcription.
- A wrong note is worse than a missing note. Notes under the confidence threshold are marked, not invented.
- No beat grid is inferred from free playing. The MVP tab is free-time.
- Fingering prefers a low, playable position. The same pitch can sit on more than one string, so the tab is a playable guess. The display must say that.

Engine:

- Native Rust workspace. One release binary, `sp-uno`.
- Same CLI on Windows and UNO Q.
- Host measurement first, then the same binary on the board.
- FFT: `realfft` / `rustfft`. No FFTW, no aubio, no Python on the hot path.

Pitch method:

- First method: pYIN.
- Fallback: YIN, only if measured R on UNO Q misses the budget. Write the fallback next to the measurement.
- Basic Pitch is the comparison method after the monophonic tab is readable, and only if the model file is already available. This plan does not download it.

Segment length, if the clip is long: 10 seconds, same idea as the product plan. A short phrase may be processed as one segment.

---

## 6. Output

The MVP output is ASCII tab, six lines, time left to right, fret numbers on the string that the solver chose. Example shape only:

```
e|--0-----3--|
B|-----------|
G|-----------|
D|-----------|
A|-----------|
E|-----------|
   E4    G4
```

Requirements:

- String order is high E at the top, low E at the bottom.
- Each note shows its fret. The MIDI name may be printed under the column for checking.
- A note the solver cannot place is shown as `?`, not as a guessed fret.
- The screen states tuning, and states that the string choice is inferred.
- If no monitor is attached, the same tab is printed on the SSH terminal.

The LED matrix is not an output for this plan.

Current host display examples and commands are in `docs/USAGE.md`.

Host remeasure after the onset-threshold change: `docs/measurements/2026-12-22-u1-host-remeasure.md`.

Board U1 on 2026-12-23: `docs/measurements/2026-12-23-u1-board.md` and `docs/measurements/2026-12-23-u1-board-ssh.md`. The tab printed on the ADB and SSH terminals. The host screen page is `sp-uno display`.

---

## 7. Scoring protocol

A detected onset matches a reference onset when the absolute time error is at most 50 ms. Each reference onset matches at most one detection. Greedy match by nearest time.

A note match requires an onset match and the same MIDI pitch.

- F1 onset = 2PR / (P+R) on onset matches.
- F1 note = 2PR / (P+R) on onset-and-pitch matches.
- R = processing time / audio duration.

Product targets from `PLAN_A_01.md`, used only as comparison targets:

- F1 onset ≥ 0.90 and F1 note ≥ 0.85 on clean mono DI.
- R ≤ 0.7.

This MVP records the measured F1, R, peak RSS, and binary size. It does not declare the product gates passed.

---

## 8. Gates

Do these in order. Do not buy product hardware because a later gate looks attractive.

| Gate | What is done | Pass condition |
|---|---|---|
| U0 | Identify the board | Record RAM, eMMC size, `uname -m` = aarch64, Debian version |
| U1 | File in, notes out | On a fixed set of clean single-note clips, onset and pitch are scored. The set, the method, and the scores are written down |
| U2 | Notes to tab | The same clips produce ASCII tab. Every detected note is either a fret on one string or `?` |
| U3 | Show it | The tab from U2 is visible on a monitor or the SSH terminal |
| U4 | Optional live input | Only if a USB audio device and a powered hub are already owned |

Host U1 runs first. Board U1 repeats the same clips and the same binary.

Clock note, kept as a hypothesis: UNO Q A53 cores are rated up to 2.0 GHz and the H618 up to 1.5 GHz. A measured `R_uno` must not be copied onto the Orange Pi.

---

## 9. Test clips

Minimum set before U1 is called done:

| Clip | Content | Purpose |
|---|---|---|
| 1 | Open strings, one at a time, clean | Pitch sanity, low E through high E |
| 2 | Single-note phrase, frets 0–5, clean | Onset plus fingering in first position |
| 3 | Same phrase, a few dB quieter | Confidence and missed onsets |
| 4 | 20–30 s of silence, then one note | False onsets |

Each clip has a hand-written note list: onset time, MIDI pitch. Without that list, U1 cannot be scored.

Allowed sources: synthetic plucks for unit tests; GuitarSet or IDMT used locally and kept out of git; the user's own recordings; a WAV the user already has the right to use. Synthetic audio alone cannot close U1.

---

## 10. Order of work

1. Research notes and summary.
2. Docs, architecture, numbered tasks.
3. Specs, then the Rust workspace.
4. Host U1.
5. U0, then the same binary on UNO Q.
6. U2 and U3.
7. U4 only with hardware already owned.
8. Only after U1–U3 have measured numbers, decide whether the Orange Pi Zero 3 purchase is still the next hardware step.

---

## 11. Decisions

| Decision | Choice |
|---|---|
| Experiment board | Arduino UNO Q |
| Product board | Orange Pi Zero 3, not purchased by this plan |
| First input | WAV file |
| First output | ASCII tab |
| First phrases | Single-note, clean, standard tuning |
| Engine | Native Rust binary |
| MCU and LED matrix | Unused in the MVP |
| Language of project documents | English |

---

## 12. Open checks

- USB Ethernet is still unused. Wi-Fi SSH is the current network path.
- No board monitor is attached. The host HTML page is the screen path.
- No class-compliant USB audio device is attached.

Measured board identity is in `docs/measurements/2026-12-23-u0-board.md`.

---

*End of PLAN_UNO v0.6. Datasheet ratings stay labeled as ratings. Board numbers live in the dated measurement notes.*

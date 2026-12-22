# PLAN_UNO — Guitar audio to tab, MVP on Arduino UNO Q

**Version:** 0.1
**Date:** 2026-12-22
**Language:** English
**Status:** Plan only. No implementation in this step.
**Board on hand:** Arduino UNO Q. This is the experiment board, not the product board.
**Parent product plan:** `PLAN_A_01.md` (Orange Pi Zero 3, analog front end, product gates). That plan stays the product target. This file is the zero-extra-hardware path to test signal processing first.

---

## 1. Goal

Build the smallest loop that proves the idea:

1. Input: electric-guitar audio. A WAV file is enough. A YouTube clip may be used only as a personal test sample, and only if the user has the right to use that audio. The plan does not include a downloader.
2. Processing: turn that audio into note events, then into string and fret.
3. Output: show the tab.

The first version is asynchronous. The clip is captured or loaded, then transcribed, then drawn. Hard realtime tab, while the note is still sounding, is out of scope.

Success for this MVP is a person playing or loading a short clean phrase and reading a tab that names the right notes, on the UNO Q, with no new purchase required for the file-based path.

---

## 2. What the UNO Q is, and what it is not

Checked against the Arduino UNO Q datasheet and user manual (QRB2210 + STM32U585):

| Item | UNO Q | Why it matters here |
|---|---|---|
| Linux CPU | Qualcomm QRB2210, 4× Cortex-A53, up to 2.0 GHz | Same core family as the product H618, higher clock |
| RAM / storage | 2 GB + 16 GB eMMC, or 4 GB + 32 GB eMMC | Confirm the SKU on the board before any memory gate |
| OS | Debian Linux | SSH, ALSA, and a normal aarch64 userspace are available |
| Real-time MCU | STM32U585, Cortex-M33, up to 160 MHz | Not used for the MVP transcription path |
| Display | USB-C DisplayPort Alt Mode via ANX7625. A USB-C dongle can expose HDMI | A monitor can show the tab. The 8×13 LED matrix cannot |
| USB | One USB-C port, host/device role switch | A powered hub is required before a USB audio device and a display can be attached together |
| Product board | Not an Orange Pi Zero 3, and not the analog front end | A pass on UNO Q is not a pass of G0a or G0b in `PLAN_A_01.md` |

Unknown until measured on the board in hand: exact RAM size, free eMMC, Debian image version, and whether a USB-C hub and a monitor are already available. Those are checks, not assumptions.

---

## 3. Scope

### In scope

- Load a mono guitar WAV, or record one if a class-compliant USB audio device is already owned.
- Detect onsets and pitch.
- Assign a playable string and fret for a declared tuning. Default: guitar, standard tuning, no capo.
- Render the result as ASCII tab, one phrase at a time.
- Measure processing time, peak RAM, and note accuracy on a small fixed set of clips.
- Keep every measurement in a dated note. A number that was not measured is not a result.

### Out of scope for this MVP

- Buying an Orange Pi Zero 3, PCM1808, TLV2372, or a PCB.
- Analog noise floor, THRU, PAD, and I2S slave on the H618.
- Hex pickup and the bench rig.
- Product UI, touch, session library, MIDI export, Guitar Pro export.
- Stem separation.
- Using the STM32 ADC, the LED matrix, or the MCU as the guitar input.
- Shipping, pricing, and the 13-week product roadmap.

Single-note phrases are the MVP. Chords are recorded as a later flag, not as a promise of this plan.

---

## 4. Safety and signal rules

- Do not connect a guitar, especially a humbucker or a boosted signal, to an STM32 analog pin. The MCU ADC is not a guitar front end.
- The file path needs no analog circuit: the WAV is already digital.
- A live guitar path, if used, goes through a class-compliant USB audio interface or USB sound card that Linux ALSA can open with no vendor driver. The interface input must be rated for an instrument-level signal. A line input or a mic input is not assumed to be safe or correct for a guitar.
- Prefer a clean DI, before distortion. Distortion is a separate, harder test and is not an MVP gate.
- One instrument, one channel. Stereo files are mixed or the louder channel is kept, and the choice is written down.

---

## 5. Pipeline

```
WAV file  ──► decode, mono, 48 kHz
                 │
USB audio ───────┘   (optional, only if the interface is already owned)
                 │
                 ▼
           onset + pitch
                 │
                 ▼
           note events: start, duration, MIDI pitch, confidence
                 │
                 ▼
           fingering: string + fret, standard tuning
                 │
                 ▼
           ASCII tab on the display or the SSH terminal
```

Rules carried over from `PLAN_A_01.md`, scaled down to this MVP:

- Capture, if live audio is used, is not blocked by transcription.
- A wrong note is worse than a missing note. Notes under the confidence threshold are marked, not invented.
- No beat grid is inferred from free playing. The MVP tab is free-time: notes in time order, no bar lines unless the clip has a known click.
- Fingering prefers a low, playable position. The same pitch can sit on more than one string, so the tab is a playable guess, not a claim that the player used that string. The display must say that.

Pitch method for the MVP:

- Start with a monophonic method (YIN or equivalent) because the MVP phrases are single-note and the method needs no model download beyond what the experiment already allows.
- Basic Pitch is the comparison method, not the first dependency. It is tried only after the monophonic path produces a readable tab, and only if the model file is already available to the project. This plan does not download it.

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

- String order is high E at the top, low E at the bottom, matching ordinary guitar tab.
- Each note shows its fret. The MIDI name may be printed under the column for checking.
- A note the solver cannot place is shown as `?`, not as a guessed fret.
- The screen states tuning, and states that the string choice is inferred.
- If no monitor is attached, the same tab is printed on the SSH terminal. A missing monitor does not block the MVP.

The LED matrix is not an output for this plan.

---

## 7. Gates

Do these in order. Do not buy product hardware because a later gate looks attractive.

| Gate | What is done | Pass condition |
|---|---|---|
| U0 | Identify the board | Record RAM, eMMC size, `uname -m` = aarch64, Debian version. No code yet beyond reading those facts |
| U1 | File in, notes out | On a fixed set of clean single-note DI clips, onset and pitch are scored. The set, the method, and the scores are written down. No threshold is declared passed until it is measured |
| U2 | Notes to tab | The same clips produce ASCII tab. Every detected note is either a fret on one string or `?`. Standard tuning, no capo |
| U3 | Show it | The tab from U2 is visible on a monitor or the SSH terminal |
| U4 | Optional live input | Only if a USB audio device and a powered hub are already owned. Play a short clean phrase, get a tab. Skip this gate if the hardware is not already on the desk |

Reference numbers from `PLAN_A_01.md`, used only as targets to compare against, not as results already achieved:

- Product note targets there are F1 onset ≥ 0.90 and F1 note ≥ 0.85 on clean mono DI.
- Product speed target there is R ≤ 0.7, where R = processing time / audio duration.

This MVP records the measured F1 and the measured R on the UNO Q. It does not declare the product gates passed.

Clock note, kept as a hypothesis: the UNO Q A53 cores are rated up to 2.0 GHz and the H618 up to 1.5 GHz, about 1.33× on clock alone. A measured `R_uno` must not be copied onto the Orange Pi. Any scale factor is written next to the measurement as an estimate, and the Orange Pi is measured later on its own board.

UNO Q results also do not stand in for H618 thermals, H618 I2S slave, analog noise floor, or microSD stall behavior. The UNO Q stores data on eMMC.

---

## 8. Test clips

Minimum set before U1 is called done:

| Clip | Content | Purpose |
|---|---|---|
| 1 | Open strings, one at a time, clean | Pitch sanity, low E through high E |
| 2 | Single-note phrase, frets 0–5, clean | Onset plus fingering in first position |
| 3 | Same phrase, a few dB quieter | Confidence and missed onsets |
| 4 | 20–30 s of silence, then one note | False onsets |

Each clip has a hand-written note list: onset time, MIDI pitch. Without that list, U1 cannot be scored.

YouTube audio, if used, is converted to WAV by the user before the experiment. The plan does not fetch it. Prefer the user's own guitar recording when one exists.

---

## 9. Order of work

1. Write this plan. Stop. No crate, no install, no board session in this step.
2. U0: read the board identity.
3. Prepare the four clips and their hand labels.
4. U1, then U2, then U3.
5. U4 only with hardware already owned.
6. Only after U1–U3 have measured numbers, decide whether the Orange Pi Zero 3 purchase in `PLAN_A_01.md` is still the next hardware step.

---

## 10. Decisions

| Decision | Choice |
|---|---|
| Experiment board | Arduino UNO Q, because it is the Linux board already owned |
| Product board | Still Orange Pi Zero 3, unchanged, and not purchased by this plan |
| First input | WAV file |
| First output | ASCII tab |
| First phrases | Single-note, clean, standard tuning |
| MCU and LED matrix | Unused in the MVP |
| Language of project documents | English |
| Chat language | Vietnamese, outside these files |

---

## 11. Open checks

These are not decided by reading a datasheet:

- Which UNO Q SKU is on the desk, 2 GB or 4 GB.
- Whether a monitor and a USB-C dongle are already available.
- Whether a class-compliant USB audio device is already available.
- Whether the Debian image on the board already has the tools the later implementation will need. Nothing is installed by this plan.

---

*End of PLAN_UNO v0.1. Numbers named here are targets or datasheet ratings, not measurements from this board.*

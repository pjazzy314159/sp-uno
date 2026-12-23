# PLAN_A_01 — Realtime tab (async) for musicians
**Version:** 3.9
Language: English (translated from the Vietnamese v3.3 text)
**Date:** 2026-12-23
**Status:** Product plan. Current algorithm experiment is the host / UNO Q Rust slice in `docs/plans/PLAN_UNO.md`.
**Scope:** Product A (tab shown while playing, or immediately after) + B (recall the segment just played). C (stem separation) lives only on the roadmap, not in v1.

---

## 0. Changelog

### 0.1 v1 → v2

| # | v1 | v2 | Why |
|---|---|---|---|
| 1 | "Realtime, 100–250ms latency" | **Async: segment closes → process → show a few seconds later** | Drop the realtime-audio constraint → drop the fancy audio chip, RTOS, jitter <1ms |
| 2 | Orange Pi Zero 2W (1–1.5GB) | **Orange Pi Zero 3 (2GB)** | Zero 2W has no USB-A → touch + supply have to go through a hub |
| 3 | Tauri 2 + alphaTab | **Custom DRM/KMS renderer (tiny-skia + swash)** — Slint is only a fallback | Tauri 2 eats 180–350MB RAM. Slint has a license problem for embedded (see **§5.3**) |
| 4 | Rust core + C++ XNNPACK wrapper | **100% Rust, `ort` + `load-dynamic` + XNNPACK EP** | One toolchain when cross-compiling aarch64 |
| 5 | ADC PCM1808 stereo | **v0: PCM1808 stereo. v1: 6 channels via RP2040 → USB UAC2** | See §4.4 |
| 6 | BOM 1.31–1.51M | **Real BOM ~2.08M** | The old bill missed the PCB, heatsink, supercap, laser-cut face, adapter, analog LDO |
| 7 | LM2596 buck | **MP1584 + LC** | LM2596 runs at 150kHz; harmonics fall in the audio band |
| 8 | Hex = "phase 4" | **Hex is the bench rig for the dataset, built in week 1** | Ground truth does not have to live in the product |
| 9 | No gate | **Gate 0 before any line of Rust is written** | Validate the signal first; do not build the case yet |

### 0.2 v2 → v3 (after review)

| # | v2 | v3 | Why |
|---|---|---|---|
| 10 | `staging` on tmpfs, `rename()` onto /data | **staging lives on the same partition as /data** | `rename()` across filesystems = `EXDEV`, atomicity is lost → power loss during the copy = a damaged file |
| 11 | Supercap 0.1F "enough for 1.5s" | v3.2: DROP supercap in v0 → optional in v1.1. Data consistency is guaranteed by software (§3.3, §8 NFR-11) | 0.1F holds only 0.24J → a 5W load is empty after ~47ms. Even 2×5F is NOT required: fsync + re-index is enough |
| 12 | ADC slave, MCLK from an external osc | **ADC = I2S master (SCKI 12.288MHz), Pi = slave** | BCK/LRCK from the Pi while SCKI comes from another osc = two clock domains → periodic sample slip, clicks, drifting timestamps |
| 13 | Viterbi solver, one note at a time | **Cluster onset + beam tuple + chord-level DP** | Sequential Viterbi cannot represent "3 notes at once", so every physical chord constraint is void |
| 14 | No analog THRU | **A separate THRU buffer, 0ms, fully independent of the ADC** | On stage the amp must get sound even if the Pi hangs. This is a safety requirement, not a feature |
| 15 | No 5V analog rail + ADC pin mode | **A separate 5V LDO for VCC, a separate 3.3V LDO for DVDD, strap table MD0/MD1/FMT** | Taking VCC from the shared buck injects digital noise straight into a 24-bit ADC |
| 16 | "export Guitar Pro for 0" | **v0/v1: MIDI + JSON. Guitar Pro/MusicXML = v1.1 (+1 week), outside the 13-week roadmap** | The old text contradicted §14 |
| 17 | G0 was one gate | Split G0a (Pi only, measure metric R) and G0b (analog: noise, overrun) | G0a does not require buying any analog part |
| 18 | BOM as 1 table | 3 tables: buy now / after G0a / optional v1.1 | Do not buy ahead of knowing R |
| 19 | THRU buffer TL072-C | Passive divider, 4.7k from the input node | One less op-amp + 5 parts; the amp still has sound on power loss |
| 20 | 9V supply + 4-rail buck | Devkit is pure 5V USB-C; 9V only on rev A (not decided) | One less buck module + 1 adapter |
| 21 | TL072CD ×2 | TL072CD ×1 (A input buffer, B level shift) | Enough channels once THRU became passive |
| 22 | TL072 ±9V, 2-stage buffer | 1 stage TLV2372CD RRIO, 5V supply, bias 2.5V | TL072 minimum supply ±3.5V → the common-mode range on a single 5V rail is empty, so it does not work |
| 23 | PAD "3-pin jumper, remove jumper = 0dB", resistors 3k3+1k | header 1×4 (0dB/COM/−10/−20), 220Ω+100Ω and 620Ω+68Ω, Rthev ≤ 100Ω | Removing the jumper is an open circuit, not 0dB; Rthev 2.5k is too high for a switched-cap ADC |
| 24 | Supercap / shutdown 600ms still scattered in R3, §13 #11, G3 | Delete all of it; only the software guarantee (NFR-11) remains | v3.4+v3.5 applied in a single pass, then the whole document was translated to English |
| 25 | Patch anchors contained markdown | Anchors use line number + plain substring only | v3.3 missed 10 anchors because of ** and backticks, not because of wrong content |
| 26 | No zero-cost path to validate the algorithm | Added §4.10 + gate G0c (laptop, no hardware) | Old plan forced buying the Pi before knowing whether the algorithm works |

### 0.3 v3.5 → v3.6

| # | v3.5 | v3.6 | Why |
|---|---|---|---|
| 27 | Current experiment path was only G0c on a laptop | Host Windows first, then the same native Rust binary on Arduino UNO Q (`PLAN_UNO.md`) | The Linux board already owned can run the algorithm before the Orange Pi is bought |
| 28 | Onset wording was plain spectral flux; pitch wording was YIN | MVP onset is SuperFlux; MVP pitch is pYIN with YIN fallback | Research summary in `docs/research/SUMMARY.md` |
| 29 | Leftover two-stage bias sentence, merged G0 row, duplicated cost phrase | Those sentences now match the single-stage TLV2372 path and the split G0a / G0b / G0c gates | The v3.5 text still carried three stale lines |

### 0.4 v3.6 → v3.7

| # | v3.6 | v3.7 | Why |
|---|---|---|---|
| 30 | Product path was guitar tab only | The same mono engine may also print bass tab and piano note names | User asked for bass and piano after the guitar MVP |
| 31 | Product direction lived only in the plans | `docs/research/PRODUCT_DIRECTION.md` records the stop rule and the later purchases | Upgrade pass needed a closing direction note |

### 0.5 v3.7 → v3.8

| # | v3.7 | v3.8 | Why |
|---|---|---|---|
| 32 | UNO Q file path was not measured | U0 identity and board U1 file-path scores are recorded | The board became visible over ADB on 2026-12-23 |
| 33 | Board copy path assumed SSH | ADB is the working copy path while SSH stays closed | `wlan0` is down and `sshd` is disabled |

### 0.6 v3.8 → v3.9

| # | v3.8 | v3.9 | Why |
|---|---|---|---|
| 34 | UNO Q SSH was closed | Wi-Fi SSH works at `192.168.0.104` | The board owner finished password and Wi-Fi setup |
| 35 | Tab output was terminal only | `sp-uno display` writes an HTML page for the host screen | The UNO Q has no monitor attached |

## 1. Goal and scope

### 1.1 The problem
A musician plays live, improvises, and does not remember what they just played. They need:
- To look back **immediately** (not after the gig) at the segment just played, as tab with string number + fret number.
- To be able to play that segment again (loop/recall).
- No laptop plugged in, no DAW opened.

### 1.2 Core constraints (decided)

- **No realtime audio.** No signal path goes through the computer. The musician's ear hears the amp (analog, 0ms) through THRU; the machine only listens and draws.
- **Capture is never blocked** by processing. The musician keeps playing while the machine is processing. That is normal.
- **The only speed metric: `R = processing time / audio duration`.**
  - `R ≤ 0.7` = target (10s of music → ≤7s of processing, always keeps up with the player)
  - `R ≤ 1.0` = acceptable (just keeps up, does not accumulate)
  - `R > 1.0` = **must drop the segment** (§6.7); the queue must not be allowed to grow
  - The user will accept 1–2 minutes, but R > 1 means the machine falls behind forever → broken UX, not "slow but still correct"
- The device **stands alone on stage**: power on and it runs, no second display, no mouse, no network required.
- **The analog THRU path is mandatory and does not go through the CPU.** Pi hang, kernel panic, power loss → the amp still has sound.
- v0 has NO supercap, NO power-fail detect. Data consistency is the software's job (fsync at the segment boundary + rename on the same partition + WAL + re-index at boot), not a component's job.
- A part may be added only when it is required to meet an NFR that already has a number. "Just in case" is not a reason.
### 1.3 Out of scope for v1
- Stem separation (C) — only after A+B have sold.
- Several instruments at once (a band) — record DI per person; do not solve polyphony from many sources.
- Cloud, accounts, sync.

---

## 2. Design principles (used to block every later decision)

| # | Principle | Consequence |
|---|---|---|
| P1 | Capture is sacred | No line of code on the capture path may allocate memory, wait on I/O, or lock a mutex |
| P2 | Wrong is worse than missing | Better to show no note than a wrong note. Every note has a confidence; below the threshold it is dimmed or hidden |
| P3 | Do not invent the beat | No click → no bar lines (free-time mode). Do not infer a beat grid from an improvisation |
| P4 | Clean signal first, model second | Distortion breaks pitch detection. DI before the pedal is mandatory |
| P5 | Everything is measured | If there is no number (fps, RAM, °C, F1) it may not be called "done" |
| P6 | One toolchain | Cross-compiling aarch64 is already painful. Do not add C++ without a number that proves it |

---

## 3. Overall architecture

### 3.1 Block diagram

Analog path (does not go through the CPU, 0ms):

```
JACK IN (6.35mm mono)
  │
├─[TVS ESD + 1MΩ to AGND]──► TLV2372-A (buffer gain=1, RRIO, bias 2.5V = VCC_A/2)
  │                                      │
  │                                      ├─► PAD jumper 0/−10/−20dB (Rthev ≤ 100Ω)
  │                                      │        │
  │                                      │    C 2.2µF film (AC couple)
  │                                      │        │
  │                                      │    R 100Ω + 1nF to AGND ─► PCM1808 AINL
  │                                      │                            (AINR: 1µF to AGND, spare pad)
  │
  └─[4.7k from the input node, BEFORE PAD]──► JACK THRU ──► amp / pedal    (passive, 0ms, not through the CPU)

I2S: SCKI 12.288MHz (osc onboard module) → ADC is MASTER
     BCK/LRCK/DATA → Pi is SLAVE
```

Digital path:

```
   ┌──────────────────── ORANGE PI ZERO 3 (2GB) ────────────────────┐
   │                                                                │
   │  [proc: capture]  ──► /data/staging/seg_XXXXX.wav             │
   │   SCHED_FIFO 20, mlockall, 0 alloc, write the file only       │
   │        │ close + fsync + rename (same partition)              │
   │        ▼                                                       │
   │  [proc: worker]  ──► read the CLOSED segment (immutable)      │
   │   nice +5, cgroup mem 400M / cpu 250%                          │
   │   model loaded once at start (not reloaded per segment)        │
   │   pass-1: onsets + pitch + note events + solver                │
   │   pass-2: analysis-by-synthesis (confidence) — may be skipped │
   │        │                                                       │
   │        ▼ sqlite (WAL)                                          │
   │  [proc: ui]  ──► DRM/KMS scanout, tiny-skia + swash           │
   │   double page-flip, dirty-rect, evdev/libinput                 │
   │                                                                │
   └────────────────────────────────────────────────────────────────┘
        │ USB-C OTG: UAC2 gadget (2 in)          │ UART: MIDI out (+15k)
        ▼                                        ▼
     laptop / DAW                            synth / interface
```

**v1 upgrade path (hex, not in v0):** 3× PCM1808 → RP2040 (PIO, 3× I2S) → USB UAC2, 6 channels → Pi. Build it only after v0 has sold.
### 3.2 Four processes, four priority levels

| Process | Priority | Rights | Allowed | Forbidden |
|---|---|---|---|---|
| `capture` | SCHED_FIFO 20, mlockall | user `audio` (group `audio`, `input`) | write segment files, fsync | heap allocation inside the loop, log every block, wait on the worker |
| `worker` | SCHED_OTHER nice +5 | user `tab` | read closed segments, write sqlite, run the model | must NOT touch the capture buffer; must NOT write staging (only capture writes it) |
| `ui` | SCHED_OTHER nice 0 | user `tab` | read sqlite (read-only), DRM master | write the store while the worker is migrating |
| `supervisor` (secondary PID 1 / systemd unit) | — | root | restart, watchdog, watch temperature | process audio |

**Hard rules (copied verbatim into the code-review checklist):**
1. `worker` reads **only** files whose `rename()` has finished. It does not read staging.
2. If the queue of unprocessed segments > 6 → the worker **drops pass-2** and runs pass-1 only. Never slow capture down.
3. `capture` logs nothing except fatal errors, and uses a static pre-allocated ring buffer.
4. Every `fsync` happens on a segment boundary, not in the middle.

### 3.3 Life of one segment

```
t=0s        capture opens /data/staging/seg_NNNNN.wav     ← SAME partition as /data/sessions
t=10s       close → fsync(file) → fsync(dir) → rename to /data/sessions/<sid>/seg_NNNNN.wav
t=10.0s     capture reports (inotify or unix socket) "segment closed"
t=10.1s     worker opens it, reads 480k samples
t=13–17s    pass-1 done → insert note_events (1 transaction) → UI shows this segment's tab
t=17–24s    pass-2 (if queue ≤ 2) → update confidence
```

**Immovable rule:** `staging` and `sessions` must be the same filesystem, otherwise `rename()` returns `EXDEV` and "atomic" becomes an ordinary copy → power loss in the middle of the copy = a truncated WAV that the DB still believes is finished.

**Recovery after power loss (mandatory, runs at boot):**
1. Scan `/data/sessions/**/*.wav`. Any file with no row in the DB → read the header (size, sample rate, duration) and **re-index**; do not delete. A musician's take must not be lost because of one DB row.
2. A file is in the DB but the header is wrong or the length is 0 → mark `corrupt`, keep the file, show a yellow triangle in the UI.
3. Leftover `staging/*.wav` → treat like (1) if the header is valid, otherwise delete.
4. Speedy check: each WAV is written with `seg_NNNNN.sha256` after fsync; boot does not re-hash everything, only the last file.

Having no supercap is a deliberate decision: the 4 steps above are the ONLY mechanism that guarantees consistency. Accepted consequence: pull the power mid-segment → lose at most the 1 segment being written (≤ 10s of audio). The DB is never corrupt. Do not design any component that depends on "the capacitor still has enough energy to shut the machine down".
## 4. Hardware

### 4.1 Choosing the SBC

**Orange Pi Zero 3, 2GB.** Not the Zero 2W.

| Criterion | Why it matters |
|---|---|
| ≥ 2GB RAM | model + sqlite + renderer + page cache. 1GB is against the ceiling; OOM in the middle of a gig |
| GPIO header has I2S (BCK/LRCK/DIN) | v0 uses this path. **Must verify from the official schematic + `gpioinfo` / device-tree overlay, not by guessing from a photo of the board** |
| A real USB host (Type-A) | the 7" touch is a USB device. No USB-A → hub → another supply, another thing to break |
| HDMI 1024×600 | the cheapest 7" panel uses this mode |
| Price ~650k | keeps the BOM target |

**Must verify in Gate 0 (do not trust reviews on the internet):**
- I2S runs in **slave** mode under ALSA (`simple-audio-card` with `bitclock-master`/`frame-master` pointing at the codec). This is a survival condition — see §4.4.
- USB-C really has OTG (for the UAC2 gadget). If not → drop the gadget feature, do not drop the project.
- Temperature: measure 30 minutes sustained, not a burst.
- Count the ports correctly: Orange Pi Zero 3 = 1× USB-A + 1× USB-C (NOT 2× USB-A). v0 does NOT need a hub. USB-A → 7" touch; USB-C → UAC2 gadget + MIDI out.
- If G0a shows the H618 cannot run I2S slave → fallback RP2040 UAC2 bridge = PROTOTYPE ONLY, not for the unit that is sold (extra USB latency + dependence on the host scheduler). Only then is a hub needed.
### 4.2 Analog front end

Signal chain, in order:

```
JACK IN (6.35mm, mono)
  │
  ├─ TVS ESD to GND/5V  +  P-MOS reverse-polarity guard (if powered through the jack)
  ├─ R 1MΩ to AGND                    ← input impedance for the pickup + DC path to ground
  │
  ├──────────────────────────────────────────► THRU branch (passive, see end of section)
  │
  ├─ C 100nF film (input AC couple, blocks the 2.5V bias from reaching the jack)
  ▼
TLV2372-A: buffer, gain=1, RRIO, 5V supply (VCC_A)
bias +IN = 2.5V (divider 2×10k + 10µF to AGND)
  │
  ▼
PAD jumper, 1×4 pins: 0dB / −10dB / −20dB
(0dB = short; −10dB = 220Ω series + 100Ω shunt; −20dB = 620Ω series + 68Ω shunt)
  │
  ▼
C 2.2µF film (AC couple into the ADC)
  │
  ├─ R 100Ω series + 1nF C0G to AGND      ← anti-alias/EMI RC, placed next to the ADC pin
  ▼
PCM1808 AINL   (AINR: 1µF to AGND = spare channel, with a pad to solder out)
```

Why only one stage (from v3.3): TLV2372 is RRIO and runs on a single 5V rail, biased at 2.5V, swing ±2.3V, so one buffer is enough: it holds the input impedance high (1MΩ) and drives the AC coupling cap straight into the ADC. The second stage (4.5V → 2.5V level shift) existed only because TL072 forces a ±9V supply; drop TL072 and stage B goes with it. Consequence: the low-frequency limit is no longer set by the number of stages, it is set by the AC cap in front of the PCM1808 input. fc = 1/(2π·R_in·C). With R_in ≈ 20kΩ (confirm in datasheet at G0b): C = 100nF → fc ≈ 80Hz, which cuts the low E string (82Hz); C = 2.2µF → fc ≈ 3.6Hz, enough for E1 bass (41Hz). So the cap feeding the ADC must be ≥ 2.2µF. Verify with a 20–200Hz sweep at G0b (§13 #18).

**Bias — said once, so the confusion stops (v2 got this wrong):**

| Stage | Op-amp supply | Bias | Why |
|---|---|---|---|
| TLV2372-A (the only buffer) | +5V (VCC_A) | 2.5V = VCC_A/2 | RRIO, so swing ±2.3V around 2.5V; a humbucker at 1.2V peak still has headroom, and a boost pedal uses PAD −10/−20dB |
| *IC note* |  |  | 1× TLV2372CD, channel A only. Channel B left empty (spare for a THRU buffer in v1.1 if a THRU with no loss is needed — v0 uses a passive divider because it still works when the power is gone). Do not use TL072: minimum supply ±3.5V → the common-mode range on a single 5V rail is empty, so it does not work. |

The AC capacitor after the single TLV2372 buffer is **mandatory**. It blocks the 2.5V bias from reaching the PCM1808 input. There is no second op-amp stage.

**Headroom (risk number 2, §9):**

| Pickup type | Real peak | PAD |
|---|---|---|
| Single coil vintage | 200–400mV | 0dB |
| Humbucker passive | 0.5–1.2V | 0 or -10dB |
| Humbucker active (EMG) | 1.5–3V | -10 / -20dB |
| Boost pedal in front | up to 5V | -20dB |

PAD −10/−20dB: 1×4 header, tap-pin order 0dB / COM / tap −10dB / tap −20dB; the jumper joins an adjacent pair: 1-2 = 0dB, 2-3 = −10dB, 3-4 = −20dB. Divider resistors: −10dB = 220Ω series + 100Ω shunt; −20dB = 620Ω series + 68Ω shunt → source impedance (Thevenin) ≤ 100Ω. Do NOT use a rotary switch.
Why these numbers: the PCM1808 is a switched-cap ADC and needs a low source impedance (≈100Ω) so the sampling capacitor settles in time; v3.2 wrote 3k3+1k → Rthev ≈ 2.5k → wrong gain + distortion at high frequency (NFR-6 is missed). And "remove the jumper = 0dB" is WRONG — removing the jumper opens the tap and the signal is gone; 0dB has to be pair 1-2.

THRU (the path to the amp, 0ms, not through the CPU): a passive divider, one 4.7k resistor from the input node (before the PAD) to the THRU jack, in parallel with 1M to ground. Do NOT use an op-amp buffer. Reasons: (a) one less op-amp + 4R + 2C; (b) safer, because a sudden power loss still leaves sound at the amp, and a buffer would not; (c) 4.7k is low enough not to attenuate a guitar signal (amp input impedance ~1M).
### 4.3 Supply

v0 (devkit) has a single rail: 5V USB-C.

- 5V USB-C (5V/3A) → Pi Zero 3 → microSD card → 7" display + touch (when fitted).
- NO 9V buck · NO 9V adapter · NO supercap · NO display-cutoff MOSFET · NO power-fail comparator.
- Reason: every extra part is another failure point + another BOM line. G0a does not need analog yet, so it does not need an analog rail.

The analog rail exists only from G0b (once the PCM1808 is present):

| Rail | Feeds | Part | Why |
|---|---|---|---|
| 5V_A | PCM1808 VCC | TPS7A4901 (from 5V) | high PSRR, separates display/buck noise |
| 3.3V_A | PCM1808 VDD + VREF | TPS7A2033 (from 5V_A) | isolates digital noise |

The unit that is sold (rev A) is NOT DECIDED: pure 5V USB-C, or 9V pedalboard center-negative.
- 5V USB-C: fewest parts, but it cannot sit on a pedalboard.
- 9V center-negative: +1 buck (MP1584/TPS5430) + LC + adapter ≈ +90–150k, and it can sit on a pedalboard.
- This affects only rev A and the selling price, NOT the devkit. Recorded in §14.

Surviving power loss without a capacitor:
1. Capture writes the segment to /data/staging/ (SAME partition as /data/sessions/) → fsync → rename() (atomic, no EXDEV).
2. SQLite WAL + fsync on every transaction.
3. On boot, scan staging/, compare with the DB, handle the unfinished part (the §3.3 procedure).
→ Pull the power at any moment: lose at most the 1 segment being written (≤10s). The DB is never corrupt. NO capacitor required.
→ A supercap (if one exists in v1.1) only changes "lose the last 10s" into "lose 0s". That is a FEATURE, not a REQUIREMENT.

### 4.4 ADC and clock domain

| | 2 channels (PCM1808) | 6 channels (hex) |
|---|---|---|
| Polyphonic transcription | ❌ An open problem on a distorted guitar | ✅ Does not exist — 6 monophonic channels |
| String assignment | ❌ Inference, 20–30% wrong | ✅ 100% exact |
| Fret output | ❌ Ambiguous | ✅ `fret = round(12·log2(f/f0))` |
| Model | Basic Pitch CNN | YIN/McLeod, about 20× lighter |
| CPU on the A53 | 300–500ms / 2s window | ~5% of one core |
| Extra cost | 0 | +230–280k |

**Decision: v0 = 2 channels. Hex lives only in the bench rig (§7.1), not in the product.**
The reason is not money. Hex on the product requires a 6-channel pickup that mounts on every guitar → a 6-month mechanical problem, not a 6-week electronics problem.

### 4.4.1 Clock domain — where v2 was wrong, and it will cause clicks

The ADC needs SCKI (256/384/512 × fs). If **the Pi generates BCK/LRCK** while **SCKI comes from its own osc**, there are **two clock domains that are not synchronized** → phase slip accumulates → samples are periodically dropped or duplicated, heard as scattered clicks, and onset timestamps drift. It is hard to chase because it is not wrong immediately; it is wrong after 20–40 seconds.

**Decision:**
A PCM1808 module (the ready-made kind) usually ALREADY has a 12.288MHz osc onboard → the module is the I2S MASTER, the Pi is the SLAVE.
What to do at G0b: confirm whether the module has an onboard osc.
- Yes → do not buy a separate osc, solder nothing extra.
- No → only then buy a separate 12.288MHz osc and feed SCKI to the ADC.
Never let the Pi generate BCK/LRCK while SCKI comes from a separate osc: two clock domains = periodic sample slip (R15).
- Verify at Gate 0: ALSA `simple-audio-card` with `bitclock-master = <&codec>`, `frame-master = <&codec>`. If the H618 cannot run as slave → **fall back immediately to an RP2040 UAC2 bridge for all of v0** (+150k, +1 week of firmware), and the clock problem disappears because async USB uses the feedback endpoint.

**PCB rev A must have both paths**: a 2×5 I2S header (the direct path) **and** a header for the RP2040 Zero. Cost ~2k, and it saves you from respinning the board a second time.

**Channel 2 of the PCM1808 (v2 left this hanging):** AINR tied through 1µF to AGND (correct bias), and also brought out to a 2-pin pad on the PCB. v0 uses channel 1 only; if a second input is wanted later (bass + guitar, or vocal) only a jack needs to be soldered, not a board change.
### 4.5 PCB

- 2 layers, 1.6mm, HASL, JLCPCB 5 pcs ≈ 120–150k.
- **A real PCB is mandatory, not perfboard.** A 24-bit ADC + op-amp + 12MHz I2S on perfboard = noise and wrong timing. Do not save 120k here.
- Layout rules (v2 wrote "do not connect analog GND to digital GND anywhere else" — **that sentence is wrong and the board will not run**):

| Rule | What is actually correct |
|---|---|
| Ground | **One continuous GND plane** under the whole board. The analog region is an "island" on that plane, joined to the digital part at **exactly one point** directly under the ADC. Do not split the plane in half, and do not leave two GND masses disconnected |
| Analog supply | 5V_A and 3.3V_A run as their own traces from the LDO, star at the LDO pin, and do not share a via with 5V_SYS |
| I2S | 3 wires run next to each other, each with a series resistor **33Ω at the source (the ADC side)**, a GND guard on both sides, and they never cross the analog region |
| Placement | ADC + analog LDO placed **as far as possible from the display connector and from the USB touch cable**. This is rule number 1 |
| Decoupling | 100nF next to every ADC/op-amp supply pin, 10µF bulk on each rail, 1µF film + 100nF C0G at the input |
| Footprints left ready | PCM1808 **and** PCM3168A; 6-pin hex header; PCM5102 (DAC, not soldered in v0); RP2040 Zero header; AINR pad |
### 4.6 Mechanics and temperature

- ABS box 200×120×75mm (45k) — it has to be cut; there is no other way.
- **Front panel laser-cut acrylic 3mm or aluminium 2mm (130k) + 4 standoffs.** A bare 7" PCB display does not stand up by itself, and a face cut by hand with a knife is a disaster. This 130k buys a professional result.
- **Aluminium heatsink 20×20×10mm + thermal pad (25k).** H618 in a closed box: 1.5GHz → 1.0GHz after 8–15 minutes. See §9.4.
- 5V 30mm fan (optional, +25k) if the sustained measurement still throttles.

### 4.7 BOM (3 tables, split by gate)

**Table A — BUY NOW (enough for G0a, no analog)**

| Item | Spec | Price VN | Note |
|---|---|---|---|
| Orange Pi Zero 3 | 2GB | ~700k | Without it, nothing can be measured |
| microSD | 32GB High Endurance | ~120–150k | Skip if one is already on hand |
| USB-C supply | 5V/3A | ~90k | Usually included |
| **Total** | | **~900k** | This is the entire cost before R is known |

**Table B — BUY ONLY AFTER G0a PASSES (R ≤ 1.0)**

| Item | Spec | Price VN |
|---|---|---|
| PCM1808 module | with or without onboard osc (verify) | ~120k |
| TLV2372CD (dual RRIO 2.7–16V) | ×1 — channel A only | ~40k |
| 6.35 mono jack | ×2 (IN + THRU) | ~40k |
| Analog resistors/capacitors + PAD jumper | 1%, 1/4W | ~60k |
| Total G0b | | ~260k |

**Table C — OPTIONAL / LATER**

| Item | When | Price VN |
|---|---|---|
| 7" display + touch | Week 4 (until then use a display / micro-HDMI already on hand) | ~450–600k |
| PCB rev A + the case | Week 9, only after G2b | ~300–500k |
| Supercap 2× 5F 2.7V + resistor + ideal diode | v1.1, NOT required | ~120k |
| USB sound card, class-compliant | G1a only, optional  NOT used for the sold product | 0 (if already owned)  700k |
| Separate 12.288MHz osc | Only if the module has no osc | ~30k |

> Do not buy anything in Table B before G0a prints metric R. This is a rule against burning money, not a suggestion.

### 4.8 Parts removed when the board is designed in-house

| Where | Old design | Slim design | Saved |
|---|---|---|---|
| THRU to the amp | TL072-C buffer + 4R + 2C | Passive divider, 1× 4.7k from the input node | 1 op-amp + 5 parts, safer on power loss |
| Cut the display on power loss | MOSFET + comparator | Dropped (no supercap left) | 3 parts |
| Supply | 9V + buck + 4 rails | Devkit is pure 5V USB-C | 1 buck module + 1 adapter |
| PAD −10/−20dB | Rotary switch | Header 1×4 (0dB/COM/−10/−20) + two resistor pairs 220Ω/100Ω and 620Ω/68Ω, Rthev ≤ 100Ω | 1 mechanical switch |
| 12.288MHz osc | Bought separately | Use the onboard osc of the PCM1808 module | 1 part + 2 solder pads |
| Op-amp | 2 stages of TL072 at ±9V (A buffer + B level shift) | 1 stage TLV2372 RRIO at 5V | Drop stage B + the 4.5V bias divider (2 resistors + 1 capacitor). Parts +25k (TLV costs more than a TL072) — the trade is that it actually runs on 5V |

### 4.9 Instruments to buy (not counted in the BOM)

| Item | Price | Used for |
|---|---|---|
| USB logic analyzer 8ch 24MHz | 150k | Verify I2S, TDM, timing |
| Multimeter | 150–250k | Supply, bias |
| USB sound card + scope software (or an old 20MHz scope) | 300–600k | Measure noise floor, ground loop |
| Soldering iron + solder + wire | 200k | — |

---

### 4.10 Escape hatch: USB sound card (algorithm validation only)

Purpose: split "is the algorithm right?" from "can the H618 run it?". Two independent questions, two independent gates, neither waits for the other.

What disappears if a USB sound card replaces the analog chain:
- No PCM1808, no I2S slave → risk R8 is off the validation path
- No TLV2372, no PAD jumper, no 2.5V bias → §4.2 is no longer a precondition for testing the algorithm
- No clock domain §4.4.1 → the card is its own master

What does NOT disappear (do not assume the card replaces everything):
- Noise floor: cheap cards are noisier than PCM1808 → G0b (noise < −90dBFS) CANNOT be measured with the card. G0b still needs the real hardware.
- Latency: USB adds ~5–20ms plus host jitter, not representative of the I2S path → do not use the card to measure realtime latency
- Ground loop from USB 5V can still happen

Three gates, execution order:
- G0c (zero cost, host): 20–30 existing WAV/DI files + hand-made ground truth, 30–60s each. Measure note F1 (onset tolerance ±50ms) after quantizing to 1/16. Threshold: F1 ≥ 0.80 on clean DI, ≥ 0.65 on distorted guitar (with a confidence flag). Fail → do not buy Table B.
- Current experiment before G0c: `PLAN_UNO.md` gates U0–U3 on the Windows host and on Arduino UNO Q. Those gates use SuperFlux + pYIN in a native Rust binary. A UNO Q pass is not a G0a or G0b pass, and it is not a G0c pass.
- G0a (~900k, Pi): measure metric R + thermals. Independent of G0c.
- G0b (~260k, analog): noise floor + overrun + THRU. Real hardware required.

The USB card has exactly one real use: G1a  recording a real guitar through the Pi without the analog chain.
Requirement: class-compliant, ALSA must see it directly, no driver needed.
## 5. Software stack

### 5.1 Language: 100% Rust

v1 said "Rust + C++ XNNPACK" — right about performance, wrong about the cost for a solo developer. Cross-compiling 2 toolchains for aarch64 = 1–2 weeks of setup, and every rebuild hurts again.

**The right way:**

```toml
# Cargo.toml
ort = { version = "2.x", features = ["load-dynamic"] }
```

- `load-dynamic` = **do not link ORT statically**; instead `dlopen` the file `libonnxruntime.so`.
- Ship `libonnxruntime.so` (aarch64, built with the XNNPACK EP) in the rootfs at `/usr/lib/`.
- Result: **one toolchain** (`cargo build --target aarch64-unknown-linux-gnu`), and XNNPACK/NEON is still used in full.
- Drop to C++ only if profiling proves >30% of the time is outside ORT. 99% of the time it is not needed.

**Main crates:**

| Job | Crate | License |
|---|---|---|
| ALSA capture (mmap) | `alsa` | MIT/Apache |
| Lock-free ring buffer | `rtrb` | MIT |
| ONNX inference | `ort` (load-dynamic) | MIT/Apache |
| Pitch (YIN/McLeod) | `pitch-detection` | MIT |
| Render | `tiny-skia`, `swash` | BSD-3 / MIT |
| Music font | Bravura (SMuFL) | SIL OFL |
| DRM/KMS | `drm` crate + `libinput` | MIT |
| DB | `rusqlite` (bundled) | MIT |
| WAV | `hound` | Apache |
| Config | `serde` + `ron` | MIT/Apache |

**Avoid absolutely:** `aubio` (GPL-3.0). Link it into a commercial product → the whole product becomes GPL. Use `pitch-detection` (MIT) or CREPE via ONNX.

### 5.2 Model and license (this matters for selling)

| Job | Model | License | Note |
|---|---|---|---|
| Mono pitch | CREPE / CREPE-tiny | MIT ✅ | ONNX, the most accurate |
| Light mono | YIN/McLeod (pure algorithm) | MIT ✅ | 0 model, 0 license risk, runs on CPU |
| Poly / note event | Basic Pitch (Spotify) | Apache-2.0 ✅ | ONNX, XNNPACK, runs on the A53 |
| Piano | Onsets & Frames | Apache-2.0 ✅ | not used in v1 |
| Many instruments | MT3 | Apache-2.0 ✅ | not used in v1 |
| Stem separation (C) | htdemucs | MIT ✅ | **avoid MDX23 winning** — many weights are CC-BY-NC |
| **Avoid** | Demucs non-commercial weights, MDX23 | CC-BY-NC ❌ | Cannot be sold |

**Check the license of every weight before embedding it in the product.** This is a fatal mistake many developers make: use a SOTA model downloaded from HuggingFace, sell for 3 months, then get a claim.

### 5.3 UI: custom DRM/KMS renderer (no toolkit)

**Why Slint was dropped:**

| Problem | Detail |
|---|---|
| License | Slint is GPLv3 or commercial. Their "royalty-free" edition (from 1.3) targets desktop/mobile/web — **an embedded device usually has to buy commercial**. Verify with them before committing. |
| RAM | 15–40MB — acceptable, but not cheaper than custom |
| Control | The tab renderer still has to be written in tiny-skia, because Slint has no music layout |

Conclusion: **Slint does not give enough to be worth the license risk.** If complex widgets are needed later, consider `egui` (MIT/Apache, but it needs a GPU/softbuffer) or buy a Slint license.

**UI architecture v1:**

```
DRM/KMS: /dev/dri/card0, dumb buffer, page flip
  └─ 2 buffers (double buffer), dirty-rect update
      └─ tiny-skia: draw notes, staff, string lines
          └─ swash: layout + raster glyphs (SMuFL Bravura)
              └─ state machine: session list / tab view / settings
                  └─ input: libinput (touch) + evdev (encoder/buttons)
```

Estimate: **1,500–2,500 lines** for renderer + input. Not small, but it buys 0 license risk and ~30MB RAM.

**Must measure in week 1 (Gate 0):** 1024×600×4B = 2.4MB/frame, 60fps = 147MB/s memcpy. An A53 + LPDDR4 can do it but it eats 5–7% of bandwidth. **Dirty-rect is mandatory**; full repaint while scrolling the tab is forbidden.

If < 25fps → drop to **800×480** (about 200k cheaper, and the tab is still readable at 30cm).

### 5.4 Rust workspace layout

```
tabcore/
├── Cargo.toml                 # workspace
├── crates/
│   ├── proto/                 # shared types (serde): Segment, NoteEvent, TabPos, Session
│   ├── audio-capture/         # alsa mmap, ring buffer, segment writer, fsync logic
│   ├── audio-dsp/             # resample, onset (spectral flux), chroma, noise gate
│   ├── infer/                 # ort load-dynamic, model registry, batch scheduler
│   ├── solver/                # fingering Viterbi, tuning, capo, beat grid / free-time
│   ├── store/                 # sqlite schema + migration, session management
│   ├── tabrender/             # tiny-skia + swash, layout engine, scroll viewport
│   ├── ui/                    # DRM/KMS, libinput, screens, state machine
│   └── app/                   # supervisor, ron config, logging, watchdog
├── models/                    # *.onnx, a separate LICENSE for each
├── scripts/
│   ├── gate0/                 # python: record, run model, compute F1
│   └── deploy/                # cross-compile, build the rootfs image
└── docs/
    ├── PLAN_A_01.md           # this file
    ├── ADR/                   # one file per decision, numbered
    └── BENCH.md               # every measurement, dated
```

### 5.5 System configuration

| Item | Value |
|---|---|
| Boot | minimal systemd, 4 units: `tab-capture`, `tab-worker`, `tab-ui`, `tab-supervisor` |
| Rootfs | **read-only** (squashfs or ext4 with `ro`), tmpfs overlay for `/var` |
| `/data` | ext4 mount `commit=1`, its own partition |
| Seat | `seatd` so `ui` gets the DRM master without root; if that does not run, a udev rule + run as root |
| User | `audio` (group `audio`, `input`), `tab` |
| Log | `/data/log/`, rotate 7 days, only the worker writes |
| Autostart | `tab-ui.service` after `tab-capture.service` |

---

## 6. Data model and pipeline

### 6.1 Data types (`proto` crate)

```rust
struct Segment {
    id: u32,
    session_id: Uuid,
    t_start_ms: i64,      // monotonic clock
    t_end_ms: i64,
    sample_rate: u32,     // 48000
    channels: u8,         // 2 (v0) | 6 (v1 hex)
    path: PathBuf,
    sha256: [u8; 32],
}

struct NoteEvent {
    t_on_ms: i32,         // relative to segment start
    dur_ms: i32,          // REQUIRED (v2 used it inside cost() but never declared it)
    midi: u8,
    conf: f32,
    src: NoteSrc,         // Mic | Hex(u8)
    bend: Vec<BendPoint>,
    cluster_id: u32,      // notes with the same onset → same cluster (see §6.3)
    tab: Option<TabPos>,
}

struct TabPos { string: u8, fret: u8, conf: f32, hand_pos: u8 }

// Tuning: each entry = MIDI of the open string. index 0 = the lowest string.
enum Tuning {
    Standard,   // E2 A2 D3 G3 B3 E4  = [40,45,50,55,59,64]
    DropD,      // D2 A2 D3 G3 B3 E4  = [38,45,50,55,59,64]   ← v2 wrote this WRONG (same as Standard)
    DADGAD,     // D2 A2 D3 G3 A3 D4  = [38,45,50,55,57,62]
    Bass4,      // E1 A1 D2 G2        = [28,33,38,43]
    Custom([u8; 6]),
}
```

**Note:** the field `dur_ms` is not "nice to have" — `cost()` in §6.3 reads it to reward an open string on a long sustain. v2 never declared it → the pseudo-code does not compile.
### 6.2 Worker pipeline

```
segment.wav
   │
   ├─► [noise gate]        RMS < -60dBFS for 200ms straight → drop that stretch
   │
   ├─► [onset detect]      spectral flux over 43–2048Hz, hop 10ms
   │
   ├─► [pitch per note]    YIN (mono) or Basic Pitch (poly)
   │      └─ if hex: 6 channels, YIN on each → note list
   │
   ├─► [note segmentation] onset + pitch → raw NoteEvent
   │
   ├─► [beat grid]         FreeTime → skip. Grid → align to click/user tap
   │
   ├─► [fingering solver]  NoteEvent → TabPos   (see §6.3)
   │
   └─► [confidence]        pass-2: analysis-by-synthesis (see §6.6)
            │
            ▼
        sqlite (WAL)
```

### 6.3 Fingering solver — this is the real moat of the product

Anyone can make a model that detects "C4". Writing **string 3 fret 5** correctly is what sells. This is not AI. This is combinatorial optimization.

v2 solved it with Viterbi **one note at a time** — that cannot represent "3 notes at once", so every physical law of a chord (no shared string, span ≤5 frets, ≤4 fingers) **cannot be applied**. It has to be done at **cluster level**.

#### 6.3.1 Generate candidates

```rust
fn candidates(midi: u8, tuning: &[u8], capo: u8, max_fret: u8) -> SmallVec<[Cand; 6]> {
    let mut out = SmallVec::new();
    for s in 0..tuning.len() {                 // 0..6 for guitar (v2 wrote 0..5 → lost 1 string)
        let open = tuning[s] as i16 + capo as i16;
        let fret = midi as i16 - open;
        if (0..=max_fret as i16).contains(&fret) {
            out.push(Cand { string: s as u8, fret: fret as u8, hand_pos: hand_pos(fret as u8) });
        }
    }
    out
}

fn hand_pos(fret: u8) -> u8 {                  // hand position: 1..=4
    if fret <= 4 { 1 } else { (fret.saturating_sub(1)) / 4 + 1 }
}
```

#### 6.3.2 Group into clusters

```rust
// Notes with the same onset (≤ 35ms) or that overlap → one cluster = one "hand event"
fn cluster(notes: &[NoteEvent], win_ms: i32) -> Vec<Cluster>
```

`win_ms = 35` — below that threshold it is the same stroke; above it, two different notes. For v0 (single-note) every cluster has size 1 → the same code path, no if-else.

#### 6.3.3 Chord-level candidates (tuples) + beam

```rust
struct ClusterCand {
    notes: SmallVec<[Cand; 6]>,   // already sorted by string
    span: u8,                     // max_fret - min_fret (open strings excluded)
    fretted: u8,                  // number of notes that must be fretted (fret > 0)
    emit: f32,                    // total emission
}

fn tuples(c: &Cluster, tuning: &[u8], capo: u8, k: usize) -> Vec<ClusterCand>
```

Rules that generate tuples (reject immediately, do not put them in the beam):

| Rule | Threshold |
|---|---|
| No two notes on the same string | absolute |
| `span ≤ 5` frets (open strings excluded) | absolute |
| Fretted notes `≤ 4` (unless they are all the same fret → barre) | absolute |
| Fret > 22 | reject |
| Combinations past 24 candidates | beam, keep 24 by `emit + 0.1·span + 0.05·fretted` |

Beam 24 is the balance point: for a 6-note cluster the raw space is C(6,6)×~20⁶ ≈ millions; beam 24/cluster × 24 = 576 comparisons per step → 10s of music (~40 clusters) runs in under 1ms.

#### 6.3.4 Transition cost (cluster level)

```rust
fn transition(a: &ClusterCand, b: &ClusterCand, dt_ms: i32) -> f32 {
    let mut c = 0.0;

    // 1. Move the hand
    c += 2.0 * (hand_center(a) as f32 - hand_center(b) as f32).abs();

    // 2. Finger held / slide on the same string
    for (ca, cb) in zip_by_string(a, b) {
        if ca.string == cb.string {
            c += 0.4 * (ca.fret as f32 - cb.fret as f32).abs();
        }
    }

    // 3. String jump
    c += 0.8 * string_distance(a, b) as f32;

    // 4. Reward an open string when a long sustain is needed  ← needs dur_ms, this is what v2 missed
    if b.notes.iter().all(|n| n.fret == 0) && b_dur_ms(b, cur_notes) > 600 { c -= 1.5; }

    // 5. Penalize high frets
    c += 0.5 * b.fret_max().saturating_sub(12) as f32;

    // 6. Speed: changing the hand shape quickly is expensive
    if dt_ms < 120 { c += 1.5 * string_distance(a, b) as f32; }

    // 7. Prefer a low position (easier to read)
    c += 0.05 * b.fret_max() as f32;

    c
}
```

`emission(cand, notes)` = `Σ (1 − conf)` + 0.3×(fret>12) − 0.2×(fret==0). The accumulated score **must be divided by the number of notes** when comparing two variants, so a long piece is not penalized.

#### 6.3.5 DP

```rust
fn solve(clusters: &[Cluster]) -> Option<Vec<ClusterCand>> {
    let layers: Vec<Vec<ClusterCand>> = clusters.iter().map(|c| tuples(c, .., 24)).collect();
    if layers.iter().any(|l| l.is_empty()) { return None; }  // impossible cluster → mark "?"

    let mut dp = vec![vec![f32::INFINITY; layers[0].len()]; clusters.len()];
    let mut back = vec![vec![0usize; layers[0].len()]; clusters.len()];
    // init + transition like Viterbi, but the unit is ClusterCand
    // return the optimal sequence of hand shapes
}
```

**Hard rules (this is "a tab you can read" versus "a tab that is correct but useless"):**

| Rule | Why |
|---|---|
| No 2 notes on the same string at the same time | physics |
| `span ≤ 5` frets inside 1 cluster | a human hand |
| `≤ 4` fretted notes (barre is a valid exception) | 4 fingers |
| Respect the capo (shift the candidate down by `capo` frets) | otherwise the whole neck is 1–2 frets off |
| The tuning preset affects the candidate | Drop D, DADGAD |
| An impossible cluster → `?`, do not invent | inventing it and the musician stops trusting you immediately |
| Every cluster must record `hand_pos` so the UI can draw the position number | this is what separates a real tab from a note list |

#### 6.3.6 Why this solver can be sold

It does not need a huge dataset, only rules + ground truth to **evaluate**, and the ground truth comes from the hex rig (§7.1). When you publish, what you publish is **method + dataset + the PIR number** — nobody else can publish a PIR number because nobody else has per-string ground truth.
### 6.4 Time modes

| Mode | Condition | Display |
|---|---|---|
| **Free-time** (default) | No click/backing | No bar lines. Staff + notes + time marks only (a faint mark every 5s) |
| **Grid** | There is a click, or the user taps the tempo, or beat detect is confident >90% | Bar lines, quantize to 1/16 |

**Never infer a grid from an improvisation.** This is risk §9.5. A free improvisation cannot be quantized — force it onto a grid and the tab is badly wrong, and the musician loses trust on the first try.

### 6.5 Features that are "almost free"

| Feature | Cost | Value |
|---|---|---|
| **Streaming partial tab** — push the tab every time a segment closes | 0 | Feels 10× faster, costs nothing |
| **Confidence gating** — notes under the threshold are drawn dim, not hidden | 0 | Musicians hate "a missing note" more than "a dim note" |
| **Analysis-by-synthesis** — render the tab back → compare with the input → residual | 0 (CPU) | Almost nobody does this; this is what makes the tab trustworthy |
| **MIDI out** (UART + 2 resistors + TRS jack) | +15k | Notes out → synth/DAW. This is the "core tech" to license |
| **USB Audio Class gadget** (`f_uac2`) | 0 if USB-C has OTG | Plug in a laptop → 2-in interface |
| **Recall / loop 16–32 bars** | 0 (the data is already there) | The base of product B |
| **Export MIDI + JSON/CSV** | 0 | present in v0/v1 |
| **Export Guitar Pro / MusicXML** | **+1 week — v1.1, NOT inside the 13 weeks** | v2 listing this at 0 was wrong, and it contradicted §14 |
| **Play audio back on the device** | **not in v0** — needs a PCM5102 DAC (45k) + jack. Footprint left ready, soldered on rev B if G4 demands it | v2 promised "recall" with no path for the sound to come out |
### 6.6 Analysis-by-synthesis (detail)

```
solved tab (NoteEvent sequence + TabPos)
   │
   ├─► render audio again: Karplus-Strong (one delay line per string, correct tuning)
   │   or sample-based (simpler, less RAM)
   │
   ├─► compare with the input: onset envelope (spectral flux) + chroma (12 bins)
   │
   └─► residual above the threshold → that note's conf -= 0.3, or drop it entirely if < 0.3
```

Run only when the worker is idle (queue < 3). Never block pass-1.

---

### 6.7 Segment-drop policy (mandatory, not optional)

If `R > 1`, the queue grows without limit and the machine falls behind forever — the musician plays for 10 minutes, the tab reaches minute 2 and stops. That is worse than having no tab.

| Condition | Behavior |
|---|---|
| queue ≤ 2 | process every segment, including pass-2 |
| queue 3–4 | drop pass-2, pass-1 only |
| queue ≥ 5 | **drop segments**: process every 2nd, every 3rd, every 5th…; a dropped segment is still stored as WAV, with a row `status=skipped` |
| queue ≥ 8 | switch to "highlight" mode: analyze one 5s window every 20s, show a sparse timeline |

The UI must show the gap clearly (a hatched gap + the label "not analyzed"), and **must not join the two sides** as if they were continuous — that is inventing music.

---

## 7. Dataset and ground truth

### 7.1 Hex bench rig (build in WEEK 1, not in phase 4)

This is the second important correction in v2. Ground truth does not have to live in the product.

```
6× piezo disc (27mm) under the 6 saddles (or clipped to the 6 strings behind the nut)
   │
   ├─► 6× high-Z buffer (3× TLV2372, RRIO, 5V supply, bias 2.5V)
   │
   ├─► 3× PCM1808 (2 channels each), I2S slave
   │
   └─► RP2040: 3 I2S receivers via PIO → USB CDC → PC records 6 wav files in sync
```

Cost: piezo 6×8k = 48k, TLV2372 ×3 = 105k, PCM1808 ×3 = 165k, RP2040 Zero = 150k, passives 40k → ~510k (same op-amp as the main board, bought once). No Roland GK-3 needed.

**Why piezo rather than a magnetic hex pickup:** piezo is 6× cheaper, mounts on any guitar without cutting it, and for ground truth the quality "enough to separate the note on each string" is enough (it does not have to sound good to listen to).

### 7.2 Recording the dataset

| Item | Quantity | Detail |
|---|---|---|
| Players | 3–5 | Different levels, at least 1 player who leads well |
| Instruments | 2–3 guitars | Single coil, passive humbucker, (if available) active |
| Content | Scale, lick, chord, free improv | 5–8 hours each, 20–40 hours total |
| Signal | **2 paths in parallel** | (a) clean DI, (b) DI through light overdrive |
| Ground truth | 6 hex channels | Automatic, not labeled by hand |

→ Ground truth that is **complete** for the fingering problem, automatic, with no labeling labor.

### 7.3 Evaluation metrics

| Metric | Definition | Threshold |
|---|---|---|
| **F1 onset** | onset correct within ±50ms | ≥ 0.90 (clean DI, mono) |
| **F1 note** | pitch correct | ≥ 0.85 |
| **String accuracy** | % of notes assigned to the correct string (GT from hex) | ≥ 0.85 |
| **Fret accuracy** | % of notes assigned to the correct fret | ≥ 0.85 |
| **PIR** — Playability Violation Rate | % of clusters whose hand shape is **impossible** (shared string / span > 5 / > 4 fingers and not a barre) | **< 0.5%** |
| **Correction rate** | % of notes the musician has to fix by hand, per 100 notes | < 8% (G4) |
| **R** | processing time / audio duration, p95 on the SBC | ≤ 0.7 |
| **Noise floor** | pad -20dB, no signal, display on | < -90 dBFS |

**PIR is the most important metric, and v2 did not have it.** A solver can reach string accuracy 0.9 and still be useless, because the remaining 10% lands exactly on chords nobody can fret. Count physical violations first, accuracy second.

**Kill criterion:** F1 onset < 0.85 on clean DI **and** preprocessing has been tried (noise gate, high-pass 60Hz, drop the distorted stretches) and it still does not rise → stop the project.
## 8. NFR — with numbers

| # | Item | Threshold | How to measure |
|---|---|---|---|
| NFR-1 | Boot → ready | < 10s | `systemd-analyze` + timestamp |
| NFR-2 | Total RAM (4 processes) | < 300MB | `smem -t` after 30 minutes |
| NFR-3 | Capture CPU | < 5% of 1 core | `pidstat -p $(pidof tab-capture) 1` |
| NFR-4 | Audio | 48kHz / 24-bit / 2ch, 0 overrun | `arecord` for 60 minutes straight |
| NFR-5 | Noise floor | < -90 dBFS (20Hz–20kHz, NOT A-weighted), display on, guitar plugged in but not played | 60s FFT, pad -20dB, also measure while the display is a solid white field (worst case) |
| NFR-6 | THD+N | > 85dB @1kHz -6dBFS | measure if the instrument is available |
| NFR-7 | R (processing/duration) | **p95 ≤ 0.7**, hard limit 1.0 | timestamp log inside the worker |
| NFR-8 | Perceived latency | segment closes → tab appears ≤ 12s, queue ≤ 2 | log |
| NFR-9 | UI fps | ≥ 30 @1024×600, ≥ 24 @800×480 | frame time log |
| NFR-10 | Sustained temperature | SoC ≥ 1.0GHz after 30 minutes, case < 45°C | stress + sysfs |
| NFR-11a | Consistency when power is cut | 0 corrupt files, 0 inconsistent DB at EVERY moment, NOT dependent on capacitor energy | 30 pulls WHILE RECORDING, boot again, verify the DB + read back 10 sessions |
| NFR-11b | Worst-case data loss | ≤ 1 segment not yet closed (≤ 10s of audio) | Pull the power mid-segment |
| NFR-11c | The mechanism that guarantees it | fsync at the segment boundary + rename() on the same partition + WAL fsync + re-index at boot | code review + power-pull test |
| NFR-12 | Capacity | 1 hour ≈ 1.0GB; keep the 10 most recent sessions, warn below 2GB free | df + retention job |
| NFR-13 | PIR | < 0.5% | hex dataset |
| NFR-14 | String / fret accuracy | ≥ 0.85 / ≥ 0.85 | hex dataset |
| NFR-15 | Dependence on parts | 0 external parts (capacitor, UPS, external circuit) are allowed to be a condition for meeting NFR-11 | BOM review |

> **Note:** The architecture guarantees consistency by fsync at the segment boundary + a DB transaction fsync + re-index at boot (§3.3). A supercap is insurance, NOT the main mechanism. Do not design anything that depends on how long the capacitor lasts.
## 9. Risks and how they are blocked

| # | Risk | Level | Consequence | How it is blocked |
|---|---|---|---|---|
| R1 | Ground loop from the 7" display + USB touch | High | Hum, noise floor missed | Separate LDO for analog, star ground at 1 point, ferrite + 100n/10µ on the 5V rail that feeds the display, ADC placed far from the display connector |
| R2 | Input headroom | High | Clip, F1 collapses | PAD header, 1×4 pins, 0/−10/−20dB, Rthev ≤ 100Ω (§4.2). Do NOT use a rotary switch |
| R3 | SD corruption on power loss | High | Lost take → lost customer | rootfs ro, /data commit=1, fsync at segment boundary + rename() within the same partition, re-index at boot (§3.3). NO capacitor (NFR-11c) |
| R4 | Thermal throttling | High | 1.5→1.0GHz after 8–15 minutes | Heatsink + pad, **measure 30 minutes sustained**, log the clock every 10s |
| R5 | A fake beat grid | High | The tab is badly wrong | Free-time is the default |
| R6 | Polyphony + distortion | Med | Junk notes | Accept DI before the pedal only, single-note by default |
| R7 | Model license | Med | Cannot be sold | `models/LICENSE.md`, review before embedding |
| R8 | H618 does not run I2S slave | Med | No ADC path | Verify at G0a. Fallback: RP2040 UAC2 = PROTOTYPE ONLY, not for the unit that is sold |
| R9 | A 450k 7" display is poor | Med | Bad UX | Buy 2 samples from 2 shops, pick one |
| R10 | CE-RED if there is WiFi | Certain | €1.5–3k | Sell the devkit, do not solder an antenna |
| **R11** | **`rename()` across filesystems → EXDEV** | **High** | Power loss during the copy = a truncated WAV, and the DB believes it is done | staging lives on the same partition as /data (§3.3) + re-index at boot |
| R12 | Losing the last segment when power is pulled | Med | Lose at most 10s of the take | Accepted in v0 (NFR-11b). Reduce it with a High Endurance card + a ring buffer ≥3s. A supercap is only v1.1 |
| **R13** | **SD stall from GC (a cheap card)** | Med | Dropped samples, lost audio | High Endurance card, ring buffer ≥ 5s (1.5MB), limit writes |
| **R14** | **Touch axes do not match on DRM** | Med | Nothing can be tapped | Test `libinput debug-events` at G0; `LIBINPUT_CALIBRATION_MATRIX` via a udev rule (no X11 needed) |
| **R15** | **Two clock domains (SCKI vs BCK)** | **High** | Scattered clicks, timestamps drift | ADC master, Pi slave (§4.4.1) |
| R16 | Inrush when the adapter is plugged in | Low | The supply collapses at plug-in | In v0 there is no supercap left → there is no inrush. If v1.1 is built (2×5F), add a 2.2Ω inrush resistor |
| **R17** | **Tuple combinatorial explosion on a thick chord** | Med | The solver hangs | Beam 24 + early reject by span/finger count (§6.3.3) |
| **R18** | **The 7" panel returns a wrong EDID, or none** | Med | No mode, black display | Force the mode via kernel cmdline `video=HDMI-A-1:1024x600@60`, fallback 800×480 |
| **R19** | **The card fills up mid-gig** | Med | Recording stops, the rest is lost | Retain 10 sessions + warn below 2GB + log the size every minute |
| **R20** | **The model is reloaded every segment** | Med | Adds a useless 1–3s every time | the worker loads once at start and stays resident |
| R21 | The PCM1808 module has no onboard osc | Med | Must buy a separate osc + solder the pad | Verify at G0b before ordering the PCB |
| R22 | Devkit 5V is not enough for the 7" display + touch | Med | Voltage sag, the display flickers | Measure 5V droop with a scope when the display is attached (week 4) |
| R23 | Op-amp is not RRIO / not enough slew at 5V | High | Clips early, loses half the dynamic range, distortion | Use TLV2372 (RRIO, 2.7–16V, 2.4V/µs); verify swing ±2.2V + THD at all 3 PAD steps at G0b |
| R24 | USB sound card not class-compliant | Low | ALSA does not see it, lose a day | Buy only a card explicitly marked class-compliant; test with arecord -l first |
## 10. 13-week roadmap (with gates)

| Week | Work | Deliverable | Gate |
|---|---|---|---|
| 1 | GATE G0a: install Armbian, run Basic Pitch ONNX on a 30s WAV, measure metric R + temperature sustained 30 minutes + verify I2S slave | R, temperature | G0a |
| 0 | GATE G0c (parallel, zero hardware cost): 20–30 WAV/DI files + hand ground truth, measure note F1 after 1/16 quantize | F1 ≥ 0.80 (clean DI) / ≥ 0.65 (distorted, with confidence flag) | G0c |
| 2 | GATE G0b (only if G0a PASSES): breadboard PCM1808 + TLV2372, ALSA record 48k/24bit, measure noise floor + overrun | 60 minutes, 0 overrun; noise < −90dBFS | G0b |
| 2 | Hex bench rig (6 piezos + RP2040), record the first take | 6 wav files in sync | — |
| 2–7 | Record DI + hex every week: 4h/week (scale, lick, chord, improv, both clean and lightly distorted) | ≥ 24h (6 weeks × 4h) with per-string ground truth before G2a, this is the MINIMUM, not the target | — |
| 3 | `proto` + `store` (sqlite schema, WAL, re-index at boot) + `audio-capture` (alsa mmap, segment writer) | Record 60 minutes, 0 drops, kill -9 does not lose the segment | **G1a** |
| 4 | UI: DRM/KMS dumb buffer + double page flip + measure fps + libinput | Scroll 500 lines @60/30fps, touch axes correct | **G1b** |
| 5–6 | `tabrender`: tiny-skia + swash, tab staff, position numbers, free-time scroll | Draw 1 tab from JSON | — |
| 7 | `solver`: cluster + beam + DP, tuning/capo, PIR | PIR < 0.5%, string acc ≥ 0.85 on the hex dataset | **G2a** |
| 8 | `infer`: ort load-dynamic + Basic Pitch + YIN + int8 if needed; full pipeline | Play → the tab appears, R ≤ 0.7 | **G2b** |
| 9–10 | PCB rev A (analog + supply + hex/RP2040/PCM5102 headers), close the case, measure temperature | 1 unit, 30 minutes without throttle, noise < -90dBFS | **G3** |
| 11 | Field test with 3–5 musicians, collect correction pairs | Hand-fix log + video | **G4** |
| 12 | Build 5 units, fix from G3/G4 | 5 units | — |
| 13 | Write the paper to publish + the grant file | Draft HardwareX / Hackaday | — |

> **Note:** G2a in week 7 needs ≥24h dataset hex. If recording happens only in week 2, G2a cannot pass and the gate has to move; do not lower the PIR threshold to make the date.

> **G0a note:** G0a DOES NOT PASS (R > 1.0) → stop the project, do not buy Table B, do not order the PCB.

### Gate criteria

| Gate | Must all be met |
|---|---|
| **G0a** | Armbian on the Pi; Basic Pitch or the current mono engine on a 30s WAV; metric R and temperature recorded. R ≤ 1.0 is required before Table B |
| **G0b** | 60 minutes of recording, 0 overrun; noise floor < -90dBFS **with the display on**; I2S slave runs; no ground loop |
| **G0c** | Host WAV set scored with onset tolerance ±50 ms. F1 note ≥ 0.80 on clean DI. This gate does not buy hardware |
| **G1a** | 60 minutes, 0 drops; `kill -9` mid-segment → boot again and re-index, 0 lost |
| **G1b** | ≥ 30fps scroll @1024×600; touch axes correct after calibration |
| **G2a** | PIR < 0.5%; string acc ≥ 0.85; fret acc ≥ 0.85 |
| **G2b** | R p95 ≤ 0.7 end-to-end; 3 musicians can read the tab; correction < 15% |
| G3 | 30 min sustained ≥ 1.0GHz, case < 45°C; 30 power-pull cycles, 0 corruption, loses at most 1 open segment (≤ 10s) |
| **G4** | Correction < 8%; ≥ 2/5 say "I would use it"; ≥ 3/5 say "no DAC needed" (if not → rev B has a DAC) |

**Fallback ladder when R is missed (in order, do not skip a step):**
`R > 0.8` → int8 quantize + cut the context window → `R still > 1.0` → run YIN mono only (v0 is single-note anyway) → `R still > 1.5` → only then consider changing the SBC (Radxa Zero 3W) and **accept BOM +200k, and lose the €110 price point**.
## 11. Cost and commercial

| Item | Amount |
|---|---|
| Minimum capital to G0a | ~900k (Pi + card + supply). Nothing analog bought yet |
| To G0b | +~260k |
| To G2b | +7" display ~450–600k |
| To G3 (PCB rev A) | +~300–500k |
| **Total to a finished prototype** | **~1.9–2.2M** (reduced by ~150–200k versus v3.1: dropped supercap + 9V buck, TL072CD ×2 → TLV2372CD ×1; net change ~−130…−180k) |
| BOM, 500 units | ~1.35–1.45M |
| BOM, 3,000 units | ~1.15M |

**Price table (two markets, two stories):**

| SKU | VN | International | Note |
|---|---|---|---|
| Devkit (board + Pi + panel + firmware, no case) | 3.9M | €149 | Sold to makers / teachers / people who want to print their own case |
| Boxed | 6.5M | €229 | Channels: TikTok Shop + musician groups (VN), Reverb + Etsy (EU/US) |
| Positioning comparison | "the price of a Boss RC-500" | "same price as a looper, does what a looper can't" | A looper does not tell you what you just played |

**Strategy:**
1. Sell the **devkit** first — no case, no CE-RED (no antenna soldered), 20–50 units, collect feedback.
2. Put it in a case after G4 passes.
3. **The real margin is in accessories + services**: preset packs, IRs, "we analyze your take", limited colors.

**On licensing the core tech:** do not sell a license before there is a product that proves it. But publish a paper and register the design early, so there is a timestamp.
## 12. Do this now (this week)

1. [ ] Order Table A: Orange Pi Zero 3 2GB + microSD 32GB High Endurance + USB-C supply 5V/3A
2. [ ] Install Armbian, SSH in, update, measure idle temperature
3. [ ] Prepare any 30s WAV file (no guitar needed, no ADC needed)
4. [ ] Run Basic Pitch ONNX on that file, measure processing time → compute R = t_processing / 30
5. [ ] Stress the CPU for 30 minutes, record the sustained clock + case temperature
6. [ ] Read the H618 documentation: confirm whether I2S slave is supported
7. [ ] Not yet bought: PCM1808, TLV2372, jack, display, osc, PCB (the supercap has been removed from the design)
8. [ ] (parallel, zero cost) Prepare 20–30 dry DI files + hand ground truth, measure note F1 BEFORE buying Table B

> **NOTE:** the 7 items above are the whole of G0a. Only then may Table B be bought.


## 13. Points that are NOT yet certain — must be verified, must NOT be trusted

| # | Point | How to verify | If it is wrong |
|---|---|---|---|
| 1 | Part prices in the BOM | Check each shop before ordering | BOM ±20% |
| 2 | H618 runs I2S **slave** | Logic analyzer + ALSA `simple-audio-card` | Must use the RP2040 from v0 (+150k, +1 week) |
| 3 | I2S pins on the header (BCK/LRCK/DIN) | **Official schematic + `gpioinfo`**, not a photo of the board | Rev A board has the wrong pins → respin |
| 4 | PCM1808: VCC/DVDD, full-scale, strap table FMT/MD0/MD1 | **TI datasheet**, read it before layout | Wrong strap = no data; wrong full-scale = lost headroom |
| 5 | USB-C on the Zero 3 has OTG | Experiment | The UAC2 gadget feature is lost |
| 6 | Slint license for embedded | Ask sales if you want to use it (recommendation: do not) | Cannot be sold in the EU |
| 7 | PCM3168A is in stock in VN | Thegioiic / Mouser | Affects v1 only |
| 8 | R of Basic Pitch on the A53 | Measure it for real at G0 | Decides whether to drop to mono |
| 9 | A 7" display at 450–550k is good enough | Buy 2 samples | UX |
| 10 | What EDID the panel returns | `modetest` / kernel log | Black display, must force the mode |
| 11 | Pull power while recording  does THRU still reach the amp? | Pull the plug at G0b | Losing sound mid-gig = safety bug |
| 12 | A piezo under the saddle separates the notes | Test before building the hex rig | No ground truth |
| 13 | `rename()` on the same filesystem | `df` both paths before writing code | EXDEV, atomicity lost |
| 14 | Does the PCM1808 module have a 12.288MHz osc onboard? | Look at the real module at G0b | Buy an osc you do not need, or have no clock |
| 15 | Does the Zero 3 really have 1× USB-A + 1× USB-C? | Look at the real board | The design has a hub it does not need |
| 16 | Does pulling the power mid-segment lose the DB? | Test 30 times at G1a | The customer's take is lost |
| 17 | Op-amp at 5V: swing ±2.2V and THD stable at all 3 PAD steps? | Scope + loopback at G0b | Clips early / distortion, the op-amp has to be changed |
| 18 | AC cap before ADC: −3dB point ≤ 5Hz? | 20Hz–200Hz sine sweep at G0b, measure output amplitude | Cuts low E string (82Hz) or E1 bass (41Hz) |

---

## 14. Questions — DECIDED

| Question | Decision |
|---|---|
| Which instrument first? | **Guitar.** Bass is a configuration variant (`Tuning::Bass4`), not a second product. Keyboard: not doing it |
| Show chord names next to the tab? | **v1.1**, +1 week of UI. Not inside the 13 weeks |
| Export Guitar Pro / MusicXML? | **v1.1**, +1 week. v0/v1 is MIDI + JSON/CSV only |
| UI language? | **Vietnamese + English**, switched in settings. Strings live in `i18n/*.toml`, not hard-coded |
| v0 poly or single? | **Ship single-note, poly behind a flag** (§0 Q1) |
| Does the touch display edit notes? | **v0 is read-only** (§0 Q2) |
| Play audio back on the device? | **v0 has no DAC**, footprint left ready (§0 Q3) |
| If Basic Pitch is slow? | int8 → YIN mono → only then change the SBC (§0 Q4) |
| Supply for the rev A unit that is sold | Pure 5V USB-C (fewer parts) or 9V pedalboard center-negative (+1 buck, can sit on a pedalboard)? **NOT DECIDED** — affects only rev A and the selling price |

---

*End of PLAN_A_01 v3.6. Every number in this file is a target to be measured, not a result already achieved.*

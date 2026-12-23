# FX, separation, and hop-order tab

**Date:** 2026-12-23
**Host:** Windows release build
**Board:** Arduino UNO Q, aarch64 musl release build
**Sample rate:** 48 kHz
**Hop:** 480
**Dtype:** f32

A full-mix tab is not a pass. A UNO Q number is not a product-gate pass. No hand labels exist for the mix files, so F1 was not scored.

## Host U1

Clean DI path, no separation:

| Clip | F1 onset | F1 note | R |
|---|---|---|---|
| clip1_open_strings | 1.000 | 1.000 | 0.038 |
| clip2_phrase | 1.000 | 1.000 | 0.058 |
| clip3_phrase_quiet | 1.000 | 1.000 | 0.055 |
| clip4_silence_note | 1.000 | 1.000 | 0.004 |

## 24-bit decode

`cc0-spanish-chords-14.wav` decoded as 24-bit PCM. Raw transcribe emitted 7 notes. R was 0.040.

## Copyright-free files

| File | Raw notes | Stem notes | Guitar share | Perc in guitar | Hop-order match | Latency s |
|---|---|---|---|---|---|---|
| pd-guitar-boogie.wav | 626 | 297 | 0.446 | 0.354 | true | 17.977 |
| pd-good-bad-ashy.wav | 34 | 3 | 0.006 | 0.045 | true | 6.266 |
| cc0-spanish-chords-01.wav | 43 | 31 | 0.487 | 0.287 | true | 3.099 |
| cc0-spanish-chords-14.wav | 7 | 6 | 0.350 | 0.203 | true | 0.718 |

Latency includes conditioning, separation, and hop-order tracking.

The guitar stem reduced event counts on these four files. The heavy-rock stem kept almost no guitar energy, so the tracker emitted 3 notes. That tab is not readable and is not a pass.

## UNO Q

Binary size: 1270760 bytes.
SHA-256: `718005cf3213b900448ca9ed1312906bdc308ea325d670bfc5d8ae100605030a`

| Clip | Detected | Labels | F1 onset | F1 note | R |
|---|---|---|---|---|---|
| clip1_open_strings | 6 | 6 | 1.000 | 1.000 | 0.177 |
| clip2_phrase | 6 | 6 | 1.000 | 1.000 | 0.296 |
| clip3_phrase_quiet | 6 | 6 | 1.000 | 1.000 | 0.295 |
| clip4_silence_note | 1 | 1 | 1.000 | 1.000 | 0.018 |

`tab-live` on `cc0-spanish-chords-14.wav` printed 6 notes, latency 2.981 s, and `match_file_path: true`.

Peak RSS, `VmHWM`:

| Run | VmHWM |
|---|---|
| U1 clip2_phrase score | 2912 kB |
| tab-live on cc0-spanish-chords-14.wav | 24504 kB |

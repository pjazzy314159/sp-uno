# Stage scalability measurement

**Date:** 2026-12-23
**Host real-set F1:** 1.000 on all four clips
**Board real-set F1:** 1.000 on all four clips over SSH

## Board

| Clip | F1 onset | F1 note | R |
|---|---|---|---|
| clip1_open_strings | 1.000 | 1.000 | 0.179 |
| clip2_phrase | 1.000 | 1.000 | 0.296 |
| clip3_phrase_quiet | 1.000 | 1.000 | 0.296 |
| clip4_silence_note | 1.000 | 1.000 | 0.018 |

| Clip | VmHWM |
|---|---|
| clip2_phrase | 2840 kB |
| clip4_silence_note | 11096 kB |

Previous clip4 RSS was 11120 kB. The new value is 11096 kB. The transcriber work window is bounded, but the CLI still decodes the whole WAV, so process RSS on the 23 s clip stayed near 11 MB.

Board binary size: 1180360 bytes.
SHA-256: `78c114d3a4ad3c117b72b2d147b012542ca443ebc2a2b62373450b20ea921c84`

A UNO Q number is not a product-gate pass.

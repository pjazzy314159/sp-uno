# U1 host remeasure

**Date:** 2026-12-22
**Change:** onset threshold `mean + 1.3 * std + 0.05`, min gap 120 ms, pitch window 4096, settle-window Viterbi
**Why:** the previous threshold missed the last D4 on the real phrase clips
**Binary:** current host release build after the streaming and pitch-window changes

## Real guitar fixtures

| Clip | Detected | Labels | F1 onset | F1 note | R |
|---|---|---|---|---|---|
| clip1_open_strings | 6 | 6 | 1.000 | 1.000 | 0.019 |
| clip2_phrase | 6 | 6 | 1.000 | 1.000 | 0.034 |
| clip3_phrase_quiet | 6 | 6 | 1.000 | 1.000 | 0.035 |
| clip4_silence_note | 1 | 1 | 1.000 | 1.000 | 0.002 |

These are host numbers on the local public-domain set. They do not pass product gates. The later board run is `docs/measurements/2026-12-23-u1-board.md`.

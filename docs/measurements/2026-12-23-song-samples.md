# Song-sample test

**Date:** 2026-12-23
**Result:** ran on copyright-free replacements. The four commercial songs were not downloaded.

Replacement files stayed under `data/datasets/song-samples/` and are gitignored.

| Role | File | License | Duration | Notes | R |
|---|---|---|---|---|---|
| Full electric piece | pd-guitar-boogie.wav | Public Domain Mark 1.0 | 204.32 s | 626 | 0.093 |
| Heavy rock bed | pd-good-bad-ashy.wav | Public Domain | about 78 s | 34 | 0.042 |
| Chordal guitar | cc0-spanish-chords-01.wav | CC0 | 30.50 s | 43 | 0.044 |
| Short guitar phrase | cc0-spanish-chords-14-pcm16.wav | CC0, local 16-bit copy | 7.72 s | 8 | 0.030 |

No hand labels exist for these files, so F1 was not scored.

## Errors found

- Guitar Boogie is a trio recording. The mono engine emitted 626 events, many marked `?`. That tab is not readable.
- The heavy rock file is a full mix. The engine followed low notes and marked many events `?`.
- The CC0 chord files are polyphonic. The mono engine printed one pitch per onset and missed chord tones.
- `cc0-spanish-chords-14.wav` is 24-bit. The WAV reader rejected it until a local 16-bit copy was made.
- Position labels first printed low E as `s1f0`. Guitar string numbers put low E on string 6. That label bug is fixed.
- D#6 appeared on the chord file with no fret position, because fret 19 on high E ends at B5.

## Fix plan

1. Keep mono guitar as the current gate. Do not treat full-mix note counts as a pass.
2. Add 24-bit WAV decode. This landed in the FX/separation pass.
3. Keep unplaceable notes as `?` or `pos none`.
4. Chord and full-mix transcription stay later work.

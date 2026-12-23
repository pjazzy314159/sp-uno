# Stage demo samples

**Date:** 2026-12-23
**Host:** Windows, existing `sp-uno` release build
**Engine:** SuperFlux + pYIN
**Sample rate in engine:** 48000 Hz
**Hop:** 480
**Dtype:** f32

A number that was not measured is not written here as a result. These counts are a demo baseline, not a new F1 score. Dataset audio stays gitignored.

| Sample | Duration | Events | Marked `?` | Frets used on the printed tab |
|---|---|---|---|---|
| `cc0-spanish-chords-01.wav` | 30.50 s | 43 | 22 | 0, 1, 2, 3, 6, 10 |
| `stage-demo/mono-reel.wav` | 24.59 s | 22 | 0 | 0, 1, 3, 4, 5, 6 |

The CC0 file is a chord recording. The mono engine printed one pitch per onset and left weak events as `?`.

The mono reel is a local concat of `u1-real/clip1_open_strings.wav`, `u1-real/clip2_phrase.wav`, and trimmed `wave-guitar` single notes, resampled to 48 kHz. Finger choice stayed in the first six frets. The page still draws frets 0 to 19.

# PLAN_FX_SEPARATE_TAB

**Date:** 2026-12-23
**Status:** Implementation plan for conditioning, DSP separation, and hop-order tab.
**Language:** English

This plan stands beside `PLAN_UNO.md`. It does not replace the mono engine.

## Order

1. Research and license notes.
2. FX conditioning for guitar with amp or effects.
3. DSP stem separation.
4. Hop-order tab from the guitar stem. Accuracy first. Latency is recorded only.

## License

The first separator is DSP written in this repo. Demucs and Open-Unmix weights are not downloaded.

## Gates

- Clean U1 F1 stays 1.000.
- 24-bit WAV decodes without a manual convert.
- Full-mix note counts are measurements, not a pass.
- Hop-order tab must match the file-path notes on the same WAV.

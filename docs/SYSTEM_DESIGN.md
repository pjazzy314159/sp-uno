# System design

**Date:** 2026-12-23
**Sample rate:** 48 kHz
**Hop:** 480
**Dtype:** f32

## File path

```mermaid
flowchart LR
  wav[Wav] --> decode[Decode24Or16Or32]
  decode --> fx[FxConditioner]
  fx --> sep[DspSeparator]
  sep --> stem[GuitarStem]
  stem --> tracker[OnsetPitch]
  tracker --> tab[Tab]
```

1. Decode to mono f32 and resample to 48 kHz.
2. Condition the signal: band limit, harmonic mask, light spectral gate.
3. Split guitar, bass, and percussive stems.
4. Run the existing tracker on the guitar stem.
5. Print tab, or write the stage page.

Clean DI can still use the original tracker path. Mix files use the stem path.

## Hop-order path

The same chain runs as hops arrive. Tab lines print when a note is confirmed. Latency is measured and not optimized in this pass.

## Confidence

A weak guitar stem or heavy bleed lowers confidence. The display marks `?`. The engine does not invent a fret.

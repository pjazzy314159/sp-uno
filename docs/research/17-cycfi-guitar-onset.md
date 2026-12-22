# Guitar conditioning and onset limits

**Sources:** Cycfi Q library signal conditioner; Joel de Guzman, "Real-Time Onset Detection for Guitar", 2021.

## What it shows

Guitar DSP often high-passes, tracks an envelope, and gates before onset and pitch. Pitch is read after the attack. Hammer-on and pull-off can change pitch with little or no energy spike, so energy-only onset misses notes.

## What SP-Uno takes

- High-pass near 40 Hz. Keep low E at 82 Hz.
- SuperFlux remains the onset method.
- Note tracker waits a short settle delay after onset before reading pitch.

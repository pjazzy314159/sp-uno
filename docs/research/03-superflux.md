# SuperFlux onset

**Source:** Böck, S. and Widmer, G. "Maximum Filter Vibrato Suppression for Onset Detection." DAFx-13, 2013.

## What it measured

SuperFlux is spectral flux with a maximum filter on a log-frequency spectrogram. The max filter tracks vibrato trajectories and cuts false onsets. On the Böck mixed set the paper reports F-measure about 0.82 to 0.84, with fewer false positives on vibrato material.

## What SP-Uno takes

- SuperFlux is the MVP onset method. Plain spectral flux is the older product-plan wording and is replaced here.
- Hop is locked near 10 ms. FFT length is locked in the DSP spec.
- Energy-only onset is not enough for guitar hammer-on and pull-off. SuperFlux stays in the chain even when an envelope gate is also present.

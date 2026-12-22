# Basic Pitch

**Source:** Bittner, R. et al. "A Lightweight Instrument-Agnostic Model for Polyphonic Note Transcription and Multipitch Estimation." ICASSP 2022. Code: Spotify Basic Pitch, Apache-2.0.

## What it measured

A small CNN predicts onset, note, and contour maps. It handles polyphony and pitch bend. The public model is light compared with large transcription nets, and still needs a model file and a runtime.

## What SP-Uno takes

- Basic Pitch is the comparison method after the monophonic tab is readable.
- It is not the first dependency. This plan does not download the model.
- Later inference, if used, loads the model once and stitches overlapping windows. That path stays out of the MVP binary.

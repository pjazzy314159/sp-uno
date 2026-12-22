# Basic Pitch windowed inference

**Source:** Spotify `basic-pitch` inference code. Audio at 22.05 kHz, fixed windows with overlap, model outputs stitched, then decoded to notes.

## What SP-Uno takes

- Later comparison path only.
- Load the model once.
- Keep this out of the MVP hot path. The MVP streams hops through SuperFlux and pYIN.

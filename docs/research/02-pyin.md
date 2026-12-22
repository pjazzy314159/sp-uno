# pYIN pitch

**Source:** Mauch, M. and Dixon, S. "pYIN: A fundamental frequency estimator using probabilistic threshold distributions." ICASSP 2014.

## What it measured

pYIN keeps several YIN candidates per frame, with probabilities from a prior over the YIN threshold. An HMM and Viterbi decode produce a smoother pitch track and a voiced flag. The paper reports higher recall and precision than plain YIN at a small extra cost.

## What SP-Uno takes

- pYIN is the first pitch method for the MVP.
- One MIDI pitch per onset comes from the voiced frames after a short settle delay.
- Low voiced probability marks the note. The solver does not invent a fret for an unmarked guess that failed the threshold.
- If measured R on UNO Q misses the budget, the engine falls back to YIN and the fallback is written next to the measurement.

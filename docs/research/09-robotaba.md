# Polyphonic tab arrangement

**Source:** Burlet, G. and Fujinaga, I. "Robotaba Guitar Tablature Transcription Framework." ISMIR 2013.

## What it measured

Robotaba extends Sayegh's monophonic Viterbi path to chords with A* search. Edge cost uses fret distance, chord span, and a penalty above the seventh fret.

## What SP-Uno takes

- Chord search is later work. The MVP is single-note.
- The fret-7 penalty is reused in the monophonic Viterbi cost.

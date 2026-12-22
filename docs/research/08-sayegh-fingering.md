# Monophonic fingering

**Source:** Sayegh, S. I. "Fingering for String Instruments with the Optimum Path Paradigm." Computer Music Journal 13(3), 1989.

## What it measured

Guitar fingering is a shortest path through candidate string/fret positions. Transition cost prefers small hand motion. The same pitch can sit on more than one string, so the result is a playable path, not a claim about the recorded string.

## What SP-Uno takes

- MVP fingering is Viterbi over candidate positions.
- Cost is fret jump plus a penalty above fret 7.
- Standard tuning, no capo.
- The tab states that the string choice is inferred.

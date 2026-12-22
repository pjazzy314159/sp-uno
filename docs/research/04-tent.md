# Guitar solo note tracking

**Source:** Wiggins, A. and Kim, Y. "TENT: Technique-Embedded Note Tracking for Real-World Guitar Solo Recordings." Transactions of the International Society for Music Information Retrieval, 2019.

## What it measured

On guitar solos, pYIN plus a generic note tracker reaches onset F1 around 0.80 and onset+F0 F1 around 0.74. Vibrato, bends, and slides split naive trackers into extra notes. A tracker that models those techniques scores higher.

## What SP-Uno takes

- Product F1 targets of 0.90 / 0.85 are targets, not expected first-run scores.
- MVP phrases are clean single notes with little vibrato. That is the gate set.
- Vibrato, bend, and slide stay later work. The note tracker must not split one sustained note into many onsets when SuperFlux is quiet.

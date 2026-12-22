# YIN pitch

**Source:** de Cheveigné, A. and Kawahara, H. "YIN, a fundamental frequency estimator for speech and music." Journal of the Acoustical Society of America, 111(4), 2002.

## What it measured

YIN estimates a monophonic fundamental by a cumulative mean normalized difference function. A fixed threshold picks the first dip that is a period candidate. Parabolic interpolation refines the lag.

## What SP-Uno takes

- YIN is the fallback pitch method when pYIN misses the board time budget.
- The difference function is computed with FFT autocorrelation, O(N log N), not the naive O(N^2) lag loop.
- Guitar range for the search is about E2 (82 Hz) to E6 (1319 Hz).
- A wrong note is worse than a missing note. Frames with no clear dip stay unvoiced.

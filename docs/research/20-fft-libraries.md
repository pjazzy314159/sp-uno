# FFT libraries

**Sources:** FFTW license (GPL or paid commercial); KISS FFT (BSD-style, small, slower); pffft (BSD-like, fast on ARM, C); rustfft (MIT/Apache, NEON on AArch64); realfft (MIT wrapper for real-to-complex transforms).

## What SP-Uno takes

- MVP uses `realfft` on top of `rustfft`.
- Do not link FFTW.
- Guitar audio is real-valued, so a real FFT is the right transform.
- Hand-written SIMD waits until a profile shows a hot loop.

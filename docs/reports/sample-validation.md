# Sample validation

**Date:** 2026-12-29
**Checkout:** worktree `C:/agent/repos/sp-uno-seek` from `main` `f26f353`
**Status:** BLOCKED for the two newly added samples

## Verdict

The two newly added samples are **not on this VM**. Sample validation for those files is **BLOCKED**. No notes were invented for them. Pipeline transcription was not run against them.

The four U1 fixtures that are present remain the only committed WAV samples in this checkout.

## Two new samples

Search coverage on this VM, from the earlier read-only audit of `C:/agent/repos/sp-uno` and a re-check of this worktree:

- Git-tracked audio is only the four U1 fixtures.
- `data/datasets/` is gitignored and missing.
- The two requested new files are not in the working tree, git history, or GitHub `main`.

Because the files are absent, path, format, duration, peak, and decode cannot be measured.

## Four U1 fixtures that are present

All four files are WAV PCM signed 16-bit little-endian, 48000 Hz, 1 channel. They are synthetic Karplus-Strong fixtures, not the two new samples.

| Path | Bytes | Duration | Notes |
|---|---|---|---|
| `tests/fixtures/u1/clip1_open_strings.wav` | 374444 | 3.900 s | present |
| `tests/fixtures/u1/clip2_phrase.wav` | 220844 | 2.300 s | present; used for this seek slice |
| `tests/fixtures/u1/clip3_phrase_quiet.wav` | 220844 | 2.300 s | present |
| `tests/fixtures/u1/clip4_silence_note.wav` | 2208044 | 23.000 s | present |

These files were not modified.

## What this slice used

Seek and playback proof used `tests/fixtures/u1/clip2_phrase.wav` on a rebuilt `stage-web` session. That is a present U1 fixture, not a new sample.

## Blocker

Copy the two new samples onto this machine, for example under gitignored `data/datasets/`, before sample validation can run. Until then this report stays BLOCKED.

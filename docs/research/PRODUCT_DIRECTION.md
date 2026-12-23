# Product direction

**Date:** 2026-12-23
**Status:** Direction after host and UNO Q file-path measurements. This file is not itself a measurement.

## Boards

- Arduino UNO Q stays the temporary Linux box.
- Orange Pi Zero 3 stays the product target in `docs/plans/PLAN_A_01.md`.
- Host and UNO Q file-path numbers now exist. Product hardware still waits on the analog front end and the product gates in `PLAN_A_01.md`.

## Product loop

1. Choose an instrument profile: guitar, bass, or piano.
2. Transcribe one mono channel to note events.
3. For guitar and bass, choose a playable string and fret.
4. Show tab or piano note names.

## What to optimize

Measure F1, R, peak RSS, and binary size. Prefer a small CPU engine over a larger model until the mono path is stable.

## What stays later

- Guitar chords, bend, and vibrato
- Piano polyphony
- Basic Pitch comparison, only if the model file is already available
- Live USB input, only with hardware already owned
- Product UI, analog front end, and the Orange Pi purchase

## Upgrade stop

Stop a line when a new measurement does not beat the previous one, or when the next step needs a model, dataset license, or board that is not available. Host and UNO Q file-path guitar F1 on the local public-domain set is 1.000. The next hard limits are SSH/Wi-Fi on the UNO Q, live input hardware, and later polyphony.

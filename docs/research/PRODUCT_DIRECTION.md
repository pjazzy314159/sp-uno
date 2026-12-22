# Product direction

**Date:** 2026-12-22
**Status:** Direction after the current upgrade pass. Not a measurement.

## Boards

- Arduino UNO Q stays the temporary Linux box.
- Orange Pi Zero 3 stays the product target in `docs/plans/PLAN_A_01.md`.
- Buy product hardware only after host numbers exist and UNO Q numbers exist.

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

Stop a line when a new measurement does not beat the previous one, or when the next step needs a model, dataset license, or board that is not available. The 2026-12-22 host guitar remeasure reached F1 1.000 on the local public-domain set. The next hard limit is the missing UNO Q USB link, not another host threshold tweak.

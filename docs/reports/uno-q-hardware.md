# UNO Q hardware audio

**Date:** 2026-12-29
**Host:** Windows VM used for this worktree
**Status:** BLOCKED

## Verdict

The Arduino UNO Q is **not visible from this VM**. Hardware audio on the board is **BLOCKED**.

- No present USB device and no Arduino VID `2341`.
- No serial port.
- `adb` is not installed.
- Documented Wi-Fi address `192.168.0.104` does not answer.
- This host has no audio capture endpoint.

Do not treat board capture, ALSA, or live jack audio as working.

## What this slice did not do

- No board login, flash, or file copy.
- No claim that UNO Q playback or capture works.
- Host WAV seek proof used the local `stage-web` server only.

## Unblock

Attach the board to a machine that can see USB, ADB, or the documented LAN address, then remeasure. Historical 2026-12-23 notes are not current evidence for this VM.

# Spec: audio decode, ring, and fixtures

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 02 / 03
**Updated:** 2026-12-23

## 1. Goal

Load a WAV as mono f32 at 48 kHz, feed hops through a preallocated ring, and generate synthetic plucks with exact labels.

## 2. Architecture

WAV or synthetic source -> mono f32 -> optional resample -> hop writer -> SPSC ring -> worker.

The MVP file path may load the decoded clip, then copy it through the ring in hops. Live capture is later.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 samples |
| Dtype | f32 |
| Ring capacity | 16384 samples, power of two |
| WAV | PCM 16-bit, PCM 24-bit, PCM 32-bit, or IEEE float 32-bit, mono or stereo |

Stereo is mixed to mono by average. Other sample rates are linearly resampled to 48 kHz.

## 4. Edge cases

- Empty file: error.
- Unsupported WAV format: error.
- Ring full on the file path: wait until the worker drains. Do not drop file samples.

## 5. Tests

- Round-trip a synthetic WAV.
- Stereo mix.
- Ring write/read.
- Synthetic pluck label onset and MIDI.

## 6. Checklist

- [x] Spec written before code.
- [x] Constants named in `sp-uno-proto`.

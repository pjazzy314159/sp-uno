# Spec: bounded streaming and 10 s segments

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md`, task 21
**Updated:** 2026-12-23

## Priority requirements

- 48 kHz, hop 480, f32.
- Bound RAM. Emit notes as hops complete.
- Keep F1 on the current real set.

## 1. Goal

Process long clips without holding a second full copy of the WAV.

## 2. Flow

WAV hops -> high-pass -> SuperFlux -> settle -> pYIN -> note emit.

Clips longer than 10 s are split into 10 s segments with 0.25 s overlap.

## 3. Parameters

| Parameter | Value |
|---|---|
| Sample rate | 48000 Hz |
| Hop | 480 |
| Segment | 10 s |
| Overlap | 0.25 s |
| Pitch window | 4096 |
| Dtype | f32 |

## 4. Tests

- Current U1 synthetic clips keep the same note count.
- A long synthetic clip reports a bounded work window.

# Spec: scoring and U1 report

**Status:** Approved
**Related:** `docs/plans/PLAN_UNO.md` section 7, task 08 / 09
**Updated:** 2026-12-22

## 1. Goal

Score detected notes against a label file and write a dated measurement note.

## 2. Protocol

Onset match: absolute error <= 50 ms, greedy nearest, one-to-one.
Note match: onset match and same MIDI pitch.

F1 = 2PR / (P+R). If P+R = 0, F1 = 0.
R = processing time / audio duration.

Label CSV header: `onset_s,midi`

## 3. Report

`docs/measurements/YYYY-MM-DD-u1-host.md` records clip names, F1 onset, F1 note, R, peak RSS, binary size. Unmeasured values are not written as results.

Synthetic clips may be scored. They do not close U1.

## 4. Tests

- Perfect match yields F1 = 1.
- 60 ms onset error is a miss.
- Pitch error with a good onset counts for F1 onset and misses F1 note.

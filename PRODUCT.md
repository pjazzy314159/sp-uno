# SP-Uno

## Platform

web

## Users

Primary user: a guitarist on stage or in rehearsal, reading the current tab while playing. Inferred from the product brief and existing stage CLI.

## Job

Turn guitar audio into readable tablature, with note names, fret candidates, tempo, and scale advice.

## Product truth

- Native Rust engine. Host first, then Arduino UNO Q.
- 48 kHz, hop 480, f32.
- A wrong note is worse than a missing note. Low confidence stays `?`.
- String choice is inferred. The page must say that.
- First UI gate is display. Resolution work is later.

## Stack

Existing host path writes one HTML file from `sp-uno stage`. The React shell in `web/` is the later host UI. Visual rules for that shell live in `style.md`.

## Constraints

- No YouTube download.
- Full-mix tabs are measurements, not a pass.
- Do not put tool credit on the repo.

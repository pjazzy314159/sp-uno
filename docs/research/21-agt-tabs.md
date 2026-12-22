# AGT_tabs

**Source:** https://github.com/pbitts/AGT_tabs and the UFU thesis on monophonic guitar-to-tab.

## What it does

SuperFlux onsets, pYIN or CREPE pitch, A* fingering, ASCII tab. Reported high precision on IDMT-SMT-Guitar and lower accuracy on home recordings.

## What SP-Uno takes

- Same mono order: onset, pitch, fingering, tab.
- Do not copy the Python/librosa stack onto the hot path.
- Home-recording drop is a warning: clean DI scores do not stand in for room audio.

# Note object versus pitch curve

**Source:** Celemony Melodyne public descriptions and DNA note-object patent literature. Monophonic detection uses periodicity. Polyphonic detection is a different algorithm. Confidence belongs to the note object.

## What SP-Uno takes

- Split onset/offset from pitch.
- One note object: start, duration, MIDI, confidence.
- MVP stays monophonic. Chords are a later flag.

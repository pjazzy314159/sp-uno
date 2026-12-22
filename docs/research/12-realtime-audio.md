# Real-time audio thread rules

**Sources:** Ross Bencina, "Real-time audio programming 101: time waits for nothing"; Bela `render()` rules; JACK and JUCE callback practice.

## What the industry does

The capture callback copies samples and returns. It does not allocate, lock, log, or touch files. If the worst-case time is unknown, the work stays off that thread.

## What SP-Uno takes

- File path: WAV decode writes hops into a ring. One process is enough.
- Live path at U4: the capture thread copies ALSA periods and never runs onset or pitch.
- Worker `prepare()` allocates. `process_hop()` does not allocate.

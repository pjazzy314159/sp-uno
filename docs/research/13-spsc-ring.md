# Capture and worker ring

**Sources:** PortAudio ring buffer practice; common SPSC audio rings (power-of-two capacity, one slot unused or explicit full/empty).

## What the industry does

Capture and DSP meet through a preallocated single-producer single-consumer ring. The capture thread never waits for the worker. Overrun is counted.

## What SP-Uno takes

- Ring capacity is a power of two.
- Producer and consumer each own one index.
- File decode may wait for free space. Live capture counts drops and continues.

# Fixed DSP chain

**Sources:** JUCE `dsp::ProcessorChain` versus `AudioProcessorGraph`; Ableton Live engine-graph scheduling as a later reference.

## What the industry does

A fixed compile-time chain is cheaper than a dynamic plugin graph when the pipeline does not change at runtime. A DAW graph is useful when UI and audio domains run in parallel.

## What SP-Uno takes

- MVP chain is fixed: condition, onset, pitch, notes, finger, tab.
- No plugin graph, no sqlite, no DRM UI in the MVP binary.

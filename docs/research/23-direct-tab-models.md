# Direct audio-to-tab models

**Sources:** TabCNN, ISMIR 2019; FretNet, 2022/2023; HeavyCNN thesis, 2025.

## What they do

These models predict string and fret from audio features, sometimes with continuous pitch deviation. They need training data and more RAM than the current mono engine.

## What SP-Uno takes

- Later, after the mono CPU path is measured on host and UNO Q.
- GuitarSet remains the labeled set for that later check.

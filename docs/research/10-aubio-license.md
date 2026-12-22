# aubio

**Source:** aubio, Paul Brossier and contributors. https://aubio.org/. License: GNU GPL v3 or later.

## What it is

A small C library for onset, pitch (YIN, yinfft, yinfast), and beat tracking. It is a useful speed reference on Linux.

## What SP-Uno takes

- Do not link aubio into the product or the MVP binary. GPL copyleft would apply to a distributed binary.
- The MVP implements SuperFlux and YIN/pYIN in the Rust workspace under a permissive license.

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { playbackStatusMessage } from "./playback-status.ts"

describe("playback status", () => {
  it("shows the actual audio error", () => {
    assert.equal(
      playbackStatusMessage({
        engine: true,
        audioState: "error",
        audioError: "The session WAV could not be loaded.",
        matching: true,
        matchingReason: null,
        preservesPitch: true,
        sourceBpm: 120,
        practiceBpm: 120,
        speed: 1,
        playbackRate: 1,
      }),
      "The session WAV could not be loaded.",
    )
  })

  it("shows matching status when tempo matching is available", () => {
    assert.match(
      playbackStatusMessage({
        engine: true,
        audioState: "ready",
        audioError: null,
        matching: true,
        matchingReason: null,
        preservesPitch: true,
        sourceBpm: 120,
        practiceBpm: 60,
        speed: 1,
        playbackRate: 0.5,
      }),
      /Pitch preservation is on/,
    )
  })

  it("does not claim tempo matching when source BPM is unknown", () => {
    const message = playbackStatusMessage({
      engine: true,
      audioState: "ready",
      audioError: null,
      matching: false,
      matchingReason:
        "Source BPM is unknown. Tempo matching needs a known source BPM. Relaunch stage-web with --bpm N.",
      preservesPitch: true,
      sourceBpm: null,
      practiceBpm: 90,
      speed: 1,
      playbackRate: 1,
    })
    assert.match(message, /--bpm N/)
    assert.equal(message.includes("Pitch preservation is on"), false)
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  applyPlaybackRate,
  clampTime,
  loopBounds,
  wrapAudioLoop,
} from "./audio-playback.ts"
import { noteIndexAt } from "./playback-clock.ts"
import { MOCK_SESSION } from "./mock-session.ts"

describe("audio playback", () => {
  it("clamps seek inside the WAV duration", () => {
    assert.equal(clampTime(-1, 4), 0)
    assert.equal(clampTime(9, 4), 4)
    assert.equal(clampTime(1.5, 4), 1.5)
  })

  it("rejects a loop window that is too short", () => {
    assert.equal(loopBounds(10, 0.2, 0.201), null)
    assert.deepEqual(loopBounds(10, 0.1, 0.4), { startS: 1, endS: 4 })
  })

  it("wraps audio time at the loop end", () => {
    assert.equal(wrapAudioLoop(4.1, 10, { startS: 1, endS: 4 }), 1)
    assert.equal(wrapAudioLoop(2, 10, { startS: 1, endS: 4 }), 2)
  })

  it("maps audio time to the current note", () => {
    assert.equal(noteIndexAt(MOCK_SESSION.notes, 0), 0)
    assert.equal(noteIndexAt(MOCK_SESSION.notes, 1.0), 2)
  })

  it("records whether the browser accepted preservesPitch", () => {
    const audio = { playbackRate: 1, preservesPitch: false }
    const result = applyPlaybackRate(audio, 0.75)
    assert.equal(audio.playbackRate, 0.75)
    assert.equal(result.preservesPitch, true)
  })
})

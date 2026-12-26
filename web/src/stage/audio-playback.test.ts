import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  advanceLockedLoop,
  applyPlaybackRate,
  barLoopBounds,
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

  it("locks the first bar at 120 BPM 4/4 and wraps at 2s", () => {
    const bounds = barLoopBounds(0.4, 8, 120, 4, 4)
    assert.deepEqual(bounds, { startS: 0, endS: 2 })
    assert.equal(wrapAudioLoop(2, 8, bounds), 0)
    assert.equal(wrapAudioLoop(1.9, 8, bounds), 1.9)
  })

  it("locks the second bar at 120 BPM 4/4 and wraps at 4s", () => {
    const bounds = barLoopBounds(2.1, 8, 120, 4, 4)
    assert.deepEqual(bounds, { startS: 2, endS: 4 })
    assert.equal(wrapAudioLoop(4, 8, bounds), 2)
    assert.equal(wrapAudioLoop(3.5, 8, bounds), 3.5)
  })

  it("keeps a locked bar from advancing when time crosses the boundary", () => {
    const locked = barLoopBounds(0.5, 8, 120, 4, 4)
    const afterCross = wrapAudioLoop(2.05, 8, locked)
    assert.equal(afterCross, 0)
    assert.deepEqual(locked, { startS: 0, endS: 2 })
  })

  it("plays a locked first bar across the 2s boundary without moving the window", () => {
    const locked = barLoopBounds(0.2, 8, 120, 4, 4)
    let timeS = 1.9
    timeS = advanceLockedLoop(timeS, 0.2, 8, locked)
    assert.equal(timeS, 0)
    timeS = advanceLockedLoop(timeS, 0.3, 8, locked)
    assert.equal(timeS, 0.3)
    assert.deepEqual(locked, { startS: 0, endS: 2 })
  })

  it("plays a locked second bar across the 4s boundary", () => {
    const locked = barLoopBounds(2.4, 8, 120, 4, 4)
    let timeS = 3.9
    timeS = advanceLockedLoop(timeS, 0.2, 8, locked)
    assert.equal(timeS, 2)
    assert.deepEqual(locked, { startS: 2, endS: 4 })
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
    assert.equal(audio.preservesPitch, true)
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import {
  advanceClock,
  clampBpm,
  noteIndexAt,
  sessionDuration,
} from "./playback-clock.ts"

describe("playback clock", () => {
  it("clamps BPM", () => {
    assert.equal(clampBpm(12), 40)
    assert.equal(clampBpm(300), 240)
  })

  it("finds the note at a mock time", () => {
    assert.equal(noteIndexAt(MOCK_SESSION.notes, 1.0), 2)
  })

  it("stays empty before the first onset", () => {
    assert.equal(noteIndexAt([{ ...MOCK_SESSION.notes[0], t_on_s: 0.11 }], 0), -1)
  })

  it("wraps a loop", () => {
    const duration = sessionDuration(MOCK_SESSION.notes)
    const next = advanceClock(3.9, 0.2, 1, duration, {
      enabled: true,
      startS: 0,
      endS: 4,
    })
    assert.equal(next.timeS, 0)
    assert.equal(next.ended, false)
  })
})

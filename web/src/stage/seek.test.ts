import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import {
  clampSeekRatio,
  isTypingKeyboardTarget,
  noteSeekTime,
  noteStepIndex,
  seekTimeFromRatio,
} from "./seek.ts"

describe("seek ratio clamping", () => {
  it("clamps a seek ratio into 0..1", () => {
    assert.equal(clampSeekRatio(-0.2), 0)
    assert.equal(clampSeekRatio(0), 0)
    assert.equal(clampSeekRatio(0.4), 0.4)
    assert.equal(clampSeekRatio(1), 1)
    assert.equal(clampSeekRatio(1.8), 1)
  })

  it("maps a clamped ratio onto the WAV duration", () => {
    assert.equal(seekTimeFromRatio(-1, 2.3), 0)
    assert.equal(seekTimeFromRatio(0, 2.3), 0)
    assert.equal(seekTimeFromRatio(0.5, 2.3), 1.15)
    assert.equal(seekTimeFromRatio(1, 2.3), 2.3)
    assert.equal(seekTimeFromRatio(2, 2.3), 2.3)
  })

  it("seeks to 0 when duration is missing", () => {
    assert.equal(seekTimeFromRatio(0.5, 0), 0)
    assert.equal(seekTimeFromRatio(0.5, Number.NaN), 0)
  })
})

describe("note-step seek", () => {
  const notes = MOCK_SESSION.notes

  it("steps to the next and previous note", () => {
    assert.equal(noteStepIndex(notes, 0.0, 1), 1)
    assert.equal(noteStepIndex(notes, 0.5, 1), 2)
    assert.equal(noteStepIndex(notes, 1.0, -1), 1)
  })

  it("stays on the first and last note at the ends", () => {
    assert.equal(noteStepIndex(notes, 0.0, -1), 0)
    assert.equal(noteStepIndex(notes, notes[notes.length - 1].t_on_s, 1), notes.length - 1)
  })

  it("seeks to the first note when time is before the first onset", () => {
    const delayed = [{ ...notes[0], t_on_s: 0.2 }, notes[1]]
    assert.equal(noteStepIndex(delayed, 0, 1), 0)
    assert.equal(noteStepIndex(delayed, 0, -1), 0)
  })

  it("returns the onset time for a stepped note", () => {
    assert.equal(noteSeekTime(notes, 0.0, 1), notes[1].t_on_s)
    assert.equal(noteSeekTime(notes, 1.0, -1), notes[1].t_on_s)
  })

  it("returns null when there are no notes", () => {
    assert.equal(noteStepIndex([], 0, 1), -1)
    assert.equal(noteSeekTime([], 0, 1), null)
  })
})

describe("keyboard target", () => {
  it("ignores typing targets", () => {
    assert.equal(isTypingKeyboardTarget({ tagName: "INPUT" }), true)
    assert.equal(isTypingKeyboardTarget({ tagName: "SELECT" }), true)
    assert.equal(isTypingKeyboardTarget({ tagName: "TEXTAREA" }), true)
    assert.equal(isTypingKeyboardTarget({ tagName: "BUTTON" }), false)
    assert.equal(isTypingKeyboardTarget(null), false)
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { midiName } from "./guitar.ts"
import { MOCK_SESSION } from "./mock-session.ts"
import { scaleAt, scalePlaybackMidis } from "./scale.ts"

describe("scaleAt", () => {
  it("stays incomplete before three pitch classes", () => {
    const scale = scaleAt(MOCK_SESSION.notes, 0.5)
    assert.equal(scale.name, "incomplete")
    assert.equal(scale.heardCount, 2)
    assert.equal(scale.steps.length, 0)
  })

  it("names a scale after three pitch classes", () => {
    const scale = scaleAt(MOCK_SESSION.notes, 1.0)
    assert.notEqual(scale.name, "incomplete")
    assert.ok(scale.steps.length > 0)
  })
})

describe("scalePlaybackMidis", () => {
  it("starts C major at C3", () => {
    const midis = scalePlaybackMidis(0, [0, 2, 4, 5, 7, 9, 11])
    assert.equal(midis[0], 48)
    assert.deepEqual(
      midis.map((midi) => midiName(midi)),
      ["C3", "D3", "E3", "F3", "G3", "A3", "B3"],
    )
  })

  it("starts E minor pentatonic at E3 and plays E G A B D", () => {
    const midis = scalePlaybackMidis(4, [0, 3, 5, 7, 10])
    assert.equal(midis[0], 52)
    assert.deepEqual(
      midis.map((midi) => midiName(midi)),
      ["E3", "G3", "A3", "B3", "D4"],
    )
  })
})

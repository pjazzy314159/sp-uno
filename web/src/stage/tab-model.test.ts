import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import { buildTabLines, wrapTabLines, wrapTabStarts } from "./tab-model.ts"

const timing = {
  bpm: MOCK_SESSION.bpm,
  beatsPerBar: MOCK_SESSION.beatsPerBar,
  beatUnit: MOCK_SESSION.beatUnit,
}

describe("tab model", () => {
  it("wraps eight columns", () => {
    assert.deepEqual(wrapTabLines(8), [0])
    assert.deepEqual(wrapTabLines(9), [0, 8])
  })

  it("marks the weak note on the high E row", () => {
    const lines = buildTabLines({
      notes: MOCK_SESSION.notes,
      currentIndex: 2,
      mirror: false,
      tuningId: "standard",
      capo: 0,
      practice: false,
      mutedIndexes: new Set(),
      ...timing,
    })
    const weakLine = lines.find((line) =>
      line.names.some((cell) => cell.noteIndex === 6),
    )
    const weakOffset = weakLine?.names.findIndex((cell) => cell.noteIndex === 6) ?? -1
    assert.equal(weakLine?.rows[0]?.cells[weakOffset]?.text, "?")
    assert.equal(weakLine?.rows[1]?.cells[weakOffset]?.text, "-")
    assert.equal(lines[0]?.rows[4]?.cells[2]?.text, "0")
  })

  it("marks a bar edge when consecutive notes cross a bar", () => {
    const lines = buildTabLines({
      notes: MOCK_SESSION.notes,
      currentIndex: 0,
      mirror: false,
      tuningId: "standard",
      capo: 0,
      practice: false,
      mutedIndexes: new Set(),
      ...timing,
    })
    const barLine = lines.find((line) => line.barBefore.some(Boolean))
    assert.ok(barLine)
    assert.equal(barLine?.barBefore[0], true)
  })

  it("wraps at a bar boundary after four notes", () => {
    const starts = wrapTabStarts(MOCK_SESSION.notes, timing)
    assert.deepEqual(starts, [0, 5])
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { physicalPosition, tabPosition } from "./guitar.ts"
import { applyMockFingering } from "./mock-fingering.ts"
import { MOCK_SESSION } from "./mock-session.ts"
import { buildTabLines } from "./tab-model.ts"

describe("mock fingering adapter", () => {
  it("places Drop D E2 on the low string at relative fret 2", () => {
    const notes = applyMockFingering(MOCK_SESSION.notes, "dropd", 0)
    assert.equal(notes[0]?.string, 6)
    assert.equal(notes[0]?.fret, 2)
    assert.equal(notes[0]?.midi, 40)
    assert.equal(notes[0]?.t_on_s, 0)
  })

  it("keeps weak notes unplaced", () => {
    const notes = applyMockFingering(MOCK_SESSION.notes, "dadgad", 2)
    const weak = notes.find((note) => note.t_on_s === 3)
    assert.equal(weak?.ok, false)
    assert.equal(weak?.string, 0)
    assert.equal(weak?.fret, 0)
  })

  it("shows relative tab frets and physical neck frets for capo 2", () => {
    const notes = applyMockFingering(MOCK_SESSION.notes, "standard", 2)
    const playable = notes.find((note) => note.ok)
    assert.ok(playable)
    const tab = tabPosition(playable)
    const physical = physicalPosition(tab, 2)
    assert.equal(physical?.fret, (tab?.fret ?? 0) + 2)
    const index = notes.indexOf(playable)
    const lines = buildTabLines({
      notes,
      currentIndex: index,
      mirror: false,
      tuningId: "standard",
      capo: 2,
      practice: false,
      mutedIndexes: new Set(),
      bpm: 96,
      beatsPerBar: 4,
      beatUnit: 4,
    })
    const row = (tab?.string ?? 1) - 1
    assert.equal(lines[0]?.rows[row]?.cells[index]?.text, String(tab?.fret))
  })
})

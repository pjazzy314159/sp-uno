import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import { buildTabLines, wrapTabLines } from "./tab-model.ts"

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
    })
    assert.equal(lines[0]?.rows[0]?.cells[6]?.text, "?")
    assert.equal(lines[0]?.rows[1]?.cells[6]?.text, "-")
    assert.equal(lines[0]?.rows[4]?.cells[2]?.text, "0")
  })
})

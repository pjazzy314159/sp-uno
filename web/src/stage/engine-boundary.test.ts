import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { loadMockSession, parseEnginePayload } from "./engine-boundary.ts"
import { MOCK_SESSION } from "./mock-session.ts"

describe("engine boundary", () => {
  it("loads a mock session", () => {
    const session = loadMockSession()
    assert.equal(session.source, "mock")
    assert.equal(session.notes.some((note) => !note.ok), true)
  })

  it("parses a future engine payload without fetching", () => {
    const session = parseEnginePayload({
      notes: MOCK_SESSION.notes,
      bpm: 120,
      meter: "3/4",
      audioUrl: null,
      asciiTab: MOCK_SESSION.asciiTab,
    })
    assert.equal(session.source, "engine")
    assert.equal(session.beatsPerBar, 3)
  })

  it("rejects an unknown schema version", () => {
    assert.throws(() =>
      parseEnginePayload({
        schemaVersion: 2,
        notes: MOCK_SESSION.notes,
        bpm: 120,
        meter: "4/4",
      }),
    )
  })
})

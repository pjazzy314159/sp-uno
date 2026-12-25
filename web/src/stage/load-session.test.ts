import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { parseEnginePayload } from "./engine-boundary.ts"
import { loadStageSession, wantsMockSession } from "./load-session.ts"
import { MOCK_SESSION } from "./mock-session.ts"

describe("session loading", () => {
  it("treats mock=1 as explicit mock mode", () => {
    assert.equal(wantsMockSession("?mock=1"), true)
    assert.equal(wantsMockSession(""), false)
  })

  it("loads the labeled mock session only when asked", async () => {
    const session = await loadStageSession("?mock=1")
    assert.equal(session.source, "mock")
    assert.equal(session.audioUrl, null)
  })

  it("does not fall back to mock data when the engine session is missing", async () => {
    await assert.rejects(
      () =>
        loadStageSession("", async () => new Response("missing", { status: 404 })),
      /No engine session is loaded/,
    )
  })

  it("parses a versioned engine session", () => {
    const session = parseEnginePayload({
      schemaVersion: 1,
      source: "engine",
      title: "clip2_phrase.wav",
      notes: MOCK_SESSION.notes,
      bpm: 120,
      meter: "4/4",
      audioUrl: "/api/audio",
      asciiTab: MOCK_SESSION.asciiTab,
      durationS: 2.5,
      sampleRate: 48000,
      hop: 480,
    })
    assert.equal(session.source, "engine")
    assert.equal(session.audioUrl, "/api/audio")
    assert.equal(session.durationS, 2.5)
  })

  it("rejects weak notes that invent a fret", () => {
    assert.throws(() =>
      parseEnginePayload({
        notes: [{ ...MOCK_SESSION.notes[6], string: 1, fret: 3 }],
        bpm: 120,
        meter: "4/4",
      }),
    )
  })
})

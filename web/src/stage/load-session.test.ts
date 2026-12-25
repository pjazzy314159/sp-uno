import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { parseEngineSession } from "./engine-boundary.ts"
import { loadStageSession, wantsMockSession } from "./load-session.ts"
import { MOCK_SESSION } from "./mock-session.ts"

const validSession = {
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
}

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

  it("loads a valid version-1 engine session from /api/session", async () => {
    const session = await loadStageSession(
      "",
      async () =>
        new Response(JSON.stringify(validSession), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    )
    assert.equal(session.source, "engine")
    assert.equal(session.audioUrl, "/api/audio")
    assert.equal(session.durationS, 2.5)
  })

  it("rejects a version-1 session with a null audioUrl", async () => {
    await assert.rejects(
      () =>
        loadStageSession(
          "",
          async () =>
            new Response(JSON.stringify({ ...validSession, audioUrl: null }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }),
        ),
      /valid audioUrl/,
    )
  })

  it("parses a versioned engine session", () => {
    const session = parseEngineSession(validSession)
    assert.equal(session.source, "engine")
    assert.equal(session.audioUrl, "/api/audio")
    assert.equal(session.durationS, 2.5)
  })

  it("rejects weak notes that invent a fret", () => {
    assert.throws(() =>
      parseEngineSession({
        ...validSession,
        notes: [{ ...MOCK_SESSION.notes[6], string: 1, fret: 3 }],
      }),
    )
  })
})

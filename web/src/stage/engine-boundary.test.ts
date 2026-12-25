import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  loadMockSession,
  parseEnginePayload,
  parseEngineSession,
} from "./engine-boundary.ts"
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
  durationS: 2.3,
  sampleRate: 48000,
  hop: 480,
  dtype: "f32",
}

describe("engine boundary", () => {
  it("loads a mock session", () => {
    const session = loadMockSession()
    assert.equal(session.source, "mock")
    assert.equal(session.notes.some((note) => !note.ok), true)
  })

  it("parses a legacy engine payload without fetching", () => {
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

  it("accepts a valid version-1 engine session", () => {
    const session = parseEngineSession(validSession)
    assert.equal(session.source, "engine")
    assert.equal(session.schemaVersion, 1)
    assert.equal(session.audioUrl, "/api/audio")
    assert.equal(session.durationS, 2.3)
    assert.equal(session.sampleRate, 48000)
    assert.equal(session.hop, 480)
  })

  it("rejects a missing schemaVersion", () => {
    const { schemaVersion: _, ...payload } = validSession
    assert.throws(() => parseEngineSession(payload), /schemaVersion must be 1/)
  })

  it("rejects an unknown schema version", () => {
    assert.throws(
      () => parseEngineSession({ ...validSession, schemaVersion: 2 }),
      /schemaVersion must be 1/,
    )
  })

  it("rejects a wrong source", () => {
    assert.throws(
      () => parseEngineSession({ ...validSession, source: "mock" }),
      /source must be engine/,
    )
  })

  it("rejects a missing audioUrl", () => {
    const { audioUrl: _, ...payload } = validSession
    assert.throws(() => parseEngineSession(payload), /valid audioUrl/)
  })

  it("rejects a null audioUrl", () => {
    assert.throws(
      () => parseEngineSession({ ...validSession, audioUrl: null }),
      /valid audioUrl/,
    )
  })

  it("rejects invalid duration or signal parameters", () => {
    assert.throws(
      () => parseEngineSession({ ...validSession, durationS: Number.NaN }),
      /durationS/,
    )
    assert.throws(
      () => parseEngineSession({ ...validSession, sampleRate: 44100 }),
      /sampleRate must be 48000/,
    )
    assert.throws(
      () => parseEngineSession({ ...validSession, hop: 512 }),
      /hop must be 480/,
    )
  })
})

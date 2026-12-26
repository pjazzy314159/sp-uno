import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { requestFingering } from "./fingering-client.ts"
import { MOCK_SESSION } from "./mock-session.ts"

describe("fingering client", () => {
  it("posts the selected setup and returns Rust notes", async () => {
    const fetchImpl: typeof fetch = async (input, init) => {
      assert.equal(String(input), "/api/fingering")
      assert.equal(init?.method, "POST")
      assert.equal(init?.body, JSON.stringify({ tuningId: "dropd", capo: 2 }))
      return new Response(
        JSON.stringify({
          schemaVersion: 1,
          tuningId: "dropd",
          capo: 2,
          notes: MOCK_SESSION.notes,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    }
    const result = await requestFingering("dropd", 2, fetchImpl)
    assert.equal(result.tuningId, "dropd")
    assert.equal(result.notes.length, MOCK_SESSION.notes.length)
  })

  it("fails closed when the server rejects the request", async () => {
    const fetchImpl: typeof fetch = async () => new Response("no", { status: 400 })
    await assert.rejects(() => requestFingering("standard", 0, fetchImpl))
  })

  it("fails closed when persistence returns 500", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ error: "session persist failed" }), { status: 500 })
    await assert.rejects(() => requestFingering("dropd", 2, fetchImpl))
  })

  it("rejects a response with a missing schemaVersion", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          tuningId: "standard",
          capo: 0,
          notes: MOCK_SESSION.notes,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    await assert.rejects(() => requestFingering("standard", 0, fetchImpl), /schemaVersion/)
  })

  it("rejects weak notes that invent a fret", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          schemaVersion: 1,
          tuningId: "standard",
          capo: 0,
          notes: [{ ...MOCK_SESSION.notes[6], ok: false, string: 1, fret: 2 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    await assert.rejects(() => requestFingering("standard", 0, fetchImpl), /Weak notes/)
  })
})

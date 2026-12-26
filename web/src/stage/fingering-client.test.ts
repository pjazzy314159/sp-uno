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
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import { scaleAt } from "./scale.ts"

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

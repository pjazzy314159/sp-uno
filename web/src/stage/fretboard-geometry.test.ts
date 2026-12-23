import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  FRETBOARD_MIN_WIDTH_PX,
  fretLabelX,
  fretWireX,
} from "./fretboard-geometry.ts"

describe("fretboard geometry", () => {
  it("keeps a readable minimum diagram width", () => {
    assert.equal(FRETBOARD_MIN_WIDTH_PX, 880)
  })

  it("places later fret wires further along the neck", () => {
    assert.ok(fretWireX(1) < fretWireX(12))
    assert.ok(fretWireX(12) < fretWireX(19))
  })

  it("labels the nut and the twelfth fret", () => {
    assert.equal(fretLabelX(0), 58)
    assert.ok(fretLabelX(12) > fretWireX(11))
    assert.ok(fretLabelX(12) < fretWireX(12))
  })
})

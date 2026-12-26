import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { readoutKind, readoutName, readoutPlace } from "./readout.ts"
import type { StageNote } from "./types.ts"

const named: StageNote = {
  name: "E2",
  midi: 40,
  string: 6,
  fret: 0,
  ok: true,
  hz: "82.41",
  when: "0.00s",
  conf: "0.92",
  t_on_s: 0,
  dur_s: 0.4,
  alts: [[6, 0]],
}

const weak: StageNote = {
  ...named,
  name: "?",
  midi: 0,
  string: 0,
  fret: 0,
  ok: false,
  hz: "0.00",
  conf: "0.31",
  alts: [],
}

describe("stage readout", () => {
  it("treats a missing note as idle, not a weak transcription", () => {
    assert.equal(readoutKind(null), "idle")
    assert.equal(readoutName(null), "—")
    assert.equal(readoutPlace(null, null), "Waiting for the first note.")
  })

  it("keeps a weak note as ?", () => {
    assert.equal(readoutKind(weak), "weak")
    assert.equal(readoutName(weak), "?")
    assert.equal(readoutPlace(weak, null), "? · string choice is inferred")
  })

  it("shows the named note and inferred position", () => {
    assert.equal(readoutKind(named), "named")
    assert.equal(readoutName(named), "E2")
    assert.equal(
      readoutPlace(named, { string: 6, fret: 0 }),
      "s6 f0 · string choice is inferred",
    )
  })
})

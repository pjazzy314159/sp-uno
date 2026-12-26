import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  displayPosition,
  displayRow,
  guitarPositions,
  midiName,
  openMidi,
  physicalPosition,
} from "./guitar.ts"
import type { StageNote } from "./types.ts"

const e2: StageNote = {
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
  alts: [],
}

describe("guitar helpers", () => {
  it("names MIDI 40 as E2", () => {
    assert.equal(midiName(40), "E2")
  })

  it("drops the low E for Drop D", () => {
    assert.deepEqual(openMidi("dropd", 0), [38, 45, 50, 55, 59, 64])
  })

  it("raises open strings by capo", () => {
    assert.deepEqual(openMidi("standard", 2), [42, 47, 52, 57, 61, 66])
  })

  it("lists standard positions for E2", () => {
    assert.deepEqual(guitarPositions(40), [{ string: 6, fret: 0 }])
  })

  it("keeps a weak note unplaced", () => {
    assert.equal(displayPosition({ ...e2, ok: false }, "standard", 0), null)
  })

  it("maps a capo-relative fret onto the physical neck", () => {
    assert.deepEqual(physicalPosition({ string: 6, fret: 0 }, 2), { string: 6, fret: 2 })
    assert.deepEqual(physicalPosition({ string: 6, fret: 3 }, 2), { string: 6, fret: 5 })
  })

  it("flips display rows when mirrored", () => {
    assert.equal(displayRow(1, false), 0)
    assert.equal(displayRow(1, true), 5)
  })
})

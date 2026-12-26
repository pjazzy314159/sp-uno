import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { MOCK_SESSION } from "./mock-session.ts"
import {
  applySetupFailure,
  applySetupSuccess,
  beginSetupRequest,
  createSetupMachine,
  selectDesired,
} from "./setup-state.ts"

const dropDNotes = MOCK_SESSION.notes.map((note) =>
  note.ok ? { ...note, string: 6, fret: 2 } : note,
)
const capoNotes = MOCK_SESSION.notes.map((note) =>
  note.ok ? { ...note, string: 6, fret: 0 } : note,
)

describe("setup machine", () => {
  it("ends a rapid Drop D then capo change on the latest setup", () => {
    let state = createSetupMachine(
      { tuningId: "standard", capo: 0 },
      MOCK_SESSION.notes,
    )
    state = selectDesired(state, { tuningId: "dropd", capo: 0 })
    const first = beginSetupRequest(state)
    state = first.state
    assert.deepEqual(first.setup, { tuningId: "dropd", capo: 0 })

    state = selectDesired(state, {
      tuningId: state.desired.tuningId,
      capo: 2,
    })
    const second = beginSetupRequest(state)
    state = second.state
    assert.deepEqual(second.setup, { tuningId: "dropd", capo: 2 })
    assert.deepEqual(state.desired, { tuningId: "dropd", capo: 2 })
    assert.equal(state.notes, MOCK_SESSION.notes)

    state = applySetupSuccess(
      state,
      first.requestId,
      { tuningId: "dropd", capo: 0 },
      dropDNotes,
    )
    assert.equal(state.applied.tuningId, "standard")
    assert.equal(state.notes, MOCK_SESSION.notes)

    state = applySetupSuccess(
      state,
      second.requestId,
      { tuningId: "dropd", capo: 2 },
      capoNotes,
    )
    assert.deepEqual(state.applied, { tuningId: "dropd", capo: 2 })
    assert.deepEqual(state.desired, { tuningId: "dropd", capo: 2 })
    assert.equal(state.notes, capoNotes)
  })

  it("restores the last applied setup and notes after a failure", () => {
    let state = createSetupMachine(
      { tuningId: "standard", capo: 0 },
      MOCK_SESSION.notes,
    )
    state = selectDesired(state, { tuningId: "dadgad", capo: 3 })
    const request = beginSetupRequest(state)
    state = applySetupFailure(
      request.state,
      request.requestId,
      "Rust fingering failed. The last valid positions are still shown.",
    )
    assert.deepEqual(state.desired, { tuningId: "standard", capo: 0 })
    assert.deepEqual(state.applied, { tuningId: "standard", capo: 0 })
    assert.equal(state.notes, MOCK_SESSION.notes)
    assert.equal(state.pending, false)
    assert.match(state.error ?? "", /last valid positions/)
  })
})

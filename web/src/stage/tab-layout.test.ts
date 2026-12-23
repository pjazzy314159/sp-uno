import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { TAB_COLUMNS } from "./constants.ts"
import { tabPlayheadLeft, tabStaffGridTemplate } from "./tab-layout.ts"

describe("tab layout", () => {
  it("keeps eight staff columns even when a wrapped line is short", () => {
    assert.equal(
      tabStaffGridTemplate(),
      "1.75rem repeat(8, minmax(1.85rem, 1fr))",
    )
    assert.equal(TAB_COLUMNS, 8)
  })

  it("places the playhead on the eight-column staff measure", () => {
    assert.equal(
      tabPlayheadLeft(0),
      "calc(2.5rem + (0 + 0.5) * ((100% - 3.25rem) / 8))",
    )
    assert.equal(
      tabPlayheadLeft(2),
      "calc(2.5rem + (2 + 0.5) * ((100% - 3.25rem) / 8))",
    )
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  effectivePlaybackRate,
  effectivePracticeBpm,
  rateSupported,
  sourceBpmReliable,
  tempoMatchingAvailable,
} from "./tempo-model.ts"
import type { StageSession } from "./types.ts"

const engine = {
  source: "engine",
  bpm: 120,
  bpmConfidence: 1,
  bpmLocked: true,
} as StageSession

describe("tempo model", () => {
  it("maps practice BPM onto the documented playback rates", () => {
    assert.equal(effectivePlaybackRate(60, 120, 1, true), 0.5)
    assert.equal(effectivePlaybackRate(90, 120, 1, true), 0.75)
    assert.equal(effectivePlaybackRate(120, 120, 1, true), 1)
    assert.equal(effectivePlaybackRate(150, 120, 1, true), 1.25)
    assert.equal(effectivePlaybackRate(180, 120, 1, true), 1.5)
    assert.equal(effectivePlaybackRate(120, 120, 0.75, true), 0.75)
    assert.equal(effectivePlaybackRate(120, 120, 1.25, true), 1.25)
  })

  it("combines practice BPM and speed", () => {
    assert.equal(effectivePlaybackRate(60, 120, 1.25, true), 0.625)
    assert.equal(effectivePracticeBpm(120, 0.625), 75)
  })

  it("rejects rates outside 0.50 to 1.50", () => {
    assert.equal(rateSupported(0.5), true)
    assert.equal(rateSupported(1.5), true)
    assert.equal(rateSupported(0.49), false)
    assert.equal(rateSupported(1.51), false)
    assert.equal(rateSupported(effectivePlaybackRate(40, 120, 1, true)), false)
  })

  it("does not treat fallback 120 as a reliable source BPM", () => {
    assert.equal(
      sourceBpmReliable({ bpm: 120, bpmConfidence: 0, bpmLocked: false }),
      false,
    )
    assert.equal(
      sourceBpmReliable({ bpm: 120, bpmConfidence: 0.91, bpmLocked: false }),
      true,
    )
    assert.equal(tempoMatchingAvailable(engine, true), true)
    assert.equal(tempoMatchingAvailable(engine, false), false)
  })

  it("keeps speed-only rate when matching is unavailable", () => {
    assert.equal(effectivePlaybackRate(60, 120, 0.75, false), 0.75)
  })
})

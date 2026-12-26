import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { barLoopBounds } from "./audio-playback.ts"
import { mutedPracticeIndexes } from "./playback-clock.ts"
import { wrapTabStarts } from "./tab-model.ts"
import {
  applySafePlaybackRate,
  effectivePlaybackRate,
  effectivePracticeBpm,
  matchingPendingOrActive,
  metronomeBpm,
  rateSupported,
  sourceBpmReliable,
  tempoMatchingAvailable,
  timelineGridBpm,
} from "./tempo-model.ts"
import { MOCK_SESSION } from "./mock-session.ts"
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

  it("keeps the timeline grid stable when source BPM is unreliable", () => {
    const unknown = {
      ...MOCK_SESSION,
      source: "engine",
      bpm: 120,
      bpmConfidence: 0,
      bpmLocked: false,
    } as StageSession
    const grid = timelineGridBpm(unknown)
    assert.equal(grid, 120)
    assert.equal(timelineGridBpm(unknown), grid)
    assert.equal(metronomeBpm(unknown, 90), 90)
    assert.equal(metronomeBpm(unknown, 150), 150)
    const wrapA = wrapTabStarts(unknown.notes, {
      bpm: timelineGridBpm(unknown),
      beatsPerBar: 4,
      beatUnit: 4,
    })
    const wrapB = wrapTabStarts(unknown.notes, {
      bpm: timelineGridBpm(unknown),
      beatsPerBar: 4,
      beatUnit: 4,
    })
    assert.deepEqual(wrapA, wrapB)
    assert.deepEqual(
      [...mutedPracticeIndexes(unknown.notes, timelineGridBpm(unknown), 4, 4)],
      [...mutedPracticeIndexes(unknown.notes, 120, 4, 4)],
    )
    assert.deepEqual(
      barLoopBounds(0.4, 8, timelineGridBpm(unknown), 4, 4),
      barLoopBounds(0.4, 8, 120, 4, 4),
    )
    assert.notDeepEqual(
      barLoopBounds(0.4, 8, 90, 4, 4),
      barLoopBounds(0.4, 8, 120, 4, 4),
    )
  })

  it("rejects out-of-range rates while pitch capability is still unknown", () => {
    assert.equal(matchingPendingOrActive(engine, "unknown"), true)
    assert.equal(applySafePlaybackRate(180, 120, 1.25, true), null)
    assert.equal(applySafePlaybackRate(40, 120, 1, true), null)
    assert.equal(applySafePlaybackRate(60, 120, 1, true), 0.5)
    assert.equal(applySafePlaybackRate(180, 120, 1, true), 1.5)
    assert.equal(applySafePlaybackRate(120, 120, 1, true), 1)
  })
})

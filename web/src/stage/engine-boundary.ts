import { MOCK_SESSION } from "./mock-session.ts"
import { parseMeter } from "./playback-clock.ts"
import type { EngineStagePayload, StageNote, StageSession, TuningId } from "./types.ts"

function isTuningId(value: unknown): value is TuningId {
  return value === "standard" || value === "dropd" || value === "dadgad"
}

function isStageNote(value: unknown): value is StageNote {
  if (!value || typeof value !== "object") {
    return false
  }
  const note = value as Record<string, unknown>
  return (
    typeof note.name === "string" &&
    typeof note.midi === "number" &&
    typeof note.string === "number" &&
    typeof note.fret === "number" &&
    typeof note.ok === "boolean" &&
    typeof note.hz === "string" &&
    typeof note.when === "string" &&
    typeof note.conf === "string" &&
    typeof note.t_on_s === "number" &&
    typeof note.dur_s === "number" &&
    Array.isArray(note.alts)
  )
}

/** Runtime source for this epic. The Rust engine is not connected. */
export function loadMockSession(): StageSession {
  return MOCK_SESSION
}

/**
 * Typed boundary for a later engine payload.
 * This function only validates shape. It does not fetch or run the Rust engine.
 */
export function parseEnginePayload(payload: unknown): StageSession {
  if (!payload || typeof payload !== "object") {
    throw new Error("Engine payload must be an object")
  }
  const data = payload as Record<string, unknown>
  if (!Array.isArray(data.notes) || !data.notes.every(isStageNote)) {
    throw new Error("Engine payload notes do not match the stage note contract")
  }
  if (typeof data.bpm !== "number" || typeof data.meter !== "string") {
    throw new Error("Engine payload needs bpm and meter")
  }
  const meter = parseMeter(data.meter)
  const tuningId = isTuningId(data.tuningId) ? data.tuningId : "standard"
  const capo = typeof data.capo === "number" ? data.capo : 0
  return {
    source: "engine",
    title: typeof data.title === "string" ? data.title : "Stage session",
    bpm: data.bpm,
    meter: data.meter,
    beatsPerBar: meter.beatsPerBar,
    beatUnit: meter.beatUnit,
    scaleHint: typeof data.scaleLine === "string" ? data.scaleLine : "",
    tuningId,
    capo,
    audioUrl: typeof data.audioUrl === "string" ? data.audioUrl : null,
    asciiTab: typeof data.asciiTab === "string" ? data.asciiTab : "",
    notes: data.notes,
  }
}

export function isEnginePayload(payload: unknown): payload is EngineStagePayload {
  try {
    parseEnginePayload(payload)
    return true
  } catch {
    return false
  }
}

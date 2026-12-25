import { MOCK_SESSION } from "./mock-session.ts"
import { parseMeter, sessionDuration } from "./playback-clock.ts"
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

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

/** Runtime source for UI development. */
export function loadMockSession(): StageSession {
  return MOCK_SESSION
}

/**
 * Validate a versioned engine session or the earlier note payload shape.
 * This function does not fetch. Callers must not fall back to mock data.
 */
export function parseEnginePayload(payload: unknown): StageSession {
  if (!payload || typeof payload !== "object") {
    throw new Error("Engine payload must be an object")
  }
  const data = payload as Record<string, unknown>
  if (data.schemaVersion !== undefined && data.schemaVersion !== 1) {
    throw new Error("Engine payload schemaVersion must be 1")
  }
  if (data.source !== undefined && data.source !== "engine") {
    throw new Error("Engine payload source must be engine")
  }
  if (!Array.isArray(data.notes) || !data.notes.every(isStageNote)) {
    throw new Error("Engine payload notes do not match the stage note contract")
  }
  if (typeof data.bpm !== "number" || typeof data.meter !== "string") {
    throw new Error("Engine payload needs bpm and meter")
  }
  if (data.notes.some((note) => !note.ok && (note.string !== 0 || note.fret !== 0))) {
    throw new Error("Weak notes must not invent a string or fret")
  }
  const meter = parseMeter(data.meter)
  const tuningId = isTuningId(data.tuningId) ? data.tuningId : "standard"
  const capo = typeof data.capo === "number" ? data.capo : 0
  const notes = data.notes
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
    notes,
    durationS: finiteNumber(data.durationS, sessionDuration(notes)),
    schemaVersion: data.schemaVersion === 1 ? 1 : 0,
    sampleRate: finiteNumber(data.sampleRate, 48_000),
    hop: finiteNumber(data.hop, 480),
    bpmConfidence: finiteNumber(data.bpmConfidence, 0),
    bpmLocked: data.bpmLocked === true,
    tempoLine: typeof data.tempoLine === "string" ? data.tempoLine : "",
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

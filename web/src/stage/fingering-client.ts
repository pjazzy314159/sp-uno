import { isStageNote, isTuningId } from "./engine-boundary.ts"
import type { StageNote, TuningId } from "./types.ts"

export type FingeringResponse = {
  schemaVersion: number
  tuningId: TuningId
  capo: number
  notes: StageNote[]
}

export function parseFingeringResponse(
  payload: unknown,
  tuningId: TuningId,
  capo: number,
): FingeringResponse {
  if (!payload || typeof payload !== "object") {
    throw new Error("Rust fingering returned an invalid response.")
  }
  const body = payload as Record<string, unknown>
  if (body.schemaVersion !== 1) {
    throw new Error("Rust fingering schemaVersion must be 1.")
  }
  if (!isTuningId(body.tuningId) || body.tuningId !== tuningId) {
    throw new Error("Rust fingering returned an unexpected setup.")
  }
  if (body.capo !== capo) {
    throw new Error("Rust fingering returned an unexpected setup.")
  }
  if (!Array.isArray(body.notes) || !body.notes.every(isStageNote)) {
    throw new Error("Rust fingering notes do not match the stage note contract.")
  }
  if (body.notes.some((note) => !note.ok && (note.string !== 0 || note.fret !== 0))) {
    throw new Error("Weak notes must not invent a string or fret.")
  }
  return {
    schemaVersion: 1,
    tuningId,
    capo,
    notes: body.notes,
  }
}

export async function requestFingering(
  tuningId: TuningId,
  capo: number,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<FingeringResponse> {
  const response = await fetchImpl("/api/fingering", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tuningId, capo }),
    signal,
  })
  if (!response.ok) {
    throw new Error("Rust fingering failed. The last valid positions are still shown.")
  }
  const payload: unknown = await response.json()
  return parseFingeringResponse(payload, tuningId, capo)
}

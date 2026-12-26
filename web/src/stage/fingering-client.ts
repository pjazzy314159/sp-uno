import type { StageNote, TuningId } from "./types.ts"

export type FingeringResponse = {
  schemaVersion: number
  tuningId: TuningId
  capo: number
  notes: StageNote[]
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
  if (!payload || typeof payload !== "object") {
    throw new Error("Rust fingering returned an invalid response.")
  }
  const body = payload as Record<string, unknown>
  if (
    body.tuningId !== tuningId ||
    body.capo !== capo ||
    !Array.isArray(body.notes)
  ) {
    throw new Error("Rust fingering returned an unexpected setup.")
  }
  return {
    schemaVersion: typeof body.schemaVersion === "number" ? body.schemaVersion : 1,
    tuningId,
    capo,
    notes: body.notes as StageNote[],
  }
}

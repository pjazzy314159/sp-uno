import { loadMockSession, parseEnginePayload } from "./engine-boundary.ts"
import type { StageSession } from "./types.ts"

export type SessionLoad =
  | { status: "loading" }
  | { status: "ready"; session: StageSession }
  | { status: "error"; message: string }

export function wantsMockSession(search: string): boolean {
  return new URLSearchParams(search).get("mock") === "1"
}

export async function loadStageSession(
  search: string,
  fetchImpl: typeof fetch = fetch,
): Promise<StageSession> {
  if (wantsMockSession(search)) {
    return loadMockSession()
  }
  let response: Response
  try {
    response = await fetchImpl("/api/session")
  } catch {
    throw new Error("No engine session is loaded. Run sp-uno stage-web, or open ?mock=1.")
  }
  if (!response.ok) {
    throw new Error("No engine session is loaded. Run sp-uno stage-web, or open ?mock=1.")
  }
  const payload: unknown = await response.json()
  return parseEnginePayload(payload)
}

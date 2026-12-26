import type { PlaybackSpeed, StageSession } from "./types.ts"

export const RATE_MIN = 0.5
export const RATE_MAX = 1.5
export const SOURCE_BPM_CONFIDENCE = 0.9

export function sourceBpmReliable(session: {
  bpm: number
  bpmConfidence: number
  bpmLocked: boolean
}): boolean {
  return (
    Number.isFinite(session.bpm) &&
    session.bpm > 0 &&
    (session.bpmLocked || session.bpmConfidence >= SOURCE_BPM_CONFIDENCE)
  )
}

export function sourceTimelineBpm(session: StageSession): number {
  if (session.source === "engine" && sourceBpmReliable(session)) {
    return session.bpm
  }
  return session.bpm
}

export function tempoMatchingAvailable(
  session: StageSession,
  preservesPitch: boolean,
): boolean {
  return session.source === "engine" && sourceBpmReliable(session) && preservesPitch
}

export function effectivePlaybackRate(
  practiceBpm: number,
  sourceBpm: number,
  speed: PlaybackSpeed,
  matching: boolean,
): number {
  if (!matching) {
    return speed
  }
  return (practiceBpm / sourceBpm) * speed
}

export function rateSupported(rate: number): boolean {
  return Number.isFinite(rate) && rate >= RATE_MIN && rate <= RATE_MAX
}

export function effectivePracticeBpm(
  sourceBpm: number,
  rate: number,
): number {
  return sourceBpm * rate
}

export function matchingUnavailableReason(session: StageSession): string | null {
  if (session.source !== "engine") {
    return "Mock clock. Engine WAV playback is not connected."
  }
  if (!sourceBpmReliable(session)) {
    return "Source BPM is unknown. Tempo matching needs a known source BPM. Relaunch stage-web with --bpm N."
  }
  return null
}

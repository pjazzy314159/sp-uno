import { barIndexAt, barSeconds } from "./playback-clock.ts"
import type { PlaybackSpeed } from "./types.ts"

export const MIN_LOOP_SPAN_S = 0.05

export function clampTime(timeS: number, durationS: number): number {
  if (!Number.isFinite(timeS) || durationS <= 0) {
    return 0
  }
  return Math.min(durationS, Math.max(0, timeS))
}

export function loopBounds(
  durationS: number,
  loopStart: number,
  loopEnd: number,
): { startS: number; endS: number } | null {
  if (durationS <= 0) {
    return null
  }
  const startS = clampTime(loopStart * durationS, durationS)
  const endS = clampTime(loopEnd * durationS, durationS)
  if (endS - startS < MIN_LOOP_SPAN_S) {
    return null
  }
  return { startS, endS }
}

export function barLoopBounds(
  timeS: number,
  durationS: number,
  bpm: number,
  beatsPerBar: number,
  beatUnit: number,
): { startS: number; endS: number } | null {
  if (durationS <= 0) {
    return null
  }
  const lengthS = barSeconds(bpm, beatsPerBar, beatUnit)
  const startS = barIndexAt(timeS, bpm, beatsPerBar, beatUnit) * lengthS
  const endS = Math.min(durationS, startS + lengthS)
  if (endS - startS < MIN_LOOP_SPAN_S) {
    return null
  }
  return { startS, endS }
}

export function advanceLockedLoop(
  timeS: number,
  deltaS: number,
  durationS: number,
  bounds: { startS: number; endS: number } | null,
): number {
  return wrapAudioLoop(timeS + deltaS, durationS, bounds)
}

export function wrapAudioLoop(
  timeS: number,
  durationS: number,
  bounds: { startS: number; endS: number } | null,
): number {
  const clamped = clampTime(timeS, durationS)
  if (bounds && clamped >= bounds.endS) {
    return bounds.startS
  }
  return clamped
}

export function applyPlaybackRate(
  audio: { playbackRate: number; preservesPitch?: boolean },
  speed: PlaybackSpeed,
): { preservesPitch: boolean } {
  audio.playbackRate = speed
  if ("preservesPitch" in audio) {
    audio.preservesPitch = true
    return { preservesPitch: audio.preservesPitch === true }
  }
  return { preservesPitch: false }
}

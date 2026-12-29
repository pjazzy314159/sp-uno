import { clampTime } from "./audio-playback.ts"
import { noteIndexAt } from "./playback-clock.ts"
import type { StageNote } from "./types.ts"

export function clampSeekRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) {
    return 0
  }
  return Math.min(1, Math.max(0, ratio))
}

export function seekTimeFromRatio(ratio: number, durationS: number): number {
  return clampTime(clampSeekRatio(ratio) * durationS, durationS)
}

export function noteStepIndex(
  notes: StageNote[],
  timeS: number,
  direction: -1 | 1,
): number {
  if (notes.length === 0) {
    return -1
  }
  const current = noteIndexAt(notes, timeS)
  if (current < 0) {
    return 0
  }
  return Math.max(0, Math.min(notes.length - 1, current + direction))
}

export function noteSeekTime(
  notes: StageNote[],
  timeS: number,
  direction: -1 | 1,
): number | null {
  const index = noteStepIndex(notes, timeS, direction)
  if (index < 0) {
    return null
  }
  return notes[index]?.t_on_s ?? null
}

export function isTypingKeyboardTarget(
  target: { tagName?: string } | EventTarget | null,
): boolean {
  if (!target || typeof target !== "object" || !("tagName" in target)) {
    return false
  }
  const tag = String(target.tagName ?? "").toUpperCase()
  return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA"
}

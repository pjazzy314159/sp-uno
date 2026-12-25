import { BPM_MAX, BPM_MIN } from "./constants.ts"
import type { PlaybackSpeed, StageNote } from "./types.ts"

export function clampBpm(bpm: number): number {
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(bpm)))
}

export function beatSeconds(bpm: number, beatUnit: number): number {
  const unit = beatUnit === 8 ? 0.5 : 1
  return (60 / clampBpm(bpm)) * unit
}

export function barSeconds(bpm: number, beatsPerBar: number, beatUnit: number): number {
  return beatSeconds(bpm, beatUnit) * Math.max(1, beatsPerBar)
}

export function sessionDuration(notes: StageNote[]): number {
  if (notes.length === 0) {
    return 0
  }
  const last = notes[notes.length - 1]
  return Math.max(last.t_on_s + Math.max(last.dur_s, 0.05), last.t_on_s + 0.45)
}

export function noteIndexAt(notes: StageNote[], timeS: number): number {
  if (notes.length === 0) {
    return -1
  }
  let index = -1
  for (let i = 0; i < notes.length; i += 1) {
    if (notes[i].t_on_s <= timeS) {
      index = i
    } else {
      break
    }
  }
  return index
}

export function barIndexAt(
  timeS: number,
  bpm: number,
  beatsPerBar: number,
  beatUnit: number,
): number {
  return Math.floor(Math.max(0, timeS) / barSeconds(bpm, beatsPerBar, beatUnit))
}

export function wrapLoopTime(
  timeS: number,
  durationS: number,
  loopStartS: number,
  loopEndS: number,
): number {
  if (durationS <= 0) {
    return 0
  }
  if (loopEndS > loopStartS && timeS >= loopEndS) {
    return loopStartS
  }
  if (timeS >= durationS) {
    return durationS
  }
  return Math.max(0, timeS)
}

export function advanceClock(
  timeS: number,
  deltaS: number,
  speed: PlaybackSpeed,
  durationS: number,
  loop: { enabled: boolean; startS: number; endS: number } | null,
): { timeS: number; ended: boolean } {
  const next = timeS + deltaS * speed
  if (loop?.enabled) {
    return {
      timeS: wrapLoopTime(next, durationS, loop.startS, loop.endS),
      ended: false,
    }
  }
  if (next >= durationS) {
    return { timeS: durationS, ended: true }
  }
  return { timeS: Math.max(0, next), ended: false }
}

export function mutedPracticeIndexes(
  notes: StageNote[],
  bpm: number,
  beatsPerBar: number,
  beatUnit: number,
): Set<number> {
  const muted = new Set<number>()
  notes.forEach((note, index) => {
    if (barIndexAt(note.t_on_s, bpm, beatsPerBar, beatUnit) % 2 === 1) {
      muted.add(index)
    }
  })
  return muted
}

export function parseMeter(meter: string): { beatsPerBar: number; beatUnit: number } {
  const [beats, unit] = meter.split("/")
  return {
    beatsPerBar: Number.parseInt(beats ?? "4", 10) || 4,
    beatUnit: Number.parseInt(unit ?? "4", 10) || 4,
  }
}

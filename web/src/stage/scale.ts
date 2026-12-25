import { HAND_BOX_FRETS, PITCH_CLASS_NAMES, SCALE_PLAYBACK_C3_MIDI } from "./constants.ts"
import type { DisplayPosition, ScaleMatch, StageNote } from "./types.ts"

const TEMPLATES: Array<[string, number[]]> = [
  ["major", [0, 2, 4, 5, 7, 9, 11]],
  ["natural minor", [0, 2, 3, 5, 7, 8, 10]],
  ["major pentatonic", [0, 2, 4, 7, 9]],
  ["minor pentatonic", [0, 3, 5, 7, 10]],
  ["blues", [0, 3, 5, 6, 7, 10]],
  ["dorian", [0, 2, 3, 5, 7, 9, 10]],
  ["mixolydian", [0, 2, 4, 5, 7, 9, 10]],
]

const DEGREES: Record<number, string> = {
  0: "1",
  1: "b2",
  2: "2",
  3: "b3",
  4: "3",
  5: "4",
  6: "b5",
  7: "5",
  8: "b6",
  9: "6",
  10: "b7",
  11: "7",
}

export function scaleDegree(step: number): string {
  return DEGREES[step] ?? ""
}

export function scaleAt(notes: StageNote[], timeS: number): ScaleMatch {
  const classes: number[] = []
  const counts = Array.from({ length: 12 }, () => 0)
  let lowest = 127
  for (const note of notes) {
    if (!note.ok || note.t_on_s > timeS) {
      continue
    }
    const pc = ((note.midi % 12) + 12) % 12
    if (!classes.includes(pc)) {
      classes.push(pc)
    }
    counts[pc] += 1
    if (note.midi < lowest) {
      lowest = note.midi
    }
  }
  if (classes.length < 3) {
    return {
      name: "incomplete",
      root: 0,
      steps: [],
      leftover: [],
      label: "",
      heardCount: classes.length,
    }
  }

  let tonic = 0
  let bestCount = 0
  counts.forEach((count, pc) => {
    if (count > bestCount) {
      bestCount = count
      tonic = pc
    }
  })
  if (bestCount <= 1) {
    tonic = lowest % 12
  }

  let best: ScaleMatch & { left: number; cover: number; tonic: boolean } = {
    name: "unknown",
    root: 0,
    steps: [],
    leftover: [],
    label: "",
    heardCount: classes.length,
    left: 99,
    cover: -1,
    tonic: false,
  }

  for (let root = 0; root < 12; root += 1) {
    for (const [label, steps] of TEMPLATES) {
      let hit = 0
      let left = 0
      const leftover: string[] = []
      for (const pc of classes) {
        const rel = (pc + 12 - root) % 12
        if (steps.includes(rel)) {
          hit += 1
        } else {
          left += 1
          leftover.push(PITCH_CLASS_NAMES[pc])
        }
      }
      const cover = hit / steps.length
      const tonicHit = root === tonic
      const better =
        left < best.left ||
        (left === best.left && cover > best.cover + 0.0001) ||
        (left === best.left &&
          Math.abs(cover - best.cover) <= 0.0001 &&
          tonicHit &&
          !best.tonic)
      if (better) {
        best = {
          name: `${PITCH_CLASS_NAMES[root]} ${label}`,
          root,
          steps,
          leftover,
          label,
          heardCount: classes.length,
          left,
          cover,
          tonic: tonicHit,
        }
      }
    }
  }

  return {
    name: best.name,
    root: best.root,
    steps: best.steps,
    leftover: best.leftover,
    label: best.label,
    heardCount: classes.length,
  }
}

export function handBox(position: DisplayPosition | null, previousLo: number): {
  lo: number
  hi: number
} {
  const lo =
    position && position.fret > 0 ? Math.max(0, position.fret - HAND_BOX_FRETS) : previousLo
  return { lo, hi: lo + HAND_BOX_FRETS }
}

export function nextBoxLo(
  notes: StageNote[],
  fromIndex: number,
  boxLo: number,
  positionOf: (note: StageNote) => DisplayPosition | null,
): number | null {
  const end = Math.min(notes.length, fromIndex + 6)
  for (let index = fromIndex + 1; index < end; index += 1) {
    const position = positionOf(notes[index])
    if (!position || position.fret === 0) {
      continue
    }
    if (position.fret < boxLo || position.fret > boxLo + HAND_BOX_FRETS) {
      return Math.max(0, position.fret - HAND_BOX_FRETS)
    }
  }
  return null
}

export function scalePitchClasses(scale: ScaleMatch): number[] {
  return scale.steps.map((step) => (scale.root + step) % 12)
}

export function scalePlaybackMidis(root: number, steps: readonly number[]): number[] {
  const rootMidi = SCALE_PLAYBACK_C3_MIDI + root
  return steps.map((step) => rootMidi + step)
}

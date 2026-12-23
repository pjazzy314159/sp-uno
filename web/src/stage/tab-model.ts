import { TAB_BAR_WRAP_MIN, TAB_COLUMNS } from "./constants.ts"
import { displayPosition, displayRow, stringLabels } from "./guitar.ts"
import { barIndexAt } from "./playback-clock.ts"
import type { StageNote, TabCell, TabLine, TuningId } from "./types.ts"

export function wrapTabLines(noteCount: number, columns = TAB_COLUMNS): number[] {
  if (noteCount <= 0) {
    return []
  }
  const starts: number[] = []
  for (let start = 0; start < noteCount; start += columns) {
    starts.push(start)
  }
  return starts
}

export function wrapTabStarts(
  notes: StageNote[],
  options: {
    columns?: number
    bpm: number
    beatsPerBar: number
    beatUnit: number
    barWrapMin?: number
  },
): number[] {
  const columns = options.columns ?? TAB_COLUMNS
  const barWrapMin = options.barWrapMin ?? TAB_BAR_WRAP_MIN
  if (notes.length === 0) {
    return []
  }
  const starts = [0]
  let used = 0
  let lineStartBar = barIndexAt(
    notes[0].t_on_s,
    options.bpm,
    options.beatsPerBar,
    options.beatUnit,
  )
  for (let index = 0; index < notes.length; index += 1) {
    const bar = barIndexAt(
      notes[index].t_on_s,
      options.bpm,
      options.beatsPerBar,
      options.beatUnit,
    )
    const newBar =
      index > 0 &&
      bar !==
        barIndexAt(
          notes[index - 1].t_on_s,
          options.bpm,
          options.beatsPerBar,
          options.beatUnit,
        )
    const overflow = used >= columns
    const barWrap = newBar && bar > lineStartBar && used >= barWrapMin
    if (index > 0 && (overflow || barWrap)) {
      starts.push(index)
      used = 0
      lineStartBar = bar
    }
    used += 1
  }
  return starts
}

function cell(
  text: string,
  noteIndex: number,
  weak: boolean,
  current: boolean,
  muted: boolean,
): TabCell {
  return { text, noteIndex, weak, current, muted }
}

export function buildTabLines(options: {
  notes: StageNote[]
  currentIndex: number
  mirror: boolean
  tuningId: TuningId
  capo: number
  practice: boolean
  mutedIndexes: ReadonlySet<number>
  bpm: number
  beatsPerBar: number
  beatUnit: number
}): TabLine[] {
  const {
    notes,
    currentIndex,
    mirror,
    tuningId,
    capo,
    practice,
    mutedIndexes,
    bpm,
    beatsPerBar,
    beatUnit,
  } = options
  const labels = stringLabels(mirror)
  return wrapTabStarts(notes, { bpm, beatsPerBar, beatUnit }).map((startIndex, lineIndex, starts) => {
    const endIndex = starts[lineIndex + 1] ?? notes.length
    const slice = notes.slice(startIndex, endIndex)
    const names = slice.map((note, offset) => {
      const noteIndex = startIndex + offset
      const muted = practice && mutedIndexes.has(noteIndex)
      const text = muted ? "·" : note.ok ? note.name : "?"
      return cell(text, noteIndex, !note.ok, noteIndex === currentIndex, muted)
    })
    const rows = labels.map((label, row) => {
      const cells = slice.map((note, offset) => {
        const noteIndex = startIndex + offset
        const muted = practice && mutedIndexes.has(noteIndex)
        if (muted) {
          return cell("·", noteIndex, !note.ok, noteIndex === currentIndex, true)
        }
        if (!note.ok) {
          return cell(row === 0 ? "?" : "-", noteIndex, true, noteIndex === currentIndex, false)
        }
        const position = displayPosition(note, tuningId, capo)
        const text =
          position && displayRow(position.string, mirror) === row
            ? String(position.fret)
            : "-"
        return cell(text, noteIndex, false, noteIndex === currentIndex, false)
      })
      return { label, cells }
    })
    const barBefore = slice.map((note, offset) => {
      const noteIndex = startIndex + offset
      if (noteIndex === 0) {
        return false
      }
      const previous = notes[noteIndex - 1]
      return (
        barIndexAt(note.t_on_s, bpm, beatsPerBar, beatUnit) !==
        barIndexAt(previous.t_on_s, bpm, beatsPerBar, beatUnit)
      )
    })
    return { startIndex, names, rows, barBefore }
  })
}

export function asciiTabFromNotes(
  notes: StageNote[],
  tuningId: TuningId,
  capo: number,
): string {
  if (notes.length === 0) {
    return ""
  }
  const labels = ["e", "B", "G", "D", "A", "E"]
  return labels
    .map((label, row) => {
      const cells = notes.map((note) => {
        if (!note.ok) {
          return row === 0 ? "?" : "-"
        }
        const position = displayPosition(note, tuningId, capo)
        return position && position.string === row + 1 ? String(position.fret) : "-"
      })
      return `${label}|${cells.join("-")}|`
    })
    .join("\n")
}

import { TAB_COLUMNS } from "./constants.ts"
import { displayPosition, displayRow, stringLabels } from "./guitar.ts"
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
}): TabLine[] {
  const { notes, currentIndex, mirror, tuningId, capo, practice, mutedIndexes } =
    options
  const labels = stringLabels(mirror)
  return wrapTabLines(notes.length).map((startIndex) => {
    const slice = notes.slice(startIndex, startIndex + TAB_COLUMNS)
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
    return { startIndex, names, rows }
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

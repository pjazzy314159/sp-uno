import { guitarPositions } from "./guitar.ts"
import type { StageNote, TuningId } from "./types.ts"

/** Mock-only fixture adapter. This is not the Rust Viterbi solver. */
export function applyMockFingering(
  notes: StageNote[],
  tuningId: TuningId,
  capo: number,
): StageNote[] {
  return notes.map((note) => {
    if (!note.ok) {
      return { ...note, string: 0, fret: 0, alts: [] }
    }
    const alts = guitarPositions(note.midi, tuningId, capo)
    const chosen = alts[0]
    if (!chosen) {
      return { ...note, ok: false, name: "?", string: 0, fret: 0, alts: [] }
    }
    return {
      ...note,
      string: chosen.string,
      fret: chosen.fret,
      alts: alts.map((pos) => [pos.string, pos.fret]),
    }
  })
}

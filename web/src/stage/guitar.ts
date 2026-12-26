import { CAPO_MAX, CAPO_MIN, MAX_FRET, PITCH_CLASS_NAMES, STRING_COUNT } from "./constants.ts"
import type { DisplayPosition, StageNote, TuningId } from "./types.ts"

/** Open-string MIDI, low E to high E, matching the HTML stage tunings. */
export const TUNINGS: Record<TuningId, readonly number[]> = {
  standard: [40, 45, 50, 55, 59, 64],
  dropd: [38, 45, 50, 55, 59, 64],
  dadgad: [38, 45, 50, 55, 57, 62],
}

export const TUNING_LABELS: Record<TuningId, string> = {
  standard: "Standard EADGBE",
  dropd: "Drop D",
  dadgad: "DADGAD",
}

export function clampCapo(capo: number): number {
  return Math.min(CAPO_MAX, Math.max(CAPO_MIN, Math.round(capo)))
}

export function openMidi(tuningId: TuningId, capo: number): number[] {
  const shift = clampCapo(capo)
  return TUNINGS[tuningId].map((midi) => midi + shift)
}

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

export function midiName(midi: number): string {
  const name = PITCH_CLASS_NAMES[((midi % 12) + 12) % 12]
  const octave = Math.floor(midi / 12) - 1
  return `${name}${octave}`
}

export function guitarPositions(
  midi: number,
  tuningId: TuningId = "standard",
  capo = 0,
): DisplayPosition[] {
  const opens = openMidi(tuningId, capo)
  const positions: DisplayPosition[] = []
  for (let index = 0; index < STRING_COUNT; index += 1) {
    const open = opens[index]
    if (midi >= open) {
      const fret = midi - open
      if (fret <= MAX_FRET - clampCapo(capo)) {
        positions.push({ string: STRING_COUNT - index, fret })
      }
    }
  }
  return positions
}

export function tabPosition(note: StageNote): DisplayPosition | null {
  if (!note.ok || note.string < 1 || note.string > STRING_COUNT) {
    return null
  }
  return { string: note.string, fret: note.fret }
}

export function physicalPosition(
  position: DisplayPosition | null,
  capo: number,
): DisplayPosition | null {
  if (!position) {
    return null
  }
  return { string: position.string, fret: clampCapo(capo) + position.fret }
}

export function displayPosition(
  note: StageNote,
  tuningId: TuningId,
  capo: number,
): DisplayPosition | null {
  if (!note.ok) {
    return null
  }
  const opens = openMidi(tuningId, capo)
  if (note.string >= 1 && note.string <= STRING_COUNT) {
    const open = opens[STRING_COUNT - note.string]
    if (note.midi - open === note.fret && note.fret >= 0 && note.fret <= MAX_FRET) {
      return { string: note.string, fret: note.fret }
    }
  }
  let best: DisplayPosition | null = null
  for (let index = 0; index < STRING_COUNT; index += 1) {
    const fret = note.midi - opens[index]
    if (fret < 0 || fret > MAX_FRET) {
      continue
    }
    const candidate = { string: STRING_COUNT - index, fret }
    if (
      !best ||
      Math.abs(candidate.fret - note.fret) < Math.abs(best.fret - note.fret)
    ) {
      best = candidate
    }
  }
  return best
}

export function displayRow(stringNumber: number, mirror: boolean): number {
  const row = stringNumber - 1
  return mirror ? STRING_COUNT - 1 - row : row
}

export function stringLabels(mirror: boolean): string[] {
  const labels = ["e", "B", "G", "D", "A", "E"]
  return mirror ? [...labels].reverse() : labels
}

export function formatHz(midi: number): string {
  return midiToHz(midi).toFixed(2)
}

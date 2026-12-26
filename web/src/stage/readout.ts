import type { DisplayPosition, StageNote } from "./types.ts"

export type ReadoutKind = "idle" | "weak" | "named"

export function readoutKind(note: StageNote | null): ReadoutKind {
  if (!note) {
    return "idle"
  }
  if (!note.ok) {
    return "weak"
  }
  return "named"
}

export function readoutName(note: StageNote | null): string {
  const kind = readoutKind(note)
  if (kind === "idle") {
    return "—"
  }
  if (kind === "weak" || !note) {
    return "?"
  }
  return note.name
}

export function readoutPlace(
  note: StageNote | null,
  position: DisplayPosition | null,
): string {
  const kind = readoutKind(note)
  if (kind === "idle") {
    return "Waiting for the first note."
  }
  if (kind === "weak" || !position) {
    return "? · string choice is inferred"
  }
  return `s${position.string} f${position.fret} · string choice is inferred`
}

import { FRETBOARD_MIN_WIDTH_PX, MAX_FRET } from "./constants.ts"
import { displayRow } from "./guitar.ts"

export const FRETBOARD_WIDTH = 1240
export const FRETBOARD_HEIGHT = 212
export const FRETBOARD_NUT = 86
export const FRETBOARD_END = 1196
export const FRETBOARD_INLAYS = [3, 5, 7, 9, 12, 15, 17, 19]
export const FRETBOARD_LABELS = [0, 1, 3, 5, 7, 9, 12, 15, 17, 19]
export { FRETBOARD_MIN_WIDTH_PX }

export function fretWireX(fret: number): number {
  const scale = FRETBOARD_END - FRETBOARD_NUT
  const span = 1 - 2 ** (-MAX_FRET / 12)
  return FRETBOARD_NUT + (scale * (1 - 2 ** (-fret / 12))) / span
}

export function stringY(displayString: number, mirror: boolean): number {
  const row = displayRow(displayString, mirror)
  return 46 + row * 26
}

export function dotXY(
  displayString: number,
  fret: number,
  mirror: boolean,
): { x: number; y: number } {
  const y = stringY(displayString, mirror)
  if (fret === 0) {
    return { x: 58, y }
  }
  return { x: (fretWireX(fret - 1) + fretWireX(fret)) / 2, y }
}

export function boxRect(lo: number, hi: number) {
  const left = lo === 0 ? 40 : fretWireX(lo - 1) - 4
  const right = fretWireX(Math.min(MAX_FRET, hi)) + 4
  return { left, width: right - left }
}

export function fretLabelX(fret: number): number {
  if (fret === 0) {
    return 58
  }
  return (fretWireX(fret - 1) + fretWireX(fret)) / 2
}

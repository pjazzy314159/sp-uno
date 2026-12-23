import { MAX_FRET } from "../constants.ts"
import { displayRow, midiToHz, openMidi, stringLabels } from "../guitar.ts"
import { scalePitchClasses } from "../scale.ts"
import type { DisplayPosition, ScaleMatch, TuningId } from "../types.ts"

type GuitarFretboardProps = {
  mirror: boolean
  tuningId: TuningId
  capo: number
  current: DisplayPosition | null
  alts: DisplayPosition[]
  scale: ScaleMatch
  boxLo: number
  boxHi: number
  nextLo: number | null
}

const WIDTH = 1240
const HEIGHT = 196
const NUT = 86
const END = 1196
const INLAYS = [3, 5, 7, 9, 12, 15, 17, 19]

function fretWireX(fret: number): number {
  const scale = END - NUT
  const span = 1 - 2 ** (-MAX_FRET / 12)
  return NUT + (scale * (1 - 2 ** (-fret / 12))) / span
}

function stringY(displayString: number, mirror: boolean): number {
  const row = displayRow(displayString, mirror)
  return 42 + row * 24
}

function dotXY(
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

function boxRect(lo: number, hi: number) {
  const left = lo === 0 ? 40 : fretWireX(lo - 1) - 4
  const right = fretWireX(Math.min(MAX_FRET, hi)) + 4
  return { left, width: right - left }
}

export function GuitarFretboard({
  mirror,
  tuningId,
  capo,
  current,
  alts,
  scale,
  boxLo,
  boxHi,
  nextLo,
}: GuitarFretboardProps) {
  const labels = stringLabels(mirror)
  const opens = openMidi(tuningId, capo).slice().reverse()
  const scalePcs = new Set(scalePitchClasses(scale))
  const frame = boxRect(boxLo, boxHi)
  const nextFrame = nextLo === null ? null : boxRect(nextLo, nextLo + 4)

  return (
    <section className="mt-4 overflow-x-auto rounded-lg border border-border p-3" aria-label="Fretboard">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto min-h-32 w-full"
        role="img"
        aria-label="Graphic guitar fretboard, high E at the top unless mirrored"
      >
        <rect x="0" y="0" width={WIDTH} height={HEIGHT} className="fill-card" />
        <rect x={NUT} y="28" width={END - NUT} height="144" className="fill-background" />
        <rect x="80" y="28" width="6" height="144" className="fill-foreground" />
        {scale.steps.length > 0 ? (
          <rect
            x={frame.left}
            y="30"
            width={frame.width}
            height="140"
            className="fill-background/70 stroke-primary"
            strokeWidth="1.6"
          />
        ) : null}
        {nextFrame ? (
          <rect
            x={nextFrame.left}
            y="32"
            width={nextFrame.width}
            height="136"
            className="fill-none stroke-primary"
            strokeDasharray="5 4"
            strokeWidth="1.2"
          />
        ) : null}
        {Array.from({ length: MAX_FRET }, (_, index) => index + 1).map((fret) => {
          const x = fretWireX(fret)
          return (
            <line
              key={fret}
              x1={x}
              y1="28"
              x2={x}
              y2="172"
              className="stroke-border"
              strokeWidth={fret === 12 ? 1.6 : 1}
            />
          )
        })}
        {INLAYS.map((fret) => {
          const x = (fretWireX(fret - 1) + fretWireX(fret)) / 2
          if (fret === 12) {
            return (
              <g key={fret}>
                <circle cx={x} cy="78" r="4" className="fill-muted-foreground" />
                <circle cx={x} cy="126" r="4" className="fill-muted-foreground" />
              </g>
            )
          }
          return <circle key={fret} cx={x} cy="102" r="4" className="fill-muted-foreground" />
        })}
        {labels.map((label, row) => {
          const displayString = mirror ? 6 - row : row + 1
          const y = 42 + row * 24
          return (
            <g key={`${label}-${row}`}>
              <text
                x="16"
                y={y + 4}
                textAnchor="middle"
                className="fill-foreground text-[13px] font-semibold"
              >
                {label}
              </text>
              <line
                x1="28"
                y1={y}
                x2="1212"
                y2={y}
                className="stroke-muted-foreground"
                strokeWidth={1.25 + row * 0.38}
              />
              {scale.steps.length > 0
                ? Array.from({ length: boxHi - boxLo + 1 }, (_, offset) => boxLo + offset).map(
                    (fret) => {
                      const midi = opens[displayString - 1] + fret
                      if (!scalePcs.has(midi % 12)) {
                        return null
                      }
                      const point = dotXY(displayString, fret, mirror)
                      return (
                        <circle
                          key={`scale-${displayString}-${fret}`}
                          cx={point.x}
                          cy={point.y}
                          r="3.5"
                          className="fill-muted-foreground"
                        />
                      )
                    },
                  )
                : null}
            </g>
          )
        })}
        {alts.map((position) => {
          if (current && position.string === current.string && position.fret === current.fret) {
            return null
          }
          const point = dotXY(position.string, position.fret, mirror)
          return (
            <rect
              key={`alt-${position.string}-${position.fret}`}
              x={point.x - 5}
              y={point.y - 5}
              width="10"
              height="10"
              className="fill-none stroke-primary"
              strokeWidth="1.4"
            />
          )
        })}
        {current ? (
          <rect
            x={dotXY(current.string, current.fret, mirror).x - 8}
            y={dotXY(current.string, current.fret, mirror).y - 8}
            width="16"
            height="16"
            className="fill-primary stroke-foreground"
            strokeWidth="1"
          />
        ) : null}
        <text x="58" y="188" textAnchor="middle" className="fill-foreground text-[11px]">
          0
        </text>
        {[1, 3, 5, 7, 9, 12, 15, 17, 19].map((fret) => (
          <text
            key={`label-${fret}`}
            x={(fretWireX(fret - 1) + fretWireX(fret)) / 2}
            y="188"
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            {fret}
          </text>
        ))}
      </svg>
      <p className="sr-only">
        Open string reference {opens.map((midi) => midiToHz(midi).toFixed(2)).join(", ")} Hz
      </p>
    </section>
  )
}

import { MAX_FRET } from "../constants.ts"
import {
  FRETBOARD_END,
  FRETBOARD_HEIGHT,
  FRETBOARD_INLAYS,
  FRETBOARD_LABELS,
  FRETBOARD_MIN_WIDTH_PX,
  FRETBOARD_NUT,
  FRETBOARD_WIDTH,
  boxRect,
  dotXY,
  fretLabelX,
  fretWireX,
  stringY,
} from "../fretboard-geometry.ts"
import { midiToHz, stringLabels, TUNINGS } from "../guitar.ts"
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
  const opens = TUNINGS[tuningId].slice().reverse()
  const scalePcs = new Set(scalePitchClasses(scale))
  const frame = boxRect(boxLo, boxHi)
  const nextFrame = nextLo === null ? null : boxRect(nextLo, nextLo + 4)

  return (
    <section aria-label="Fretboard">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Neck</h2>
        <p className="text-sm text-muted-foreground lg:hidden">Scroll sideways to read frets</p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <svg
          viewBox={`0 0 ${FRETBOARD_WIDTH} ${FRETBOARD_HEIGHT}`}
          className="h-auto"
          style={{ minWidth: FRETBOARD_MIN_WIDTH_PX, width: "100%" }}
          role="img"
          aria-label="Graphic guitar fretboard, high E at the top unless mirrored"
        >
          <rect x="0" y="0" width={FRETBOARD_WIDTH} height={FRETBOARD_HEIGHT} className="fill-card" />
          <rect
            x={FRETBOARD_NUT}
            y="30"
            width={FRETBOARD_END - FRETBOARD_NUT}
            height="156"
            className="fill-background"
          />
          <rect x="80" y="30" width="7" height="156" className="fill-foreground" />
          {scale.steps.length > 0 ? (
            <rect
              x={frame.left}
              y="32"
              width={frame.width}
              height="152"
              className="fill-background/70 stroke-primary"
              strokeWidth="1.8"
            />
          ) : null}
          {nextFrame ? (
            <rect
              x={nextFrame.left}
              y="34"
              width={nextFrame.width}
              height="148"
              className="fill-none stroke-primary"
              strokeDasharray="5 4"
              strokeWidth="1.3"
            />
          ) : null}
          {capo > 0 ? (
            <g>
              <line
                x1={fretWireX(capo)}
                y1="28"
                x2={fretWireX(capo)}
                y2="188"
                className="stroke-primary"
                strokeWidth="5"
              />
              <text
                x={fretLabelX(capo)}
                y="24"
                textAnchor="middle"
                className="fill-foreground text-[11px]"
              >
                capo {capo}
              </text>
            </g>
          ) : null}
          {Array.from({ length: MAX_FRET }, (_, index) => index + 1).map((fret) => {
            const x = fretWireX(fret)
            return (
              <line
                key={fret}
                x1={x}
                y1="30"
                x2={x}
                y2="186"
                className="stroke-muted-foreground"
                strokeWidth={fret === 12 ? 2 : 1.2}
              />
            )
          })}
          {FRETBOARD_INLAYS.map((fret) => {
            const x = (fretWireX(fret - 1) + fretWireX(fret)) / 2
            if (fret === 12) {
              return (
                <g key={fret}>
                  <circle cx={x} cy="86" r="4.5" className="fill-muted-foreground" />
                  <circle cx={x} cy="136" r="4.5" className="fill-muted-foreground" />
                </g>
              )
            }
            return <circle key={fret} cx={x} cy="111" r="4.5" className="fill-muted-foreground" />
          })}
          {labels.map((label, row) => {
            const displayString = mirror ? 6 - row : row + 1
            const y = stringY(displayString, mirror)
            return (
              <g key={`${label}-${row}`}>
                <text
                  x="18"
                  y={y + 4}
                  textAnchor="middle"
                  className="fill-foreground text-[14px] font-semibold"
                >
                  {label}
                </text>
                <line
                  x1="30"
                  y1={y}
                  x2="1212"
                  y2={y}
                  className="stroke-foreground"
                  strokeWidth={1.4 + row * 0.42}
                />
                {scale.steps.length > 0
                  ? Array.from({ length: boxHi - boxLo + 1 }, (_, offset) => boxLo + offset).map(
                      (fret) => {
                        if (fret < capo) {
                          return null
                        }
                        const midi = opens[displayString - 1] + fret
                        if (!scalePcs.has(midi % 12)) {
                          return null
                        }
                        const point = dotXY(displayString, fret, mirror)
                        const isRoot = midi % 12 === scale.root
                        return (
                          <circle
                            key={`scale-${displayString}-${fret}`}
                            cx={point.x}
                            cy={point.y}
                            r={isRoot ? 5.5 : 4.5}
                            className={isRoot ? "fill-foreground" : "fill-muted-foreground"}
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
                x={point.x - 6}
                y={point.y - 6}
                width="12"
                height="12"
                className="fill-card stroke-primary"
                strokeWidth="1.6"
              />
            )
          })}
          {current ? (
            <g>
              <rect
                x={dotXY(current.string, current.fret, mirror).x - 10}
                y={dotXY(current.string, current.fret, mirror).y - 10}
                width="20"
                height="20"
                className="fill-primary stroke-foreground"
                strokeWidth="1.2"
              />
              <text
                x={dotXY(current.string, current.fret, mirror).x}
                y={dotXY(current.string, current.fret, mirror).y + 4}
                textAnchor="middle"
                className="fill-background text-[12px] font-semibold"
              >
                {current.fret}
              </text>
            </g>
          ) : null}
          {FRETBOARD_LABELS.map((fret) => (
            <text
              key={`label-${fret}`}
              x={fretLabelX(fret)}
              y="204"
              textAnchor="middle"
              className="fill-foreground text-[12px]"
            >
              {fret}
            </text>
          ))}
        </svg>
      </div>
      <p className="sr-only">
        Open string reference {opens.map((midi) => midiToHz(midi).toFixed(2)).join(", ")} Hz
      </p>
    </section>
  )
}

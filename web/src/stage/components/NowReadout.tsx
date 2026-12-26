import { readoutName, readoutPlace } from "../readout.ts"
import type { DisplayPosition, StageNote } from "../types.ts"

type NowReadoutProps = {
  note: StageNote | null
  position: DisplayPosition | null
  bpm: number
  meter: string
  tuningLabel: string
}

export function NowReadout({
  note,
  position,
  bpm,
  meter,
  tuningLabel,
}: NowReadoutProps) {
  return (
    <section
      className="stage-readout grid gap-3 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_minmax(180px,240px)] md:items-end"
      aria-live="polite"
    >
      <div>
        <h1 className="font-mono text-[32px] leading-none font-semibold tracking-tight text-primary">
          {readoutName(note)}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {readoutPlace(note, position)}
        </p>
      </div>
      <div className="text-sm text-muted-foreground md:text-right">
        <p className="font-medium text-foreground">
          {bpm} BPM · {meter}
        </p>
        <p className="mt-1">{tuningLabel}</p>
      </div>
    </section>
  )
}

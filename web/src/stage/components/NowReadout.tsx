import type { DisplayPosition, StageNote } from "../types.ts"

type NowReadoutProps = {
  note: StageNote | null
  position: DisplayPosition | null
  bpm: number
  meter: string
  tuningLabel: string
  liveStatus: string
}

export function NowReadout({
  note,
  position,
  bpm,
  meter,
  tuningLabel,
  liveStatus,
}: NowReadoutProps) {
  const name = note?.ok ? note.name : "?"
  const place =
    note?.ok && position ? `s${position.string} f${position.fret}` : "?"

  return (
    <section
      className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_minmax(180px,240px)] md:items-end"
      aria-live="polite"
    >
      <div>
        <h1 className="font-mono text-[32px] leading-none font-semibold tracking-tight text-primary">
          {name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {place} · string choice is inferred
        </p>
      </div>
      <div className="text-sm text-muted-foreground md:text-right">
        <p className="font-medium text-foreground">
          {bpm} BPM · {meter}
        </p>
        <p className="mt-1">{tuningLabel}</p>
        <p className="mt-1">{liveStatus}</p>
      </div>
    </section>
  )
}

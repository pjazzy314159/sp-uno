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
  const name = note?.ok ? note.name : "?"
  const place =
    note?.ok && position ? `s${position.string} f${position.fret}` : "?"

  return (
    <section
      className="grid gap-4 py-4 md:grid-cols-[minmax(0,1fr)_220px]"
      aria-live="polite"
    >
      <div>
        <h1 className="font-mono text-3xl font-semibold tracking-tight text-primary">
          {name}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {place} · string choice is inferred
        </p>
      </div>
      <div className="text-sm text-muted-foreground">
        <p>
          {bpm} BPM · {meter}
        </p>
        <p>{tuningLabel}</p>
      </div>
    </section>
  )
}

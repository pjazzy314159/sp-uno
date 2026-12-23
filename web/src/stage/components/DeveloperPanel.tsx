import type { StageNote } from "../types.ts"

type DeveloperPanelProps = {
  open: boolean
  notes: StageNote[]
  asciiTab: string
  meter: string
  bpm: number
}

export function DeveloperPanel({
  open,
  notes,
  asciiTab,
  meter,
  bpm,
}: DeveloperPanelProps) {
  if (!open) {
    return null
  }

  return (
    <section id="dev-panel" className="mt-4 rounded-lg border border-border p-3">
      <h2 className="text-base font-semibold">Developer</h2>
      {notes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No notes on this pass.</p>
      ) : (
        <ol className="mt-2 space-y-1 font-mono text-sm text-muted-foreground">
          {notes.map((note) => (
            <li key={`${note.t_on_s}-${note.midi}`}>
              {note.when} · {note.ok ? note.name : "?"} · MIDI {note.midi} · {note.hz} Hz ·
              conf {note.conf} · {note.ok ? `s${note.string} f${note.fret}` : "?"}
            </li>
          ))}
        </ol>
      )}
      <pre className="mt-3 overflow-x-auto font-mono text-sm">{asciiTab}</pre>
      <p className="mt-2 text-sm text-muted-foreground">
        {bpm} BPM · {meter}. Standard display uses inferred string choice. Low confidence
        stays marked ?.
      </p>
    </section>
  )
}

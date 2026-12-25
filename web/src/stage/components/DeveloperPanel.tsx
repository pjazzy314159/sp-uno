import type { StageNote, StageSession } from "../types.ts"

type DeveloperPanelProps = {
  open: boolean
  session: StageSession
  notes: StageNote[]
  asciiTab: string
  meter: string
  bpm: number
}

export function DeveloperPanel({
  open,
  session,
  notes,
  asciiTab,
  meter,
  bpm,
}: DeveloperPanelProps) {
  if (!open) {
    return null
  }

  return (
    <section id="dev-panel" className="border-b border-border py-3">
      <h2 className="text-base font-semibold">Developer</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {session.source} · schema {session.schemaVersion} · {session.sampleRate} Hz · hop{" "}
        {session.hop} · duration {session.durationS.toFixed(2)}s · tempo conf{" "}
        {session.bpmConfidence.toFixed(2)}
        {session.bpmLocked ? " · BPM locked" : ""}
      </p>
      {session.scaleHint ? (
        <p className="mt-1 text-sm text-muted-foreground">
          Engine scale line: {session.scaleHint}
        </p>
      ) : null}
      {notes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No notes on this pass.</p>
      ) : (
        <ol className="mt-2 space-y-1 font-mono text-sm text-muted-foreground">
          {notes.map((note) => (
            <li key={`${note.t_on_s}-${note.midi}`}>
              {note.when} · {note.ok ? note.name : "?"} · MIDI {note.midi} · {note.hz} Hz ·
              conf {note.conf} · dur {note.dur_s.toFixed(2)}s ·{" "}
              {note.ok ? `s${note.string} f${note.fret}` : "?"}
            </li>
          ))}
        </ol>
      )}
      <pre className="mt-3 overflow-x-auto font-mono text-sm">{asciiTab}</pre>
      <p className="mt-2 text-sm text-muted-foreground">
        Practice {bpm} BPM · {meter}. Standard display uses inferred string choice. Low
        confidence stays marked ?. Scale panel names notes up to the playhead. The engine
        scale line stays in this panel.
      </p>
    </section>
  )
}

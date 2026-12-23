import { useMemo, useState } from "react"
import { Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { MOCK_SESSION, STRING_LABELS } from "./mock-session"

const FRETS = [0, 1, 2, 3, 4, 5, 6, 7]

export function StagePrototype() {
  const [playing, setPlaying] = useState(false)
  const [devOpen, setDevOpen] = useState(false)
  const [practice, setPractice] = useState(false)
  const [mirror, setMirror] = useState(false)
  const [bpm, setBpm] = useState(MOCK_SESSION.bpm)
  const [seek, setSeek] = useState(25)
  const current = MOCK_SESSION.notes[2]
  const labels = mirror ? [...STRING_LABELS].reverse() : STRING_LABELS

  const tabRows = useMemo(() => {
    return labels.map((label, row) => {
      const stringNumber = mirror ? 6 - row : row + 1
      return {
        label,
        cells: MOCK_SESSION.notes.map((note) => {
          if (!note.ok) {
            return row === 0 ? "?" : "-"
          }
          return note.string === stringNumber ? String(note.fret) : "-"
        }),
      }
    })
  }, [labels, mirror])

  return (
    <div className="dark flex min-h-svh flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-4 md:px-6">
        <p className="mb-3 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
          Design prototype. Mock data only. Not connected to the Rust engine.
        </p>

        <header className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <p className="mr-auto text-base font-semibold">SP-Uno</p>
          <Button
            id="tune-toggle"
            variant="outline"
            size="lg"
            aria-pressed="false"
          >
            Tune
          </Button>
          <Button
            id="mirror"
            variant={mirror ? "default" : "outline"}
            size="lg"
            aria-pressed={mirror}
            onClick={() => setMirror((value) => !value)}
          >
            Mirror
          </Button>
          <Button
            id="dev-toggle"
            variant={devOpen ? "default" : "outline"}
            size="lg"
            aria-pressed={devOpen}
            onClick={() => setDevOpen((value) => !value)}
          >
            Developer
          </Button>
        </header>

        <section className="grid gap-4 py-4 md:grid-cols-[minmax(0,1fr)_220px]">
          <div>
            <p className="font-mono text-3xl font-semibold tracking-tight text-primary">
              {current.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              s{current.string} f{current.fret} · string choice is inferred
            </p>
          </div>
          <div className="text-sm text-muted-foreground">
            <p>
              {bpm} BPM · {MOCK_SESSION.meter}
            </p>
            <p>{MOCK_SESSION.tuning}</p>
          </div>
        </section>

        <section className="rounded-lg border border-border p-3" aria-label="Scale">
          <p className="text-base font-semibold">{MOCK_SESSION.scale}</p>
          <p className="text-sm text-muted-foreground">
            Scale follows the notes already played.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {MOCK_SESSION.scaleNotes.map((note) => (
              <span
                key={note}
                className="min-w-8 rounded-lg border border-border px-2 py-1 text-center font-mono text-sm"
              >
                {note}
              </span>
            ))}
          </div>
        </section>

        <section className="mt-4 overflow-x-auto rounded-lg border border-border p-3" aria-label="Fretboard">
          <svg viewBox="0 0 640 148" className="h-auto w-full" role="img" aria-label="Graphic guitar fretboard, high E at the top">
            <rect x="0" y="0" width="640" height="148" className="fill-card" />
            {FRETS.map((fret) => (
              <line
                key={fret}
                x1={56 + fret * 72}
                y1="20"
                x2={56 + fret * 72}
                y2="128"
                className="stroke-border"
                strokeWidth={fret === 0 ? 3 : 1}
              />
            ))}
            {labels.map((label, row) => (
              <g key={label}>
                <text x="16" y={32 + row * 18} className="fill-muted-foreground text-[10px]">
                  {label}
                </text>
                <line
                  x1="56"
                  y1={28 + row * 18}
                  x2="624"
                  y2={28 + row * 18}
                  className="stroke-muted-foreground"
                  strokeWidth="1"
                />
              </g>
            ))}
            {MOCK_SESSION.notes.filter((note) => note.ok).map((note) => {
              const row = mirror ? 6 - note.string : note.string - 1
              const x = 56 + note.fret * 72 + 36
              const y = 28 + row * 18
              const active = note.tOnS === current.tOnS
              return (
                <circle
                  key={`${note.tOnS}-${note.string}`}
                  cx={x}
                  cy={y}
                  r={active ? 7 : 5}
                  className={active ? "fill-primary" : "fill-muted-foreground"}
                />
              )
            })}
          </svg>
        </section>

        <section className="mt-4" aria-label="Tab">
          <h2 className="mb-2 text-base font-semibold">Tab</h2>
          <div className="relative overflow-x-auto rounded-lg border border-border p-3 font-mono text-base">
            <div
              className="pointer-events-none absolute top-3 bottom-3 w-0.5 bg-primary"
              style={{ left: `calc(2.5rem + ${seek}% * 0.7)` }}
              aria-hidden="true"
            />
            {tabRows.map((row) => (
              <div key={row.label} className="grid grid-cols-[1.5rem_repeat(8,minmax(1.75rem,1fr))] items-center gap-y-1">
                <span className="text-muted-foreground">{row.label}</span>
                {row.cells.map((cell, index) => (
                  <span
                    key={`${row.label}-${index}`}
                    className={`text-center ${index === 2 ? "font-semibold text-primary" : ""}`}
                  >
                    {practice && index % 2 === 1 ? "·" : cell}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>

        {devOpen ? (
          <section id="dev-panel" className="mt-4 rounded-lg border border-border p-3">
            <h2 className="text-base font-semibold">Developer</h2>
            <ul className="mt-2 space-y-1 font-mono text-sm text-muted-foreground">
              {MOCK_SESSION.notes.map((note) => (
                <li key={note.tOnS}>
                  {note.tOnS.toFixed(2)}s · {note.name} · MIDI {note.midi} · s{note.string} f{note.fret}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              Mock ASCII tab stays in this panel. Low confidence stays marked ?.
            </p>
          </section>
        ) : null}
      </div>

      <div className="mt-6 border-t border-border bg-background px-4 py-3">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
          <div className="flex items-center gap-3">
            <Button
              id="play"
              size="lg"
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : "Play"}
            </Button>
            <Slider
              aria-label="Seek"
              value={[seek]}
              max={100}
              step={1}
              onValueChange={(value) => setSeek(value[0] ?? 0)}
              className="flex-1"
            />
            <span className="w-16 text-right font-mono text-sm text-muted-foreground">
              {seek}%
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="lg">
              Loop
            </Button>
            <Button variant="outline" size="lg">
              Loop bar
            </Button>
            <Button
              variant={practice ? "default" : "outline"}
              size="lg"
              aria-pressed={practice}
              onClick={() => setPractice((value) => !value)}
            >
              Practice
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="min-w-9"
              aria-label="Tempo down"
              onClick={() => setBpm((value) => Math.max(40, value - 1))}
            >
              -
            </Button>
            <span className="min-w-16 text-center text-sm font-medium">{bpm} BPM</span>
            <Button
              variant="outline"
              size="lg"
              className="min-w-9"
              aria-label="Tempo up"
              onClick={() => setBpm((value) => Math.min(240, value + 1))}
            >
              +
            </Button>
            <span className="text-sm text-muted-foreground">{MOCK_SESSION.meter}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

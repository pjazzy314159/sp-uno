import { useMemo, useState } from "react"
import { Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NowReadout } from "./components/NowReadout.tsx"
import { PracticeHeader } from "./components/PracticeHeader.tsx"
import { PracticeLayout } from "./components/PracticeLayout.tsx"
import { loadMockSession } from "./engine-boundary.ts"
import { displayPosition, TUNING_LABELS } from "./guitar.ts"
import { buildTabLines } from "./tab-model.ts"
import { GuitarFretboard } from "./components/GuitarFretboard.tsx"
import { TabViewer } from "./components/TabViewer.tsx"
import { guitarPositions } from "./guitar.ts"
import { handBox, scaleAt } from "./scale.ts"

export function StagePage() {
  const session = useMemo(() => loadMockSession(), [])
  const [playing, setPlaying] = useState(false)
  const [devOpen, setDevOpen] = useState(false)
  const [tuneOpen, setTuneOpen] = useState(false)
  const [mirror, setMirror] = useState(false)
  const currentIndex = session.notes.findIndex((note) => note.ok)
  const current = currentIndex >= 0 ? session.notes[currentIndex] : null
  const position = current
    ? displayPosition(current, session.tuningId, session.capo)
    : null
  const tabLines = buildTabLines({
    notes: session.notes,
    currentIndex,
    mirror,
    tuningId: session.tuningId,
    capo: session.capo,
    practice: false,
    mutedIndexes: new Set(),
  })

  return (
    <PracticeLayout
      banner={
        <p className="mb-3 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
          Mock data only. Not connected to the Rust engine. Playback uses a mock
          clock until engine integration.
        </p>
      }
      header={
        <PracticeHeader
          tuneOpen={tuneOpen}
          mirror={mirror}
          developerOpen={devOpen}
          onTuneToggle={() => setTuneOpen((value) => !value)}
          onMirrorToggle={() => setMirror((value) => !value)}
          onDeveloperToggle={() => setDevOpen((value) => !value)}
        />
      }
      readout={
        <NowReadout
          note={current}
          position={position}
          bpm={session.bpm}
          meter={session.meter}
          tuningLabel={TUNING_LABELS[session.tuningId]}
        />
      }
      scale={
        <section className="rounded-lg border border-border p-3" aria-label="Scale">
          <h2 className="text-base font-semibold">Scale</h2>
          <p className="text-sm text-muted-foreground">
            Scale follows the notes already played.
          </p>
        </section>
      }
      fretboard={
        <section
          className="mt-4 rounded-lg border border-border p-3"
          aria-label="Fretboard"
        >
          <h2 className="text-base font-semibold">Fretboard</h2>
        </section>
      }
      tab={<TabViewer lines={tabLines} currentIndex={currentIndex} />}
      developer={
        devOpen ? (
          <section id="dev-panel" className="mt-4 rounded-lg border border-border p-3">
            <h2 className="text-base font-semibold">Developer</h2>
          </section>
        ) : null
      }
      transport={
        <div className="flex items-center gap-3">
          <Button
            id="play"
            type="button"
            size="lg"
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? "Pause" : "Play"}
          </Button>
          <span className="text-sm text-muted-foreground">{session.meter}</span>
        </div>
      }
    />
  )
}

import { useMemo, useState } from "react"
import { GuitarFretboard } from "./components/GuitarFretboard.tsx"
import { NowReadout } from "./components/NowReadout.tsx"
import { PracticeHeader } from "./components/PracticeHeader.tsx"
import { PracticeLayout } from "./components/PracticeLayout.tsx"
import { ScalePanel } from "./components/ScalePanel.tsx"
import { TabViewer } from "./components/TabViewer.tsx"
import { TransportBar } from "./components/TransportBar.tsx"
import { loadMockSession } from "./engine-boundary.ts"
import { displayPosition, guitarPositions, TUNING_LABELS } from "./guitar.ts"
import { noteIndexAt } from "./playback-clock.ts"
import { handBox, nextBoxLo, scaleAt } from "./scale.ts"
import { buildTabLines } from "./tab-model.ts"
import { usePlayback } from "./use-playback.ts"

export function StagePage() {
  const session = useMemo(() => loadMockSession(), [])
  const playback = usePlayback(session)
  const [devOpen, setDevOpen] = useState(false)
  const [tuneOpen, setTuneOpen] = useState(false)
  const [mirror, setMirror] = useState(false)
  const [live, setLive] = useState(false)
  const currentIndex = noteIndexAt(session.notes, playback.timeS)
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
  const scale = scaleAt(session.notes, playback.timeS)
  const box = handBox(position, 0)
  const alts = current?.ok
    ? guitarPositions(current.midi, session.tuningId, session.capo)
    : []
  const upcomingBox = nextBoxLo(session.notes, currentIndex, box.lo, (note) =>
    displayPosition(note, session.tuningId, session.capo),
  )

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
          bpm={playback.bpm}
          meter={session.meter}
          tuningLabel={TUNING_LABELS[session.tuningId]}
        />
      }
      scale={
        <ScalePanel
          scale={scale}
          boxLo={box.lo}
          boxHi={box.hi}
          nextLo={upcomingBox}
        />
      }
      fretboard={
        <GuitarFretboard
          mirror={mirror}
          tuningId={session.tuningId}
          capo={session.capo}
          current={position}
          alts={alts}
          scale={scale}
          boxLo={box.lo}
          boxHi={box.hi}
          nextLo={upcomingBox}
        />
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
        <TransportBar
          playLabel={playback.playLabel}
          playing={playback.playing || playback.playLabel === "Pause"}
          timeS={playback.timeS}
          durationS={playback.durationS}
          loop={playback.loop}
          loopBar={playback.loopBar}
          loopStart={playback.loopStart}
          loopEnd={playback.loopEnd}
          speed={playback.speed}
          bpm={playback.bpm}
          meter={session.meter}
          metro={playback.metro}
          live={live}
          onPlayToggle={playback.togglePlay}
          onSeek={playback.seekRatio}
          onLoopToggle={() => playback.setLoop((value) => !value)}
          onLoopBarToggle={() => playback.setLoopBar((value) => !value)}
          onLoopStart={playback.setLoopStart}
          onLoopEnd={playback.setLoopEnd}
          onSpeed={playback.setSpeed}
          onBpm={playback.setBpm}
          onMetroToggle={() => playback.setMetro((value) => !value)}
          onLiveToggle={() => setLive((value) => !value)}
        />
      }
    />
  )
}

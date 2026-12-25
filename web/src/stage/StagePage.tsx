import { useEffect, useState } from "react"
import { PITCH_CLASS_NAMES } from "./constants.ts"
import { DeveloperPanel } from "./components/DeveloperPanel.tsx"
import { GuitarFretboard } from "./components/GuitarFretboard.tsx"
import { NowReadout } from "./components/NowReadout.tsx"
import { PracticeHeader } from "./components/PracticeHeader.tsx"
import { PracticeLayout } from "./components/PracticeLayout.tsx"
import { PracticeSettings } from "./components/PracticeSettings.tsx"
import { ScalePanel } from "./components/ScalePanel.tsx"
import { TabViewer } from "./components/TabViewer.tsx"
import { TransportBar } from "./components/TransportBar.tsx"
import { TunerPanel } from "./components/TunerPanel.tsx"
import { loadStageSession, type SessionLoad } from "./load-session.ts"
import { displayPosition, guitarPositions, TUNING_LABELS } from "./guitar.ts"
import { mutedPracticeIndexes, noteIndexAt } from "./playback-clock.ts"
import { downloadTabLine } from "./save-line.ts"
import { handBox, nextBoxLo, scaleAt, scaleDegree } from "./scale.ts"
import { buildTabLines } from "./tab-model.ts"
import type { StageSession, TuningId } from "./types.ts"
import { usePlayback } from "./use-playback.ts"

export function StagePage() {
  const [load, setLoad] = useState<SessionLoad>({ status: "loading" })

  useEffect(() => {
    let cancelled = false
    loadStageSession(window.location.search).then(
      (session) => {
        if (!cancelled) {
          setLoad({ status: "ready", session })
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          setLoad({
            status: "error",
            message: error instanceof Error ? error.message : "Session load failed",
          })
        }
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (load.status === "loading") {
    return (
      <main className="dark min-h-svh bg-background px-4 py-6 text-foreground">
        <p className="text-sm text-muted-foreground">Loading stage session.</p>
      </main>
    )
  }
  if (load.status === "error") {
    return (
      <main className="dark min-h-svh bg-background px-4 py-6 text-foreground">
        <p className="text-sm text-muted-foreground">{load.message}</p>
      </main>
    )
  }
  return <PracticeSession session={load.session} />
}

function PracticeSession({ session }: { session: StageSession }) {
  const playback = usePlayback(session)
  const [devOpen, setDevOpen] = useState(false)
  const [tuneOpen, setTuneOpen] = useState(false)
  const [mirror, setMirror] = useState(false)
  const [practice, setPractice] = useState(false)
  const [tuningId, setTuningId] = useState<TuningId>(session.tuningId)
  const [capo, setCapo] = useState(session.capo)
  const currentIndex = noteIndexAt(session.notes, playback.timeS)
  const current = currentIndex >= 0 ? session.notes[currentIndex] : null
  const position = current ? displayPosition(current, tuningId, capo) : null
  const mutedIndexes = practice
    ? mutedPracticeIndexes(
        session.notes,
        playback.bpm,
        session.beatsPerBar,
        session.beatUnit,
      )
    : new Set<number>()
  const tabLines = buildTabLines({
    notes: session.notes,
    currentIndex,
    mirror,
    tuningId,
    capo,
    practice,
    mutedIndexes,
    bpm: playback.bpm,
    beatsPerBar: session.beatsPerBar,
    beatUnit: session.beatUnit,
  })
  const scale = scaleAt(session.notes, playback.timeS)
  const box = handBox(position, 0)
  const alts = current?.ok ? guitarPositions(current.midi, tuningId, capo) : []
  const upcomingBox = nextBoxLo(session.notes, currentIndex, box.lo, (note) =>
    displayPosition(note, tuningId, capo),
  )
  const liveStatus = "Live input: not connected"

  return (
    <PracticeLayout
      banner={
        <p className="mb-3 text-sm text-muted-foreground">
          {session.source === "mock"
            ? "Mock data only. Not connected to the Rust engine. Playback uses a mock clock."
            : `Engine session: ${session.title}. Playback uses the original WAV.`}
        </p>
      }
      header={
        <PracticeHeader
          tunerOpen={tuneOpen}
          mirror={mirror}
          developerOpen={devOpen}
          onTunerToggle={() => setTuneOpen((value) => !value)}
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
          tuningLabel={`${TUNING_LABELS[tuningId]}${capo > 0 ? ` · capo ${capo}` : ""}`}
          liveStatus={liveStatus}
        />
      }
      settings={
        <PracticeSettings
          tuningId={tuningId}
          capo={capo}
          onTuning={setTuningId}
          onCapo={setCapo}
          onSaveLine={() => {
            const line =
              tabLines.find((item) =>
                item.names.some((cell) => cell.noteIndex === currentIndex),
              ) ?? tabLines[0]
            downloadTabLine({
              scaleName: scale.steps.length === 0 ? "Scale pending" : scale.name,
              scaleDesc:
                scale.steps.length === 0
                  ? "Need three pitch classes before the scale is named."
                  : `Tonic ${PITCH_CLASS_NAMES[scale.root]} · box frets ${box.lo}-${box.hi}`,
              scaleNotes: scale.steps
                .map((step) => `${PITCH_CLASS_NAMES[(scale.root + step) % 12]} ${scaleDegree(step)}`)
                .join("   "),
              line,
            })
          }}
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
          tuningId={tuningId}
          capo={capo}
          current={position}
          alts={alts}
          scale={scale}
          boxLo={box.lo}
          boxHi={box.hi}
          nextLo={upcomingBox}
        />
      }
      tab={<TabViewer lines={tabLines} currentIndex={currentIndex} />}
      tuner={<TunerPanel open={tuneOpen} tuningId={tuningId} capo={capo} />}
      developer={
        <DeveloperPanel
          open={devOpen}
          session={session}
          notes={session.notes}
          asciiTab={session.asciiTab}
          meter={session.meter}
          bpm={playback.bpm}
        />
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
          practice={practice}
          playbackNote={
            playback.engine
              ? playback.audioState === "loading"
                ? "Loading the session WAV."
                : playback.audioError ??
                  `WAV playback. Transcription ${session.bpm} BPM. Practice ${playback.bpm} BPM. Speed ${playback.speed}x.${playback.preservesPitch ? " Pitch stays constant when the browser supports it." : ""}`
              : "Mock clock. Engine WAV playback is not connected."
          }
          onPlayToggle={playback.togglePlay}
          onSeek={playback.seekRatio}
          onLoopToggle={() => playback.setLoop((value) => !value)}
          onLoopBarToggle={() => playback.setLoopBar((value) => !value)}
          onLoopStart={playback.setLoopStart}
          onLoopEnd={playback.setLoopEnd}
          onSpeed={playback.setSpeed}
          onBpm={playback.setBpm}
          onMetroToggle={() => playback.setMetro((value) => !value)}
          onPracticeToggle={() => setPractice((value) => !value)}
        />
      }
    />
  )
}

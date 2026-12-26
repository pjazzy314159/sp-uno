import { useEffect, useRef, useState } from "react"
import { PITCH_CLASS_NAMES } from "./constants.ts"
import { DeveloperPanel } from "./components/DeveloperPanel.tsx"
import { GuitarFretboard } from "./components/GuitarFretboard.tsx"
import { NowReadout } from "./components/NowReadout.tsx"
import { PracticeHeader } from "./components/PracticeHeader.tsx"
import { PracticeLayout } from "./components/PracticeLayout.tsx"
import { PracticeSettings } from "./components/PracticeSettings.tsx"
import { ScalePanel } from "./components/ScalePanel.tsx"
import { SessionStatus } from "./components/SessionStatus.tsx"
import { TabViewer } from "./components/TabViewer.tsx"
import { TransportBar } from "./components/TransportBar.tsx"
import { TunerPanel } from "./components/TunerPanel.tsx"
import { loadStageSession, type SessionLoad } from "./load-session.ts"
import { requestFingering } from "./fingering-client.ts"
import { physicalPosition, tabPosition, TUNING_LABELS } from "./guitar.ts"
import { applyMockFingering } from "./mock-fingering.ts"
import { mutedPracticeIndexes, noteIndexAt } from "./playback-clock.ts"
import { downloadTabLine } from "./save-line.ts"
import { handBox, nextBoxLo, scaleAt, scaleDegree } from "./scale.ts"
import { asciiTabFromNotes, buildTabLines } from "./tab-model.ts"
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
    return <SessionStatus kind="loading" message="Loading stage session." />
  }
  if (load.status === "error") {
    return <SessionStatus kind="error" message={load.message} />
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
  const [notes, setNotes] = useState(session.notes)
  const [fingerStatus, setFingerStatus] = useState<string | null>(null)
  const [fingerError, setFingerError] = useState<string | null>(null)
  const requestId = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const currentIndex = noteIndexAt(notes, playback.timeS)
  const current = currentIndex >= 0 ? notes[currentIndex] : null
  const position = current ? tabPosition(current) : null
  const physical = physicalPosition(position, capo)
  const mutedIndexes = practice
    ? mutedPracticeIndexes(
        notes,
        playback.bpm,
        session.beatsPerBar,
        session.beatUnit,
      )
    : new Set<number>()
  const tabLines = buildTabLines({
    notes,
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
  const scale = scaleAt(notes, playback.timeS)
  const box = handBox(physical, 0)
  const alts = current?.ok
    ? current.alts.map(([stringNumber, fret]) => ({ string: stringNumber, fret }))
    : []
  const upcomingBox = nextBoxLo(notes, currentIndex, box.lo, (note) =>
    physicalPosition(tabPosition(note), capo),
  )

  async function applySetup(nextTuning: TuningId, nextCapo: number) {
    if (session.source === "mock") {
      setTuningId(nextTuning)
      setCapo(nextCapo)
      setNotes(applyMockFingering(session.notes, nextTuning, nextCapo))
      setFingerError(null)
      setFingerStatus("Mock fixture adapter. Rust did not recalculate fingering.")
      return
    }
    const id = requestId.current + 1
    requestId.current = id
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setFingerStatus("Recalculating fingering in Rust.")
    setFingerError(null)
    try {
      const result = await requestFingering(nextTuning, nextCapo, fetch, controller.signal)
      if (id !== requestId.current) {
        return
      }
      setNotes(result.notes)
      setTuningId(result.tuningId)
      setCapo(result.capo)
      setFingerStatus(null)
    } catch (error) {
      if (controller.signal.aborted || id !== requestId.current) {
        return
      }
      setFingerError(
        error instanceof Error
          ? error.message
          : "Rust fingering failed. The last valid positions are still shown.",
      )
      setFingerStatus(null)
    }
  }
  return (
    <PracticeLayout
      banner={
        <p className="stage-banner mb-3 text-sm text-muted-foreground">
          {session.source === "mock"
            ? "Mock data only. Not connected to the Rust engine. Playback uses a mock clock."
            : `Engine session: ${session.title}. Playback uses the original WAV.`}
          {fingerStatus ? ` ${fingerStatus}` : ""}
          {fingerError ? ` ${fingerError}` : ""}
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
        />
      }
      settings={
        <PracticeSettings
          tuningId={tuningId}
          capo={capo}
          onTuning={(value) => {
            void applySetup(value, capo)
          }}
          onCapo={(value) => {
            void applySetup(tuningId, value)
          }}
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
          current={physical}
          alts={alts.map((item) => ({
            string: item.string,
            fret: capo + item.fret,
          }))}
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
          notes={notes}
          asciiTab={asciiTabFromNotes(notes, tuningId, capo)}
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

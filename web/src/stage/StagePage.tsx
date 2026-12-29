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
import {
  shouldHandlePlayerShortcut,
  shouldPreventPlayerShortcutDefault,
} from "./keyboard.ts"
import { noteSeekTime } from "./seek.ts"
import { downloadTabLine } from "./save-line.ts"
import { handBox, nextBoxLo, scaleAt, scaleDegree } from "./scale.ts"
import {
  applySetupFailure,
  applySetupSuccess,
  beginSetupRequest,
  createSetupMachine,
  selectDesired,
} from "./setup-state.ts"
import { playbackStatusMessage } from "./playback-status.ts"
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
  const [setup, setSetup] = useState(() =>
    createSetupMachine(
      { tuningId: session.tuningId, capo: session.capo },
      session.notes,
    ),
  )
  const setupRef = useRef(setup)
  const abortRef = useRef<AbortController | null>(null)
  const playbackRef = useRef(playback)
  const tuningId = setup.desired.tuningId
  const capo = setup.desired.capo
  const appliedCapo = setup.applied.capo
  const notes = setup.notes
  const notesRef = useRef(notes)
  const fingerStatus = setup.pending
    ? session.source === "mock"
      ? "Mock fixture adapter. Rust did not recalculate fingering."
      : "Recalculating fingering in Rust."
    : session.source === "mock" &&
        (setup.applied.tuningId !== session.tuningId || setup.applied.capo !== session.capo)
      ? "Mock fixture adapter. Rust did not recalculate fingering."
      : null
  const fingerError = setup.error
  const currentIndex = noteIndexAt(notes, playback.timeS)
  const current = currentIndex >= 0 ? notes[currentIndex] : null
  const position = current ? tabPosition(current) : null
  const physical = physicalPosition(position, appliedCapo)
  const mutedIndexes = practice
    ? mutedPracticeIndexes(
        notes,
        playback.gridBpm,
        session.beatsPerBar,
        session.beatUnit,
      )
    : new Set<number>()
  const tabLines = buildTabLines({
    notes,
    currentIndex,
    mirror,
    tuningId: setup.applied.tuningId,
    capo: appliedCapo,
    practice,
    mutedIndexes,
    bpm: playback.gridBpm,
    beatsPerBar: session.beatsPerBar,
    beatUnit: session.beatUnit,
  })
  const scale = scaleAt(notes, playback.timeS)
  const box = handBox(physical, 0)
  const alts = current?.ok
    ? current.alts.map(([stringNumber, fret]) => ({ string: stringNumber, fret }))
    : []
  const upcomingBox = nextBoxLo(notes, currentIndex, box.lo, (note) =>
    physicalPosition(tabPosition(note), appliedCapo),
  )

  useEffect(() => {
    playbackRef.current = playback
    notesRef.current = notes
  }, [playback, notes])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (shouldPreventPlayerShortcutDefault(event)) {
        event.preventDefault()
      }
      if (!shouldHandlePlayerShortcut(event)) {
        return
      }
      if (event.code === "Space" || event.key === " ") {
        playbackRef.current.togglePlay()
        return
      }
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const next = noteSeekTime(
          notesRef.current,
          playbackRef.current.timeS,
          event.key === "ArrowRight" ? 1 : -1,
        )
        if (next !== null) {
          playbackRef.current.seekTime(next)
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function commitSetup(next: typeof setup) {
    setupRef.current = next
    setSetup(next)
  }

  async function applySetup(nextTuning: TuningId, nextCapo: number) {
    const selected = selectDesired(setupRef.current, {
      tuningId: nextTuning,
      capo: nextCapo,
    })
    if (session.source === "mock") {
      commitSetup(
        applySetupSuccess(
          { ...selected, requestId: selected.requestId + 1 },
          selected.requestId + 1,
          selected.desired,
          applyMockFingering(session.notes, nextTuning, nextCapo),
        ),
      )
      return
    }
    const started = beginSetupRequest(selected)
    commitSetup(started.state)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const result = await requestFingering(
        started.setup.tuningId,
        started.setup.capo,
        fetch,
        controller.signal,
      )
      commitSetup(
        applySetupSuccess(
          setupRef.current,
          started.requestId,
          { tuningId: result.tuningId, capo: result.capo },
          result.notes,
        ),
      )
    } catch (error) {
      if (controller.signal.aborted || started.requestId !== setupRef.current.requestId) {
        return
      }
      commitSetup(
        applySetupFailure(
          setupRef.current,
          started.requestId,
          error instanceof Error
            ? error.message
            : "Rust fingering failed. The last valid positions are still shown.",
        ),
      )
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
          {playback.tempoError ? ` ${playback.tempoError}` : ""}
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
          tuningLabel={`${TUNING_LABELS[setup.applied.tuningId]}${appliedCapo > 0 ? ` · capo ${appliedCapo}` : ""}`}
        />
      }
      settings={
        <PracticeSettings
          tuningId={tuningId}
          capo={capo}
          onTuning={(value) => {
            void applySetup(value, setupRef.current.desired.capo)
          }}
          onCapo={(value) => {
            void applySetup(setupRef.current.desired.tuningId, value)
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
          tuningId={setup.applied.tuningId}
          capo={appliedCapo}
          current={physical}
          alts={alts.map((item) => ({
            string: item.string,
            fret: appliedCapo + item.fret,
          }))}
          scale={scale}
          boxLo={box.lo}
          boxHi={box.hi}
          nextLo={upcomingBox}
        />
      }
      tab={
        <TabViewer
          lines={tabLines}
          currentIndex={currentIndex}
          onSeekNote={(noteIndex) => {
            const note = notes[noteIndex]
            if (note) {
              playback.seekTime(note.t_on_s)
            }
          }}
        />
      }
      tuner={
        <TunerPanel
          open={tuneOpen}
          tuningId={setup.applied.tuningId}
          capo={appliedCapo}
        />
      }
      developer={
        <DeveloperPanel
          open={devOpen}
          session={session}
          notes={notes}
          asciiTab={asciiTabFromNotes(notes, setup.applied.tuningId, appliedCapo)}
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
          playbackNote={playbackStatusMessage({
            engine: playback.engine,
            audioState: playback.audioState,
            audioError: playback.audioError,
            matching: playback.matching,
            matchingReason: playback.matchingReason,
            preservesPitch: playback.preservesPitch,
            sourceBpm: playback.sourceBpm,
            practiceBpm: playback.bpm,
            speed: playback.speed,
            playbackRate: playback.playbackRate,
          })}
          onPlayToggle={playback.togglePlay}
          onSeek={playback.seekRatio}
          onSeekStart={playback.beginSeek}
          onSeekEnd={playback.endSeek}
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

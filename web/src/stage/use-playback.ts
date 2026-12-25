import { useEffect, useRef, useState } from "react"
import { playClick } from "./audio.ts"
import {
  advanceClock,
  barIndexAt,
  barSeconds,
  beatSeconds,
  clampBpm,
  sessionDuration,
} from "./playback-clock.ts"
import type { PlaybackSpeed, StageSession } from "./types.ts"

export function usePlayback(session: StageSession) {
  const durationS = sessionDuration(session.notes)
  const [bpm, setBpmState] = useState(session.bpm)
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [timeS, setTimeS] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [countLeft, setCountLeft] = useState<number | null>(null)
  const [loop, setLoop] = useState(false)
  const [loopBar, setLoopBar] = useState(false)
  const [loopStart, setLoopStart] = useState(0)
  const [loopEnd, setLoopEnd] = useState(1)
  const [metro, setMetro] = useState(false)
  const frame = useRef<number | null>(null)
  const lastStamp = useRef<number | null>(null)
  const countTimer = useRef<number | null>(null)
  const metroTimer = useRef<number | null>(null)

  const stopCount = () => {
    if (countTimer.current !== null) {
      window.clearInterval(countTimer.current)
      countTimer.current = null
    }
    setCountLeft(null)
  }

  const stopMetro = () => {
    if (metroTimer.current !== null) {
      window.clearInterval(metroTimer.current)
      metroTimer.current = null
    }
  }

  useEffect(() => {
    return () => {
      stopCount()
      stopMetro()
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!playing) {
      lastStamp.current = null
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current)
        frame.current = null
      }
      return
    }

    const tick = (stamp: number) => {
      const previous = lastStamp.current ?? stamp
      lastStamp.current = stamp
      const deltaS = (stamp - previous) / 1000
      setTimeS((current) => {
        const barStart =
          barIndexAt(current, bpm, session.beatsPerBar, session.beatUnit) *
          barSeconds(bpm, session.beatsPerBar, session.beatUnit)
        const loopWindow = loopBar
          ? {
              enabled: true,
              startS: barStart,
              endS: barStart + barSeconds(bpm, session.beatsPerBar, session.beatUnit),
            }
          : loop
            ? {
                enabled: true,
                startS: loopStart * durationS,
                endS: loopEnd * durationS,
              }
            : null
        const next = advanceClock(current, deltaS, speed, durationS, loopWindow)
        if (next.ended) {
          setPlaying(false)
        }
        return next.timeS
      })
      frame.current = window.requestAnimationFrame(tick)
    }

    frame.current = window.requestAnimationFrame(tick)
    return () => {
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current)
      }
    }
  }, [
    playing,
    bpm,
    speed,
    loop,
    loopBar,
    loopStart,
    loopEnd,
    durationS,
    session.beatsPerBar,
    session.beatUnit,
  ])

  useEffect(() => {
    stopMetro()
    if (!metro) {
      return
    }
    let beat = 0
    playClick(true)
    metroTimer.current = window.setInterval(() => {
      beat = (beat + 1) % Math.max(1, session.beatsPerBar)
      playClick(beat === 0)
    }, beatSeconds(bpm, session.beatUnit) * 1000)
    return stopMetro
  }, [metro, bpm, session.beatsPerBar, session.beatUnit])

  const playLabel =
    countLeft !== null ? String(countLeft) : playing ? "Pause" : "Play"

  const togglePlay = () => {
    if (countTimer.current !== null) {
      stopCount()
      return
    }
    if (playing) {
      setPlaying(false)
      return
    }
    let left = Math.max(1, session.beatsPerBar)
    setCountLeft(left)
    playClick(true)
    countTimer.current = window.setInterval(() => {
      left -= 1
      if (left <= 0) {
        stopCount()
        setPlaying(true)
        return
      }
      setCountLeft(left)
      playClick(false)
    }, beatSeconds(bpm, session.beatUnit) * 1000)
  }

  return {
    bpm,
    speed,
    timeS,
    durationS,
    playing,
    playLabel,
    loop,
    loopBar,
    loopStart,
    loopEnd,
    metro,
    setBpm: (value: number) => setBpmState(clampBpm(value)),
    setSpeed,
    setLoop,
    setLoopBar,
    setLoopStart,
    setLoopEnd,
    setMetro,
    seekRatio: (ratio: number) => setTimeS(Math.max(0, Math.min(1, ratio)) * durationS),
    togglePlay,
  }
}

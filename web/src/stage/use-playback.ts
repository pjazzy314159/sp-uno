import { useEffect, useRef, useState } from "react"
import { playClick } from "./audio.ts"
import {
  applyPlaybackRate,
  barLoopBounds,
  clampTime,
  loopBounds,
  wrapAudioLoop,
} from "./audio-playback.ts"
import {
  advanceClock,
  beatSeconds,
  clampBpm,
  sessionDuration,
} from "./playback-clock.ts"
import type { PlaybackSpeed, StageSession } from "./types.ts"

export function usePlayback(session: StageSession) {
  const engine = session.source === "engine"
  const fallbackDuration = session.durationS > 0 ? session.durationS : sessionDuration(session.notes)
  const [durationS, setDurationS] = useState(fallbackDuration)
  const [bpm, setBpmState] = useState(session.bpm)
  const [speed, setSpeedState] = useState<PlaybackSpeed>(1)
  const [timeS, setTimeS] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [countLeft, setCountLeft] = useState<number | null>(null)
  const [loop, setLoop] = useState(false)
  const [loopBar, setLoopBar] = useState(false)
  const [loopStart, setLoopStart] = useState(0)
  const [loopEnd, setLoopEnd] = useState(1)
  const [metro, setMetro] = useState(false)
  const [audioState, setAudioState] = useState<"idle" | "loading" | "ready" | "error">(
    engine ? (session.audioUrl ? "loading" : "error") : "idle",
  )
  const [audioError, setAudioError] = useState<string | null>(
    engine && !session.audioUrl ? "The engine session is missing its WAV URL." : null,
  )
  const [preservesPitch, setPreservesPitch] = useState(false)
  const frame = useRef<number | null>(null)
  const lastStamp = useRef<number | null>(null)
  const countTimer = useRef<number | null>(null)
  const metroTimer = useRef<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const lastBeat = useRef<number>(-1)
  const lockedBar = useRef<{ startS: number; endS: number } | null>(null)
  const timeRef = useRef(0)

  const lockBarFrom = (time: number) => {
    lockedBar.current = barLoopBounds(
      time,
      durationS,
      bpm,
      session.beatsPerBar,
      session.beatUnit,
    )
  }

  const clearLockedBar = () => {
    lockedBar.current = null
  }

  useEffect(() => {
    timeRef.current = timeS
  }, [timeS])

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
      audioRef.current?.pause()
    }
  }, [])

  useEffect(() => {
    if (!engine) {
      return
    }
    if (!session.audioUrl) {
      return
    }
    const audio = new Audio(session.audioUrl)
    audio.preload = "auto"
    audioRef.current = audio
    const onReady = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationS(audio.duration)
      }
      setAudioState("ready")
    }
    const onError = () => {
      setAudioState("error")
      setAudioError("The session WAV could not be loaded.")
    }
    audio.addEventListener("loadedmetadata", onReady)
    audio.addEventListener("error", onError)
    audio.load()
    return () => {
      audio.pause()
      audio.removeEventListener("loadedmetadata", onReady)
      audio.removeEventListener("error", onError)
      audioRef.current = null
    }
  }, [engine, session.audioUrl])

  useEffect(() => {
    if (!engine) {
      return
    }
    const audio = audioRef.current
    if (!audio) {
      return
    }
    const pitch = applyPlaybackRate(audio, speed)
    setPreservesPitch(pitch.preservesPitch)
  }, [engine, speed, audioState])

  useEffect(() => {
    if (!playing) {
      lastStamp.current = null
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current)
        frame.current = null
      }
      audioRef.current?.pause()
      return
    }

    if (engine) {
      const audio = audioRef.current
      if (!audio || audioState !== "ready") {
        setPlaying(false)
        return
      }
      void audio.play().catch(() => {
        setPlaying(false)
        setAudioError("The browser blocked WAV playback.")
        setAudioState("error")
      })
      if (loopBar && !lockedBar.current) {
        lockedBar.current = barLoopBounds(
          audio.currentTime,
          durationS,
          bpm,
          session.beatsPerBar,
          session.beatUnit,
        )
      }
      const tick = () => {
        const bounds = loopBar
          ? lockedBar.current
          : loop
            ? loopBounds(durationS, loopStart, loopEnd)
            : null
        const next = wrapAudioLoop(audio.currentTime, durationS, bounds)
        if (bounds && next !== audio.currentTime) {
          audio.currentTime = next
        }
        setTimeS(next)
        if (metro) {
          const beat = Math.floor(next / beatSeconds(bpm, session.beatUnit))
          if (beat !== lastBeat.current) {
            lastBeat.current = beat
            playClick(beat % Math.max(1, session.beatsPerBar) === 0)
          }
        }
        if (!loop && !loopBar && (audio.ended || next >= durationS)) {
          setPlaying(false)
          setTimeS(durationS)
          return
        }
        frame.current = window.requestAnimationFrame(tick)
      }
      frame.current = window.requestAnimationFrame(tick)
      return () => {
        if (frame.current !== null) {
          window.cancelAnimationFrame(frame.current)
        }
      }
    }

    const tick = (stamp: number) => {
      const previous = lastStamp.current ?? stamp
      lastStamp.current = stamp
      const deltaS = (stamp - previous) / 1000
      setTimeS((current) => {
        if (loopBar && !lockedBar.current) {
          lockedBar.current = barLoopBounds(
            current,
            durationS,
            bpm,
            session.beatsPerBar,
            session.beatUnit,
          )
        }
        const loopWindow = loopBar
          ? lockedBar.current
            ? {
                enabled: true,
                startS: lockedBar.current.startS,
                endS: lockedBar.current.endS,
              }
            : null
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
    engine,
    audioState,
    bpm,
    speed,
    loop,
    loopBar,
    loopStart,
    loopEnd,
    durationS,
    metro,
    session.beatsPerBar,
    session.beatUnit,
  ])

  useEffect(() => {
    if (engine) {
      return
    }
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
  }, [engine, metro, bpm, session.beatsPerBar, session.beatUnit])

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
    if (engine && audioState !== "ready") {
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

  const seekRatio = (ratio: number) => {
    const next = clampTime(Math.max(0, Math.min(1, ratio)) * durationS, durationS)
    if (engine && audioRef.current) {
      audioRef.current.currentTime = next
    }
    setTimeS(next)
    if (loopBar) {
      lockBarFrom(next)
    }
  }

  const updateLoopBar = (value: boolean | ((current: boolean) => boolean)) => {
    setLoopBar((current) => {
      const next = typeof value === "function" ? value(current) : value
      if (next) {
        const now =
          engine && audioRef.current ? audioRef.current.currentTime : timeRef.current
        lockBarFrom(now)
      } else {
        clearLockedBar()
      }
      return next
    })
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
    audioState,
    audioError,
    preservesPitch,
    engine,
    setBpm: (value: number) => {
      const next = clampBpm(value)
      setBpmState(next)
      if (loopBar) {
        const now =
          engine && audioRef.current ? audioRef.current.currentTime : timeRef.current
        lockedBar.current = barLoopBounds(
          now,
          durationS,
          next,
          session.beatsPerBar,
          session.beatUnit,
        )
      }
    },
    setSpeed: setSpeedState,
    setLoop,
    setLoopBar: updateLoopBar,
    setLoopStart,
    setLoopEnd,
    setMetro,
    seekRatio,
    togglePlay,
  }
}

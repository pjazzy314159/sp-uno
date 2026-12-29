import { useEffect, useRef, useState } from "react"
import { playClick } from "./audio.ts"
import {
  applyPlaybackRate,
  barLoopBounds,
  clampTime,
  loopBounds,
  wrapAudioLoop,
} from "./audio-playback.ts"
import { seekTimeFromRatio } from "./seek.ts"
import {
  advanceClock,
  beatSeconds,
  clampBpm,
  sessionDuration,
} from "./playback-clock.ts"
import {
  applySafePlaybackRate,
  effectivePracticeBpm,
  matchingPendingOrActive,
  matchingUnavailableReason,
  metronomeBpm,
  sourceBpmReliable,
  tempoMatchingAvailable,
  timelineGridBpm,
} from "./tempo-model.ts"
import type { PlaybackSpeed, StageSession } from "./types.ts"

export function usePlayback(session: StageSession) {
  const engine = session.source === "engine"
  const sourceReliable = engine && sourceBpmReliable(session)
  const sourceBpm = sourceReliable ? session.bpm : null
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
  const [pitchCapability, setPitchCapability] = useState<
    "unknown" | "supported" | "unsupported"
  >("unknown")
  const [tempoError, setTempoError] = useState<string | null>(null)
  const frame = useRef<number | null>(null)
  const lastStamp = useRef<number | null>(null)
  const countTimer = useRef<number | null>(null)
  const metroTimer = useRef<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const lastBeat = useRef<number>(-1)
  const lockedBar = useRef<{ startS: number; endS: number } | null>(null)
  const timeRef = useRef(0)
  const seekingRef = useRef(false)
  const matching = tempoMatchingAvailable(session, preservesPitch)
  const validateMatching = matchingPendingOrActive(session, pitchCapability)
  const playbackRate =
    applySafePlaybackRate(
      bpm,
      sourceBpm ?? session.bpm,
      speed,
      matching,
    ) ?? speed
  const gridBpm = timelineGridBpm(session)
  const metroGridBpm = metronomeBpm(session, bpm)
  const countBpm =
    matching && sourceBpm !== null
      ? effectivePracticeBpm(sourceBpm, playbackRate)
      : bpm

  const lockBarFrom = (time: number) => {
    lockedBar.current = barLoopBounds(
      time,
      durationS,
      gridBpm,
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
    const safeRate = applySafePlaybackRate(
      bpm,
      sourceBpm ?? session.bpm,
      speed,
      matchingPendingOrActive(session, pitchCapability),
    )
    if (safeRate === null) {
      setBpmState(session.bpm)
      setSpeedState(1)
      setTempoError(
        "The selected practice tempo is outside the supported 0.50x-1.50x playback range.",
      )
      return
    }
    const appliedRate = matching ? safeRate : speed
    const pitch = applyPlaybackRate(audio, appliedRate)
    setPreservesPitch(pitch.preservesPitch)
    setPitchCapability(pitch.preservesPitch ? "supported" : "unsupported")
  }, [engine, bpm, speed, audioState, matching, pitchCapability, session, sourceBpm])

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
          gridBpm,
          session.beatsPerBar,
          session.beatUnit,
        )
      }
      const tick = () => {
        if (seekingRef.current) {
          frame.current = window.requestAnimationFrame(tick)
          return
        }
        const bounds = loopBar
          ? lockedBar.current
          : loop
            ? loopBounds(durationS, loopStart, loopEnd)
            : null
        const next = wrapAudioLoop(audio.currentTime, durationS, bounds)
        if (bounds && next !== audio.currentTime) {
          audio.currentTime = next
          if (audio.paused) {
            void audio.play().catch(() => {
              setPlaying(false)
              setAudioError("The browser blocked WAV playback.")
              setAudioState("error")
            })
          }
        }
        setTimeS(next)
        if (metro) {
          const beat = Math.floor(next / beatSeconds(metroGridBpm, session.beatUnit))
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
      if (seekingRef.current) {
        lastStamp.current = stamp
        frame.current = window.requestAnimationFrame(tick)
        return
      }
      const previous = lastStamp.current ?? stamp
      lastStamp.current = stamp
      const deltaS = (stamp - previous) / 1000
      setTimeS((current) => {
        if (loopBar && !lockedBar.current) {
          lockedBar.current = barLoopBounds(
            current,
            durationS,
            gridBpm,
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
    gridBpm,
    metroGridBpm,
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
    }, beatSeconds(countBpm, session.beatUnit) * 1000)
  }

  const applySeekTime = (timeS: number) => {
    const next = clampTime(timeS, durationS)
    if (engine && audioRef.current) {
      audioRef.current.currentTime = next
    }
    timeRef.current = next
    setTimeS(next)
    if (loopBar) {
      lockBarFrom(next)
    }
  }

  const seekRatio = (ratio: number) => {
    applySeekTime(seekTimeFromRatio(ratio, durationS))
  }

  const seekTime = (timeS: number) => {
    applySeekTime(timeS)
  }

  const beginSeek = () => {
    seekingRef.current = true
  }

  const endSeek = () => {
    seekingRef.current = false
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

  const tryPracticeBpm = (value: number) => {
    const next = clampBpm(value)
    if (validateMatching && sourceBpm !== null) {
      const rate = applySafePlaybackRate(next, sourceBpm, speed, true)
      if (rate === null) {
        setTempoError(
          `Practice ${next} BPM at ${speed}x is outside the supported 0.50x-1.50x playback range.`,
        )
        return
      }
    }
    setTempoError(null)
    setBpmState(next)
  }

  const trySpeed = (value: PlaybackSpeed) => {
    if (validateMatching && sourceBpm !== null) {
      const rate = applySafePlaybackRate(bpm, sourceBpm, value, true)
      if (rate === null) {
        setTempoError(
          `Practice ${bpm} BPM at ${value}x is outside the supported 0.50x-1.50x playback range.`,
        )
        return
      }
    }
    setTempoError(null)
    setSpeedState(value)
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
    sourceBpm,
    sourceReliable,
    matching,
    playbackRate,
    gridBpm,
    tempoError,
    matchingReason: matchingUnavailableReason(session),
    setBpm: tryPracticeBpm,
    setSpeed: trySpeed,
    setLoop,
    setLoopBar: updateLoopBar,
    setLoopStart,
    setLoopEnd,
    setMetro,
    seekRatio,
    seekTime,
    beginSeek,
    endSeek,
    togglePlay,
  }
}

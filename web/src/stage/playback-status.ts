export function playbackStatusMessage(options: {
  engine: boolean
  audioState: "idle" | "loading" | "ready" | "error"
  audioError: string | null
  matching: boolean
  matchingReason: string | null
  preservesPitch: boolean
  sourceBpm: number | null
  practiceBpm: number
  speed: number
  playbackRate: number
}): string {
  if (!options.engine) {
    return "Mock clock. Engine WAV playback is not connected."
  }
  if (options.audioState === "loading") {
    return "Loading the session WAV."
  }
  if (options.audioError) {
    return options.audioError
  }
  if (options.matching) {
    return `WAV playback. Source ${options.sourceBpm} BPM. Practice ${options.practiceBpm} BPM. Speed ${options.speed}x. Effective ${options.playbackRate.toFixed(2)}x. Pitch preservation is on.`
  }
  if (options.matchingReason) {
    return options.matchingReason
  }
  if (options.preservesPitch) {
    return `WAV playback. Practice ${options.practiceBpm} BPM changes the metronome only. Speed ${options.speed}x.`
  }
  return "This browser cannot preserve pitch while changing playback rate. Practice BPM does not change the WAV."
}

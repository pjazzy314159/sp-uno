let audioContext: AudioContext | null = null

export function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext()
  }
  return audioContext
}

export function playTone(hz: number, durationS = 1.1, gainValue = 0.08) {
  try {
    const context = getAudioContext()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.frequency.value = hz
    gain.gain.value = gainValue
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start()
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + durationS)
    oscillator.stop(context.currentTime + durationS + 0.05)
  } catch {
    // Headless or blocked audio should not break the practice clock.
  }
}

export function playClick(accent: boolean) {
  playTone(accent ? 1400 : 1000, 0.04, accent ? 0.07 : 0.04)
}

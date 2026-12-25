/** Engine contract. The React UI does not process hops. */
export const SAMPLE_RATE_HZ = 48_000
export const HOP_SAMPLES = 480
export const SAMPLE_DTYPE = "f32"
export const MAX_FRET = 19
export const TAB_COLUMNS = 8
export const TAB_BAR_WRAP_MIN = 4
export const FRETBOARD_MIN_WIDTH_PX = 880
export const BPM_MIN = 40
export const BPM_MAX = 240
export const CAPO_MIN = 0
export const CAPO_MAX = 7
export const HAND_BOX_FRETS = 4
export const STRING_COUNT = 6
/** C-based MIDI for Hear scale. MIDI 48 is C3. MIDI 52 is E3. */
export const SCALE_PLAYBACK_C3_MIDI = 48

export const STRING_LABELS_HIGH_TO_LOW = ["e", "B", "G", "D", "A", "E"] as const

export const PITCH_CLASS_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const

export const OPEN_STRING_TONES = [
  { name: "E2", hz: 82.41 },
  { name: "A2", hz: 110.0 },
  { name: "D3", hz: 146.83 },
  { name: "G3", hz: 196.0 },
  { name: "B3", hz: 246.94 },
  { name: "E4", hz: 329.63 },
] as const

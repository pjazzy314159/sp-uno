export type SessionSource = "mock" | "engine"

export type TuningId = "standard" | "dropd" | "dadgad"

export type PlaybackSpeed = 0.75 | 1 | 1.25

/** Matches `stage.rs` `note_json`. Display string 1 is high E. */
export type StageNote = {
  name: string
  midi: number
  string: number
  fret: number
  ok: boolean
  hz: string
  when: string
  conf: string
  t_on_s: number
  dur_s: number
  alts: Array<[number, number]>
}

export type StageSession = {
  source: SessionSource
  title: string
  bpm: number
  meter: string
  beatsPerBar: number
  beatUnit: number
  scaleHint: string
  tuningId: TuningId
  capo: number
  audioUrl: string | null
  asciiTab: string
  notes: StageNote[]
  durationS: number
  schemaVersion: number
  sampleRate: number
  hop: number
  bpmConfidence: number
  bpmLocked: boolean
  tempoLine: string
}

export type EngineStagePayload = {
  notes: StageNote[]
  bpm: number
  meter: string
  audioUrl: string | null
  asciiTab: string
  scaleLine?: string
  tempoLine?: string
  title?: string
  tuningId?: TuningId
  capo?: number
}

export type DisplayPosition = {
  string: number
  fret: number
}

export type ScaleMatch = {
  name: string
  root: number
  steps: number[]
  leftover: string[]
  label: string
  heardCount: number
}

export type TabCell = {
  text: string
  noteIndex: number
  weak: boolean
  current: boolean
  muted: boolean
}

export type TabRow = {
  label: string
  cells: TabCell[]
}

export type TabLine = {
  startIndex: number
  names: TabCell[]
  rows: TabRow[]
  barBefore: boolean[]
}

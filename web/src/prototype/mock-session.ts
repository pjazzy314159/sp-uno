export type MockNote = {
  name: string
  midi: number
  string: number
  fret: number
  ok: boolean
  tOnS: number
}

export const MOCK_SESSION = {
  source: "mock",
  title: "Mock practice phrase",
  bpm: 96,
  meter: "4/4",
  scale: "E minor pentatonic",
  scaleNotes: ["E", "G", "A", "B", "D"],
  tuning: "Standard EADGBE",
  notes: [
    { name: "E2", midi: 40, string: 6, fret: 0, ok: true, tOnS: 0.0 },
    { name: "G2", midi: 43, string: 6, fret: 3, ok: true, tOnS: 0.5 },
    { name: "A2", midi: 45, string: 5, fret: 0, ok: true, tOnS: 1.0 },
    { name: "B2", midi: 47, string: 5, fret: 2, ok: true, tOnS: 1.5 },
    { name: "D3", midi: 50, string: 4, fret: 0, ok: true, tOnS: 2.0 },
    { name: "E3", midi: 52, string: 4, fret: 2, ok: true, tOnS: 2.5 },
    { name: "?", midi: 0, string: 0, fret: 0, ok: false, tOnS: 3.0 },
    { name: "G3", midi: 55, string: 3, fret: 0, ok: true, tOnS: 3.5 },
  ] satisfies MockNote[],
}

export const STRING_LABELS = ["e", "B", "G", "D", "A", "E"] as const

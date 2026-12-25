import { formatHz, guitarPositions, midiName } from "./guitar.ts"
import { asciiTabFromNotes } from "./tab-model.ts"
import type { StageNote, StageSession } from "./types.ts"

function note(
  midi: number,
  stringNumber: number,
  fret: number,
  tOnS: number,
  ok = true,
): StageNote {
  return {
    name: ok ? midiName(midi) : "?",
    midi: ok ? midi : 0,
    string: ok ? stringNumber : 0,
    fret: ok ? fret : 0,
    ok,
    hz: ok ? formatHz(midi) : "0.00",
    when: `${tOnS.toFixed(2)}s`,
    conf: ok ? "0.92" : "0.31",
    t_on_s: tOnS,
    dur_s: 0.4,
    alts: ok ? guitarPositions(midi).map((pos) => [pos.string, pos.fret]) : [],
  }
}

const NOTES: StageNote[] = [
  note(40, 6, 0, 0.0),
  note(43, 6, 3, 0.5),
  note(45, 5, 0, 1.0),
  note(47, 5, 2, 1.5),
  note(50, 4, 0, 2.0),
  note(52, 4, 2, 2.5),
  note(0, 0, 0, 3.0, false),
  note(55, 3, 0, 3.5),
]

export const MOCK_SESSION: StageSession = {
  source: "mock",
  title: "Mock practice phrase",
  bpm: 96,
  meter: "4/4",
  beatsPerBar: 4,
  beatUnit: 4,
  scaleHint: "E minor pentatonic",
  tuningId: "standard",
  capo: 0,
  audioUrl: null,
  asciiTab: asciiTabFromNotes(NOTES, "standard", 0),
  notes: NOTES,
  durationS: 3.95,
  schemaVersion: 0,
  sampleRate: 48_000,
  hop: 480,
  bpmConfidence: 0,
  bpmLocked: false,
  tempoLine: "96 BPM  4/4",
}

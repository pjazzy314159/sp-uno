import { Button } from "@/components/ui/button"
import { playTone } from "../audio.ts"
import { midiName, midiToHz, openMidi } from "../guitar.ts"
import type { TuningId } from "../types.ts"

type TunerPanelProps = {
  open: boolean
  tuningId: TuningId
  capo: number
}

export function TunerPanel({ open, tuningId, capo }: TunerPanelProps) {
  if (!open) {
    return null
  }
  const opens = openMidi(tuningId, capo)
  return (
    <section
      id="tune-panel"
      className="border-b border-border py-3"
      aria-label="Tuner"
    >
      <h2 className="text-base font-semibold">Open-string tuner</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Reference tones for the current instrument tuning and capo. Local
        synthesis, not engine audio.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {opens.map((midi) => (
          <Button
            key={midi}
            type="button"
            variant="outline"
            size="lg"
            onClick={() => playTone(midiToHz(midi))}
          >
            {midiName(midi)}
          </Button>
        ))}
      </div>
    </section>
  )
}

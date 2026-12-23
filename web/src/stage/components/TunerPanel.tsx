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
    <section id="tune-panel" className="mt-4 rounded-lg border border-border p-3" aria-label="Tuner">
      <h2 className="text-base font-semibold">Tuner</h2>
      <p className="text-sm text-muted-foreground">
        Reference tones for open strings. Local synthesis, not engine audio.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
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

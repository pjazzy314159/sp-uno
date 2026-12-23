import { Button } from "@/components/ui/button"
import { CAPO_MAX, CAPO_MIN } from "../constants.ts"
import type { TuningId } from "../types.ts"

type PracticeSettingsProps = {
  tuningId: TuningId
  capo: number
  practice: boolean
  liveStatus: string
  onTuning: (tuningId: TuningId) => void
  onCapo: (capo: number) => void
  onPracticeToggle: () => void
  onSaveLine: () => void
}

export function PracticeSettings({
  tuningId,
  capo,
  practice,
  liveStatus,
  onTuning,
  onCapo,
  onPracticeToggle,
  onSaveLine,
}: PracticeSettingsProps) {
  return (
    <section className="mt-4 flex flex-wrap items-end gap-3" aria-label="Practice settings">
      <label className="flex flex-col gap-1 text-sm">
        Tuning
        <select
          id="tuning"
          aria-label="Tuning"
          className="min-h-9 min-w-28 rounded-lg border border-border bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          value={tuningId}
          onChange={(event) => onTuning(event.target.value as TuningId)}
        >
          <option value="standard">Standard</option>
          <option value="dropd">Drop D</option>
          <option value="dadgad">DADGAD</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Capo
        <select
          id="capo"
          aria-label="Capo"
          className="min-h-9 min-w-28 rounded-lg border border-border bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          value={String(capo)}
          onChange={(event) => onCapo(Number(event.target.value))}
        >
          {Array.from({ length: CAPO_MAX - CAPO_MIN + 1 }, (_, capoValue) => (
            <option key={capoValue} value={capoValue}>
              {capoValue}
            </option>
          ))}
        </select>
      </label>
      <Button
        id="practice"
        type="button"
        variant={practice ? "default" : "outline"}
        size="lg"
        aria-pressed={practice}
        onClick={onPracticeToggle}
      >
        Practice
      </Button>
      <Button id="save-line" type="button" variant="outline" size="lg" onClick={onSaveLine}>
        Save line
      </Button>
      <p className="text-sm text-muted-foreground">{liveStatus}</p>
    </section>
  )
}

import { Button } from "@/components/ui/button"
import { CAPO_MAX, CAPO_MIN } from "../constants.ts"
import type { TuningId } from "../types.ts"

type PracticeSettingsProps = {
  tuningId: TuningId
  capo: number
  practice: boolean
  onTuning: (tuningId: TuningId) => void
  onCapo: (capo: number) => void
  onPracticeToggle: () => void
  onSaveLine: () => void
}

const selectClass =
  "min-h-9 min-w-32 rounded-lg border border-border bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function PracticeSettings({
  tuningId,
  capo,
  practice,
  onTuning,
  onCapo,
  onPracticeToggle,
  onSaveLine,
}: PracticeSettingsProps) {
  return (
    <section
      className="flex flex-wrap items-end gap-3 border-t border-border pt-4"
      aria-label="Instrument settings"
    >
      <label className="flex flex-col gap-1 text-sm">
        Instrument tuning
        <select
          id="tuning"
          aria-label="Instrument tuning"
          className={selectClass}
          value={tuningId}
          onChange={(event) => onTuning(event.target.value as TuningId)}
        >
          <option value="standard">Standard EADGBE</option>
          <option value="dropd">Drop D</option>
          <option value="dadgad">DADGAD</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Capo
        <select
          id="capo"
          aria-label="Capo"
          className={`${selectClass} min-w-20`}
          value={String(capo)}
          onChange={(event) => onCapo(Number(event.target.value))}
        >
          {Array.from({ length: CAPO_MAX - CAPO_MIN + 1 }, (_, capoValue) => (
            <option key={capoValue} value={capoValue}>
              {capoValue === 0 ? "None" : `Fret ${capoValue}`}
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
        Practice mute
      </Button>
      <Button id="save-line" type="button" variant="outline" size="lg" onClick={onSaveLine}>
        Save line
      </Button>
    </section>
  )
}

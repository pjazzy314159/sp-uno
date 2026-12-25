import { Button } from "@/components/ui/button"
import { playTone } from "../audio.ts"
import { PITCH_CLASS_NAMES } from "../constants.ts"
import { midiToHz } from "../guitar.ts"
import { scaleDegree, scalePlaybackMidis } from "../scale.ts"
import type { ScaleMatch } from "../types.ts"

type ScalePanelProps = {
  scale: ScaleMatch
  boxLo: number
  boxHi: number
  nextLo: number | null
}

export function ScalePanel({ scale, boxLo, boxHi, nextLo }: ScalePanelProps) {
  const pending = scale.steps.length === 0
  const playScale = () => {
    if (pending) {
      return
    }
    scalePlaybackMidis(scale.root, scale.steps).forEach((midi, index) => {
      window.setTimeout(() => {
        playTone(midiToHz(midi))
      }, index * 280)
    })
  }

  if (pending) {
    return (
      <section aria-label="Scale">
        <h2 className="text-base font-semibold">Scale pending</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Heard {scale.heardCount} of 3 pitch classes. The scale stays unnamed
          until three different notes are played.
        </p>
      </section>
    )
  }

  return (
    <section aria-label="Scale">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{scale.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Root {PITCH_CLASS_NAMES[scale.root]} · hand frets {boxLo}-{boxHi}
            {nextLo !== null && nextLo !== boxLo
              ? ` · next box ${nextLo}-${nextLo + 4}`
              : ""}
          </p>
        </div>
        <Button type="button" variant="outline" size="lg" onClick={playScale}>
          Hear scale
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {scale.steps.map((step) => {
          const pc = (scale.root + step) % 12
          const root = step === 0
          return (
            <span
              key={`${pc}-${step}`}
              className={`min-w-10 rounded-lg px-2 py-1 text-center font-mono text-sm ${root ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}
            >
              {PITCH_CLASS_NAMES[pc]} {scaleDegree(step)}
            </span>
          )
        })}
      </div>
      {scale.leftover.length > 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Outside the scale: {scale.leftover.join(", ")}
        </p>
      ) : null}
    </section>
  )
}

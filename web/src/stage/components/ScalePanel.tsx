import { playTone } from "../audio.ts"
import { PITCH_CLASS_NAMES } from "../constants.ts"
import { midiToHz } from "../guitar.ts"
import { scaleDegree } from "../scale.ts"
import type { ScaleMatch } from "../types.ts"

type ScalePanelProps = {
  scale: ScaleMatch
  boxLo: number
  boxHi: number
  nextLo: number | null
}

export function ScalePanel({ scale, boxLo, boxHi, nextLo }: ScalePanelProps) {
  const playScale = () => {
    if (scale.steps.length === 0) {
      return
    }
    const rootMidi = 52 + scale.root
    scale.steps.forEach((step, index) => {
      window.setTimeout(() => {
        playTone(midiToHz(rootMidi + step))
      }, index * 280)
    })
  }

  return (
    <section
      className="rounded-lg border border-border p-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      aria-label="Scale"
      tabIndex={0}
      onClick={playScale}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          playScale()
        }
      }}
    >
      <h2 className="text-base font-semibold">
        {scale.steps.length === 0 ? "Scale incomplete" : scale.name}
      </h2>
      <p className="text-sm text-muted-foreground">
        {scale.steps.length === 0
          ? "Need three pitch classes before the scale is named."
          : `Tonic ${PITCH_CLASS_NAMES[scale.root]} · ${scale.label} · box frets ${boxLo}-${boxHi}`}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {scale.steps.map((step) => {
          const pc = (scale.root + step) % 12
          return (
            <span
              key={`${pc}-${step}`}
              className={`min-w-8 rounded-lg border px-2 py-1 text-center font-mono text-sm ${step === 0 ? "border-primary text-primary" : "border-border"}`}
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
      {nextLo !== null && nextLo !== boxLo ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Next box frets {nextLo}-{nextLo + 4}
        </p>
      ) : null}
      <p className="mt-2 text-sm text-muted-foreground">
        Scale follows the notes already played. Click the card to hear local reference tones.
      </p>
    </section>
  )
}

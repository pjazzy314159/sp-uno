import { Minus, Pause, Play, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import type { PlaybackSpeed } from "../types.ts"

type TransportBarProps = {
  playLabel: string
  playing: boolean
  timeS: number
  durationS: number
  loop: boolean
  loopBar: boolean
  loopStart: number
  loopEnd: number
  speed: PlaybackSpeed
  bpm: number
  meter: string
  metro: boolean
  practice: boolean
  playbackNote: string
  onPlayToggle: () => void
  onSeek: (ratio: number) => void
  onSeekStart: () => void
  onSeekEnd: () => void
  onLoopToggle: () => void
  onLoopBarToggle: () => void
  onLoopStart: (ratio: number) => void
  onLoopEnd: (ratio: number) => void
  onSpeed: (speed: PlaybackSpeed) => void
  onBpm: (bpm: number) => void
  onMetroToggle: () => void
  onPracticeToggle: () => void
}

const selectClass =
  "min-h-9 rounded-lg border border-border bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

export function TransportBar({
  playLabel,
  playing,
  timeS,
  durationS,
  loop,
  loopBar,
  loopStart,
  loopEnd,
  speed,
  bpm,
  meter,
  metro,
  practice,
  playbackNote,
  onPlayToggle,
  onSeek,
  onSeekStart,
  onSeekEnd,
  onLoopToggle,
  onLoopBarToggle,
  onLoopStart,
  onLoopEnd,
  onSpeed,
  onBpm,
  onMetroToggle,
  onPracticeToggle,
}: TransportBarProps) {
  const ratio = durationS > 0 ? Math.round((timeS / durationS) * 1000) : 0

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {playbackNote}
      </p>

      <section aria-label="Playback and seeking" className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Playback</h2>
        <div className="flex items-center gap-3">
          <Button
            id="play"
            type="button"
            size="lg"
            className="bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
            onClick={onPlayToggle}
          >
            {playing ? <Pause /> : <Play />}
            {playLabel}
          </Button>
          <Slider
            aria-label="Seek"
            value={[ratio]}
            min={0}
            max={1000}
            step={1}
            onValueChange={(value) => onSeek((value[0] ?? 0) / 1000)}
            onPointerDown={onSeekStart}
            onPointerUp={onSeekEnd}
            onPointerCancel={onSeekEnd}
            onLostPointerCapture={onSeekEnd}
            className="min-h-8 flex-1"
          />
          <span className="w-24 text-right font-mono text-sm text-muted-foreground">
            {timeS.toFixed(2)} / {durationS.toFixed(2)}
          </span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="Loop configuration" className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Loop</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              id="loop"
              type="button"
              variant={loop ? "default" : "outline"}
              size="lg"
              aria-pressed={loop}
              onClick={onLoopToggle}
            >
              Loop
            </Button>
            <Button
              id="loop-bar"
              type="button"
              variant={loopBar ? "default" : "outline"}
              size="lg"
              aria-pressed={loopBar}
              onClick={onLoopBarToggle}
            >
              Loop bar
            </Button>
          </div>
          <label className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
            <span className="w-4">A</span>
            <Slider
              aria-label="Loop range"
              value={[
                Math.round(loopStart * 1000),
                Math.round(loopEnd * 1000),
              ]}
              min={0}
              max={1000}
              step={1}
              onValueChange={(value) => {
                onLoopStart((value[0] ?? 0) / 1000)
                onLoopEnd((value[1] ?? 1000) / 1000)
              }}
            />
            <span className="w-4">B</span>
          </label>
        </section>

        <section aria-label="Tempo and speed" className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Tempo</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-9 items-center gap-2 text-sm">
              Speed
              <select
                id="speed"
                aria-label="Speed"
                className={selectClass}
                value={String(speed)}
                onChange={(event) =>
                  onSpeed(Number(event.target.value) as PlaybackSpeed)
                }
              >
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-w-9"
              aria-label="Tempo down"
              onClick={() => onBpm(bpm - 1)}
            >
              <Minus />
            </Button>
            <span className="min-w-24 text-center text-sm font-medium">Practice {bpm} BPM</span>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-w-9"
              aria-label="Tempo up"
              onClick={() => onBpm(bpm + 1)}
            >
              <Plus />
            </Button>
            <span className="text-sm text-muted-foreground">{meter}</span>
          </div>
        </section>
      </div>

      <section aria-label="Metronome and practice" className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Practice</h2>
        <div className="flex flex-wrap items-center gap-2">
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
          <Button
            id="metro"
            type="button"
            variant={metro ? "default" : "outline"}
            size="lg"
            aria-pressed={metro}
            onClick={onMetroToggle}
          >
            Metro
          </Button>
        </div>
        <p id="live-availability" className="text-sm text-muted-foreground">
          Live input is not available on this React page. Use the generated
          stage HTML with sp-uno stage-live.
        </p>
      </section>
    </div>
  )
}

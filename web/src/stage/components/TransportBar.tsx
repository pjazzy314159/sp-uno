import { Pause, Play } from "lucide-react"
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
  live: boolean
  onPlayToggle: () => void
  onSeek: (ratio: number) => void
  onLoopToggle: () => void
  onLoopBarToggle: () => void
  onLoopStart: (ratio: number) => void
  onLoopEnd: (ratio: number) => void
  onSpeed: (speed: PlaybackSpeed) => void
  onBpm: (bpm: number) => void
  onMetroToggle: () => void
  onLiveToggle: () => void
}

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
  live,
  onPlayToggle,
  onSeek,
  onLoopToggle,
  onLoopBarToggle,
  onLoopStart,
  onLoopEnd,
  onSpeed,
  onBpm,
  onMetroToggle,
  onLiveToggle,
}: TransportBarProps) {
  const ratio = durationS > 0 ? Math.round((timeS / durationS) * 1000) : 0

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Mock clock. Engine WAV playback is not connected.
      </p>
      <div className="flex items-center gap-3">
        <Button id="play" type="button" size="lg" onClick={onPlayToggle}>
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
          className="flex-1"
        />
        <span className="w-24 text-right font-mono text-sm text-muted-foreground">
          {timeS.toFixed(2)} / {durationS.toFixed(2)}
        </span>
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <label className="flex min-h-8 flex-1 items-center gap-2 text-sm text-muted-foreground">
          A
          <Slider
            aria-label="Loop start"
            value={[Math.round(loopStart * 1000)]}
            min={0}
            max={1000}
            step={1}
            onValueChange={(value) => onLoopStart((value[0] ?? 0) / 1000)}
          />
        </label>
        <label className="flex min-h-8 flex-1 items-center gap-2 text-sm text-muted-foreground">
          B
          <Slider
            aria-label="Loop end"
            value={[Math.round(loopEnd * 1000)]}
            min={0}
            max={1000}
            step={1}
            onValueChange={(value) => onLoopEnd((value[0] ?? 1000) / 1000)}
          />
        </label>
      </div>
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
        <label className="flex min-h-9 items-center gap-2 text-sm">
          Speed
          <select
            id="speed"
            aria-label="Speed"
            className="min-h-9 rounded-lg border border-border bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            value={String(speed)}
            onChange={(event) => onSpeed(Number(event.target.value) as PlaybackSpeed)}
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
          -
        </Button>
        <span className="min-w-16 text-center text-sm font-medium">{bpm} BPM</span>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="min-w-9"
          aria-label="Tempo up"
          onClick={() => onBpm(bpm + 1)}
        >
          +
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
        <Button
          id="live"
          type="button"
          variant={live ? "default" : "outline"}
          size="lg"
          aria-pressed={live}
          onClick={onLiveToggle}
        >
          Live
        </Button>
        <span className="text-sm text-muted-foreground">{meter}</span>
      </div>
    </div>
  )
}

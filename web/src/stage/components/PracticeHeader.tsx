import { Button } from "@/components/ui/button"

type PracticeHeaderProps = {
  tunerOpen: boolean
  mirror: boolean
  developerOpen: boolean
  onTunerToggle: () => void
  onMirrorToggle: () => void
  onDeveloperToggle: () => void
}

export function PracticeHeader({
  tunerOpen,
  mirror,
  developerOpen,
  onTunerToggle,
  onMirrorToggle,
  onDeveloperToggle,
}: PracticeHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-border py-2">
      <div className="mr-auto">
        <p className="text-base font-semibold tracking-tight">SP-Uno</p>
        <p className="text-sm text-muted-foreground">Stage practice</p>
      </div>
      <Button
        id="tune-toggle"
        type="button"
        variant={tunerOpen ? "default" : "outline"}
        size="lg"
        aria-pressed={tunerOpen}
        aria-controls="tune-panel"
        onClick={onTunerToggle}
      >
        Tuner
      </Button>
      <Button
        id="mirror"
        type="button"
        variant={mirror ? "default" : "outline"}
        size="lg"
        aria-pressed={mirror}
        onClick={onMirrorToggle}
      >
        Mirror
      </Button>
      <Button
        id="dev-toggle"
        type="button"
        variant={developerOpen ? "default" : "outline"}
        size="lg"
        aria-pressed={developerOpen}
        aria-controls="dev-panel"
        onClick={onDeveloperToggle}
      >
        Developer
      </Button>
    </header>
  )
}

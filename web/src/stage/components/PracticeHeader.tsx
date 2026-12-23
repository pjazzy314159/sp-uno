import { Button } from "@/components/ui/button"

type PracticeHeaderProps = {
  tuneOpen: boolean
  mirror: boolean
  developerOpen: boolean
  onTuneToggle: () => void
  onMirrorToggle: () => void
  onDeveloperToggle: () => void
}

export function PracticeHeader({
  tuneOpen,
  mirror,
  developerOpen,
  onTuneToggle,
  onMirrorToggle,
  onDeveloperToggle,
}: PracticeHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
      <p className="mr-auto text-base font-semibold tracking-tight">SP-Uno</p>
      <Button
        id="tune-toggle"
        type="button"
        variant={tuneOpen ? "default" : "outline"}
        size="lg"
        aria-pressed={tuneOpen}
        onClick={onTuneToggle}
      >
        Tune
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
        onClick={onDeveloperToggle}
      >
        Developer
      </Button>
    </header>
  )
}

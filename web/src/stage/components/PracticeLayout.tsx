import type { ReactNode } from "react"

type PracticeLayoutProps = {
  banner: ReactNode
  header: ReactNode
  readout: ReactNode
  settings?: ReactNode
  scale: ReactNode
  fretboard: ReactNode
  tab: ReactNode
  tuner?: ReactNode
  developer?: ReactNode
  transport: ReactNode
}

export function PracticeLayout({
  banner,
  header,
  readout,
  settings,
  scale,
  fretboard,
  tab,
  tuner,
  developer,
  transport,
}: PracticeLayoutProps) {
  return (
    <div className="dark flex min-h-svh flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-3 md:px-6 md:pt-4">
        {banner}
        {header}
        {tuner}
        {developer}
        {readout}
        {settings}
        <div className="mt-5 flex flex-col gap-5">
          {scale}
          {fretboard}
        </div>
        <div className="mt-6">{tab}</div>
      </div>
      <div
        id="transport-region"
        className="mt-8 border-t border-border bg-background px-4 py-4 md:px-6"
      >
        <div className="mx-auto w-full max-w-5xl">{transport}</div>
      </div>
    </div>
  )
}

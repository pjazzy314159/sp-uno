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
    <div className="stage-practice dark flex min-h-svh flex-col bg-background text-foreground">
      <div className="stage-main mx-auto flex w-full max-w-[80rem] flex-1 flex-col px-4 pt-3 md:px-6 md:pt-4">
        {banner}
        {header}
        {tuner}
        {developer}
        {settings}
        {readout}
        <div className="stage-stack mt-4 flex flex-col gap-4">
          {scale}
          {fretboard}
        </div>
        <div className="stage-tab mt-5">{tab}</div>
      </div>
      <div
        id="transport-region"
        className="stage-transport mt-6 border-t border-border bg-background px-4 py-4 md:px-6"
      >
        <div className="mx-auto w-full max-w-[80rem]">{transport}</div>
      </div>
    </div>
  )
}

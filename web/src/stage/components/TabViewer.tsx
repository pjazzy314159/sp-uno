import type { TabLine } from "../types.ts"

type TabViewerProps = {
  lines: TabLine[]
  currentIndex: number
}

export function TabViewer({ lines, currentIndex }: TabViewerProps) {
  if (lines.length === 0) {
    return (
      <section className="mt-4" aria-label="Tab">
        <h2 className="mb-2 text-base font-semibold">Tab</h2>
        <p className="rounded-lg border border-border p-3 text-sm text-muted-foreground">
          No notes on this pass.
        </p>
      </section>
    )
  }

  return (
    <section className="mt-4" aria-label="Tab">
      <h2 className="mb-2 text-base font-semibold">Tab</h2>
      <div className="space-y-3">
        {lines.map((line) => {
          const currentOffset = line.names.findIndex(
            (cell) => cell.noteIndex === currentIndex,
          )
          return (
            <div
              key={line.startIndex}
              className="relative overflow-x-auto rounded-lg border border-border p-3 font-mono text-base"
            >
              {currentOffset >= 0 ? (
                <div
                  className="pointer-events-none absolute top-3 bottom-3 w-0.5 bg-primary"
                  style={{
                    left: `calc(2.5rem + (${currentOffset} + 0.5) * ((100% - 2.5rem) / ${line.names.length}))`,
                  }}
                  aria-hidden="true"
                />
              ) : null}
              <div
                className="grid items-center gap-y-1"
                style={{
                  gridTemplateColumns: `1.5rem repeat(${line.names.length}, minmax(1.75rem, 1fr))`,
                }}
              >
                <span className="text-muted-foreground" />
                {line.names.map((cell) => (
                  <span
                    key={`name-${cell.noteIndex}`}
                    className={`text-center ${cell.current ? "font-semibold text-primary" : cell.weak ? "text-muted-foreground" : ""}`}
                  >
                    {cell.text}
                  </span>
                ))}
              </div>
              {line.rows.map((row) => (
                <div
                  key={`${line.startIndex}-${row.label}`}
                  className="grid items-center gap-y-1"
                  style={{
                    gridTemplateColumns: `1.5rem repeat(${row.cells.length}, minmax(1.75rem, 1fr))`,
                  }}
                >
                  <span className="text-muted-foreground">{row.label}</span>
                  {row.cells.map((cell) => (
                    <span
                      key={`${row.label}-${cell.noteIndex}`}
                      className={`text-center ${cell.current ? "font-semibold text-primary" : ""} ${cell.muted ? "text-muted-foreground" : ""}`}
                    >
                      {cell.text}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </section>
  )
}

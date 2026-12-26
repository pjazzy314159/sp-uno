import type { TabCell, TabLine } from "../types.ts"
import { TAB_COLUMNS } from "../constants.ts"
import { tabPlayheadLeft, tabStaffGridTemplate } from "../tab-layout.ts"

type TabViewerProps = {
  lines: TabLine[]
  currentIndex: number
}

function staffText(cell: TabCell): string {
  return cell.text === "-" ? "" : cell.text
}

function columnClass(cell: TabCell, barBefore: boolean): string {
  const parts = ["relative flex h-9 items-center justify-center"]
  if (barBefore) {
    parts.push("border-l border-foreground/50")
  }
  if (cell.current) {
    parts.push("bg-primary/15 text-foreground")
  } else if (cell.weak || cell.muted) {
    parts.push("text-muted-foreground")
  }
  return parts.join(" ")
}

export function TabViewer({ lines, currentIndex }: TabViewerProps) {
  if (lines.length === 0) {
    return (
      <section aria-label="Tab">
        <h2 className="mb-2 text-base font-semibold">Tab</h2>
        <p className="text-sm text-muted-foreground">No notes on this pass.</p>
      </section>
    )
  }

  const gridStyle = { gridTemplateColumns: tabStaffGridTemplate() }

  return (
    <section aria-label="Tab">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">Tab</h2>
        <p className="text-sm text-muted-foreground">High E on top unless mirrored</p>
      </div>
      <div className="space-y-4">
        {lines.map((line) => {
          const currentOffset = line.names.findIndex(
            (cell) => cell.noteIndex === currentIndex,
          )
          return (
            <div
              key={line.startIndex}
              className="relative overflow-x-auto rounded-lg border border-border bg-card px-3 py-3"
            >
              {currentOffset >= 0 ? (
                <div
                  className="pointer-events-none absolute top-3 bottom-3 w-0.5 bg-primary"
                  style={{ left: tabPlayheadLeft(currentOffset) }}
                  aria-hidden="true"
                />
              ) : null}
              <div className="grid items-end" style={gridStyle}>
                <span />
                {line.names.map((cell) => (
                  <span
                    key={`name-${cell.noteIndex}`}
                    className={`pb-1 text-center font-mono text-base ${cell.current ? "bg-primary/15 font-semibold text-foreground" : cell.weak ? "text-muted-foreground" : "text-foreground"}`}
                  >
                    {cell.text}
                  </span>
                ))}
                {Array.from({ length: TAB_COLUMNS - line.names.length }, (_, index) => (
                  <span key={`name-pad-${line.startIndex}-${index}`} />
                ))}
              </div>
              {line.rows.map((row) => (
                <div
                  key={`${line.startIndex}-${row.label}`}
                  className="relative grid items-center"
                  style={gridStyle}
                >
                  <span className="font-mono text-sm text-foreground">{row.label}</span>
                  <div
                    className="pointer-events-none absolute top-1/2 right-0 left-7 h-px bg-foreground/55"
                    aria-hidden="true"
                  />
                  {row.cells.map((cell, offset) => (
                    <span
                      key={`${row.label}-${cell.noteIndex}`}
                      className={columnClass(cell, line.barBefore[offset] ?? false)}
                    >
                      <span
                        className={`relative z-10 min-w-4 bg-card px-1 text-center font-mono text-base leading-none ${cell.current ? "bg-transparent font-semibold" : ""}`}
                      >
                        {staffText(cell)}
                      </span>
                    </span>
                  ))}
                  {Array.from({ length: TAB_COLUMNS - row.cells.length }, (_, index) => (
                    <span
                      key={`${row.label}-pad-${line.startIndex}-${index}`}
                      className="relative h-9"
                    />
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

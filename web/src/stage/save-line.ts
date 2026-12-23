import type { TabLine } from "./types.ts"

export function downloadTabLine(options: {
  scaleName: string
  scaleDesc: string
  scaleNotes: string
  line: TabLine | undefined
}) {
  const canvas = document.createElement("canvas")
  canvas.width = 720
  canvas.height = 280
  const context = canvas.getContext("2d")
  if (!context) {
    return
  }
  context.fillStyle = "#0A0A0A"
  context.fillRect(0, 0, 720, 280)
  context.fillStyle = "#FAFAFA"
  context.font = "20px Geist, sans-serif"
  context.fillText(options.scaleName || "Scale", 16, 32)
  context.fillStyle = "#A3A3A3"
  context.font = "13px Geist, sans-serif"
  context.fillText(options.scaleDesc || "", 16, 54)
  context.fillStyle = "#3B82F6"
  context.fillText(options.scaleNotes, 16, 78)
  context.fillStyle = "#FAFAFA"
  context.font = "14px Geist Mono, monospace"
  options.line?.rows.forEach((row, index) => {
    const cells = row.cells.map((cell) => cell.text).join(" ")
    context.fillText(`${row.label}  ${cells}`, 16, 120 + index * 22)
  })
  const link = document.createElement("a")
  link.href = canvas.toDataURL("image/png")
  link.download = "sp-uno-tab-line.png"
  link.click()
}

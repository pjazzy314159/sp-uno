import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright"

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(rootDir, "..")

function argValue(flag, fallback) {
  const index = process.argv.indexOf(flag)
  if (index === -1 || index === process.argv.length - 1) {
    return fallback
  }
  return process.argv[index + 1]
}

function parseRgb(input) {
  const match = String(input).match(/rgba?\(([^)]+)\)/)
  if (!match) {
    return null
  }
  const parts = match[1].split(",").map((part) => Number.parseFloat(part.trim()))
  if (parts.length < 3 || parts.some((value) => Number.isNaN(value))) {
    return null
  }
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
}

function channel(value) {
  const scaled = value / 255
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

function luminance(color) {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}

function contrastRatio(foreground, background) {
  const lighter = Math.max(luminance(foreground), luminance(background))
  const darker = Math.min(luminance(foreground), luminance(background))
  return (lighter + 0.05) / (darker + 0.05)
}

async function loadConfig() {
  const raw = await readFile(path.join(webDir, "visual-qa.config.json"), "utf8")
  return JSON.parse(raw)
}

async function inspectPage(page, config) {
  return page.evaluate((limits) => {
    const toRgb = (color) => {
      const canvas = document.createElement("canvas")
      canvas.width = 1
      canvas.height = 1
      const context = canvas.getContext("2d")
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const pixel = context.getImageData(0, 0, 1, 1).data
      return `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`
    }
    const doc = document.documentElement
    const body = document.body
    const overflowX = Math.max(doc.scrollWidth, body.scrollWidth) - window.innerWidth
    const textNodes = [...document.querySelectorAll("h1, h2, h3, p, button, a, label, span, li")]
      .filter((node) => node.textContent && node.textContent.trim().length > 0)
      .slice(0, 40)
      .map((node) => {
        const style = getComputedStyle(node)
        const rect = node.getBoundingClientRect()
        return {
          tag: node.tagName.toLowerCase(),
          text: node.textContent.trim().slice(0, 80),
          fontSize: Number.parseFloat(style.fontSize),
          fontWeight: style.fontWeight,
          color: toRgb(style.color),
          background: toRgb(style.backgroundColor),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          left: Math.round(rect.left),
          top: Math.round(rect.top),
        }
      })

    const controls = [...document.querySelectorAll("button, a, input, select, textarea, [tabindex]")]
      .filter((node) => !node.hasAttribute("disabled") && node.getAttribute("aria-hidden") !== "true")
      .slice(0, 30)
      .map((node) => {
        const rect = node.getBoundingClientRect()
        return {
          tag: node.tagName.toLowerCase(),
          id: node.id || null,
          name: node.getAttribute("aria-label") || node.textContent.trim().slice(0, 40),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        }
      })

    const headings = [...document.querySelectorAll("h1, h2, h3")].map((node) => ({
      tag: node.tagName.toLowerCase(),
      size: Number.parseFloat(getComputedStyle(node).fontSize),
      text: node.textContent.trim().slice(0, 80),
    }))

    return {
      title: document.title,
      overflowX,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      bodyColor: toRgb(getComputedStyle(body).color),
      bodyBackground: toRgb(getComputedStyle(body).backgroundColor),
      bodyFont: getComputedStyle(body).fontFamily,
      bodySize: Number.parseFloat(getComputedStyle(body).fontSize),
      textNodes,
      controls,
      headings,
      limits,
    }
  }, config.contrast)
}

async function collectFocus(page, maxTabStops) {
  const stops = []
  await page.evaluate(() => {
    const active = document.activeElement
    if (active && active !== document.body) {
      active.blur()
    }
  })

  for (let index = 0; index < maxTabStops; index += 1) {
    await page.keyboard.press("Tab")
    const stop = await page.evaluate(() => {
      const node = document.activeElement
      if (!node || node === document.body || node === document.documentElement) {
        return null
      }
      const style = getComputedStyle(node)
      const rect = node.getBoundingClientRect()
      return {
        tag: node.tagName.toLowerCase(),
        id: node.id || null,
        name: node.getAttribute("aria-label") || node.textContent.trim().slice(0, 40),
        outline: style.outlineStyle === "none" ? "none" : `${style.outlineWidth} ${style.outlineStyle}`,
        boxShadow: style.boxShadow,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      }
    })
    if (!stop) {
      break
    }
    const key = `${stop.tag}:${stop.id}:${stop.name}`
    if (stops.some((item) => `${item.tag}:${item.id}:${item.name}` === key)) {
      break
    }
    stops.push(stop)
  }
  return stops
}

function gradeViewport(name, inspection, focusStops, config) {
  const findings = []
  if (inspection.overflowX > 1) {
    findings.push({
      severity: "fail",
      check: "horizontal-overflow",
      detail: `${name} overflows by ${inspection.overflowX}px`,
    })
  }

  const bodyFg = parseRgb(inspection.bodyColor)
  const bodyBg = parseRgb(inspection.bodyBackground)
  if (bodyFg && bodyBg && bodyBg.a > 0) {
    const ratio = contrastRatio(bodyFg, bodyBg)
    if (ratio < config.contrast.bodyMin) {
      findings.push({
        severity: "fail",
        check: "contrast",
        detail: `${name} body contrast is ${ratio.toFixed(2)}`,
      })
    }
  }

  if (inspection.headings.length >= 2) {
    const sizes = inspection.headings.map((heading) => heading.size)
    if (sizes[0] < sizes[sizes.length - 1]) {
      findings.push({
        severity: "warn",
        check: "typography-hierarchy",
        detail: `${name} first heading is smaller than a later heading`,
      })
    }
  }

  for (const control of inspection.controls) {
    if (control.width > 0 && control.height > 0 && (control.width < 32 || control.height < 32)) {
      findings.push({
        severity: "warn",
        check: "control-size",
        detail: `${name} control ${control.id || control.name || control.tag} is ${control.width}x${control.height}`,
      })
    }
  }

  if (inspection.controls.length > 0 && focusStops.length === 0) {
    findings.push({
      severity: "fail",
      check: "keyboard-navigation",
      detail: `${name} has controls but Tab reached none`,
    })
  }

  for (const stop of focusStops) {
    const hasOutline = stop.outline !== "none"
    const hasShadow = stop.boxShadow && stop.boxShadow !== "none"
    if (!hasOutline && !hasShadow) {
      findings.push({
        severity: "warn",
        check: "focus-state",
        detail: `${name} focused ${stop.id || stop.name || stop.tag} has no outline or shadow`,
      })
    }
  }

  return findings
}

async function exerciseControls(page) {
  const play = page.locator("#play")
  if (await play.count()) {
    const before = await play.textContent()
    await play.click()
    const after = await play.textContent()
    return { control: "play", before, after, changed: before !== after }
  }

  const button = page.locator("button").first()
  if (await button.count()) {
    await button.click()
    return { control: "first-button", changed: true }
  }

  return { control: null, changed: false }
}

async function main() {
  const config = await loadConfig()
  const url = argValue("--url", "http://127.0.0.1:5173/")
  const label = argValue("--name", "page")
  const stamp = new Date().toISOString().replaceAll(":", "").replaceAll(".", "")
  const outDir = path.resolve(webDir, argValue("--out", path.join(config.outputDir, `${stamp}-${label}`)))
  await mkdir(outDir, { recursive: true })

  const browser = await chromium.launch({ headless: true })
  const report = {
    url,
    label,
    startedAt: new Date().toISOString(),
    viewports: [],
    findings: [],
  }

  try {
    for (const viewport of config.viewports) {
      const page = await browser.newPage({ viewport })
      const consoleErrors = []
      page.on("pageerror", (error) => consoleErrors.push(String(error)))
      page.on("console", (message) => {
        if (message.type() === "error") {
          consoleErrors.push(message.text())
        }
      })

      await page.goto(url, { waitUntil: "networkidle" })
      const inspection = await inspectPage(page, config)
      const focusStops = await collectFocus(page, config.maxTabStops)
      const interaction = await exerciseControls(page)
      const screenshot = path.join(outDir, `${viewport.name}.png`)
      await page.screenshot({ path: screenshot, fullPage: true })

      const findings = gradeViewport(viewport.name, inspection, focusStops, config)
      if (consoleErrors.length > 0) {
        findings.push({
          severity: "fail",
          check: "console",
          detail: `${viewport.name} console errors: ${consoleErrors.join(" | ")}`,
        })
      }

      report.viewports.push({
        ...viewport,
        screenshot: path.relative(webDir, screenshot).replaceAll("\\", "/"),
        inspection,
        focusStops,
        interaction,
        consoleErrors,
      })
      report.findings.push(...findings)
      await page.close()
    }
  } finally {
    await browser.close()
  }

  report.finishedAt = new Date().toISOString()
  report.failed = report.findings.some((finding) => finding.severity === "fail")
  const reportPath = path.join(outDir, "report.json")
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`visual QA wrote ${reportPath}`)
  console.log(`findings: ${report.findings.length}, failed: ${report.failed}`)
  if (report.failed) {
    process.exitCode = 1
  }
}

await main()

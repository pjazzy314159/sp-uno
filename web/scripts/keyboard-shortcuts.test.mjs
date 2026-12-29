import assert from "node:assert/strict"
import { after, before, describe, it } from "node:test"
import { chromium } from "playwright"

const STAGE_URL = process.env.STAGE_WEB_URL ?? "http://127.0.0.1:8788/"

function timeReadout(page) {
  return page.evaluate(() => {
    return (
      [...document.querySelectorAll("span")]
        .map((el) => el.textContent ?? "")
        .find((value) => /\d+\.\d+ \/ \d+\.\d+/.test(value)) ?? null
    )
  })
}

function playLabel(page) {
  return page.locator("#play").innerText()
}

async function waitReady(page) {
  await page.waitForSelector("#play")
  await page.waitForFunction(() => {
    const text = [...document.querySelectorAll("span")]
      .map((el) => el.textContent ?? "")
      .find((value) => /\d+\.\d+ \/ \d+\.\d+/.test(value))
    return Boolean(text && !text.endsWith("/ 0.00"))
  })
}

async function openStage(page) {
  await page.goto(STAGE_URL, { waitUntil: "networkidle" })
  await waitReady(page)
}

async function blurActive(page) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  })
}

async function focusPracticeSurface(page) {
  await page.locator("h2", { hasText: "Tab" }).click()
  await blurActive(page)
}

describe("stage keyboard shortcuts in Chromium", { timeout: 120000 }, () => {
  let browser
  let page

  before(async () => {
    const response = await fetch(STAGE_URL)
    assert.equal(
      response.ok,
      true,
      `stage-web is not serving ${STAGE_URL}. Start the worktree binary on that port.`,
    )
    browser = await chromium.launch({ headless: true })
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  })

  after(async () => {
    await browser?.close()
  })

  it("toggles Loop with Space on the focused Loop button and does not start Play", async () => {
    await openStage(page)
    await page.locator("#loop").focus()
    assert.equal(await page.locator("#loop").getAttribute("aria-pressed"), "false")
    assert.match(await playLabel(page), /Play/)
    await page.keyboard.press("Space")
    await page.waitForTimeout(200)
    assert.equal(await page.locator("#loop").getAttribute("aria-pressed"), "true")
    assert.match(await playLabel(page), /Play/)
    assert.equal(await timeReadout(page), "0.00 / 2.30")
  })

  it("seeks a focused tab note with Space and with Enter", async () => {
    await openStage(page)
    await page.locator('[aria-label="Seek to note 3"]').first().focus()
    await page.keyboard.press("Space")
    await page.waitForTimeout(200)
    assert.equal(await timeReadout(page), "0.81 / 2.30")
    assert.match(await playLabel(page), /Play/)

    await openStage(page)
    await page.locator('[aria-label="Seek to note 3 on string e"]').focus()
    await page.keyboard.press("Enter")
    await page.waitForTimeout(200)
    assert.equal(await timeReadout(page), "0.81 / 2.30")
    assert.match(await playLabel(page), /Play/)
  })

  it("toggles Play exactly once when Space is pressed on the focused Play button", async () => {
    await openStage(page)
    await page.locator("#play").focus()
    await page.keyboard.press("Space")
    await page.waitForTimeout(150)
    const started = (await playLabel(page)).trim()
    assert.notEqual(started, "Play")
    await page.waitForTimeout(250)
    const later = (await playLabel(page)).trim()
    assert.notEqual(later, "Play")
    await page.keyboard.press("Space")
    await page.waitForTimeout(150)
    assert.match(await playLabel(page), /Play/)
  })

  it("moves the focused seek slider with arrows and does not also jump notes", async () => {
    await openStage(page)
    const thumb = page.locator('[aria-label="Seek"]').locator('[role="slider"]').first()
    await thumb.focus()
    const beforeValue = Number(await thumb.getAttribute("aria-valuenow"))
    await page.keyboard.press("ArrowRight")
    await page.waitForTimeout(200)
    const afterValue = Number(await thumb.getAttribute("aria-valuenow"))
    const afterReadout = await timeReadout(page)
    assert.equal(afterValue, beforeValue + 1)
    assert.notEqual(afterReadout, "0.11 / 2.30")
    const afterTime = Number.parseFloat(afterReadout ?? "")
    assert.ok(afterTime < 0.05, `slider arrow jumped too far: ${afterReadout}`)
    await page.keyboard.press("ArrowLeft")
    await page.waitForTimeout(200)
    assert.equal(Number(await thumb.getAttribute("aria-valuenow")), beforeValue)
  })

  it("keeps Space and arrows active on the practice surface", async () => {
    await openStage(page)
    await focusPracticeSurface(page)
    await page.keyboard.press("ArrowRight")
    await page.waitForTimeout(200)
    assert.equal(await timeReadout(page), "0.11 / 2.30")
    await page.keyboard.press("Space")
    await page.waitForTimeout(150)
    assert.notEqual((await playLabel(page)).trim(), "Play")
  })

  it("does not retrigger Play while Space is held", async () => {
    await openStage(page)
    await focusPracticeSurface(page)
    await page.keyboard.down("Space")
    await page.waitForTimeout(120)
    const started = (await playLabel(page)).trim()
    assert.notEqual(started, "Play")
    await page.evaluate(() => {
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: " ",
          code: "Space",
          repeat: true,
          bubbles: true,
        }),
      )
    })
    await page.waitForTimeout(900)
    const held = (await playLabel(page)).trim()
    assert.notEqual(held, "Play")
    await page.keyboard.up("Space")
    await page.waitForTimeout(150)
    assert.notEqual((await playLabel(page)).trim(), "Play")
  })

  it("ignores Ctrl, Alt, and Meta shortcut combinations", async () => {
    await openStage(page)
    await focusPracticeSurface(page)
    for (const combo of [
      "Control+Space",
      "Alt+Space",
      "Meta+Space",
      "Control+ArrowRight",
      "Alt+ArrowRight",
      "Meta+ArrowRight",
    ]) {
      await page.keyboard.press(combo)
      await page.waitForTimeout(120)
      assert.match(await playLabel(page), /Play/)
      assert.equal(await timeReadout(page), "0.00 / 2.30")
    }
  })

  it("leaves inputs, selects, textareas, and contenteditable alone", async () => {
    await openStage(page)
    await page.locator("#speed").focus()
    await page.keyboard.press("Space")
    await page.waitForTimeout(120)
    assert.match(await playLabel(page), /Play/)
    await page.keyboard.press("ArrowRight")
    await page.waitForTimeout(120)
    assert.equal(await timeReadout(page), "0.00 / 2.30")

    await page.evaluate(() => {
      const input = document.createElement("input")
      input.id = "keyboard-probe-input"
      const textarea = document.createElement("textarea")
      textarea.id = "keyboard-probe-textarea"
      const editable = document.createElement("div")
      editable.id = "keyboard-probe-editable"
      editable.contentEditable = "true"
      editable.textContent = "edit"
      document.body.append(input, textarea, editable)
    })

    for (const selector of [
      "#keyboard-probe-input",
      "#keyboard-probe-textarea",
      "#keyboard-probe-editable",
    ]) {
      await page.locator(selector).focus()
      await page.keyboard.press("Space")
      await page.waitForTimeout(80)
      assert.match(await playLabel(page), /Play/)
      await page.keyboard.press("ArrowRight")
      await page.waitForTimeout(80)
      assert.equal(await timeReadout(page), "0.00 / 2.30")
    }
  })

  it("keeps click-to-seek, drag-to-seek, loop, and tab synchronization", async () => {
    await openStage(page)
    await page.locator('[aria-label="Seek to note 4"]').first().click()
    await page.waitForTimeout(200)
    assert.equal(await timeReadout(page), "1.16 / 2.30")
    const current = page.locator('[aria-label="Seek to note 4"]').first()
    assert.match(await current.getAttribute("class"), /bg-primary\/15|font-semibold/)

    const seek = page.locator('[aria-label="Seek"]')
    await seek.scrollIntoViewIfNeeded()
    const box = await seek.boundingBox()
    assert.ok(box)
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, {
      steps: 8,
    })
    await page.mouse.up()
    await page.waitForTimeout(200)
    const dragged = await timeReadout(page)
    assert.ok(dragged)
    const draggedTime = Number.parseFloat(dragged)
    assert.ok(draggedTime > 1.2, `drag seek stayed too early: ${dragged}`)

    await page.locator("#loop").click()
    assert.equal(await page.locator("#loop").getAttribute("aria-pressed"), "true")
    await page.locator("#play").click()
    await page.waitForTimeout(150)
    assert.notEqual((await playLabel(page)).trim(), "Play")
  })
})

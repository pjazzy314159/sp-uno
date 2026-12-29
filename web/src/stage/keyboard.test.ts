import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  isNativeKeyboardTarget,
  shouldHandlePlayerShortcut,
  shouldPreventPlayerShortcutDefault,
  type KeyboardTargetLike,
} from "./keyboard.ts"

function node(
  tagName: string,
  attrs: Record<string, string> = {},
  parentElement: KeyboardTargetLike | null = null,
  extras: Partial<KeyboardTargetLike> = {},
): KeyboardTargetLike {
  return {
    tagName,
    parentElement,
    isContentEditable: extras.isContentEditable ?? false,
    getAttribute(name: string) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null
    },
    ...extras,
  }
}

describe("native keyboard target guard", () => {
  it("treats typing fields as native keyboard targets", () => {
    assert.equal(isNativeKeyboardTarget(node("INPUT")), true)
    assert.equal(isNativeKeyboardTarget(node("SELECT")), true)
    assert.equal(isNativeKeyboardTarget(node("TEXTAREA")), true)
  })

  it("treats contenteditable hosts and descendants as native targets", () => {
    const host = node("DIV", { contenteditable: "true" }, null, {
      isContentEditable: true,
    })
    const child = node("SPAN", {}, host, { isContentEditable: true })
    assert.equal(isNativeKeyboardTarget(host), true)
    assert.equal(isNativeKeyboardTarget(child), true)
    assert.equal(
      isNativeKeyboardTarget(node("DIV", { contenteditable: "false" })),
      false,
    )
  })

  it("treats buttons and nested button content as native targets", () => {
    const button = node("BUTTON", { id: "loop" })
    const icon = node("svg", {}, button)
    assert.equal(isNativeKeyboardTarget(button), true)
    assert.equal(isNativeKeyboardTarget(icon), true)
  })

  it("treats role=button and role=slider as native targets", () => {
    assert.equal(isNativeKeyboardTarget(node("DIV", { role: "button" })), true)
    const slider = node("SPAN", { role: "slider", tabindex: "0" })
    const thumbChild = node("SPAN", {}, slider)
    assert.equal(isNativeKeyboardTarget(slider), true)
    assert.equal(isNativeKeyboardTarget(thumbChild), true)
  })

  it("treats tab note controls and nested staff text as native targets", () => {
    const note = node("BUTTON", { "aria-label": "Seek to note 3" })
    const staffNote = node("BUTTON", {
      "aria-label": "Seek to note 3 on string e",
    })
    const fret = node("SPAN", {}, staffNote)
    assert.equal(isNativeKeyboardTarget(note), true)
    assert.equal(isNativeKeyboardTarget(staffNote), true)
    assert.equal(isNativeKeyboardTarget(fret), true)
  })

  it("leaves the non-interactive practice surface eligible", () => {
    assert.equal(isNativeKeyboardTarget(node("BODY")), false)
    assert.equal(isNativeKeyboardTarget(node("DIV")), false)
    assert.equal(isNativeKeyboardTarget(node("H2")), false)
    assert.equal(isNativeKeyboardTarget(null), false)
  })
})

describe("player shortcut eligibility", () => {
  const surface = node("BODY")
  const loop = node("BUTTON", { id: "loop" })

  it("handles Space and arrows on the practice surface", () => {
    assert.equal(
      shouldHandlePlayerShortcut({ target: surface, code: "Space", key: " " }),
      true,
    )
    assert.equal(
      shouldHandlePlayerShortcut({
        target: surface,
        code: "ArrowRight",
        key: "ArrowRight",
      }),
      true,
    )
  })

  it("does not handle shortcuts on focused native controls", () => {
    assert.equal(
      shouldHandlePlayerShortcut({ target: loop, code: "Space", key: " " }),
      false,
    )
    assert.equal(
      shouldHandlePlayerShortcut({
        target: node("SPAN", { role: "slider", tabindex: "0" }),
        key: "ArrowRight",
      }),
      false,
    )
  })

  it("ignores key repeat for Space and arrows", () => {
    assert.equal(
      shouldHandlePlayerShortcut({
        target: surface,
        code: "Space",
        key: " ",
        repeat: true,
      }),
      false,
    )
    assert.equal(
      shouldPreventPlayerShortcutDefault({
        target: surface,
        code: "Space",
        key: " ",
        repeat: true,
      }),
      true,
    )
  })

  it("ignores Ctrl, Alt, and Meta combinations", () => {
    assert.equal(
      shouldHandlePlayerShortcut({
        target: surface,
        code: "Space",
        key: " ",
        ctrlKey: true,
      }),
      false,
    )
    assert.equal(
      shouldHandlePlayerShortcut({
        target: surface,
        key: "ArrowRight",
        altKey: true,
      }),
      false,
    )
    assert.equal(
      shouldHandlePlayerShortcut({
        target: surface,
        key: "ArrowLeft",
        metaKey: true,
      }),
      false,
    )
  })
})

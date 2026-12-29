const INTERACTIVE_TAGS = new Set([
  "BUTTON",
  "INPUT",
  "SELECT",
  "TEXTAREA",
  "SUMMARY",
])

const INTERACTIVE_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "link",
  "listbox",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem",
])

export type KeyboardTargetLike = {
  tagName?: string
  parentElement?: KeyboardTargetLike | null
  parentNode?: KeyboardTargetLike | null
  isContentEditable?: boolean
  getAttribute?: (name: string) => string | null
}

export type PlayerShortcutEventLike = {
  target: EventTarget | KeyboardTargetLike | null
  repeat?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
  code?: string
  key?: string
}

function asTarget(target: EventTarget | KeyboardTargetLike | null): KeyboardTargetLike | null {
  if (!target || typeof target !== "object") {
    return null
  }
  return target as KeyboardTargetLike
}

function attribute(node: KeyboardTargetLike, name: string): string | null {
  if (typeof node.getAttribute !== "function") {
    return null
  }
  return node.getAttribute(name)
}

function parentOf(node: KeyboardTargetLike): KeyboardTargetLike | null {
  if (node.parentElement) {
    return node.parentElement
  }
  const parent = node.parentNode
  if (parent && typeof parent === "object" && ("tagName" in parent || "getAttribute" in parent)) {
    return parent
  }
  return null
}

function isContentEditableTarget(node: KeyboardTargetLike): boolean {
  if (node.isContentEditable) {
    return true
  }
  const value = attribute(node, "contenteditable")
  if (value === null) {
    return false
  }
  const normalized = value.toLowerCase()
  return normalized !== "false"
}

function isInteractiveNode(node: KeyboardTargetLike): boolean {
  if (isContentEditableTarget(node)) {
    return true
  }
  const tag = String(node.tagName ?? "").toUpperCase()
  if (INTERACTIVE_TAGS.has(tag)) {
    return true
  }
  if (tag === "A" && attribute(node, "href") !== null) {
    return true
  }
  const role = (attribute(node, "role") ?? "").toLowerCase()
  if (INTERACTIVE_ROLES.has(role)) {
    return true
  }
  const tabIndex = attribute(node, "tabindex")
  if (tabIndex !== null && tabIndex !== "" && tabIndex !== "-1") {
    return true
  }
  return false
}

export function isNativeKeyboardTarget(
  target: EventTarget | KeyboardTargetLike | null,
): boolean {
  let node = asTarget(target)
  while (node) {
    if (isInteractiveNode(node)) {
      return true
    }
    node = parentOf(node)
  }
  return false
}

export function hasPlayerShortcutModifier(event: {
  ctrlKey?: boolean
  altKey?: boolean
  metaKey?: boolean
}): boolean {
  return Boolean(event.ctrlKey || event.altKey || event.metaKey)
}

export function isPlayerShortcutKey(event: { code?: string; key?: string }): boolean {
  return (
    event.code === "Space" ||
    event.key === " " ||
    event.key === "ArrowRight" ||
    event.key === "ArrowLeft"
  )
}

export function shouldHandlePlayerShortcut(event: PlayerShortcutEventLike): boolean {
  if (!isPlayerShortcutKey(event)) {
    return false
  }
  if (event.repeat) {
    return false
  }
  if (hasPlayerShortcutModifier(event)) {
    return false
  }
  if (isNativeKeyboardTarget(event.target)) {
    return false
  }
  return true
}

export function shouldPreventPlayerShortcutDefault(
  event: PlayerShortcutEventLike,
): boolean {
  if (!isPlayerShortcutKey(event)) {
    return false
  }
  if (hasPlayerShortcutModifier(event)) {
    return false
  }
  if (isNativeKeyboardTarget(event.target)) {
    return false
  }
  return true
}

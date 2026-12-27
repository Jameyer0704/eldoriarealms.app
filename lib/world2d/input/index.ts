export type InputVector = { x: number; y: number }

export type World2dInputSnapshot = {
  vector: InputVector
  interactPressed: boolean
  tapTarget: { x: number; y: number } | null
}

export type KeyboardLike = {
  left?: boolean
  right?: boolean
  up?: boolean
  down?: boolean
  interact?: boolean
  run?: boolean
}

export function vectorFromKeyboard(keys: KeyboardLike): InputVector {
  let x = 0
  let y = 0
  if (keys.left) x -= 1
  if (keys.right) x += 1
  if (keys.up) y -= 1
  if (keys.down) y += 1
  const len = Math.hypot(x, y)
  if (len > 1) return { x: x / len, y: y / len }
  return { x, y }
}

export function combineMoveVectors(keyboard: InputVector, joystick: InputVector): InputVector {
  if (keyboard.x !== 0 || keyboard.y !== 0) {
    const len = Math.hypot(keyboard.x, keyboard.y)
    return len > 1 ? { x: keyboard.x / len, y: keyboard.y / len } : keyboard
  }
  const len = Math.hypot(joystick.x, joystick.y)
  if (len > 1) return { x: joystick.x / len, y: joystick.y / len }
  return { x: joystick.x, y: joystick.y }
}

export function createInputState(): World2dInputSnapshot {
  return {
    vector: { x: 0, y: 0 },
    interactPressed: false,
    tapTarget: null,
  }
}

export type World2dInputController = {
  snapshot: () => World2dInputSnapshot
  setKeyboard: (keys: KeyboardLike) => void
  setJoystick: (vector: InputVector) => void
  setTapTarget: (target: { x: number; y: number } | null) => void
  pressInteract: () => void
  consumeInteract: () => boolean
  consumeTapTarget: () => { x: number; y: number } | null
}

export function createWorld2dInput(): World2dInputController {
  let keyboard: InputVector = { x: 0, y: 0 }
  let joystick: InputVector = { x: 0, y: 0 }
  let interactPressed = false
  let tapTarget: { x: number; y: number } | null = null

  return {
    snapshot() {
      return {
        vector: combineMoveVectors(keyboard, joystick),
        interactPressed,
        tapTarget,
      }
    },
    setKeyboard(keys) {
      keyboard = vectorFromKeyboard(keys)
      if (keys.interact) interactPressed = true
    },
    setJoystick(vector) {
      joystick = { x: vector.x, y: vector.y }
    },
    setTapTarget(target) {
      tapTarget = target
    },
    pressInteract() {
      interactPressed = true
    },
    consumeInteract() {
      const pressed = interactPressed
      interactPressed = false
      return pressed
    },
    consumeTapTarget() {
      const target = tapTarget
      tapTarget = null
      return target
    },
  }
}

/** Contract entry: keyboard + joystick + tap-to-move snapshot. */
export function readWorld2dInput(controller: World2dInputController): World2dInputSnapshot {
  return controller.snapshot()
}

const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"])
const WORLD2D_HOTKEYS = new Set([
  "w",
  "a",
  "s",
  "d",
  "e",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
])

function contentEditableEnabled(el: Element): boolean {
  const attr = el.getAttribute("contenteditable")
  return attr !== null && attr.toLowerCase() !== "false"
}

/** True when the focused node should keep native typing instead of world hotkeys. */
export function isWorld2dTypingTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== "object") return false
  const el = target as HTMLElement
  const tag = typeof el.tagName === "string" ? el.tagName.toUpperCase() : ""
  if (TYPING_TAGS.has(tag)) return true
  if (el.isContentEditable) return true
  if (typeof el.getAttribute === "function" && contentEditableEnabled(el)) return true
  if (typeof el.closest === "function") {
    const host = el.closest("[contenteditable]")
    if (host && contentEditableEnabled(host)) return true
  }
  return false
}

export function shouldIgnoreWorld2dHotkeys(active: EventTarget | null | undefined): boolean {
  return isWorld2dTypingTarget(active)
}

export function keyboardFromHeldKeys(
  keys: KeyboardLike,
  active: EventTarget | null | undefined,
): KeyboardLike {
  if (shouldIgnoreWorld2dHotkeys(active)) return {}
  return keys
}

/** Movement and interact keys may be captured only when the player is not typing. */
export function shouldPreventDefaultWorld2dHotkey(
  event: { key: string },
  active: EventTarget | null | undefined,
): boolean {
  if (shouldIgnoreWorld2dHotkeys(active)) return false
  return WORLD2D_HOTKEYS.has(event.key.toLowerCase())
}

export type World2dKeyboardCapture = {
  preventDefault?: boolean
  manager?: unknown
  disableGlobalCapture?: () => unknown
  enableGlobalCapture?: () => unknown
}

export function syncWorld2dKeyboardCapture(
  keyboard: World2dKeyboardCapture | null | undefined,
  active: EventTarget | null | undefined,
): void {
  if (!keyboard) return
  const capture = !shouldIgnoreWorld2dHotkeys(active)
  if (typeof keyboard.disableGlobalCapture === "function" && typeof keyboard.enableGlobalCapture === "function") {
    if (capture) keyboard.enableGlobalCapture()
    else keyboard.disableGlobalCapture()
    return
  }
  if (typeof keyboard.preventDefault === "boolean") {
    keyboard.preventDefault = capture
    return
  }
  const nested = keyboard.manager as { preventDefault?: boolean } | undefined
  if (nested && typeof nested.preventDefault === "boolean") {
    nested.preventDefault = capture
  }
}

/**
 * Capture-phase guard so Phaser cannot preventDefault WASD/E while a field is focused.
 * Returns an unbind function.
 */
export function bindWorld2dTypingGuard(
  getKeyboard: () => World2dKeyboardCapture | null | undefined,
): () => void {
  const sync = (event?: Event) => {
    const target = event?.target ?? null
    const active = typeof document !== "undefined" ? document.activeElement : null
    const typing = shouldIgnoreWorld2dHotkeys(target) || shouldIgnoreWorld2dHotkeys(active)
    syncWorld2dKeyboardCapture(getKeyboard(), typing ? target ?? active : active)
  }
  const onKey = (event: KeyboardEvent) => {
    sync(event)
  }
  window.addEventListener("keydown", onKey, true)
  window.addEventListener("keyup", onKey, true)
  window.addEventListener("focusin", sync, true)
  window.addEventListener("focusout", sync, true)
  return () => {
    window.removeEventListener("keydown", onKey, true)
    window.removeEventListener("keyup", onKey, true)
    window.removeEventListener("focusin", sync, true)
    window.removeEventListener("focusout", sync, true)
  }
}

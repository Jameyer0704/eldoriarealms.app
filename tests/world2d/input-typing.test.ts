// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import {
  createWorld2dInput,
  isWorld2dTypingTarget,
  keyboardFromHeldKeys,
  shouldIgnoreWorld2dHotkeys,
  shouldPreventDefaultWorld2dHotkey,
  syncWorld2dKeyboardCapture,
} from "@/lib/world2d/input"

function mount<T extends HTMLElement>(el: T): T {
  document.body.appendChild(el)
  return el
}

afterEach(() => {
  document.body.replaceChildren()
})

describe("world2d input while typing", () => {
  it("treats input, textarea, select, and contenteditable as typing targets", () => {
    const input = mount(document.createElement("input"))
    const textarea = mount(document.createElement("textarea"))
    const select = mount(document.createElement("select"))
    const editable = mount(document.createElement("div"))
    editable.setAttribute("contenteditable", "true")
    const button = mount(document.createElement("button"))

    expect(isWorld2dTypingTarget(input)).toBe(true)
    expect(isWorld2dTypingTarget(textarea)).toBe(true)
    expect(isWorld2dTypingTarget(select)).toBe(true)
    expect(isWorld2dTypingTarget(editable)).toBe(true)
    expect(isWorld2dTypingTarget(button)).toBe(false)
    expect(isWorld2dTypingTarget(document.body)).toBe(false)
  })

  it("ignores WASD, arrows, and E while the action box is focused", () => {
    const textarea = mount(document.createElement("textarea"))
    textarea.focus()
    expect(shouldIgnoreWorld2dHotkeys(document.activeElement)).toBe(true)

    const held = keyboardFromHeldKeys(
      { left: true, down: true, interact: true },
      document.activeElement,
    )
    expect(held).toEqual({})

    const input = createWorld2dInput()
    input.setKeyboard(held)
    expect(input.snapshot().vector).toEqual({ x: 0, y: 0 })
    expect(input.snapshot().interactPressed).toBe(false)
  })

  it("never preventDefault on movement or interact keys while typing Ask Ysra", () => {
    const textarea = mount(document.createElement("textarea"))
    textarea.setAttribute("aria-label", "Player action")
    textarea.focus()

    const typed: string[] = []
    const onKey = (event: KeyboardEvent) => {
      if (shouldPreventDefaultWorld2dHotkey(event, document.activeElement)) {
        event.preventDefault()
      }
      if (!event.defaultPrevented && event.key.length === 1) typed.push(event.key)
    }
    textarea.addEventListener("keydown", onKey)

    for (const key of ["A", "s", "k", " ", "Y", "s", "r", "a"]) {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      textarea.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    }

    expect(typed.join("")).toBe("Ask Ysra")
  })

  it("still maps WASD when focus is not in a field", () => {
    document.body.focus()
    expect(shouldIgnoreWorld2dHotkeys(document.body)).toBe(false)
    const held = keyboardFromHeldKeys({ left: true, down: true }, document.body)
    expect(held).toEqual({ left: true, down: true })
    const move = new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true })
    expect(shouldPreventDefaultWorld2dHotkey(move, document.body)).toBe(true)
  })

  it("turns Phaser key capture off while a field is focused", () => {
    const textarea = mount(document.createElement("textarea"))
    textarea.focus()
    const plugin = {
      manager: { preventDefault: true },
      disableGlobalCapture() {
        this.manager.preventDefault = false
      },
      enableGlobalCapture() {
        this.manager.preventDefault = true
      },
    }
    syncWorld2dKeyboardCapture(plugin, document.activeElement)
    expect(plugin.manager.preventDefault).toBe(false)

    const manager = { preventDefault: true }
    syncWorld2dKeyboardCapture(manager, document.activeElement)
    expect(manager.preventDefault).toBe(false)

    textarea.blur()
    document.body.focus()
    syncWorld2dKeyboardCapture(plugin, document.body)
    syncWorld2dKeyboardCapture(manager, document.body)
    expect(plugin.manager.preventDefault).toBe(true)
    expect(manager.preventDefault).toBe(true)
  })
})

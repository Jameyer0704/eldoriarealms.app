// @vitest-environment jsdom
import * as React from "react"
import { renderToString } from "react-dom/server"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { RoleplayInput } from "@/components/game/roleplay-input"

let root: Root
let mount: HTMLElement
const ref = React.createRef<HTMLTextAreaElement>()
const key = vi.fn((event: React.KeyboardEvent<HTMLTextAreaElement>) => {
  if (event.key === "Enter" && !event.shiftKey) event.preventDefault()
})
function render(value: string) {
  return React.act(() =>
    root.render(
      React.createElement(RoleplayInput, {
        ref,
        value,
        onKeyDown: key,
        onChange: () => {},
        "aria-label": "Player action",
        placeholder: "Type what you do…",
        inputMode: "text",
        enterKeyHint: "send",
      }),
    ),
  )
}
beforeEach(async () => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  key.mockClear()
  mount = document.body.appendChild(document.createElement("main"))
  root = createRoot(mount)
  await render("")
})
afterEach(async () => {
  await React.act(() => root.unmount())
  mount.remove()
  vi.unstubAllGlobals()
})

it("keeps the focus target and grows and shrinks for restored drafts", async () => {
  const field = ref.current!
  expect(field.getAttribute("aria-label")).toBe("Player action")
  expect(field.getAttribute("enterkeyhint")).toBe("send")
  expect(field.placeholder).toBe("Type what you do…")
  Object.defineProperty(field, "scrollHeight", { get: () => 24 * field.value.split("\n").length })
  field.focus()
  await render("A letter\nAn answer\nAn oath")
  expect(field.style.height).toBe("72px")
  expect(field.value).toBe("A letter\nAn answer\nAn oath")
  await render("")
  expect(field.style.height).toBe("24px")
  expect(document.activeElement).toBe(field)
})
it("passes ordinary shortcuts through without submitting an IME candidate", () => {
  const field = ref.current!
  const enter = (props: KeyboardEventInit = {}) =>
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...props }),
    )
  field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))
  expect(enter()).toBe(true)
  field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))
  expect(enter({ isComposing: true })).toBe(true)
  expect(enter({ keyCode: 229 })).toBe(true)
  expect(key).not.toHaveBeenCalled()
  expect(enter({ shiftKey: true })).toBe(true)
  expect(enter()).toBe(false)
  expect(enter({ metaKey: true })).toBe(false)
  expect(enter({ ctrlKey: true })).toBe(false)
  expect(key).toHaveBeenCalledTimes(4)
})

it("leaves sizing to the browser when content-sized fields are supported", async () => {
  vi.stubGlobal("CSS", { supports: (property: string, value: string) => property === "field-sizing" && value === "content" })
  const field = ref.current!
  const measured = vi.fn(() => 72)
  Object.defineProperty(field, "scrollHeight", { get: measured })
  await render("A letter\nAn answer\nAn oath")
  expect(measured).not.toHaveBeenCalled()
})

it("waits for the draft handlers before accepting the first keystroke", async () => {
  const props = { value: "", onChange: () => {} }
  expect(renderToString(React.createElement(RoleplayInput, props))).toContain('disabled=""')
  expect(ref.current?.disabled).toBe(false)
  await React.act(() => root.render(React.createElement(RoleplayInput, { ...props, ref, disabled: true })))
  expect(ref.current?.disabled).toBe(true)
})

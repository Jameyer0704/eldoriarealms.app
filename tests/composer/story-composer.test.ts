// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StoryComposer } from "@/components/composer/story-composer"

const { act, createElement } = React

let root: ReturnType<typeof createRoot>
let host: HTMLDivElement

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

function field() {
  const input = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    "[data-testid='story-composer-input']",
  )
  if (!input) throw new Error("Missing composer input")
  return input
}

function sendButton() {
  const button = host.querySelector<HTMLButtonElement>("[data-testid='story-composer-send']")
  if (!button) throw new Error("Missing send button")
  return button
}

async function type(value: string) {
  const input = field()
  await act(async () => {
    const proto = Object.getOwnPropertyDescriptor(
      input instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype,
      "value",
    )
    proto?.set?.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

describe("StoryComposer", () => {
  it("renders a single-row composer without Approach or Quick-glance chrome", async () => {
    await act(async () =>
      root.render(createElement(StoryComposer, { onSend: () => undefined })),
    )
    expect(host.querySelector("[data-testid='story-composer']")).toBeTruthy()
    expect(host.textContent).not.toMatch(/Approach/)
    expect(host.textContent).not.toMatch(/Quick-glance|Quick glance/i)
    expect(host.querySelector("[aria-label='Approach']")).toBeNull()
    const row = host.querySelector("[data-testid='story-composer-row']")
    expect(row).toBeTruthy()
  })

  it("clears the input after sending", async () => {
    const onSend = vi.fn()
    await act(async () => root.render(createElement(StoryComposer, { onSend })))
    await type("I offer Nerissa the dry cloak.")
    await act(async () => sendButton().click())
    expect(onSend).toHaveBeenCalledWith("I offer Nerissa the dry cloak.")
    expect(field().value).toBe("")
  })

  it("prevents double submits so a turn is not sent twice", async () => {
    let release: (() => void) | undefined
    const onSend = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        }),
    )
    await act(async () => root.render(createElement(StoryComposer, { onSend })))
    await type("I wait by the lantern.")
    await act(async () => {
      sendButton().click()
      sendButton().click()
    })
    expect(onSend).toHaveBeenCalledTimes(1)
    await act(async () => {
      release?.()
    })
  })

  it("shows a clean disabled state while a turn is in flight", async () => {
    await act(async () =>
      root.render(createElement(StoryComposer, { onSend: () => undefined, busy: true })),
    )
    expect(field().disabled).toBe(true)
    expect(sendButton().disabled).toBe(true)
    expect(host.querySelector("[data-testid='story-composer']")?.getAttribute("data-state")).toBe(
      "busy",
    )
  })

  it("shows a friendly inline lock message instead of a retry error", async () => {
    const onSend = vi.fn()
    await act(async () =>
      root.render(
        createElement(StoryComposer, {
          onSend,
          lock: { message: "The road to Rivervale opens after you finish Chapter 1." },
        }),
      ),
    )
    expect(host.textContent).toContain(
      "The road to Rivervale opens after you finish Chapter 1.",
    )
    expect(host.textContent).not.toMatch(/retry/i)
    expect(host.textContent).not.toMatch(/narrator stopped/i)
    expect(field().disabled).toBe(true)
    expect(sendButton().disabled).toBe(true)
    await act(async () => sendButton().click())
    expect(onSend).not.toHaveBeenCalled()
    expect(host.querySelector("[data-testid='story-composer-lock']")).toBeTruthy()
  })

  it("does not send empty or whitespace-only actions", async () => {
    const onSend = vi.fn()
    await act(async () => root.render(createElement(StoryComposer, { onSend })))
    await type("   ")
    await act(async () => sendButton().click())
    expect(onSend).not.toHaveBeenCalled()
  })
})

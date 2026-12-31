// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RulesDrawer } from "@/components/story/rules-drawer"
import { TurnCounter } from "@/components/story/turn-counter"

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

describe("TurnCounter", () => {
  it("reads a single source-of-truth turns prop", async () => {
    await act(async () =>
      root.render(createElement(TurnCounter, { turns: { used: 4, limit: 12 } })),
    )
    const counter = host.querySelector("[data-testid='turn-counter']")
    expect(counter).toBeTruthy()
    expect(counter?.textContent).toMatch(/4/)
    expect(counter?.textContent).toMatch(/12/)
    expect(counter?.getAttribute("data-used")).toBe("4")
    expect(counter?.getAttribute("data-limit")).toBe("12")
  })

  it("shows an unlimited turn when limit is null", async () => {
    await act(async () =>
      root.render(createElement(TurnCounter, { turns: { used: 7, limit: null } })),
    )
    expect(host.textContent).toMatch(/7/)
    expect(host.textContent?.toLowerCase()).toMatch(/turn/)
  })
})

describe("RulesDrawer", () => {
  it("keeps rules tips behind an optional help control and never auto-opens a modal", async () => {
    await act(async () => root.render(createElement(RulesDrawer)))
    expect(host.querySelector("[role='dialog']")).toBeNull()
    expect(host.textContent).not.toMatch(/FIRST TIME/i)
    const trigger = host.querySelector("button[aria-label='Rules']")
    expect(trigger).toBeTruthy()
    expect(trigger?.getAttribute("aria-expanded")).toBe("false")
    await act(async () => (trigger as HTMLButtonElement).click())
    expect(trigger?.getAttribute("aria-expanded")).toBe("true")
    const drawer = host.querySelector("[data-testid='rules-drawer']")
    expect(drawer).toBeTruthy()
    expect(drawer?.textContent).toMatch(/Hit Points|d20|choice/i)
  })
})

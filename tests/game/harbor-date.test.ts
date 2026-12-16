// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { HarborDate } from "@/components/game/harbor-date"
import { dateMemory, harborDate, type DateDecision } from "@/lib/game/harbor-date"

let root: Root
let mount: HTMLElement
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  mount = document.body.appendChild(document.createElement("main"))
  root = createRoot(mount)
})
afterEach(async () => {
  await React.act(() => root.unmount())
  mount.remove()
  vi.unstubAllGlobals()
})

it.each([
  ["Ysra Venn", "vow", "garden", "Blue teacup", "every seventh morning"],
  ["Ysra Venn", "voyage", "quay", "Cove map", "secret crossing"],
  ["Orren Vale", "vow", "garden", "Music book", "seventh step"],
  ["Orren Vale", "voyage", "quay", "Dawn lens", "reflected star"],
] as const)(
  "%s · %s stays with the correct companion and keepsake",
  async (ally, decision, place, item, detail) => {
    const choose = vi.fn()
    const render = (saved?: DateDecision, pending = false) =>
      React.act(() => {
        root.render(
          React.createElement(HarborDate, {
            hero: "Lark",
            look: "220000000000",
            ancestry: "elf",
            ally,
            pending,
            decision: saved,
            choose,
          }),
        )
      })
    const buttons = () => Array.from(mount.querySelectorAll("button"))
    const story = harborDate(ally)!
    const outcome = story.choices[decision]
    const other = story.choices[decision === "vow" ? "voyage" : "vow"]
    const figure = () => mount.querySelector("figure")!
    await render()
    expect(figure().getAttribute("data-place")).toBe("garden")
    expect(figure().querySelector('[data-dance="true"]')).not.toBeNull()
    expect(figure().textContent).toContain("Lark")
    expect(figure().textContent).toContain(ally)
    expect(buttons()).toHaveLength(2)
    const choice = buttons().find((node) => node.textContent?.includes(outcome.label))!
    expect(choice.querySelector("small")?.textContent).toBe(outcome.detail)
    await React.act(() => choice.click())
    expect(choose).toHaveBeenCalledWith(decision)
    await render(undefined, true)
    expect(buttons().every((node) => node.disabled)).toBe(true)
    expect(mount.textContent).not.toContain(outcome.reply)
    await React.act(() => choice.click())
    expect(choose).toHaveBeenCalledTimes(1)

    await render(decision)
    expect(document.activeElement).toBe(mount.querySelector("h1"))
    expect(figure().getAttribute("data-place")).toBe(place)
    expect(figure().querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(item)
    expect(buttons()).toHaveLength(0)
    expect(mount.textContent).toContain(outcome.reply)
    expect(mount.textContent).toContain(outcome.callback)
    expect(mount.textContent).not.toContain(other.reply)
    const memory = dateMemory(ally, decision)
    expect(memory).toContain(ally)
    expect(memory).toContain(detail)
    expect(memory.toLowerCase()).toContain(item.toLowerCase())
    expect(memory).toContain("pear blossom")
    expect(memory).not.toContain("Lark")

    const text = mount.textContent
    await React.act(() => root.unmount())
    root = createRoot(mount)
    await render(decision)
    expect(mount.textContent).toBe(text)
    expect(choose).toHaveBeenCalledTimes(1)
  },
)

it("does not introduce another character or invent a memory from unsupported saves", () => {
  expect(dateMemory("Mara", "voyage")).toBe("")
  expect(dateMemory("Ysra Venn", "other" as DateDecision)).toBe("")
  expect(dateMemory("Orren", "vow")).toBe(dateMemory("Orren Vale", "vow"))
  expect(dateMemory("Ysra", "voyage")).toBe(dateMemory("Ysra Venn", "voyage"))
})

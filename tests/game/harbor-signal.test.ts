// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { HarborSignal } from "@/components/game/harbor-signal"
import { harborSignal, shutters } from "@/lib/game/harbor-signal"
import type { FinchPath, MarketChoice } from "@/lib/game/night-market"

let root: ReturnType<typeof createRoot>
const onSolved = vi.fn()
async function open(path: FinchPath, choice: MarketChoice) {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  if (!document.body.childElementCount)
    root = createRoot(document.body.appendChild(document.createElement("div")))
  await React.act(async () =>
    root.render(React.createElement(HarborSignal, { path, choice, onSolved })),
  )
  const summary = document.querySelector("summary")!
  expect(summary.parentElement?.hasAttribute("open")).toBe(false)
  summary.click()
}
const status = () => document.querySelector('[aria-live="polite"]')!.textContent
const button = (mark: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === mark)!
async function flash(mark: string) {
  const target = button(mark)
  expect(target.type).toBe("button")
  target.focus()
  await React.act(async () => target.click())
}

afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  onSolved.mockClear()
})

it.each([
  ["town", "listen", ["Boat", "Wave", "Star"], "That’s Mum"],
  ["town", "trade", ["Star", "Boat", "Wave"], "empty berth"],
  ["bond", "listen", ["Wave", "Star", "Boat"], "second finch"],
  ["bond", "trade", ["Wave", "Boat", "Star"], "two empty cups"],
] as const)(
  "plays the %s / %s clue and resets without a second completion",
  async (path, choice, answer, ending) => {
    await open(path, choice)
    const scene = harborSignal(path, choice)
    expect(scene.order).toEqual(answer)
    expect(new Set(scene.order)).toEqual(new Set(shutters))
    expect(status()).toContain("0 of 3")
    expect(document.body.textContent).not.toContain(ending)
    await flash(answer[0])
    await flash(answer[2])
    expect(status()).toContain("1 of 3")
    expect(status()).toContain("Try again")
    await flash(answer[1])
    expect(status()).not.toContain("Try again")
    expect(onSolved).not.toHaveBeenCalled()
    await flash(answer[2])
    expect(status()).toContain("Signal received")
    expect(status()).toContain(ending)
    expect(document.activeElement).toBe(button(answer[2]))
    await flash(answer[2])
    expect(onSolved.mock.calls).toEqual([[true]])
    await flash("Play again")
    expect(onSolved.mock.calls).toEqual([[true], [false]])
    expect(document.activeElement).toBe(button("Boat"))
    expect(status()).toContain("0 of 3")
    expect(status()).not.toContain(ending)
  },
)

it("leaves an old lantern behind when a different market answer opens", async () => {
  await open("town", "listen")
  await flash("Boat")
  await open("town", "trade")
  expect(status()).toContain("0 of 3")
  await flash("Star")
  await open("bond", "trade")
  expect(status()).toContain("0 of 3")
  expect(onSolved).not.toHaveBeenCalled()
})

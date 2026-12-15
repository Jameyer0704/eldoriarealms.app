// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { Tideglass } from "@/components/game/tideglass"
import { rememberChoice } from "@/lib/game/tide-recovery"
import type { TideSave } from "@/lib/game/tideglass"

const initial: TideSave = { version: 1, moves: ["ferry", "align"], die: 12 }
const saved: TideSave = { ...initial, moves: [...initial.moves, "pact"] }
const scroll = vi.fn()
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("scrollTo", scroll)
  // A frame can run before the batched save updates replace the keyed article.
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => {
    run(0)
    return 1
  })
  root = createRoot(document.body.appendChild(document.createElement("div")))
})

afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  rememberChoice("focus", 0)
  scroll.mockClear()
  vi.unstubAllGlobals()
})

function button(label: string) {
  return Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.includes(label))!
}

async function render(onChoose: React.ComponentProps<typeof Tideglass>["onChoose"], recover = false) {
  await React.act(async () => {
    root.render(React.createElement(Tideglass, {
      initial, hero: "Mira", onChoose, onCourt: vi.fn(), sessionId: "focus",
      readSave: recover ? async () => saved : undefined,
    }))
  })
}

it("preserves restored scroll and focuses the replacement scene only when the pact lands", async () => {
  await render(async () => ({ save: saved, stale: false }))
  expect(scroll).not.toHaveBeenCalled()
  const oldHeading = document.querySelector("h1")
  await React.act(async () => button("Swear a witness pact").click())
  const heading = document.querySelector("h1")
  expect(heading).not.toBe(oldHeading)
  expect(heading?.textContent).toBe("Lantern Quay")
  expect(document.activeElement).toBe(heading)
  expect(scroll).toHaveBeenCalledTimes(1)
  const map = button("Fold map")
  map.focus()
  await React.act(async () => map.click())
  expect(document.activeElement).toBe(map)
  expect(scroll).toHaveBeenCalledTimes(1)
})

it("focuses the committed scene on late confirmation without resubmitting", async () => {
  rememberChoice("focus", 2, "pact")
  const choose = vi.fn()
  await render(choose, true)
  expect(choose).not.toHaveBeenCalled()
  expect(document.activeElement?.textContent).toBe("Lantern Quay")
  expect(document.activeElement?.tagName).toBe("H1")
})

it("focuses the mounted warning when confirmation fails", async () => {
  await render(async () => { throw Error("offline") })
  await React.act(async () => button("Swear a witness pact").click())
  expect(document.activeElement?.getAttribute("role")).toBe("alert")
})

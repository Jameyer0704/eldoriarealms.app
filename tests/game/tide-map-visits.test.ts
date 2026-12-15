// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { TideMap } from "@/components/game/tide-map"

let root: ReturnType<typeof createRoot>
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  root = createRoot(document.body.appendChild(document.createElement("div")))
})
afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

async function show(step: number, firstChoice?: string, quayHint?: string) {
  await React.act(async () => root.render(React.createElement(TideMap, { step, firstChoice, quayHint })))
  const [quay, lens, garden] = Array.from(document.querySelectorAll("button"))
  const details = document.getElementById(quay.getAttribute("aria-controls")!)!
  return { quay, lens, garden, details }
}

const press = (button: HTMLButtonElement) => React.act(async () => button.click())

it.each([
  ["ferry", "Twelve lanterns crossed", "Orren copied"],
  ["writ", "Twelve lanterns stayed", "Ysra cut"],
])("reveals the saved %s crossing on request while retaining the landmark controls", async (first, earned, other) => {
  const { quay, lens, garden, details } = await show(1, first)
  expect(details.textContent).toBe("")
  expect(details.getAttribute("aria-live")).toBe("polite")
  expect(quay.textContent).toContain("Visited")
  expect(lens.getAttribute("aria-current")).toBe("location")
  quay.focus()
  await press(quay)
  expect(document.activeElement).toBe(quay)
  expect(quay.getAttribute("aria-expanded")).toBe("true")
  expect(details.textContent).toContain(earned)
  expect(details.textContent).not.toContain(other)
  expect(details.textContent).toContain("A ferry crosses")
  expect(details.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
  await press(garden)
  expect(details.textContent).toContain("pear trees")
  expect(details.textContent).not.toContain(earned)
  expect(quay.getAttribute("aria-expanded")).toBe("false")
  await press(garden)
  expect(details.textContent).toBe("")
})

it.each([
  { step: 0, choice: "ferry" },
  { step: 2, choice: undefined },
  { step: 2, choice: "unknown" },
])("avoids inventing history at step $step with choice $choice", async ({ step, choice }) => {
  const { quay, details } = await show(step, choice)
  await press(quay)
  expect(details.textContent).toContain("A ferry crosses")
  expect(details.querySelector("svg")).toBeNull()
})

it("retains the current clue alongside the earlier crossing", async () => {
  const { quay, details } = await show(7, "ferry", "A lantern in the water.")
  await press(quay)
  expect(quay.textContent).toContain("Here · Clue")
  expect(details.textContent).toContain("A lantern in the water.")
  expect(details.textContent).toContain("Ysra cut")
})

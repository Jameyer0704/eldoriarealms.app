// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { performRoll } from "@/app/actions/dice-actions"
import { DiceRoller } from "@/components/dice-roller"
import type { DiceRollResult } from "@/lib/game/dice"

vi.mock("@/app/actions/dice-actions", () => ({ performRoll: vi.fn() }))

let root: ReturnType<typeof createRoot>
async function mount() {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  root = createRoot(document.body.appendChild(document.createElement("div")))
  const onRoll = vi.fn()
  await React.act(async () => {
    root.render(React.createElement(DiceRoller, { sessionId: "local", onRoll }))
  })
  const button = document.querySelector<HTMLButtonElement>('[aria-label="Roll d20"]')!
  button.focus()
  return { button, onRoll }
}

afterEach(async () => {
  await React.act(async () => root.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it("keeps keyboard focus, prevents duplicate rolls and announces only the confirmed value", async () => {
  let finish!: (result: DiceRollResult) => void
  vi.mocked(performRoll).mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
  const { button, onRoll } = await mount()
  const interval = vi.spyOn(window, "setInterval")
  const status = document.querySelector('[role="status"]')!
  await React.act(async () => button.click())
  expect(button.getAttribute("aria-disabled")).toBe("true")
  expect(status.textContent).toBe("Rolling d20…")
  expect(interval).not.toHaveBeenCalled()
  await React.act(async () => button.click())
  expect(performRoll).toHaveBeenCalledTimes(1)
  const roll = {
    expression: "d20", total: 20, modifier: 0, dice: [{ sides: 20, value: 20 }],
    criticalHit: true, timestamp: 1, rollId: "fixture",
  }
  await React.act(async () => finish(roll))
  expect(onRoll).toHaveBeenCalledWith(roll)
  expect(document.activeElement).toBe(button)
  expect(button.getAttribute("aria-disabled")).toBe("false")
  expect(status.textContent).toBe("d20 rolled 20. Critical hit!")
})

it("announces failure and leaves the die available for retry", async () => {
  vi.mocked(performRoll).mockRejectedValueOnce(new Error("Roll unavailable"))
  const { button, onRoll } = await mount()
  await React.act(async () => button.click())
  expect(document.querySelector('[role="alert"]')?.textContent).toBe("Roll unavailable")
  expect(button.getAttribute("aria-disabled")).toBe("false")
  expect(onRoll).not.toHaveBeenCalled()
})

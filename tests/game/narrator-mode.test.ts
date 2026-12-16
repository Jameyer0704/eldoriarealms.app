// @vitest-environment jsdom
import * as React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { NarratorMode } from "@/components/game/narrator-mode"
import type { AgeVerificationModalProps } from "@/components/game/age-verification-modal"

const { gate, persist } = vi.hoisted(() => ({ gate: vi.fn(), persist: vi.fn() }))
vi.mock("@/app/actions/game-actions", () => ({ setSessionContentMode: persist }))
vi.mock("@/components/game/age-verification-modal", () => ({ AgeVerificationModal: gate }))

let root: Root
let mount: HTMLElement
const change = vi.fn()
const busy = vi.fn()
const render = (mature = false, disabled = false, sessionId = "test-a") =>
  React.act(() => {
    root.render(
      React.createElement(NarratorMode, {
        sessionId,
        mature,
        disabled,
        onChange: change,
        onBusy: busy,
      }),
    )
  })
const button = (enabled: boolean) => mount.querySelectorAll("button")[Number(enabled)]
const select = (enabled: boolean) => React.act(() => button(enabled).click())
const dialog = () => gate.mock.calls.at(-1)![0] as AgeVerificationModalProps
beforeEach(() => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.resetAllMocks()
  gate.mockReturnValue(null)
  mount = document.body.appendChild(document.createElement("main"))
  root = createRoot(mount)
})
afterEach(async () => {
  await React.act(() => root.unmount())
  mount.remove()
  vi.unstubAllGlobals()
})

it("never opts in on render, while locked, or on stale confirmation after cancel", async () => {
  await render(false, true)
  await select(true)
  await render()
  await select(false)
  expect(gate).not.toHaveBeenCalled()
  expect(busy).not.toHaveBeenCalled()
  expect(button(false).getAttribute("aria-pressed")).toBe("true")
  await select(true)
  const stale = dialog()
  expect(stale.open).toBe(true)
  await React.act(() => stale.onOpenChange(false))
  expect(document.activeElement).toBe(button(true))
  expect(busy.mock.calls).toEqual([[true], [false]])
  await select(true)
  await React.act(() => stale.onConfirm())
  expect(persist).not.toHaveBeenCalled()
  expect(change).not.toHaveBeenCalled()
})

it("waits for both checks and commits only once even if confirmation repeats", async () => {
  let resolve!: (result: { ok: true }) => void
  persist.mockReturnValue(
    new Promise((done) => {
      resolve = done
    }),
  )
  await render()
  await select(true)
  expect(persist).not.toHaveBeenCalled()
  const verify = dialog()
  await render(false, true)
  await React.act(() => {
    verify.onConfirm()
    verify.onOpenChange(false)
    verify.onConfirm()
  })
  expect(persist.mock.calls).toEqual([["test-a", true]])
  expect(busy.mock.calls).toEqual([[true]])
  expect(change).not.toHaveBeenCalled()
  expect(button(false).getAttribute("aria-pressed")).toBe("true")
  await React.act(async () => resolve({ ok: true }))
  expect(change.mock.calls).toEqual([[true]])
  expect(busy.mock.calls).toEqual([[true], [false]])
  await render(true)
  expect(button(true).getAttribute("aria-pressed")).toBe("true")
})

it.each([
  ["MATURE_AGE_REQUIRED", "18"],
  ["PARTY_AGE_INCOMPLETE", "Everyone"],
  ["NOT_HOST", "Only the host"],
])("keeps PG-13 when the server rejects %s", async (code, reason) => {
  persist.mockResolvedValue({ ok: false, code })
  await render()
  await select(true)
  await React.act(async () => dialog().onConfirm())
  expect(mount.querySelector('[role="alert"]')?.textContent).toContain(reason)
  expect(button(false).getAttribute("aria-pressed")).toBe("true")
  expect(change).not.toHaveBeenCalled()
  expect(busy).toHaveBeenLastCalledWith(false)
})

it("can switch back directly and safely retry a failed save", async () => {
  persist.mockRejectedValueOnce(new Error("private detail")).mockResolvedValueOnce({ ok: true })
  await render(true)
  await select(false)
  expect(mount.querySelector('[role="alert"]')?.textContent).toContain("Try again")
  expect(mount.textContent).not.toContain("private detail")
  expect(change).not.toHaveBeenCalled()
  await select(false)
  expect(persist.mock.calls).toEqual([
    ["test-a", false],
    ["test-a", false],
  ])
  expect(gate).not.toHaveBeenCalled()
  expect(change.mock.calls).toEqual([[false]])
  expect(mount.querySelector('[role="alert"]')).toBeNull()
})

it("discards an old campaign’s pending gate and releases the parent lock", async () => {
  await render()
  await select(true)
  const stale = dialog()
  await render(false, false, "test-b")
  await React.act(() => stale.onConfirm())
  expect(persist).not.toHaveBeenCalled()
  expect(busy.mock.calls).toEqual([[true], [false]])
})

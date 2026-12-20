import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { createInteractSubmitGate } from "@/lib/world2d/player/interact-gate"

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d interact submit gate", () => {
  it("submits once, debounces repeats, and stays locked while a turn is pending", () => {
    let now = 1_000
    const gate = createInteractSubmitGate({ debounceMs: 250, now: () => now })
    expect(gate.tryBegin()).toBe(true)
    expect(gate.tryBegin()).toBe(false)
    gate.end()
    expect(gate.tryBegin()).toBe(false)
    now += 250
    expect(gate.tryBegin()).toBe(true)
    gate.end()
    now += 250
    gate.setTurnPending(true)
    expect(gate.tryBegin()).toBe(false)
    gate.setTurnPending(false)
    expect(gate.tryBegin()).toBe(true)
  })

  it("lets the window E key queue interact without submitting a second turn", () => {
    expect(host).toContain("createInteractSubmitGate")
    expect(host).toContain("pressInteract()")
    expect(host).not.toMatch(/if \(e\.key === "e" \|\| e\.key === "E"\) void runInteract\(\)/)
    expect(host).toContain("setTurnPending")
  })
})

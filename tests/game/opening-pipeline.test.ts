import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import { harborOpeningFallback, openingForHarborPort } from "@/lib/game/opening-pipeline"
import { portForLocation } from "@/lib/game/arrival"
import { openingFallbackFor, starterScenarioById } from "@/lib/game/starter-scenarios"

describe("opening pipeline", () => {
  it("harbor fallbacks use authored quay copy, not Rivervale or guest list", () => {
    const quay = harborOpeningFallback("quay")
    expect(quay).not.toBe(OPENING_FALLBACK_NARRATION)
    expect(quay).not.toBe(openingFallbackFor(starterScenarioById("sunken-court")))
    expect(quay).toContain("Harbor Docks")
    expect(quay).toContain("Ysra")
  })

  it("Harbor save keys resolve to a port, not Rivervale", () => {
    expect(portForLocation("Lantern Quay")).toBe("quay")
    expect(portForLocation("Harbor Docks")).toBe("quay")
    expect(portForLocation("Tide Observatory")).toBe("tower")
    expect(openingForHarborPort("garden").scene).toContain("Moon Garden")
  })

  it("ensureGameStoryInitialized persists authored Harbor openings without the model", () => {
    const src = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    const fn = src.slice(src.indexOf("async function ensureGameStoryInitialized"), src.indexOf("// Hold the session lock"))
    expect(fn).toMatch(/openingForHarborPort/)
    expect(fn).toMatch(/harborOpeningFallback/)
    expect(fn).not.toMatch(/OPENING_FALLBACK_NARRATION/)
    const harborBranch = fn.match(/if \(harborPort\) \{[\s\S]*?^\s{2}\}/m)?.[0] ?? ""
    expect(harborBranch.length).toBeGreaterThan(0)
    expect(harborBranch).not.toMatch(/callDungeonMasterAI/)
    expect(harborBranch).not.toMatch(/recordAiCall/)
  })
})
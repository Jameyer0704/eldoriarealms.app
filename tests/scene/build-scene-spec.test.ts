import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { presetAppearance } from "@/lib/game/appearance"
import { EXPLICIT_TEXT_BLOCKED_STATES } from "@/lib/ai/explicit-state-blocklist"
import { buildSceneSpec } from "@/lib/scene/build-scene-spec"
import { isRegionEligibleForExplicit } from "@/lib/ai/mature-region"

const matureEligible = {
  isGuest: false,
  isAdult: true,
  accountMatureOptIn: true,
  hasRecordedMatureAttestation: true,
  sessionContentMode: "mature" as const,
}

describe("buildSceneSpec", () => {
  it("builds from canon memory fields only", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: "bold",
    })
    memory.scene.where = "Lantern Quay"
    memory.scene.present = ["Ysra Venn"]
    memory.npcs = memory.npcs.map((n) =>
      n.id === "ysra_venn" ? { ...n, stage: "spark" } : n,
    )

    const spec = buildSceneSpec({
      memory,
      playerSavedLocation: "Lantern Quay",
      appearance: presetAppearance("scholar"),
      mature: matureEligible,
    })

    expect(spec.version).toBe(1)
    expect(spec.locationId).toBe("loc_harbor_docks")
    expect(spec.tier).toBe("steamy")
    expect(spec.characters.some((c) => c.id === "player")).toBe(true)
    expect(spec.characters.some((c) => c.id === "ysra_venn")).toBe(true)
  })

  it("forces pg13 tier for guests", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const spec = buildSceneSpec({
      memory,
      appearance: presetAppearance("scholar"),
      mature: { ...matureEligible, isGuest: true },
    })
    expect(spec.tier).toBe("pg13")
  })

  it("respects legal blocklist constants for region gate", () => {
    expect(EXPLICIT_TEXT_BLOCKED_STATES).toEqual(["SD", "OH", "IA"])
    expect(isRegionEligibleForExplicit({
      headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "SD" },
    })).toBe(false)
  })
})
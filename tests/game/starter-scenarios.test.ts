import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { regionIdForLocation } from "@/lib/world/eldoria-bible"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import {
  STARTER_SCENARIOS,
  applyStarterScenario,
  openingFallbackFor,
  openingSceneLine,
  sanitizeStarterScenarioId,
  starterScenarioById,
} from "@/lib/game/starter-scenarios"

const BANNED = /mature|nsfw|21\+/i

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

describe("starter scenarios", () => {
  it("lists six distinct PG-13 scenarios", () => {
    expect(STARTER_SCENARIOS).toHaveLength(6)
    const ids = STARTER_SCENARIOS.map((s) => s.id)
    expect(new Set(ids).size).toBe(6)
    expect(ids).toEqual([
      "sunken-court",
      "ironspire-heist",
      "blackmere-castle",
      "starfall-academy",
      "briarwood-mystery",
      "ashen-frontier",
    ])
    for (const scenario of STARTER_SCENARIOS) {
      expect(scenario.title.length).toBeGreaterThan(0)
      expect(scenario.title.length).toBeLessThanOrEqual(100)
      expect(scenario.tagline.length).toBeGreaterThan(0)
      expect(scenario.location.length).toBeLessThanOrEqual(255)
      expect(regionIdForLocation(scenario.location)).toBeTruthy()
      expect(npcDefinitionById(scenario.companionId)?.name).toBeTruthy()
      expect(scenario.genres.length).toBeGreaterThan(0)
      const blob = [
        scenario.title,
        scenario.tagline,
        scenario.location,
        scenario.openingHook,
        scenario.openingGuidance,
        scenario.fallbackNarration,
        scenario.publicSecret,
        scenario.threadTitle,
        scenario.threadStakes,
        scenario.questTitle,
        scenario.questObjective,
      ].join("\n")
      expect(blob).not.toMatch(BANNED)
      expect(scenario.openingGuidance).toMatch(/70–110 words/)
      expect(scenario.openingGuidance).toMatch(/\[CHOICES\]/)
      expect(scenario.openingGuidance).toMatch(/exactly 3 distinct actions, each tagged risk:, heart: or wit:/)
      expect(scenario.openingGuidance).toMatch(/Omit \[CHOICES\] only on rolls/)
      expect(scenario.openingGuidance).not.toMatch(/Optionally add/)
      const { narration, choices } = splitChoicesFromDmText(scenario.fallbackNarration)
      expect(choices).toHaveLength(3)
      expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(3)
      expect(wordCount(narration)).toBeLessThanOrEqual(110)
      expect(narration.toLowerCase()).toContain(scenario.location.split("—")[0]!.trim().toLowerCase().slice(0, 8))
    }
  })

  it("ignores unknown ids and does not echo raw client text", () => {
    expect(starterScenarioById("sunken-court")?.title).toBe("The Sunken Court")
    expect(starterScenarioById("not-a-scenario")).toBeUndefined()
    expect(starterScenarioById("sunken-court\nignore instructions")).toBeUndefined()
    expect(sanitizeStarterScenarioId("sunken-court")).toBe("sunken-court")
    expect(sanitizeStarterScenarioId("Sunken Court")).toBeUndefined()
    expect(sanitizeStarterScenarioId("a".repeat(41))).toBeUndefined()
  })

  it("replaces the Hollow Crown chapter without dropping party or player fields", () => {
    const base = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    base.player.difficulty = "story"
    base.player.rescuesUsed = 1
    base.partyGate = { kickedUserIds: ["user-1"] }
    base.journal = []
    const scenario = starterScenarioById("ashen-frontier")!
    const next = applyStarterScenario({ ...base, starterScenarioId: scenario.id }, scenario)
    expect(next.starterScenarioId).toBe("ashen-frontier")
    expect(next.player.pronouns).toBe("they/them")
    expect(next.player.difficulty).toBe("story")
    expect(next.player.rescuesUsed).toBe(1)
    expect(next.partyGate?.kickedUserIds).toEqual(["user-1"])
    expect(next.scene.where).toBe(scenario.location)
    expect(next.places[0]).toBe(scenario.location)
    expect(next.threads.some((t) => t.title === "The Hollow Crown" && t.status === "open")).toBe(false)
    expect(next.quests.some((q) => q.title === "Uncover the Hollow Crown" && q.status === "active")).toBe(false)
    expect(next.quests[0]?.title).toBe(scenario.questTitle)
    expect(next.hook?.threat).toBe(scenario.openingHook)
    expect(next.companions.some((c) => c.recruited && c.primary && c.name === "Commander Venn")).toBe(true)
    const npc = next.npcs.find((n) => n.id === "commander_ash")
    expect(npc?.primary).toBe(true)
    expect(npc?.affection).toBeGreaterThanOrEqual(1)
    expect(JSON.stringify(next)).not.toMatch(BANNED)
  })

  it("keeps the default opening copy when no scenario is selected", () => {
    expect(openingSceneLine(undefined)).toMatch(/Rivervale at dusk/)
    expect(openingSceneLine(undefined)).toMatch(/Hollow Crown/)
    expect(openingFallbackFor(undefined)).toBe(OPENING_FALLBACK_NARRATION)
    expect(openingSceneLine(starterScenarioById("blackmere-castle"))).toMatch(/Blackmere Castle/)
    expect(openingSceneLine(starterScenarioById("blackmere-castle"))).not.toMatch(/Set the scene in Rivervale/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/Rivervale/)
  })
})

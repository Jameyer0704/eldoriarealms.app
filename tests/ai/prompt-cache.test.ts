import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { buildDmStablePrefix, buildDmVolatileTail } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { cachedTokensFromUsage } from "@/lib/ai/usage-cache"
import { pg13TurnUsd } from "@/lib/billing/turn-cost"
import { formatLibraryForPrompt, selectLibraryRows } from "@/lib/game/library-retrieve"

const mechanics = {
  skillBlock: "  Persuasion: +4",
  classFeatures: "  - Spellcasting",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

describe("narration prompt cache planning", () => {
  it("shares one stable prefix hash per mature flag while tails differ", () => {
    const memoryA = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: "x".repeat(200),
    })
    memoryA.heldItemIds = ["lantern_bullseye"]
    memoryA.lastChoice = { stake: "risk", text: "Leap the rail" }

    const memoryB = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: "y".repeat(200),
    })
    memoryB.heldItemIds = ["potion_of_healing"]
    memoryB.lastChoice = { stake: "heart", text: "Stay and listen" }

    const prefixA = buildDmStablePrefix({ mature: false })
    const prefixB = buildDmStablePrefix({ mature: false })
    const hashA = createHash("sha256").update(prefixA).digest("hex")
    const hashB = createHash("sha256").update(prefixB).digest("hex")
    expect(hashA).toBe(hashB)

    const tailA = buildDmVolatileTail({
      mature: false,
      loveInterest: "anyone",
      memory: memoryA,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "The Wolf Yard",
      identityLine: "Hero",
      mechanics,
    })
    const tailB = buildDmVolatileTail({
      mature: false,
      loveInterest: "anyone",
      memory: memoryB,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "Silvergale Docks",
      identityLine: "Hero",
      mechanics,
    })
    expect(tailA).not.toBe(tailB)

    expect(tailA).toContain("Earlier choice:")
    expect(tailA).toContain("Leap the rail")
    expect(tailB).toContain("Stay and listen")

    const maturePrefix = buildDmStablePrefix({ mature: true })
    expect(createHash("sha256").update(maturePrefix).digest("hex")).not.toBe(hashA)

    const women = buildDmVolatileTail({
      mature: false,
      loveInterest: "women",
      memory: memoryA,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "The Wolf Yard",
      identityLine: "Hero",
      mechanics,
    })
    const men = buildDmVolatileTail({
      mature: false,
      loveInterest: "men",
      memory: memoryA,
      storySummary: "",
      partyInfo: "- Hero",
      sessionName: "Test",
      location: "The Wolf Yard",
      identityLine: "Hero",
      mechanics,
    })
    expect(buildDmStablePrefix({ mature: false })).toBe(prefixA)
    expect(prefixA).not.toContain("Lyra")
    expect(women).not.toBe(men)
  })

  it("maps cached usage tokens and estimates a PG-13 turn cost", () => {
    expect(
      cachedTokensFromUsage({ inputTokens: 8670, cachedInputTokens: 4000 }),
    ).toBe(4000)
    expect(cachedTokensFromUsage({ inputTokens: 100 })).toBe(0)
    const usd = pg13TurnUsd({
      cachedInputTokens: 4000,
      freshInputTokens: 4670,
      outputTokens: 200,
      calls: 1.7,
      memoryInputTokens: 3000,
      memoryOutputTokens: 400,
    })
    expect(usd).toBeLessThanOrEqual(0.014)
    expect(usd).toBeGreaterThanOrEqual(0.01)
  })

  it("allows an eight-row library block within the 8670 token narration gate", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.heldItemIds = ["lantern_bullseye", "potion_of_healing", "healers_kit"]
    memory.knownPowerIds = ["rivervale_bridge_light", "rivervale_ferry_silence"]
    memory.activeQuestId = "rivervale_lantern_debt"
    const rows = selectLibraryRows({
      heldItemIds: memory.heldItemIds,
      knownPowerIds: memory.knownPowerIds,
      activeQuestId: memory.activeQuestId,
      doneObjectiveIds: [],
      presentNpcIds: ["kael_rivervale", "eldan_miller"],
    })
    expect(rows.length).toBeGreaterThan(0)
    const prompt =
      buildDmStablePrefix({ mature: false }) +
      "\n\n" +
      buildDmVolatileTail({
        mature: false,
        loveInterest: "anyone",
        memory,
        storySummary: "",
        partyInfo: "- Hero",
        sessionName: "Gate",
        location: "The Wolf Yard",
        identityLine: "Hero",
        mechanics,
      })
    expect(Math.ceil(prompt.length / 4)).toBeLessThanOrEqual(8670)
  })
})
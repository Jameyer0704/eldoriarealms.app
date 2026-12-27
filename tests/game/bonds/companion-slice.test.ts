import { describe, expect, it } from "vitest"
import {
  SLICE_ROMANCE_COMPANION_ID,
  applyCompanionTalk,
  assertRomanceCompanionAdult,
  hydrateRelationshipState,
  listRomanceCompanions,
  romanceCompanionById,
  serializeRelationshipState,
} from "@/lib/game/bonds"

describe("slice romance companion", () => {
  it("exposes Kael Thornmantle as an adult romanceable companion", () => {
    const companions = listRomanceCompanions()
    expect(companions.length).toBeGreaterThanOrEqual(1)
    const kael = romanceCompanionById(SLICE_ROMANCE_COMPANION_ID)
    expect(kael?.name).toBe("Kael Thornmantle")
    expect(kael?.age).toBeGreaterThanOrEqual(18)
    expect(kael?.adult).toBe(true)
    expect(kael?.romanceable).toBe(true)
    expect(kael?.mapNpcId).toBe("kael-thornmantle")
    expect(kael?.personality.length).toBeGreaterThan(8)
    expect(kael?.backstory.length).toBeGreaterThan(20)
    expect(() => assertRomanceCompanionAdult(kael!)).not.toThrow()
  })

  it("raises affinity when the player talks with Kael", () => {
    const start = applyCompanionTalk({
      npcId: "kael_rivervale",
      meters: { affinity: 1, trust: 1, tension: 0 },
      stage: "acquaintance",
      day: 1,
      giftsReceived: [],
      affinityFromGifts: 0,
    })
    expect(start.applied).toBe(true)
    expect(start.meters.affinity).toBe(2)
  })

  it("round-trips relationship state for the save/load stream", () => {
    const saved = serializeRelationshipState({
      clockDay: 2,
      companions: [
        {
          npcId: "kael_rivervale",
          affinity: 4,
          approval: 4,
          trust: 3,
          tension: 1,
          stage: "friend",
          giftsReceived: ["i_honey_cakes"],
          milestonesUnlocked: ["acquaintance"],
          following: false,
          recruited: false,
        },
      ],
    })
    expect(saved.version).toBe(1)
    const loaded = hydrateRelationshipState(saved)
    expect(loaded.companions[0]?.npcId).toBe("kael_rivervale")
    expect(loaded.companions[0]?.affinity).toBe(4)
    expect(loaded.companions[0]?.stage).toBe("friend")
    expect(hydrateRelationshipState({ version: 99 }).companions).toEqual([])
  })
})

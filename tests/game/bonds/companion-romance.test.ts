import { describe, expect, it } from "vitest"
import {
  COMPANION_MILESTONE_IDS,
  applyCompanionGift,
  applyCompanionJealousy,
  assertRomanceCompanionAdult,
  companionIsFollowing,
  companionMilestoneBeat,
  hydrateRelationshipState,
  listRomanceCompanions,
  romanceCompanionById,
  serializeRelationshipState,
  setCompanionFollow,
  unlockCompanionMilestones,
} from "@/lib/game/bonds"

const MATURE_WORDS = /\b(nude|naked|undress|sex|explicit|bedchamber heat)\b/i

describe("romance companions", () => {
  it("lists at least four adult romanceable companions", () => {
    const companions = listRomanceCompanions()
    expect(companions.length).toBeGreaterThanOrEqual(4)
    const ids = companions.map((row) => row.id)
    expect(ids).toEqual(
      expect.arrayContaining(["kael_rivervale", "isyra_veil", "tomas_briar", "sera_llerivalen"]),
    )
    for (const companion of companions) {
      expect(companion.age).toBeGreaterThanOrEqual(18)
      expect(companion.adult).toBe(true)
      expect(companion.romanceable).toBe(true)
      expect(() => assertRomanceCompanionAdult(companion)).not.toThrow()
    }
    expect(romanceCompanionById("isyra-vale")?.id).toBe("isyra_veil")
    expect(romanceCompanionById("tomas-briar")?.age).toBe(31)
    expect(romanceCompanionById("seraphine-dumont")?.age).toBe(27)
  })

  it("rejects an underage romance profile", () => {
    expect(() =>
      assertRomanceCompanionAdult({
        id: "too_young",
        mapNpcId: "too-young",
        name: "Too Young",
        age: 17,
        adult: true,
        romanceable: true,
        personality: "placeholder",
        backstory: "This profile must never ship as romanceable.",
        giftTaste: { loved: [], liked: [], disliked: [], hated: [] },
      }),
    ).toThrow(/underage/)
  })
})

describe("companion gifts and jealousy", () => {
  it("applies loved and hated gifts from each companion taste list", () => {
    const loved = applyCompanionGift({
      npcId: "kael_rivervale",
      itemId: "i_rv_cider_locket",
      meters: { affinity: 2, trust: 3, tension: 0 },
      stage: "friend",
      day: 2,
      giftsReceived: [],
      affinityFromGifts: 0,
    })
    expect(loved.applied).toBe(true)
    expect(loved.kind).toBe("gift_loved")
    expect(loved.meters.affinity).toBeGreaterThan(2)
    expect(loved.giftsReceived).toContain("i_rv_cider_locket")

    const hated = applyCompanionGift({
      npcId: "isyra-vale",
      itemId: "i_court_perfume",
      meters: { affinity: 3, trust: 2, tension: 0 },
      stage: "friend",
      day: 2,
      giftsReceived: [],
      affinityFromGifts: 0,
    })
    expect(hated.kind).toBe("gift_hated")
    expect(hated.meters.affinity).toBeLessThan(3)
  })

  it("raises tension on the other companions when one receives attention", () => {
    const next = applyCompanionJealousy({
      focusNpcId: "kael_rivervale",
      companions: [
        { npcId: "kael_rivervale", affinity: 4, trust: 3, tension: 0, stage: "friend" },
        { npcId: "isyra_veil", affinity: 3, trust: 2, tension: 0, stage: "acquaintance" },
        { npcId: "tomas_briar", affinity: 1, trust: 0, tension: 0, stage: "stranger" },
      ],
    })
    const isyra = next.find((row) => row.npcId === "isyra_veil")
    const tomas = next.find((row) => row.npcId === "tomas_briar")
    const kael = next.find((row) => row.npcId === "kael_rivervale")
    expect(kael?.tension).toBe(0)
    expect(isyra?.tension).toBe(1)
    expect(tomas?.tension).toBe(0)
  })
})

describe("companion milestones and PG-13 beats", () => {
  it("unlocks at least five milestones as affinity and trust rise", () => {
    expect(COMPANION_MILESTONE_IDS.length).toBeGreaterThanOrEqual(5)
    const unlocked = unlockCompanionMilestones({
      npcId: "kael_rivervale",
      affinity: 8,
      trust: 5,
      tension: 1,
      metTurns: 4,
      stage: "beloved",
      secretShared: true,
      confessionAccepted: true,
      alreadyUnlocked: [],
    })
    expect(unlocked).toEqual(expect.arrayContaining([...COMPANION_MILESTONE_IDS]))
    expect(unlocked.length).toBeGreaterThanOrEqual(5)
  })

  it("keeps the default romance path PG-13 and never marks beats mature", () => {
    for (const companion of listRomanceCompanions()) {
      for (const milestoneId of COMPANION_MILESTONE_IDS) {
        const beat = companionMilestoneBeat({
          npcId: companion.id,
          milestoneId,
          sessionContentMode: "mature",
          isAdult: false,
        })
        expect(beat.mature).toBe(false)
        expect(beat.text.length).toBeGreaterThan(12)
        expect(beat.text).not.toMatch(MATURE_WORDS)
      }
    }
  })

  it("still withholds mature beats unless the existing content-mode gate opens", () => {
    const closed = companionMilestoneBeat({
      npcId: "kael_rivervale",
      milestoneId: "beloved",
      sessionContentMode: "standard",
      isAdult: true,
    })
    expect(closed.mature).toBe(false)

    const open = companionMilestoneBeat({
      npcId: "kael_rivervale",
      milestoneId: "beloved",
      sessionContentMode: "mature",
      isAdult: true,
    })
    expect(open.mature).toBe(true)
    expect(open.text.length).toBeGreaterThan(12)
  })
})

describe("companion follow and save", () => {
  it("records follow on relationship state for save/load", () => {
    const memory = {
      companions: [
        {
          id: "kael_rivervale",
          name: "Kael Thornmantle",
          affection: 4,
          trust: 3,
          tension: 0,
          stage: "friend",
          romanceable: true,
          following: false,
        },
      ],
    }
    expect(companionIsFollowing(memory, "kael-thornmantle")).toBe(false)
    setCompanionFollow(memory, "kael-thornmantle", true)
    expect(companionIsFollowing(memory, "kael_rivervale")).toBe(true)

    const saved = serializeRelationshipState({
      clockDay: 3,
      companions: [
        {
          npcId: "kael_rivervale",
          affinity: 4,
          approval: 4,
          trust: 3,
          tension: 0,
          stage: "friend",
          giftsReceived: [],
          milestonesUnlocked: ["first_talk", "acquaintance"],
          following: true,
          recruited: true,
        },
      ],
    })
    expect(hydrateRelationshipState(saved).companions[0]?.following).toBe(true)
  })
})

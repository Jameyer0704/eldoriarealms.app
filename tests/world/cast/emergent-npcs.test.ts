import { describe, expect, it } from "vitest"
import {
  EMERGENT_NPC_CAP,
  applyEmergentRomancePromotion,
  applyNpcNewTag,
  canPromoteEmergentRomance,
  deriveEmergentGiftTastes,
  emergentPromptBudgetForPresent,
  emptyEmergentBond,
  evictEmergentNpcIfNeeded,
  extractNpcNewTags,
  parseNpcNewTag,
  resolveEmergentGiftKind,
  validateEmergentNpc,
  type EmergentNpc,
} from "@/lib/world/cast/emergent-npcs"

const TAG =
  "[NPC_NEW: Rowan Pike | 29 | man | he/him | Human | Harbor shipwright | Sun-bleached coat | dry wit | finish the ferry rebuild]"

describe("[NPC_NEW] parsing", () => {
  it("parses a valid tag line", () => {
    const parsed = parseNpcNewTag(TAG)
    expect(parsed?.name).toBe("Rowan Pike")
    expect(parsed?.age).toBe(29)
    expect(parsed?.role).toMatch(/shipwright/)
  })

  it("caps extracted tags at two per turn", () => {
    const text = `${TAG}\n${TAG.replace("Rowan", "Silas")}\n${TAG.replace("Rowan", "Tamsin")}`
    expect(extractNpcNewTags(text)).toHaveLength(2)
  })
})

describe("emergent NPC validation", () => {
  it("rejects under-21 and youthful framing", () => {
    expect(validateEmergentNpc({ ...baseDraft(), age: 19 }).ok).toBe(false)
    expect(
      validateEmergentNpc({
        ...baseDraft(),
        age: 25,
        role: "academy student in Rivervale",
      }).ok,
    ).toBe(false)
    expect(
      validateEmergentNpc({
        ...baseDraft(),
        personality: "looks like a celebrity likeness",
      }).ok,
    ).toBe(false)
  })

  it("rejects canon cast collisions for Ysra and Lord Cael", () => {
    const ysra = applyNpcNewTag(
      { ...baseParsed(), name: "Ysra", age: 30 },
      { turn: 3, locationId: "loc_harbor_docks", existing: [] },
    )
    expect(ysra.action).toBe("reject")
    if (ysra.action === "reject") expect(ysra.reason).toBe("canon_collision")

    const cael = applyNpcNewTag(
      { ...baseParsed(), name: "Lord Cael Maren", age: 29 },
      { turn: 4, locationId: "loc_maren_manor", existing: [] },
    )
    expect(cael.action).toBe("reject")
  })

  it("creates and merges emergent NPCs", () => {
    const created = applyNpcNewTag(baseParsed(), {
      turn: 1,
      locationId: "loc_harbor_docks",
      existing: [],
    })
    expect(created.action).toBe("create")
    if (created.action !== "create") return
    const merged = applyNpcNewTag(
      { ...baseParsed(), name: "Rowan  Pike" },
      {
        turn: 2,
        locationId: "loc_harbor_docks",
        existing: [created.npc],
      },
    )
    expect(merged.action).toBe("merge")
    if (merged.action === "merge") expect(merged.npc.lastSeenTurn).toBe(2)
  })
})

describe("emergent romance promotion and gifts", () => {
  it("requires friend meters and explicit confirmation", () => {
    const npc: EmergentNpc = {
      ...minimalNpc(),
      bond: { ...emptyEmergentBond(), affection: 4, trust: 3, stage: "friend" },
    }
    expect(canPromoteEmergentRomance(npc)).toBe(true)
    expect(applyEmergentRomancePromotion(npc, { playerConfirmedRomance: false }).romanceable).toBe(
      false,
    )
    const promoted = applyEmergentRomancePromotion(npc, { playerConfirmedRomance: true })
    expect(promoted.romanceable).toBe(true)
    const declined = applyEmergentRomancePromotion(npc, { playerDeclinedRomance: true })
    expect(declined.bond.romanceDeclined).toBe(true)
  })

  it("derives deterministic emergent gift tastes from role/personality", () => {
    const tastes = deriveEmergentGiftTastes("Harbor captain", "proud and precise")
    expect(tastes.likedTag).toBe("lantern")
    expect(tastes.dislikedTag).toBe("perfume")
    const npc = minimalNpc()
    expect(resolveEmergentGiftKind(npc, "i_harbor_lantern")).toBe("gift_liked")
  })
})

describe("emergent cap and prompt budget", () => {
  it("evicts only untouched strangers when at cap", () => {
    const strangers: EmergentNpc[] = Array.from({ length: EMERGENT_NPC_CAP }, (_, i) => ({
      ...minimalNpc(),
      id: `em_stranger_${i}`,
      lastSeenTurn: i,
      bond: emptyEmergentBond(),
    }))
    const friend: EmergentNpc = {
      ...minimalNpc(),
      id: "em_friend",
      romanceable: false,
      bond: { ...emptyEmergentBond(), stage: "friend", affection: 3 },
    }
    const list = [...strangers, friend]
    const evicted = evictEmergentNpcIfNeeded(list)
    expect(evicted).toHaveLength(EMERGENT_NPC_CAP)
    expect(evicted.some((n) => n.id === "em_friend")).toBe(true)
  })

  it("keeps three present emergents inside ~320 token char budget", () => {
    const npcs = [minimalNpc(), minimalNpc(), minimalNpc()].map((n, i) => ({
      ...n,
      id: `em_${i}`,
      bond: {
        ...emptyEmergentBond(),
        memory: [
          {
            id: "1",
            turn: 1,
            npcId: n.id,
            kind: "kindness" as const,
            text: "Shared a laugh.",
            weight: 2 as const,
          },
        ],
      },
    }))
    expect(emergentPromptBudgetForPresent(npcs)).toBeLessThanOrEqual(3 * 360)
  })
})

function baseParsed() {
  return {
    name: "Rowan Pike",
    age: 29,
    gender: "man" as const,
    pronouns: "he/him",
    species: "Human",
    role: "Harbor shipwright",
    look: "Sun-bleached coat",
    personality: "dry wit",
    want: "finish the ferry rebuild",
  }
}

function baseDraft() {
  return baseParsed()
}

function minimalNpc(): EmergentNpc {
  return {
    id: "em_rowan_pike_abcd",
    ...baseParsed(),
    homeLocationId: "loc_harbor_docks",
    lastSeenLocationId: "loc_harbor_docks",
    createdTurn: 1,
    lastSeenTurn: 1,
    romanceable: false,
    bond: emptyEmergentBond(),
  }
}
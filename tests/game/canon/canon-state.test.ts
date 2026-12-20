import {
  CANON_CONTEXT_CHAR_CAP,
  applyCanonTags,
  buildCanonContext,
  hydrateCanonFields,
  parseCanonTags,
  validateTurnAgainstCanon,
} from "@/lib/game/canon"
import { parseDMResponse as parseDm } from "@/lib/game/response-parser"
import {
  createEmptyStoryMemory as emptyMemory,
  parseStoryMemory,
} from "@/lib/game/story-memory"
import { describe, expect, it } from "vitest"

describe("canon state (stream O)", () => {
  it("hydrates v1 saves with canonVersion 2 defaults", () => {
    const raw = emptyMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const v1 = parseStoryMemory(JSON.parse(JSON.stringify(raw)))
    expect(v1?.canonVersion).toBe(2)
    expect(v1?.world?.clock.turnCount).toBe(0)
    expect(v1?.heroine?.pronouns).toBe("she/her")
  })

  it("strips canon tags from visible narration", () => {
    const raw =
      "The harbor glows. [FACT: world | none | 2 | Names vanish from the register.] [FLAG: unlock_rivervale | true]"
    const parsed = parseDm(raw)
    expect(parsed.narration).not.toMatch(/\[FACT:/)
    expect(parsed.narration).not.toMatch(/\[FLAG:/)
    expect(parsed.canonTags.facts).toHaveLength(1)
  })

  it("rejects wound add without combat and dead-npc vows", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    memory.world.deadNpcIds = ["ysra_venn"]
  const tags = parseCanonTags(
      "[WOUND: add | burn | bleeding | collarbone burn] [VOW: open | ysra_venn | wait for me]",
    )
    const result = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 0,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    expect(result.rejected.map((r) => r.reason)).toContain("wound_add_without_combat")
    expect(result.rejected.map((r) => r.reason)).toContain("dead_npc")
  })

  it("drops flags that are not on the allowlist", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    const tags = parseCanonTags("[FLAG: totally_made_up_flag | true]")
    const result = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 0,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    expect(result.accepted.flags).toHaveLength(0)
    expect(result.rejected[0]?.reason).toBe("flag_not_allowlisted")
  })

  it("rejects item_used when not in inventory", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    const tags = parseCanonTags("[ITEM_USED: starling_charm]")
    const result = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 0,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    expect(result.rejected[0]?.reason).toBe("item_not_owned")
  })

  it("locks defeated bosses from taking damage", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    memory.world.bosses = {
      korr: {
        id: "korr",
        status: "defeated",
        hpCurrent: 0,
        hpMax: 100,
        phase: 3,
        lootClaimed: true,
      },
    }
    const tags = parseCanonTags("[BOSS: korr | damage 10]")
    const result = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 3,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    expect(result.rejected[0]?.reason).toBe("boss_terminal")
  })

  it("buildCanonContext stays within char cap with bloated state", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    memory.canonFacts = Array.from({ length: 60 }, (_, i) => ({
      id: `f${i}`,
      scope: "world" as const,
      text: `Fact number ${i} about the harbor and the hollow crown`.repeat(2),
      turn: i,
      weight: (i % 3) as 1 | 2 | 3,
    }))
    memory.rollingSummary = {
      text: "Previously you learned the tide register lies.".repeat(40),
      throughTurn: 12,
      chapterIndex: 1,
      openCliffhanger: "The ferry bell rang alone.",
    }
    memory.world.clock.turnCount = 12
    const block = buildCanonContext(memory, {
      name: "Hero",
      hp: 20,
      maxHp: 24,
      ac: 14,
      spellSlotsLine: "none",
    })
    expect(block.length).toBeLessThanOrEqual(CANON_CONTEXT_CHAR_CAP)
    expect(block).toMatch(/CANON STATE/)
  })

  it("applyCanonTags merges duplicate facts", () => {
    const memory = hydrateCanonFields(emptyMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    const tags = parseCanonTags("[FACT: world | none | 2 | Ysra keeps the tide register]")
    const validation = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 0,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    const next = applyCanonTags(memory, validation)
    expect(next.canonFacts.length).toBe(1)
  })
})
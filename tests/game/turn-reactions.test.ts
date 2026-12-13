import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  TURN_REACTION_CAP,
  applyFreshTurnReactions,
  omitTurnReactionsFromMemory,
  parseTurnReactions,
  toggleTurnReaction,
} from "@/lib/game/turn-reactions"

const EVENT_A = "11111111-1111-4111-8111-111111111111"
const EVENT_B = "22222222-2222-4222-8222-222222222222"
const SENTINEL = "REACTION-SENTINEL-ZEPHYR"

describe("turn reactions", () => {
  it("toggles one key per narration and replaces without growing", () => {
    const on = toggleTurnReaction(undefined, EVENT_A, "favorite")
    expect(on.active).toBe("favorite")
    expect(on.reactions).toEqual({ [EVENT_A]: "favorite" })
    const swapped = toggleTurnReaction(on.reactions, EVENT_A, "chills")
    expect(swapped.active).toBe("chills")
    expect(Object.keys(swapped.reactions ?? {})).toEqual([EVENT_A])
    const off = toggleTurnReaction(swapped.reactions, EVENT_A, "chills")
    expect(off.active).toBeNull()
    expect(off.reactions).toBeUndefined()
  })

  it("rejects a new id when 100 reactions are stored and still allows removal", () => {
    const full: Record<string, "favorite"> = {}
    for (let i = 0; i < TURN_REACTION_CAP; i++) {
      full[`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`] = "favorite"
    }
    const blocked = toggleTurnReaction(full, EVENT_B, "plot_twist")
    expect(blocked.code).toBe("FULL")
    expect(blocked.reactions).toBe(full)
    const firstId = Object.keys(full)[0]!
    const removed = toggleTurnReaction(full, firstId, "favorite")
    expect(removed.code).toBeUndefined()
    expect(removed.reactions?.[firstId]).toBeUndefined()
  })

  it("drops bad keys and keeps the first 100 on parse", () => {
    const raw: Record<string, unknown> = { "not-a-uuid": "favorite", [EVENT_A]: "hilarious", [EVENT_B]: "nope" }
    expect(parseTurnReactions(raw)).toEqual({ [EVENT_A]: "hilarious" })
    expect(parseTurnReactions(null)).toBeUndefined()
    expect(toggleTurnReaction(undefined, "optimistic-pending", "favorite").code).toBe("INVALID")
  })

  it("round-trips on story memory and strips a non-owner copy including lastTurn", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const saved = parseStoryMemory({ ...base, turnReactions: { [EVENT_A]: "plot_twist", junk: "favorite" } })
    expect(saved?.turnReactions).toEqual({ [EVENT_A]: "plot_twist" })
    const cleared = applyFreshTurnReactions(saved!, null)
    expect(cleared.turnReactions).toBeUndefined()
    const hidden = omitTurnReactionsFromMemory({
      turnReactions: { [EVENT_A]: SENTINEL },
      lastTurn: { memory: { turnReactions: { [EVENT_A]: SENTINEL }, facts: ["kept"] } },
    })
    expect(JSON.stringify(hidden)).not.toContain(SENTINEL)
    expect(JSON.stringify(hidden)).toContain("kept")
    expect(omitTurnReactionsFromMemory(null)).toBeNull()
  })
})
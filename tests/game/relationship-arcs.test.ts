import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  clampBond,
  consumePresentedCues,
  syncRelationshipJournal,
  unconsumedRelationshipCues,
} from "@/lib/game/relationship-arcs"

describe("relationship journal", () => {
  it("unlocks loyalty once and keeps the player-facing line free of secrets", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const miri = memory.companions.find((c) => c.id === "companion_squire")!
    miri.recruited = true
    miri.trust = 6
    const next = syncRelationshipJournal(memory)
    const entry = next.journal?.find((e) => e.id === "companion_squire:loyalty")
    expect(entry?.title).toBe("Loyalty")
    expect(entry?.memory).toBe("Miri Vale steps between you and the danger without being asked.")
    expect(entry?.memory.toLowerCase()).not.toMatch(/secret|mature|21\+/)
    expect(entry?.consumed).toBe(false)
    expect(syncRelationshipJournal(next).journal?.filter((e) => e.id === entry!.id)).toHaveLength(1)
  })

  it("writes jealousy only when another romanceable bond is already warm", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) => {
      if (n.id === "sera_llerivalen") return { ...n, affection: 4, tension: 3, trust: 2 }
      if (n.id === "kael_rivervale") return { ...n, affection: 4 }
      return n
    })
    const next = syncRelationshipJournal(memory)
    const jealousy = next.journal?.find((e) => e.id === "sera_llerivalen:jealousy")
    expect(jealousy?.memory).toContain("goes quiet when")
    expect(jealousy?.memory).toContain("Kael Thornmantle")
  })

  it("offers a confession as a vow, not a forced scene", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) =>
      n.id === "lyra_silvergale" ? { ...n, affection: 8, trust: 5, tension: 0 } : n,
    )
    const next = syncRelationshipJournal(memory)
    const entry = next.journal?.find((e) => e.id === "lyra_silvergale:confession")
    expect(entry?.memory).toBe("They say your name like a vow, and wait for you to answer.")
    expect(entry?.cue).toMatch(/Do not force it/)
    expect(entry?.cue).not.toMatch(/21\+/)
  })

  it("consumes the cues that were already on the page and leaves a new unlock for the next turn", () => {
    const before = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const seeded = syncRelationshipJournal({
      ...before,
      companions: before.companions.map((c) =>
        c.id === "companion_squire" ? { ...c, recruited: true, trust: 6 } : c,
      ),
    })
    expect(unconsumedRelationshipCues(seeded, 2)[0]).toContain("LOYALTY Miri Vale")
    const after = structuredClone(seeded)
    const miri = after.companions.find((c) => c.id === "companion_squire")!
    miri.affection = 8
    miri.trust = 6
    miri.romanceable = true
    miri.tension = 0
    const consumed = consumePresentedCues(seeded, after)
    expect(consumed.journal?.find((e) => e.id === "companion_squire:loyalty")?.consumed).toBe(true)
    expect(consumed.journal?.find((e) => e.id === "companion_squire:confession")?.consumed).toBe(false)
    expect(unconsumedRelationshipCues(consumed, 2).join("\n")).toMatch(/CONFESSION/)
    expect(unconsumedRelationshipCues(consumed, 2).join("\n")).not.toMatch(/LOYALTY/)
  })

  it("clamps a bond so one turn cannot leap to intimacy", () => {
    expect(clampBond(1, 10, 2, 1, 10)).toBe(3)
    expect(clampBond(5, 0, 2, 1, 10)).toBe(4)
    expect(clampBond(0, -3, 2, 1, 10)).toBe(0)
    expect(clampBond(-2, 8, 2, 1, 10, -3)).toBe(0)
    expect(clampBond(-2, -3, 2, 1, 10, -3)).toBe(-3)
  })

  it("round-trips a journal through parseStoryMemory", () => {
    const memory = syncRelationshipJournal(
      (() => {
        const m = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
        m.companions = m.companions.map((c) =>
          c.id === "companion_wolf" ? { ...c, recruited: true, trust: 6 } : c,
        )
        return m
      })(),
    )
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.journal?.[0]?.id).toBe("companion_wolf:loyalty")
    expect(parsed?.companions.find((c) => c.id === "companion_wolf")?.voice).toMatch(/growl/)
  })
})
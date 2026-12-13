import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import {
  evaluateMilestones,
  milestoneInputFromCampaigns,
  milestoneInputFromSession,
  newlyUnlocked,
  rollIsNatural20,
} from "@/lib/game/milestones"

const empty = (): ReturnType<typeof createEmptyStoryMemory> =>
  createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })

describe("rollIsNatural20", () => {
  it("counts a kept d20 face of 20 and ignores other dice", () => {
    expect(rollIsNatural20({ dice: "d20", results: [20], total: 22, modifier: 2 })).toBe(true)
    expect(rollIsNatural20({ dice: "1d20", results: [20], total: 20 })).toBe(true)
    expect(
      rollIsNatural20({ dice: "d20", results: [15], total: 15, disadvantage: true, dropped: [20] }),
    ).toBe(false)
    expect(rollIsNatural20({ dice: "2d6", results: [10, 10], total: 20 })).toBe(false)
    expect(rollIsNatural20(null)).toBe(false)
    expect(rollIsNatural20({ dice: "d20" })).toBe(false)
  })
})

describe("evaluateMilestones", () => {
  it("locks a fresh session and unlocks each threshold on its own", () => {
    const base = milestoneInputFromSession({ events: [], memory: empty(), streakDays: 0 })
    expect(base.locationCount).toBe(buildAdventureJournal(empty()).places.length)
    expect(base.locationCount).toBe(1)
    expect(base.companionBond).toBe(false)
    const locked = evaluateMilestones(base)
    expect(locked.every((row) => row.unlocked === false)).toBe(true)

    const first = evaluateMilestones({ ...base, turnCount: 1 })
    expect(first.find((row) => row.id === "first-steps")?.unlocked).toBe(true)
    expect(first.find((row) => row.id === "chronicler")?.unlocked).toBe(false)

    expect(evaluateMilestones({ ...base, turnCount: 10 }).find((r) => r.id === "chronicler")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, turnCount: 9 }).find((r) => r.id === "chronicler")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, turnCount: 25 }).find((r) => r.id === "deep-legend")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, turnCount: 24 }).find((r) => r.id === "deep-legend")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, natural20: true }).find((r) => r.id === "natural-20")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, bookmarkCount: 3 }).find((r) => r.id === "devoted-reader")?.unlocked).toBe(
      true,
    )
    expect(evaluateMilestones({ ...base, bookmarkCount: 2 }).find((r) => r.id === "devoted-reader")?.unlocked).toBe(
      false,
    )
    expect(evaluateMilestones({ ...base, locationCount: 3 }).find((r) => r.id === "world-wanderer")?.unlocked).toBe(
      true,
    )
    expect(evaluateMilestones({ ...base, streakDays: 3 }).find((r) => r.id === "flame-keeper")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, streakDays: 2 }).find((r) => r.id === "flame-keeper")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, companionBond: true }).find((r) => r.id === "heartbound")?.unlocked).toBe(
      true,
    )
  })

  it("treats companion affection 2 as Heartbound and ignores npc affection", () => {
    const memory = empty()
    memory.companions = memory.companions.map((c) => ({
      ...c,
      affection: c.id === "companion_squire" ? 2 : c.affection,
    }))
    memory.npcs = memory.npcs.map((n) => ({ ...n, affection: 9 }))
    const input = milestoneInputFromSession({ events: [], memory, streakDays: 0 })
    expect(input.companionBond).toBe(true)
    memory.companions = memory.companions.map((c) => ({ ...c, affection: 1 }))
    expect(milestoneInputFromSession({ events: [], memory, streakDays: 0 }).companionBond).toBe(false)
  })

  it("reads a natural 20 and bookmarks from the session", () => {
    const memory = empty()
    memory.bookmarks = [
      {
        id: "a",
        eventId: "a",
        excerpt: "one",
        scene: "",
        savedAt: "1970-01-01T00:00:00.000Z",
        contentMode: "standard",
      },
      {
        id: "b",
        eventId: "b",
        excerpt: "two",
        scene: "",
        savedAt: "1970-01-01T00:00:00.000Z",
        contentMode: "standard",
      },
      {
        id: "c",
        eventId: "c",
        excerpt: "three",
        scene: "",
        savedAt: "1970-01-01T00:00:00.000Z",
        contentMode: "standard",
      },
    ]
    const input = milestoneInputFromSession({
      events: [
        { event_type: "player_action" },
        { event_type: "dice_roll", dice_data: { dice: "d20", results: [20], total: 20 } },
        { event_type: "dice_roll", dice_data: { dice: "2d6", results: [6, 6], total: 12 } },
      ],
      memory,
      streakDays: 1.9,
    })
    expect(input.turnCount).toBe(1)
    expect(input.natural20).toBe(true)
    expect(input.bookmarkCount).toBe(3)
    expect(input.streakDays).toBe(1)
  })

  it("toasts only ids that flip to unlocked", () => {
    const before = evaluateMilestones({
      turnCount: 1,
      natural20: false,
      bookmarkCount: 0,
      locationCount: 1,
      companionBond: false,
      streakDays: 0,
    })
    const after = evaluateMilestones({
      turnCount: 10,
      natural20: true,
      bookmarkCount: 0,
      locationCount: 1,
      companionBond: false,
      streakDays: 0,
    })
    expect(newlyUnlocked(before, after).map((row) => row.id)).toEqual(["natural-20", "chronicler"])
    expect(newlyUnlocked(after, after)).toEqual([])
  })

  it("unions places and sums turns across campaigns", () => {
    const a = empty()
    const b = empty()
    b.places = ["Rivervale", "Frosthold", "Emberforge"]
    b.scene = { ...b.scene, where: "Frosthold" }
    const input = milestoneInputFromCampaigns({
      streakDays: 3,
      sessions: [
        { memory: a, playerActionCount: 4, dice: [] },
        {
          memory: b,
          playerActionCount: 6,
          dice: [{ dice: "d20", results: [19], total: 19 }],
        },
      ],
    })
    expect(input.turnCount).toBe(10)
    expect(input.natural20).toBe(false)
    expect(input.locationCount).toBeGreaterThanOrEqual(3)
    expect(input.streakDays).toBe(3)
    expect(evaluateMilestones(input).find((row) => row.id === "chronicler")?.unlocked).toBe(true)
    expect(evaluateMilestones(input).find((row) => row.id === "world-wanderer")?.unlocked).toBe(true)
  })

  it("does not put banned words in trophy copy", () => {
    const blob = JSON.stringify(
      evaluateMilestones({
        turnCount: 25,
        natural20: true,
        bookmarkCount: 3,
        locationCount: 3,
        companionBond: true,
        streakDays: 3,
      }),
    )
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(blob).toMatch(/First Steps/)
    expect(blob).toMatch(/Flame Keeper/)
  })
})
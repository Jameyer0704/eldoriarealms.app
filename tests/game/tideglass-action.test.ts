import { beforeEach, describe, expect, it, vi } from "vitest"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { chooseTide } from "@/app/actions/tideglass-actions"
import { tideStart, tideView } from "@/lib/game/tideglass"

const fixture = vi.hoisted(() => ({
  session: {} as Record<string, unknown>,
  hero: {} as Record<string, unknown>,
  writes: vi.fn(),
  narration: vi.fn(),
  played: false,
  lock: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  requirePlayUser: async () => ({ id: "fixture" }),
  requireSignedInAccount: async () => ({ id: "fixture" }),
}))
vi.mock("@/lib/security/rate-limit", () => ({ checkRateLimit: async () => ({ allowed: true }) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => Promise.resolve([{ email: "ada@example.com" }]),
      }),
    }),
    transaction: async (run: (tx: unknown) => Promise<unknown>) =>
      run({
        select: () => ({
          from: (table: unknown) => ({
            where: () =>
              table === gameSessions
                ? {
                    for: (mode: string) => {
                      fixture.lock(mode)
                      return [structuredClone(fixture.session)]
                    },
                  }
                : table === gameEvents
                  ? { limit: () => fixture.played ? [{ id: "prior" }] : [] }
                  : [structuredClone(fixture.hero)],
          }),
        }),
        insert: () => ({ values: fixture.narration }),
        update: (table: unknown) => ({
          set: (data: object) => ({
            where: () => {
              fixture.writes()
              Object.assign(
                table === players ? fixture.hero : fixture.session,
                structuredClone(data),
              )
            },
          }),
        }),
      }),
  },
}))

const sessionId = "56c5f789-a68a-4d33-a76b-b1a89d622fe4"
const choose = (step: number, action: string) => chooseTide({ sessionId, step, action })

describe("Tideglass action with synthetic session rows", () => {
  beforeEach(() => {
    fixture.writes.mockClear()
    fixture.narration.mockClear()
    fixture.played = false
    fixture.lock.mockClear()
    fixture.session = {
      status: "playing",
      max_players: 1,
      story_memory: {
        starterScenarioId: "sunken-court",
        tideglass: tideStart(),
        playerNotes: "owner notes",
      },
    }
    fixture.hero = { id: "hero", character_name: "Mira" }
  })
  it("keeps free chat and adds one court arrival when a guided choice finishes after narration", async () => {
    fixture.played = true
    Object.assign(fixture.session.story_memory as object, { lastTurn: { capturedAt: "fixture" } })
    for (const [step, move] of ["writ", "trade", "pact", "restore", "court"].entries())
      await choose(step, move)
    expect(fixture.session.story_memory).toMatchObject({ rewindSpent: true, playerNotes: "owner notes" })
    expect(fixture.session.story_memory).not.toHaveProperty("lastTurn", expect.anything())
    expect((await choose(4, "court")).stale).toBe(true)
    expect(fixture.narration).toHaveBeenCalledTimes(2)
    expect(fixture.narration).toHaveBeenCalledWith(expect.objectContaining({
      event_type: "system", message: "Tideglass quest resumed · Tide Observatory",
    }))
    expect(fixture.narration).toHaveBeenCalledWith(expect.objectContaining({
      event_type: "narration", message: expect.stringContaining("One lamp still burns"),
    }))
  })
  it("locks, updates the save and seat, and returns a stable roll after a lost response", async () => {
    await choose(0, "ferry")
    expect(fixture.hero.location).toBe("Tide Observatory")
    const rolled = await choose(1, "align")
    fixture.session = JSON.parse(JSON.stringify(fixture.session))
    const retry = await choose(1, "align")
    expect(rolled.save.die).toBeGreaterThanOrEqual(1)
    expect(retry).toEqual({ ...rolled, stale: true })
    expect(fixture.lock).toHaveBeenCalledWith("update")
    expect(fixture.writes).toHaveBeenCalledTimes(4)
    const back = await choose(2, "defy")
    expect(fixture.hero.location).toBe("Lantern Quay")
    expect(tideView(back.save).scene).toContain("empty berths")
    expect(fixture.session.story_memory).toMatchObject({ playerNotes: "owner notes" })
    expect(JSON.stringify(back)).not.toContain("owner notes")
    await choose(3, "publish")
    await choose(4, "court")
    expect(fixture.hero.location).toBe("The Sunken Court")
  })
  it("keeps the second die stable on retry and updates the seat through the winter ending", async () => {
    for (const [i, id] of ["writ", "trade", "pact", "restore", "bell"].entries())
      await choose(i, id)
    expect(fixture.hero.location).toBe("Tide Observatory")
    await expect(choose(5, "melt")).rejects.toThrow("INVALID_CHOICE")
    const rolled = await choose(5, "dive")
    expect(rolled.save.diveDie).toBeGreaterThan(0)
    expect(fixture.hero.location).toBe("Moon Garden")
    fixture.session = JSON.parse(JSON.stringify(fixture.session))
    expect(await choose(5, "dive")).toEqual({ ...rolled, stale: true })
    await choose(6, "share")
    expect(fixture.hero.location).toBe("Lantern Quay")
    const winter = await choose(7, "sing")
    expect(tideView(winter.save).scene).toContain("pear wine")
    await choose(8, "court")
    expect(fixture.hero.location).toBe("The Sunken Court")
    expect(fixture.writes).toHaveBeenCalledTimes(18)
  })
  it.each([{ status: "finished" }, { status: "paused" }, { max_players: 4 }, { story_memory: {} }])(
    "rejects an unavailable table %#",
    async (change) => {
      Object.assign(fixture.session, change)
      await expect(choose(0, "writ")).rejects.toThrow("UNAVAILABLE")
      expect(fixture.writes).not.toHaveBeenCalled()
    },
  )
  it("requires a completed hero and a choice from the current page", async () => {
    await expect(choose(0, "restore")).rejects.toThrow("INVALID_CHOICE")
    fixture.hero.character_name = null
    await expect(choose(0, "writ")).rejects.toThrow("HERO_REQUIRED")
    expect(fixture.writes).not.toHaveBeenCalled()
  })
})

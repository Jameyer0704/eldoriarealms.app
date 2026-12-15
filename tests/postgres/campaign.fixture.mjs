import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest"
import { eq } from "drizzle-orm"
import { createFixtureTables, db, engine } from "./database.mjs"
import { user, players, gameSessions, inventory, gameEvents } from "@/lib/db/schema"
import { createGameWithEmptyPlayer } from "@/app/actions/game-actions"
import { createCharacter } from "@/app/actions/character-actions"
import { chooseTide } from "@/app/actions/tideglass-actions"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { tideView } from "@/lib/game/tideglass"

const actor = vi.hoisted(() => ({ id: "fixture-owner" }))
vi.mock("@/lib/db/index", () => import("./database.mjs"))
vi.mock("@/lib/db", () => import("./database.mjs"))
vi.mock("@/lib/auth", () => ({
  requireSignedInAccount: async () => actor,
  getUserId: async () => actor.id,
  requireAuth: async () => undefined,
  isAdultAccount: async () => false,
  isAdultUserId: async () => false,
  isGuest: async () => false,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/billing/entitlements", () => ({ assertCanCreateAdventure: async () => undefined }))
vi.mock("@/lib/security/rate-limit", () => ({ checkRateLimit: async () => ({ allowed: true }) }))

beforeAll(async () => {
  await createFixtureTables()
  await db
    .insert(user)
    .values({ id: actor.id, name: "Fixture", email: "synthetic@example.invalid" })
})
afterAll(async () => {
  await engine.close()
})

let sessionId
const choose = (step, action) => chooseTide({ sessionId, step, action })
const seat = async () =>
  (await db.select().from(players).where(eq(players.session_id, sessionId)))[0]
const saved = async () =>
  (await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)))[0].story_memory
const kit = async () =>
  db
    .select()
    .from(inventory)
    .where(eq(inventory.player_id, (await seat()).id))
const hero = (name = "Mira") =>
  createCharacter({
    session_id: sessionId,
    character_name: name,
    character_class: "Bard",
    character_race: "Human",
    strength: 10,
    dexterity: 12,
    constitution: 14,
    wisdom: 13,
    intelligence: 8,
    charisma: 15,
  })

beforeEach(async () => {
  actor.id = "fixture-owner"
  const session = await createGameWithEmptyPlayer(
    "Fixture",
    true,
    false,
    undefined,
    "sunken-court",
    undefined,
    true,
  )
  sessionId = session.id
})

it("creates a standard solo seat, and retries hero creation without duplicating equipment", async () => {
  expect((await seat()).character_name).toBeNull()
  expect((await seat()).location).toBe("Lantern Quay")
  const first = await hero()
  const gear = await kit()
  expect(gear.length).toBeGreaterThan(0)
  const retry = await hero("Second tab")
  expect(retry.character_name).toBe("Mira")
  expect(retry.id).toBe(first.id)
  expect(await kit()).toEqual(gear)
})

it("rolls back the loadout if the hero write fails, then recovers", async () => {
  // Inject a database failure at the last update, after the insert.
  await engine.exec(
    "ALTER TABLE players ADD CONSTRAINT fixture_reject_name CHECK (character_name <> 'Maris')",
  )
  try {
    await expect(hero("Maris")).rejects.toThrow()
    expect((await seat()).character_name).toBeNull()
    expect(await kit()).toHaveLength(0)
    await hero()
    expect((await kit()).length).toBeGreaterThan(0)
  } finally {
    await engine.exec("ALTER TABLE players DROP CONSTRAINT fixture_reject_name")
  }
})

it("rolls back a saved chapter if the seat cannot move", async () => {
  await hero()
  await engine.exec(
    "ALTER TABLE players ADD CONSTRAINT fixture_reject_location CHECK (location <> 'Tide Observatory') NOT VALID",
  )
  try {
    await expect(choose(0, "writ")).rejects.toThrow()
    expect((await saved()).tideglass.moves).toEqual([])
    expect((await seat()).location).toBe("Lantern Quay")
  } finally {
    await engine.exec("ALTER TABLE players DROP CONSTRAINT fixture_reject_location")
  }
  expect((await choose(0, "ferry")).stale).toBe(false)
})

it("persists two rolls, ignores duplicate revisions, and reopens the saved outcome", async () => {
  await hero()
  await db
    .update(gameSessions)
    .set({ story_memory: { ...(await saved()), playerNotes: "LOCAL_NOTE" } })
    .where(eq(gameSessions.id, sessionId))
  for (const [i, action] of [
    "ferry",
    "align",
    "dance",
    "hide",
    "bell",
    "dive",
    "share",
    "sing",
    "court",
  ].entries()) {
    const turn = await choose(i, action)
    const reopened = parseStoryMemory(await saved()).tideglass
    expect(reopened).toEqual(turn.save)
    expect((await seat()).location).toBe(tideView(reopened).place)
    expect(await choose(i, action)).toEqual({ save: turn.save, stale: true })
    expect((await saved()).playerNotes).toBe("LOCAL_NOTE")
  }
  const ending = (await saved()).tideglass
  expect(ending.die).toBeGreaterThan(0)
  expect(ending.diveDie).toBeGreaterThan(0)
  expect(tideView(ending).tie).toBe("Partners")
  expect(await db.select().from(gameEvents)).toHaveLength(0)
})

it("reopens the winning move after two requests queued against one revision", async () => {
  await hero()
  const replies = await Promise.all([choose(0, "ferry"), choose(0, "writ")])
  const [winner] = replies.filter((reply) => !reply.stale)
  expect(replies.filter((reply) => reply.stale)).toHaveLength(1)
  expect(replies[0].save).toEqual(replies[1].save)
  expect((await saved()).tideglass).toEqual(winner.save)
  expect(winner.save.moves).toHaveLength(1)
})

it("round trips the birthday as UTC midnight through a PostgreSQL timestamp", async () => {
  const { parseBirthday, isAtLeastAge } = await import("@/lib/auth/calendar-age")
  const before = new Date("2026-12-04T23:59:59.999Z")
  const dob = parseBirthday("2008-12-05", before)
  await db.update(user).set({ dateOfBirth: dob }).where(eq(user.id, actor.id))
  const [row] = await db.select({ dob: user.dateOfBirth }).from(user).where(eq(user.id, actor.id))
  expect(row.dob.toISOString()).toBe("2008-12-05T00:00:00.000Z")
  expect(isAtLeastAge(row.dob, 18, before)).toBe(false)
  expect(isAtLeastAge(row.dob, 18, new Date("2026-12-05T00:00:00Z"))).toBe(true)
})

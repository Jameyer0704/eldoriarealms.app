import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest"
import { eq } from "drizzle-orm"
import { createFixtureTables, db, engine } from "./database.mjs"
import { user, players, gameSessions, inventory, gameEvents } from "@/lib/db/schema"
import { createGameWithEmptyPlayer } from "@/app/actions/game-actions"
import { createCharacter } from "@/app/actions/character-actions"
import { chooseTide } from "@/app/actions/tideglass-actions"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { useInventoryItem, dropInventoryItem } from "@/app/actions/inventory-actions"
import { rewindLastTurn } from "@/app/actions/rewind-actions"
import {
  sendPlayerAction,
  prepareGameStoryOpening,
  streamGameStoryOpening,
} from "@/app/actions/game-engine-actions"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { tideView } from "@/lib/game/tideglass"

const narrator = vi.hoisted(() => ({
  configured: true,
  stream: vi.fn(),
  memory: vi.fn(),
  audit: vi.fn(),
  errors: vi.fn(),
}))
vi.mock("ai", () => ({ streamText: narrator.stream, generateText: narrator.memory }))
vi.mock("@/lib/growth/player-referral", () => ({ maybeGrantPlayerReferralOnFirstTurn: vi.fn() }))
vi.mock("@/lib/ai/provider", () => ({
  resolveMemoryRoute: () => ({ provider: "openrouter", modelName: "local-fixture", model: {} }),
  getTextModelId: () => "local-fixture",
  hasDmNarrationConfigured: () => narrator.configured,
  hasXAI: () => false,
  resolveNarrationRoute: () => ({ provider: "openrouter", modelName: "local-fixture", model: {} }),
}))
vi.mock("@/lib/ai/xai-failover", () => ({ loadXaiFailover: async () => undefined }))
vi.mock("@/lib/logger", () => ({
  logger: { error: narrator.errors, info: vi.fn(), warn: vi.fn() },
}))
vi.mock("@/lib/billing/ai-cost-rates", () => ({ estimateAiCallCostMicrocents: () => 0 }))
vi.mock("@/lib/billing/spend-breaker", () => ({
  evaluateSpendBreaker: async () => ({ allowed: true }),
}))
vi.mock("@/lib/billing/quota", () => ({
  checkAiQuota: async () => ({ allowed: true, creditSpend: 0, tier: "free" }),
  recordAiCall: narrator.audit,
}))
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
  vi.clearAllMocks()
  narrator.configured = true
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
  expect(await eventsForSeat()).toHaveLength(0)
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

async function eventsForSeat() {
  return db.select().from(gameEvents).where(eq(gameEvents.session_id, sessionId))
}
async function reachCourt(
  path = ["writ", "trade", "pact", "restore", "bell", "dive", "share", "sing", "court"],
) {
  await hero()
  for (const [i, action] of path.entries()) await choose(i, action)
  const memory = await saved()
  await db
    .update(gameSessions)
    .set({ story_memory: { ...memory, playerNotes: "PRIVATE_MARGIN" } })
    .where(eq(gameSessions.id, sessionId))
  expect(await prepareGameStoryOpening(sessionId)).toEqual({ heroName: "Mira", hasOpening: false })
  expect((await saved()).tideglass).toEqual(memory.tideglass)
  expect((await saved()).playerNotes).toBe("PRIVATE_MARGIN")
  return memory.tideglass
}

const opening =
  "Pear wine stains the ledger in a perfect ring. Seraphine slides it across the desk."
const options = [
  "Ask to see the royal seals",
  "Follow the masked clerk",
  "Wait in the winter gallery",
]
function streamFixture(interrupted = false) {
  narrator.stream.mockImplementationOnce(() => {
    const chunks = [opening, " [HE", "AL: 1]", "\n[CHOICES]\n", options.join("\n")]
    return {
      textStream: (async function* () {
        for (const chunk of chunks) {
          yield chunk
          if (interrupted) throw new Error("Fixture connection closed")
        }
      })(),
      text: Promise.resolve(chunks.join("")),
      usage: Promise.resolve({ inputTokens: 0, outputTokens: 0 }),
    }
  })
}

it("uses the saved outcome in a synthetic streamed opening, stores its choices once and keeps notes private", async () => {
  const chapter = await reachCourt()
  streamFixture()
  const deltas = []
  const ready = vi.fn()
  await streamGameStoryOpening(sessionId, {
    onDelta: (chunk) => deltas.push(chunk),
    onNarrationReady: ready,
  })
  expect(narrator.errors.mock.calls).toEqual([])
  expect(narrator.stream).toHaveBeenCalledTimes(1)
  const prompt = narrator.stream.mock.calls[0][0]
  expect(prompt.system).toContain("Orren Vale (35), Oathkeepers")
  expect(prompt.system).toContain("each winter")
  expect(prompt.messages.at(-1).content).toContain("two cups of pear wine")
  expect(JSON.stringify(prompt)).not.toContain("PRIVATE_MARGIN")
  expect(narrator.audit).toHaveBeenCalledWith(expect.objectContaining({ contentMode: "standard" }))
  expect(deltas.join("")).toContain(opening)
  expect(deltas.join("").trim()).toBe(opening)
  expect(ready).toHaveBeenCalledOnce()
  expect((await prepareGameStoryOpening(sessionId)).hasOpening).toBe(true)
  await streamGameStoryOpening(sessionId)
  const events = await eventsForSeat()
  expect(events).toHaveLength(1)
  expect(events[0].event_type).toBe("narration")
  const result = decodeNarrationMessage(events[0].message)
  expect(result.narration).toContain(opening)
  expect(result.choices).toEqual(options)
  expect((await saved()).tideglass).toEqual(chapter)
  expect(narrator.stream).toHaveBeenCalledTimes(1)
})

it("recovers an interrupted opening without persisting a fragment or a second opening", async () => {
  await reachCourt(["ferry", "align", "defy", "hide", "bell", "melt", "share", "break", "court"])
  streamFixture(true)
  await streamGameStoryOpening(sessionId)
  await streamGameStoryOpening(sessionId)
  expect(narrator.stream).toHaveBeenCalledTimes(1)
  const rows = await eventsForSeat()
  expect(rows).toHaveLength(1)
  const result = decodeNarrationMessage(rows[0].message)
  expect(result.narration).not.toContain(opening)
  expect(result.narration).toContain("Seraphine")
  expect(result.narration).toContain("hand lamps")
  expect(result.choices[0]).toContain("lantern keepers")
  expect(result.choices).toHaveLength(3)
})

it("restores the direct route with zero provider calls when the narrator is unavailable", async () => {
  const chapter = await reachCourt(["writ", "trade", "dance", "publish", "court"])
  narrator.configured = false
  await streamGameStoryOpening(sessionId)
  const rows = await eventsForSeat()
  expect(rows.filter((row) => row.event_type === "narration")).toHaveLength(1)
  expect(rows.every((row) => row.message !== "STORY_INIT_LOCK")).toBe(true)
  expect(narrator.stream).not.toHaveBeenCalled()
  expect(narrator.audit).not.toHaveBeenCalled()
  expect(rows.find((row) => row.event_type === "narration").message).toContain("empty chair")
  expect((await saved()).tideglass).toEqual(chapter)
})

it("commits one impression, resumes the hearing, and sends its verdict to the saved Court fallback", async () => {
  await hero()
  const path = ["ferry", "align", "pact", "hide", "bell", "melt", "share", "break", "archive"]
  for (const [i, action] of path.entries()) await choose(i, action)
  expect((await seat()).location).toBe("Salt Archive")
  await expect(choose(9, "lll")).rejects.toThrow("INVALID_CHOICE")
  const pressed = await choose(9, "lbm")
  expect(await choose(9, "bml")).toEqual({ ...pressed, stale: true })
  const reopened = parseStoryMemory(await saved()).tideglass
  expect(tideView(reopened).archive.correct).toBe(true)
  expect((await seat()).location).toBe("Hall of Echoes")
  await choose(10, "mirror")
  expect((await seat()).location).toBe("Lantern Quay")
  await choose(11, "court")
  narrator.configured = false
  await prepareGameStoryOpening(sessionId)
  await streamGameStoryOpening(sessionId)
  const row = (await eventsForSeat()).find((row) => row.event_type === "narration")
  const { narration, choices } = decodeNarrationMessage(row.message)
  expect(narration).toContain("redacted verdict")
  expect(choices[0]).toContain("paper verdict")
  expect(choices).toHaveLength(3)
  expect((await saved()).tideglass.moves).toHaveLength(12)
})

const memoryUpdate = {
  text: JSON.stringify({
    scene: {
      where: "Salt Gallery",
      present: ["Seraphine"],
      timeOfDay: "night",
      tension: 2,
      beat: "quiet",
    },
    facts: ["Winter fares are waived."],
    npcs: [],
    threads: [],
  }),
  usage: { inputTokens: 0, outputTokens: 0 },
}

function streamFare(withGift) {
  const gift = withGift ? " [ITEM_GAINED: Potion of Climbing, type:potion, value:5]" : ""
  const text =
    "Seraphine returns your winter fare. [GOLD_GAINED: 3]" +
    gift +
    "\n[CHOICES]\n" +
    options.join("\n")
  narrator.stream.mockImplementationOnce(() => ({
    textStream: (async function* () {
      yield text
    })(),
    text: Promise.resolve(text),
    usage: Promise.resolve({ inputTokens: 0, outputTokens: 0 }),
  }))
}

it.each([false, true])(
  "rewinds a staked court action exactly once with a tagged gift = %s",
  async (withGift) => {
    const chapter = await reachCourt()
    streamFixture()
    await streamGameStoryOpening(sessionId)
    const before = await seat()
    const gear = await kit()
    streamFare(withGift)
    narrator.memory.mockResolvedValueOnce(memoryUpdate)
    await sendPlayerAction(sessionId, "wit: Ask about the winter fare.")
    await vi.waitFor(async () =>
      expect((await saved()).facts).toContain("Winter fares are waived."),
    )
    const memory = await saved()
    expect(narrator.memory.mock.calls[0][0].prompt).not.toContain("PRIVATE_MARGIN")
    expect(memory.lastTurn?.player.gold).toBe(before.gold)
    expect(memory.lastChoice?.stake).toBe("wit")
    expect((await seat()).gold).toBe(before.gold + 3)
    expect(await kit()).toHaveLength(gear.length + Number(withGift))
    if (withGift) expect(memory.heldItemIds).toContain("potion_of_climbing")
    await db
      .update(gameSessions)
      .set({ story_memory: { ...memory, playerNotes: "New margin" } })
      .where(eq(gameSessions.id, sessionId))
    expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
    expect((await saved()).playerNotes).toBe("New margin")
    expect((await seat()).gold).toBe(before.gold)
    expect(await kit()).toHaveLength(gear.length)
    expect(await eventsForSeat()).toHaveLength(1)
    expect((await saved()).tideglass).toEqual(chapter)
    expect((await saved()).lastChoice).toBeUndefined()
    expect(await rewindLastTurn(sessionId)).toEqual({ ok: false, code: "NO_TURN" })
  },
)

it("discards delayed facts and item grants when the player has already rewound", async () => {
  const chapter = await reachCourt()
  streamFixture()
  await streamGameStoryOpening(sessionId)
  const gear = await kit()
  let finish
  const pending = new Promise((resolve) => {
    finish = resolve
  })
  narrator.memory.mockReturnValueOnce(pending)
  streamFare(true)
  await sendPlayerAction(sessionId, "heart: Let Seraphine decide.")
  await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledOnce())
  expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
  finish(memoryUpdate)
  await vi.waitFor(() =>
    expect(narrator.audit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "memory", sessionId }),
    ),
  )
  expect(await kit()).toHaveLength(gear.length)
  const memory = await saved()
  expect(memory.tideglass).toEqual(chapter)
  expect(memory.facts).not.toContain("Winter fares are waived.")
  expect(memory.lastTurn).toBeUndefined()
  expect(memory.lastChoice).toBeUndefined()
})

it("reopens after a cut-off player turn, with one complete reply and one reward on retry", async () => {
  const chapter = await reachCourt()
  streamFixture()
  await streamGameStoryOpening(sessionId)
  const before = await seat()
  const action = "risk: Walk into the winter gallery."
  streamFixture(true)
  const ready = vi.fn()
  await expect(
    sendPlayerAction(sessionId, action, false, { onNarrationReady: ready }),
  ).rejects.toThrow("DM_UNAVAILABLE")
  expect(ready).not.toHaveBeenCalled()
  expect(narrator.memory).not.toHaveBeenCalled()
  expect((await eventsForSeat()).filter((row) => row.event_type === "narration")).toHaveLength(1)
  expect((await seat()).gold).toBe(before.gold)
  expect(await prepareGameStoryOpening(sessionId)).toEqual({ heroName: "Mira", hasOpening: true })
  expect((await saved()).tideglass).toEqual(chapter)
  streamFare(false)
  narrator.memory.mockResolvedValueOnce(memoryUpdate)
  await sendPlayerAction(sessionId, action, false, { onNarrationReady: ready })
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  expect(ready).toHaveBeenCalledOnce()
  expect((await seat()).gold).toBe(before.gold + 3)
  expect((await eventsForSeat()).filter((row) => row.event_type === "narration")).toHaveLength(2)
})

async function bottles(quantity = 1, name = "Potion of Greater Healing") {
  const player = await hero()
  const [bottle] = await db
    .insert(inventory)
    .values({
      player_id: player.id,
      item_name: name,
      item_type: "supply",
      quantity,
    })
    .returning()
  return bottle.id
}

it("keeps full-health doses, applies actual healing once and retains the remaining stack", async () => {
  const id = await bottles(2)
  const before = await seat()
  expect(await useInventoryItem(sessionId, id)).toMatchObject({ used: false })
  expect((await kit()).find((item) => item.id === id).quantity).toBe(2)
  await db
    .update(players)
    .set({ hit_points: before.max_hit_points - 1 })
    .where(eq(players.id, before.id))
  const replies = await Promise.all([
    useInventoryItem(sessionId, id),
    useInventoryItem(sessionId, id),
  ])
  expect(replies.filter((r) => r.used)).toHaveLength(1)
  expect(replies.find((r) => r.used).message).toMatch(/4d4\+4 rolled \d+\. Restored 1 HP/)
  expect((await seat()).hit_points).toBe(before.max_hit_points)
  expect((await kit()).find((item) => item.id === id).quantity).toBe(1)
})

it("never consumes a climbing aid as healing or removes another player's item", async () => {
  const id = await bottles(1, "Potion of Climbing")
  await expect(useInventoryItem(sessionId, id)).rejects.toThrow("no healing effect")
  actor.id = "different-fixture"
  await expect(dropInventoryItem(sessionId, id)).rejects.toThrow("Player not found")
  expect((await kit()).some((item) => item.id === id)).toBe(true)
})

it("removes the catalog reference only after the last copy is gone", async () => {
  const id = await bottles()
  const second = await bottles()
  const memory = await saved()
  await db
    .update(gameSessions)
    .set({
      story_memory: { ...memory, heldItemIds: ["potion_of_greater_healing", "lute"] },
    })
    .where(eq(gameSessions.id, sessionId))
  await dropInventoryItem(sessionId, second)
  expect((await saved()).heldItemIds).toContain("potion_of_greater_healing")
  await db
    .update(players)
    .set({ hit_points: 1 })
    .where(eq(players.id, (await seat()).id))
  expect(await useInventoryItem(sessionId, id)).toMatchObject({ used: true })
  expect((await saved()).heldItemIds).toEqual(["lute"])
  expect((await saved()).tideglass).toEqual(memory.tideglass)
  await expect(useInventoryItem(sessionId, id)).rejects.toThrow("Item not found")
})

it("rolls healing back when the stack cannot be decremented", async () => {
  const id = await bottles(2)
  await db
    .update(players)
    .set({ hit_points: 1 })
    .where(eq(players.id, (await seat()).id))
  await engine.exec(
    "ALTER TABLE inventory ADD CONSTRAINT fixture_stack CHECK (quantity <> 1) NOT VALID",
  )
  try {
    await expect(useInventoryItem(sessionId, id)).rejects.toThrow()
    expect((await seat()).hit_points).toBe(1)
    expect((await kit()).find((item) => item.id === id).quantity).toBe(2)
  } finally {
    await engine.exec("ALTER TABLE inventory DROP CONSTRAINT fixture_stack")
  }
})

import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest"
import { eq } from "drizzle-orm"
import { cluster, createFixtureTables, db, engine } from "./database.mjs"
import { user, players, gameSessions, inventory, gameEvents } from "@/lib/db/schema"
import {
  advanceTurn,
  createGameWithEmptyPlayer,
  getGameSession,
  getMyGameSessions,
  getMyPlayer,
  pauseGameSession,
  resumeGameSession,
} from "@/app/actions/game-actions"
import { kickPlayer } from "@/app/actions/party-actions"
import { listCampaignLibrary } from "@/app/actions/campaign-library-actions"
import { createCharacter } from "@/app/actions/character-actions"
import { courtLetter } from "@/lib/game/court-letter"
import { savedPostscript } from "@/lib/game/court-postscript"
import { crossings } from "@/lib/game/court-crossing"
import { chooseTide, restoreCourtRecord } from "@/app/actions/tideglass-actions"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { useInventoryItem, dropInventoryItem } from "@/app/actions/inventory-actions"
import { rewindLastTurn } from "@/app/actions/rewind-actions"
import { checkAndLevelUp } from "@/app/actions/progression-actions"
import { takeExploreCombatTurn, patchExploreState } from "@/app/actions/explore-state-actions"
import { COMBAT_END_TURN_CHOICE, COMBAT_FLEE_CHOICE } from "@/lib/game/explore/combat-types"
import { getRoundSummary, performCombatAction, startCombat } from "@/app/actions/combat-actions"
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
  requirePlayUser: async () => actor,
  requireAccountUser: async () => actor,
  requireSignedInAccount: async () => actor,
  getUserId: async () => actor.id,
  requireAuth: async () => undefined,
  isAdultAccount: async () => false,
  isAdultUserId: async () => false,
  isGuest: async () => false,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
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
const compete = (target, left, right) =>
  cluster ? cluster.compete(sessionId, target, left, right) : Promise.all([left(), right()])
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
  const from = (await seat()).location
  await engine.exec(
    "ALTER TABLE players ADD CONSTRAINT fixture_reject_location CHECK (location <> 'Tide Observatory') NOT VALID",
  )
  try {
    await expect(choose(0, "writ")).rejects.toThrow()
    expect((await saved()).tideglass.moves).toEqual([])
    expect((await seat()).location).toBe(from)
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
  const replies = await compete(
    "session",
    () => choose(0, "ferry"),
    () => choose(0, "writ"),
  )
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

function streamFare(withGift, tags = "") {
  const gift = withGift ? " [ITEM_GAINED: Potion of Climbing, type:potion, value:5]" : ""
  const text =
    "Seraphine returns your winter fare. [GOLD_GAINED: 3]" +
    gift + tags +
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

it("keeps level-up HP when the same combat exchange deals damage", async () => {
  await hero()
  const before = await seat()
  await db.update(players).set({ experience_points: 910 }).where(eq(players.id, before.id))
  streamFare(false, " [XP_GAINED: 100] [DAMAGE: 2]")
  narrator.memory.mockResolvedValueOnce(memoryUpdate)
  await sendPlayerAction(sessionId, "I disarm the smuggler.")
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  const after = await seat()
  expect(after.hit_points).toBe(after.max_hit_points - 2)
  expect(after.level).toBe(2)
  expect(after.experience_points).toBe(1030)
  expect(after.spell_slots_max).toEqual({ 1: 3 })
  expect((await eventsForSeat()).filter(e => e.event_type === "level_up")).toMatchObject([
    { player_id: before.id },
  ])
})

it("applies banked XP and spell slots once across concurrent level checks", async () => {
  const player = await hero()
  await db.update(players).set({ experience_points: 2200 }).where(eq(players.id, player.id))
  const check = () => checkAndLevelUp(sessionId)
  const results = await Promise.all([check(), check()])
  expect(results.filter(Boolean)).toHaveLength(1)
  expect(await seat()).toMatchObject({
    level: 3, spell_slots_max: { 1: 4, 2: 2 }, spell_slots: { 1: 4, 2: 2 },
  })
  expect((await eventsForSeat()).filter(e => e.event_type === "level_up")).toHaveLength(1)
})

it("shows the same difficulty-adjusted armor class when starting and attacking", async () => {
  await hero()
  const memory = await saved()
  await db.update(gameSessions)
    .set({ story_memory: { ...memory, player: { ...memory.player, difficulty: "hard" } } })
    .where(eq(gameSessions.id, sessionId))
  const combat = await startCombat({ session_id: sessionId, enemyNames: ["Goblin lookout"] })
  expect(combat.combat.enemies[0].ac).toBe(17)
  const roll = vi.spyOn(crypto, "getRandomValues").mockImplementation(array => array.fill(0xffffffff))
  try {
    const hit = await performCombatAction({
      session_id: sessionId, action: "attack", targetEnemyName: "Goblin lookout", weaponType: "RaPiEr",
    })
    // Natural 20 rolls 2d8, adds the higher of DEX and STR only once.
    const player = await seat()
    expect(hit.damage).toBe(16 + Math.floor((player.dexterity - 10) / 2))
    expect(hit.message).toContain("AC 17")
  } finally {
    roll.mockRestore()
  }
})

it("offers only carried weapons and unarmed strikes, even with an empty weapon inventory", async () => {
  const player = await hero()
  await db.update(inventory).set({ quantity: 0 }).where(eq(inventory.player_id, player.id))
  await db.insert(inventory).values({ player_id: player.id, item_name: "Greatsword", item_type: "misc" })
  const round = await getRoundSummary(sessionId)
  expect(round.availableActions.find(a => a.action === "attack").weapons).toEqual(["unarmed"])
  const attack = weaponType => performCombatAction({ session_id: sessionId, action: "attack", weaponType })
  expect((await attack("greatsword")).success).toBe(false)
  expect((await attack("rapier")).success).toBe(false)
  expect((await attack("unarmed")).success).toBe(true)
  await db.delete(inventory).where(eq(inventory.player_id, player.id))
  expect((await attack("longsword")).success).toBe(false)
})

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
  const replies = await compete(
    "session",
    () => useInventoryItem(sessionId, id),
    () => useInventoryItem(sessionId, id),
  )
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

// Real row contention requires PostgreSQL backends. These cases run only in
// the multi suite, alongside the shared contract above.
if (cluster) {
  it("returns the same hero and one loadout to simultaneous submissions", async () => {
    const reference = await hero()
    const expected = (await kit()).map((row) => row.item_name).sort()
    sessionId = (
      await createGameWithEmptyPlayer(
        "Second",
        true,
        false,
        undefined,
        "sunken-court",
        undefined,
        true,
      )
    ).id
    const [first, second] = await compete(
      "seat",
      () => hero("Aster"),
      () => hero("Lyra"),
    )
    expect(first.id).not.toBe(reference.id)
    expect(first.id).toEqual(second.id)
    expect(first.character_name).toEqual(second.character_name)
    expect((await kit()).map((row) => row.item_name).sort()).toEqual(expected)
  })

  it("reopens two distinct saves from the other client and resolves a concurrent d20 retry once", async () => {
    const original = sessionId
    await hero("Mira")
    await choose(0, "ferry")
    await pauseGameSession(original)
    const other = await cluster.second(async () => {
      const fresh = await createGameWithEmptyPlayer(
        "Orchid",
        true,
        false,
        undefined,
        "sunken-court",
        undefined,
        true,
      )
      sessionId = fresh.id
      await hero("Orchid")
      await choose(0, "writ")
      await pauseGameSession(fresh.id)
      return fresh.id
    })
    sessionId = original
    await cluster.second(async () => {
      const shelf = (await getMyGameSessions()).filter((entry) =>
        [original, other].includes(entry.id),
      )
      expect(shelf).toHaveLength(2)
      const cards = await listCampaignLibrary()
      expect(cards.find((card) => card.sessionId === original)).toMatchObject({
        characterName: "Mira",
        status: "paused",
        voyageLead: expect.stringContaining("Wakeglass"),
      })
      expect(cards.find((card) => card.sessionId === other)).toMatchObject({
        characterName: "Orchid",
        status: "paused",
        voyageLead: expect.stringContaining("Seal of the Ninth Bell"),
      })
      expect(shelf.every((entry) => entry.status === "paused")).toBe(true)
      await expect(choose(1, "align")).rejects.toThrow("UNAVAILABLE")
      await resumeGameSession(original)
      expect((await getMyPlayer(original)).character_name).toBe("Mira")
      expect((await getGameSession(original)).story_memory.tideglass.moves).toEqual(["ferry"])
    })
    const results = await compete(
      "session",
      () => choose(1, "align"),
      () => choose(1, "align"),
    )
    expect(results.filter((r) => r.stale)).toHaveLength(1)
    expect(results[0].save).toEqual(results[1].save)
    expect(results[0].save.die).toBeGreaterThanOrEqual(1)
    expect(results[0].save.die).toBeLessThanOrEqual(20)
    await cluster.second(() => pauseGameSession(original))
    await resumeGameSession(original)
    expect((await getGameSession(original)).story_memory.tideglass).toEqual(results[0].save)
    expect((await getMyPlayer(original)).location).toBe("Moon Garden")
    expect((await getGameSession(other)).status).toBe("paused")
    await resumeGameSession(other)
    expect((await getMyPlayer(other)).character_name).toBe("Orchid")
    expect((await getGameSession(other)).story_memory.tideglass.moves).toEqual(["writ"])
  })

  it("allows one hearing verdict under contention and reopens with the winning evidence", async () => {
    await hero()
    const opening = [
      "ferry",
      "align",
      "pact",
      "hide",
      "bell",
      "melt",
      "share",
      "break",
      "archive",
      "lbm",
    ]
    for (const [i, move] of opening.entries()) await choose(i, move)
    const replies = await compete(
      "session",
      () => choose(10, "witness"),
      () => choose(10, "mirror"),
    )
    expect(replies.filter((reply) => reply.stale)).toHaveLength(1)
    expect(replies[0].save).toEqual(replies[1].save)
    await pauseGameSession(sessionId)
    await cluster.second(async () => {
      await resumeGameSession(sessionId)
      const reopened = (await getGameSession(sessionId)).story_memory.tideglass
      expect(reopened).toEqual(replies[0].save)
      expect(tideView(reopened).archive.decision).toBe(reopened.moves[10])
      expect((await choose(10, "shelter")).stale).toBe(true)
      await choose(11, "court")
    })
    expect((await saved()).tideglass.moves).toEqual([...replies[0].save.moves, "court"])
  })

  it.each(["resume", "rewind", "next", "discard"])(
    "resolves a delayed reward against a second client's %s",
    async (operation) => {
      const chapter = await reachCourt()
      streamFixture()
      await streamGameStoryOpening(sessionId)
      const gold = (await seat()).gold
      const original = await kit()
      let release
      narrator.memory.mockReturnValueOnce(
        new Promise((resolve) => {
          release = resolve
        }),
      )
      streamFare(true)
      await sendPlayerAction(sessionId, "wit: Ask why the fares have changed.")
      await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledOnce())
      await pauseGameSession(sessionId)
      await cluster.second(async () => {
        await resumeGameSession(sessionId)
        expect((await getGameSession(sessionId)).story_memory.tideglass).toEqual(chapter)
        if (operation === "rewind") {
          expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
        } else if (operation === "discard") {
          const dose = (await kit()).find((row) => row.item_name === "Potion of Climbing")
          expect(dose).toBeDefined()
          await dropInventoryItem(sessionId, dose.id)
        } else if (operation === "next") {
          streamFare(false)
          const patch = JSON.parse(memoryUpdate.text)
          patch.facts = ["A second ferry has arrived."]
          narrator.memory.mockResolvedValueOnce({ ...memoryUpdate, text: JSON.stringify(patch) })
          await sendPlayerAction(sessionId, "heart: Greet the new travelers.")
          await vi.waitFor(async () =>
            expect((await saved()).facts).toContain("A second ferry has arrived."),
          )
        }
      })
      const late = JSON.parse(memoryUpdate.text)
      late.grants = [
        { kind: "item", id: "potion_of_climbing" },
        { kind: "item", id: "lantern_bullseye" },
      ]
      release({ ...memoryUpdate, text: JSON.stringify(late) })
      await vi.waitFor(() =>
        expect(narrator.audit.mock.calls.filter(([entry]) => entry.kind === "memory")).toHaveLength(
          operation === "next" ? 2 : 1,
        ),
      )
      const copy = await cluster.second(async () => (await getGameSession(sessionId)).story_memory)
      expect(copy.tideglass).toEqual(chapter)
      expect(copy).toEqual(await saved())
      expect((await seat()).gold).toBe(
        gold + (operation === "rewind" ? 0 : operation === "next" ? 6 : 3),
      )
      const grants = copy.heldItemIds ?? []
      const kept = operation === "resume" || operation === "next"
      const current = operation === "resume" || operation === "discard"
      expect(grants.filter((id) => id === "potion_of_climbing")).toHaveLength(Number(kept))
      expect((await kit()).filter((item) => item.item_name === "Potion of Climbing")).toHaveLength(
        Number(kept),
      )
      expect(await kit()).toHaveLength(original.length + Number(kept) + Number(current))
      if (current) {
        expect(grants).toContain("lantern_bullseye")
        expect(copy.facts).toContain("Winter fares are waived.")
      } else {
        expect(grants).not.toContain("lantern_bullseye")
        expect(copy.facts).not.toContain("Winter fares are waived.")
        if (operation === "next") {
          expect(copy.facts).toContain("A second ferry has arrived.")
          expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
          expect(await kit()).toHaveLength(original.length + 1)
          expect((await saved()).heldItemIds).toContain("potion_of_climbing")
        }
      }
    },
  )
}

it("rolls back the reply and its explicit reward together if the bag cannot accept it", async () => {
  await reachCourt()
  streamFixture()
  await streamGameStoryOpening(sessionId)
  const gold = (await seat()).gold
  const ready = vi.fn()
  const before = await kit()
  await engine.exec(
    "ALTER TABLE inventory ADD CONSTRAINT fixture_no_dose CHECK (item_name <> 'Potion of Climbing') NOT VALID",
  )
  try {
    streamFare(true)
    await expect(
      sendPlayerAction(sessionId, "wit: Ask for a receipt.", false, { onNarrationReady: ready }),
    ).rejects.toThrow()
    expect(ready).not.toHaveBeenCalled()
    expect((await eventsForSeat()).filter((row) => row.event_type === "narration")).toHaveLength(1)
    expect((await saved()).heldItemIds ?? []).not.toContain("potion_of_climbing")
    expect(await kit()).toHaveLength(before.length)
    expect((await seat()).gold).toBe(gold)
  } finally {
    await engine.exec("ALTER TABLE inventory DROP CONSTRAINT fixture_no_dose")
  }
})

it("resumes witness service and exchanges one writ through to the saved court opening", async () => {
  await hero()
  const path = [
    "ferry",
    "align",
    "pact",
    "hide",
    "bell",
    "melt",
    "share",
    "break",
    "archive",
    "lbm",
    "witness",
    "loft",
  ]
  for (const [i, action] of path.entries()) await choose(i, action)
  await pauseGameSession(sessionId)
  await resumeGameSession(sessionId)
  expect((await getMyPlayer(sessionId)).location).toBe("Witness chambers")
  const release = await choose(12, "exchange")
  expect(await choose(12, "signal")).toEqual({ ...release, stale: true })
  expect((await seat()).location).toBe("Lantern Quay")
  await expect(choose(13, "answer")).rejects.toThrow("INVALID_CHOICE")
  await choose(13, "trace")
  await choose(14, "court")
  narrator.configured = false
  await prepareGameStoryOpening(sessionId)
  await streamGameStoryOpening(sessionId)
  const row = (await eventsForSeat()).find((row) => row.event_type === "narration")
  const { narration, choices } = decodeNarrationMessage(row.message)
  expect(narration).toContain("Ysra Venn is free")
  expect(choices[0]).toContain("copper plate")
  expect(choices.join(" ")).not.toContain("mirror writ")
  const reopened = parseStoryMemory(await saved()).tideglass
  expect(reopened.moves).toEqual([...path, "exchange", "trace", "court"])
  expect(tideView(reopened).writKept).toBe(false)
})

async function savedClock() {
  const save = await reachCourt(["ferry", "align", "pact", "hide", "court"])
  streamFixture()
  await streamGameStoryOpening(sessionId)
  const current = await saved()
  expect(current.courtRecord.stage).toBe("invited")
  const record = { ...current.courtRecord, stage: "clock" }
  await db
    .update(gameSessions)
    .set({ story_memory: { ...current, courtRecord: record } })
    .where(eq(gameSessions.id, sessionId))
  return { save, record }
}

it.each(crossings)(
  "persists $id only with its narration and restores a spend after rewind without the chat",
  async (route) => {
    const { save, record } = await savedClock()
    streamFixture(true)
    await expect(sendPlayerAction(sessionId, route.draft)).rejects.toThrow("DM_UNAVAILABLE")
    expect((await saved()).courtRecord).toEqual(record)
    streamFare(false)
    narrator.memory.mockResolvedValueOnce(memoryUpdate)
    await sendPlayerAction(sessionId, route.draft)
    await vi.waitFor(async () =>
      expect((await saved()).facts).toContain("Winter fares are waived."),
    )
    const held = { ...record, stage: "held", route: route.id }
    expect((await saved()).courtRecord).toEqual(held)
    expect(narrator.memory.mock.calls[0][0].prompt).not.toContain("courtRecord")
    await db.delete(gameEvents).where(eq(gameEvents.session_id, sessionId))
    let finish
    narrator.memory.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    streamFare(true)
    await sendPlayerAction(sessionId, route.spend)
    await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledTimes(2))
    const beforeRewind = await saved()
    expect(beforeRewind.courtRecord.stage).toBe("spent")
    expect(beforeRewind.lastTurn.memory.courtRecord).toEqual(held)
    expect(savedPostscript(save, beforeRewind.courtRecord).returnLetter).toBeDefined()
    expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
    finish(memoryUpdate)
    await vi.waitFor(() =>
      expect(narrator.audit.mock.calls.filter(([call]) => call.kind === "memory")).toHaveLength(2),
    )
    expect((await saved()).courtRecord).toEqual(held)
    expect((await saved()).playerNotes).toBe("PRIVATE_MARGIN")
    expect(await eventsForSeat()).toHaveLength(0)
    expect(await restoreCourtRecord(sessionId)).toEqual(held)
  },
)

it("recovers an older checkpoint from this hero once, including the pre-turn state", async () => {
  const { save, record } = await savedClock()
  const actorSeat = await seat()
  const letter = courtLetter(save)
  const clue = savedPostscript(save, { ...record, stage: "postscript" })
  for (const [i, text] of [letter.reply, clue.draft].entries()) {
    for (const [k, type] of ["player_action", "narration"].entries()) {
      await db.insert(gameEvents).values({
        session_id: sessionId,
        player_id: actorSeat.id,
        event_type: type,
        message: k === 0 ? "**Mira:** " + text : "A courier arrives.",
        created_at: new Date(1600000000000 + i * 1000 + k),
      })
    }
  }
  streamFare(false)
  narrator.memory.mockResolvedValueOnce(memoryUpdate)
  await sendPlayerAction(sessionId, crossings[1].draft)
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  const legacy = await saved()
  delete legacy.courtRecord
  delete legacy.lastTurn.memory.courtRecord
  await db.update(gameSessions).set({ story_memory: legacy }).where(eq(gameSessions.id, sessionId))
  actor.id = "not-owner"
  await expect(restoreCourtRecord(sessionId)).rejects.toThrow("UNAVAILABLE")
  actor.id = "fixture-owner"
  expect((await saved()).courtRecord).toBeUndefined()
  const migrated = await restoreCourtRecord(sessionId)
  expect(migrated).toEqual({ ...record, stage: "held", route: "ferry" })
  expect((await saved()).lastTurn.memory.courtRecord).toEqual(record)
  expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
  expect((await saved()).courtRecord).toEqual(record)
  expect((await saved()).playerNotes).toBe("PRIVATE_MARGIN")
})

it.each(crossings)(
  "keeps $id Finch choices atomic on failure, retry, chat expiry and rewind",
  async (route) => {
    const { save, record } = await savedClock()
    const old = { ...record, stage: "spent", route: route.id }
    await db
      .update(gameSessions)
      .set({ story_memory: { ...(await saved()), courtRecord: old } })
      .where(eq(gameSessions.id, sessionId))
    const offer = savedPostscript(save, old).finch.options[1]
    streamFixture(true)
    await expect(sendPlayerAction(sessionId, offer.draft)).rejects.toThrow("DM_UNAVAILABLE")
    expect((await saved()).courtRecord).toEqual(old)
    streamFare(false)
    narrator.memory.mockResolvedValueOnce(memoryUpdate)
    await sendPlayerAction(sessionId, offer.draft)
    await vi.waitFor(async () =>
      expect((await saved()).facts).toContain("Winter fares are waived."),
    )
    const winding = { ...old, finch: { path: "bond", delivered: false } }
    expect((await saved()).courtRecord).toEqual(winding)
    await db.delete(gameEvents).where(eq(gameEvents.session_id, sessionId))
    streamFare(false)
    narrator.memory.mockResolvedValueOnce(memoryUpdate)
    await sendPlayerAction(sessionId, offer.finish)
    await vi.waitFor(() =>
      expect(narrator.audit.mock.calls.filter(([call]) => call.kind === "memory")).toHaveLength(2),
    )
    const finished = await saved()
    expect(finished.courtRecord.finch.delivered).toBe(true)
    expect(finished.lastTurn.memory.courtRecord).toEqual(winding)
    expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
    const restored = await saved()
    expect(restored.courtRecord).toEqual(winding)
    expect(savedPostscript(save, restored.courtRecord).returnLetter.answered).toBe(false)
    expect(restored.playerNotes).toBe("PRIVATE_MARGIN")
  },
)

const quietCraft = { heat: "slow-burn", violence: "low", tone: "romantasy", fadeToBlack: true }
async function changeCraft(craft) {
  const memory = await saved()
  await db.update(gameSessions)
    .set({ story_memory: { ...memory, player: { ...memory.player, craft } } })
    .where(eq(gameSessions.id, sessionId))
}

it("keeps a freeform Tideglass visit in place when preparing the narrator", async () => {
  await hero()
  await choose(0, "@0:tavern")
  await changeCraft(quietCraft)
  const before = await saved()
  await prepareGameStoryOpening(sessionId)
  expect(await saved()).toEqual(before)
  expect((await seat()).location).toBe("The Lantern & Lark")
  expect(narrator.stream).not.toHaveBeenCalled()
})

it("retains the latest reader preferences across court seed, delayed memory and rewind in standard mode", async () => {
  await hero()
  for (const [step, action] of ["writ", "trade", "pact", "restore", "court"].entries()) {
    await choose(step, action)
  }
  await changeCraft({ ...quietCraft, tone: "epic-adventure" })
  await prepareGameStoryOpening(sessionId)
  expect((await saved()).player.craft.tone).toBe("epic-adventure")
  streamFixture()
  await streamGameStoryOpening(sessionId)
  let finish
  narrator.memory.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  streamFare(false)
  await sendPlayerAction(sessionId, "Ask about the winter fare.")
  await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledOnce())
  await changeCraft(quietCraft)
  finish(memoryUpdate)
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  expect((await saved()).player.craft).toEqual(quietCraft)
  expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
  expect((await saved()).player.craft).toEqual(quietCraft)
  expect((await getGameSession(sessionId)).content_mode).toBe("standard")
  expect(narrator.audit).not.toHaveBeenCalledWith(expect.objectContaining({contentMode:"mature"}))
})

it("blocks a stale legacy rewind across a newer authored choice before touching gear or the transcript", async () => {
  await hero()
  streamFare(true)
  narrator.memory.mockResolvedValueOnce(memoryUpdate)
  await sendPlayerAction(sessionId, "Ask about the ferryman.")
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  const { lastTurn } = await saved()
  await choose(0, "ferry")
  // Recreate a previous client's stale marker after the authored move.
  const memory = { ...(await saved()), lastTurn }
  await db.update(gameSessions).set({ story_memory: memory }).where(eq(gameSessions.id, sessionId))
  const before = [await seat(), await kit(), await eventsForSeat()]
  expect(await rewindLastTurn(sessionId)).toEqual({ ok: false, code: "STALE" })
  expect([await seat(), await kit(), await eventsForSeat()]).toEqual(before)
  expect(await saved()).toEqual(memory)
})

it("rejects a late untagged narration if the player has moved the quest in another tab", async () => {
  await hero()
  let finish
  const held = new Promise(resolve => { finish = resolve })
  narrator.stream.mockImplementationOnce(() => ({
    textStream: (async function* () { yield await held })(),
    text: held,
    usage: Promise.resolve({ inputTokens: 0, outputTokens: 0 }),
  }))
  const turn = sendPlayerAction(sessionId, "Who lights the lamps?")
  await vi.waitFor(() => expect(narrator.stream).toHaveBeenCalledOnce())
  await choose(0, "writ")
  finish(opening + "\n[CHOICES]\n" + options.join("\n"))
  await expect(turn).rejects.toThrow("TURN_UNCONFIRMED")
  expect((await saved()).tideglass.moves).toEqual(["writ"])
  expect((await seat()).location).toBe("Tide Observatory")
  expect((await eventsForSeat()).some(event => event.event_type === "narration")).toBe(false)
})

it("drops delayed narrator facts and grants after an outing even with the old turn stamp", async () => {
  await hero()
  const gear = await kit()
  let finish
  narrator.memory.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  streamFare(false)
  await sendPlayerAction(sessionId, "Who lights the lamps?")
  await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledOnce())
  const { lastTurn } = await saved()
  await choose(0, "@0:tavern")
  await db.update(gameSessions)
    .set({ story_memory: { ...(await saved()), lastTurn } })
    .where(eq(gameSessions.id, sessionId))
  const patch = JSON.parse(memoryUpdate.text)
  patch.grants = [{ kind: "item", id: "potion_of_climbing" }]
  finish({ ...memoryUpdate, text: JSON.stringify(patch) })
  await vi.waitFor(() => expect(narrator.audit).toHaveBeenCalledWith(
    expect.objectContaining({kind:"memory", sessionId}),
  ))
  expect((await saved()).facts).not.toContain("Winter fares are waived.")
  expect((await saved()).tideglass.outing.at).toBe("tavern")
  expect(await kit()).toEqual(gear)
})

async function prepareDuel(overrides = {}, difficulty = "standard") {
  const player = await hero()
  await db
    .update(players)
    .set({
      location: "Lantern Quay",
      hit_points: 100,
      max_hit_points: 100,
      armor_class: 30,
      charisma: 30,
      experience_points: 950,
      ...overrides,
    })
    .where(eq(players.id, player.id))
  const memory = await saved()
  await db
    .update(gameSessions)
    .set({
      story_memory: {
        ...memory,
        player: { ...memory.player, difficulty },
        questFlags: ["old_flag"],
      },
    })
    .where(eq(gameSessions.id, sessionId))
  return seat()
}

const startDuel = () => takeExploreCombatTurn(sessionId, { kind: "start" })
function duelMove(combat, verb, choiceId) {
  const target = combat.fighters.find((f) => f.team === "enemy")
  return {
    kind: "act",
    encounterId: combat.encounterId,
    revision: combat.revision,
    action: {
      id: "move",
      source: "combat",
      sessionId,
      verb,
      choiceId,
      clientTurn: combat.revision,
      target: { kind: "enemy", id: target.id },
    },
  }
}

it("only starts an authored encounter for the current active seat at its saved location", async () => {
  const player = await hero()
  await expect(startDuel()).rejects.toThrow("NO_ENCOUNTER")
  await db.update(players).set({ location: "Lantern Quay" }).where(eq(players.id, player.id))
  actor.id = "other-seat"
  await expect(startDuel()).rejects.toThrow("NO_SEAT")
  await expect(patchExploreState(sessionId, { takenLoot: ["spoof"] })).rejects.toThrow("NO_SEAT")
  actor.id = "fixture-owner"
  await db.update(players).set({ hit_points: 0, is_dying: true }).where(eq(players.id, player.id))
  await expect(startDuel()).rejects.toThrow("COMBAT_UNAVAILABLE")
  expect((await saved()).explore?.combat).toBeUndefined()
})

it("saves only server-resolved turns, blocks stale actions and pays a victory once", async () => {
  const before = await prepareDuel({}, "hard")
  const gear = await kit()
  let { combat } = await startDuel()
  expect(combat.ownerPlayerId).toBe(before.id)
  expect(combat.fighters[1].ac).toBe(14)
  expect(combat.order[combat.turnIndex]).toBe("player")
  await expect(startDuel()).rejects.toThrow("COMBAT_ACTIVE")
  await expect(sendPlayerAction(sessionId, "I step away.")).rejects.toThrow("COMBAT_ACTIVE")
  await patchExploreState(sessionId, { mode: "read", combat: { status: "victory" } })
  expect((await saved()).explore.combat).toMatchObject({
    status: "active",
    revision: combat.revision,
  })
  let last
  for (let i = 0; i < 40 && combat.status === "active"; i++) {
    last = combat.actionRemaining
      ? duelMove(combat, "cast")
      : duelMove(combat, "wait", COMBAT_END_TURN_CHOICE)
    const move = () => takeExploreCombatTurn(sessionId, last)
    const responses = await Promise.allSettled([move(), move()])
    const accepted = responses.filter((r) => r.status === "fulfilled")
    expect(accepted).toHaveLength(1)
    expect(responses.find((r) => r.status === "rejected").reason.message).toBe("STALE_COMBAT")
    combat = accepted[0].value.combat
    if (combat.status === "active")
      expect((await saved()).explore.combat.revision).toBe(combat.revision)
  }
  expect(combat.status).toBe("victory")
  await expect(takeExploreCombatTurn(sessionId, last)).rejects.toThrow("STALE_COMBAT")
  await expect(startDuel()).rejects.toThrow("ENCOUNTER_CLEARED")
  expect((await saved()).explore.combat).toBeUndefined()
  expect((await saved()).questFlags).toMatchObject({ old_flag: true, dock_thug_done: true })
  expect(await seat()).toMatchObject({ experience_points: 1100, level: 2, gold: before.gold + 8 })
  expect((await kit()).filter((row) => row.properties?.catalogItemId)).toHaveLength(1)
  expect(await kit()).toHaveLength(gear.length + 1)
  const events = await eventsForSeat()
  expect(events.filter((e) => e.event_type === "level_up")).toHaveLength(1)
  expect(events.filter((e) => e.event_type === "loot")).toMatchObject([
    { player_id: before.id, message: expect.stringContaining("150 XP") },
  ])
})

it("keeps the prior turn intact if the victory drop fails, then allows a retry", async () => {
  const player = await prepareDuel({
    level: 17,
    experience_points: 16000,
    location: "Harbor Vaults",
  })
  let { combat } = await startDuel()
  expect(combat.bossDef.id).toBe("boss-harbor-bailiff-vane")
  await engine.exec(
    "ALTER TABLE inventory ADD CONSTRAINT fixture_reject_drop CHECK (properties->>'catalogItemId' IS NULL) NOT VALID",
  )
  let rejected = false
  try {
    for (let i = 0; i < 60 && combat.status === "active"; i++) {
      const step =
        i === 0
          ? duelMove(combat, "move")
          : combat.actionRemaining
            ? duelMove(combat, "cast")
            : duelMove(combat, "wait", COMBAT_END_TURN_CHOICE)
      try {
        combat = (await takeExploreCombatTurn(sessionId, step)).combat
      } catch (error) {
        expect(String(error.cause ?? error)).toContain("fixture_reject_drop")
        rejected = true
        break
      }
    }
    expect(rejected).toBe(true)
    expect((await saved()).explore.combat.revision).toBe(combat.revision)
    expect((await saved()).questFlags).toEqual(["old_flag"])
    expect(await seat()).toMatchObject({
      gold: player.gold,
      experience_points: player.experience_points,
    })
    expect((await eventsForSeat()).some((e) => e.event_type === "loot")).toBe(false)
  } finally {
    await engine.exec("ALTER TABLE inventory DROP CONSTRAINT fixture_reject_drop")
  }
  for (let i = 0; i < 30 && combat.status === "active"; i++) {
    const step = combat.actionRemaining
      ? duelMove(combat, "cast")
      : duelMove(combat, "wait", COMBAT_END_TURN_CHOICE)
    combat = (await takeExploreCombatTurn(sessionId, step)).combat
  }
  expect(combat.status).toBe("victory")
  expect((await saved()).questFlags.boss_vane_done).toBe(true)
  expect(
    (await kit()).some((row) => row.properties?.catalogItemId === "i_hollow_crown_signet"),
  ).toBe(true)
})

it.each(["fled", "defeat"])("ends a %s encounter without loot or progress", async (outcome) => {
  const before = await prepareDuel(outcome === "defeat" ? { hit_points: 1, armor_class: 1 } : {})
  const bag = await kit()
  let { combat } = await startDuel()
  for (let i = 0; i < 10 && combat.status === "active"; i++) {
    const choice = outcome === "fled" ? COMBAT_FLEE_CHOICE : COMBAT_END_TURN_CHOICE
    combat = (await takeExploreCombatTurn(sessionId, duelMove(combat, "wait", choice))).combat
  }
  expect(combat.status).toBe(outcome)
  const memory = await saved()
  expect(memory.explore.combat).toBeUndefined()
  expect(memory.questFlags).toEqual(["old_flag"])
  if (outcome === "defeat") {
    expect(memory.player.rescuesUsed).toBe(1)
    expect((await seat()).hit_points).toBe(10)
  }
  expect(await seat()).toMatchObject({
    experience_points: before.experience_points,
    gold: before.gold,
  })
  expect(await kit()).toEqual(bag)
  expect((await eventsForSeat()).some((e) => e.event_type === "loot")).toBe(false)
})

it("keeps a pending story roll or an unfinished narrated fight out of Explore", async () => {
  const before = await prepareDuel()
  for (const message of ["🎲 ROLL: d20+3 for Athletics (DC 12)", "Cutpurse (AC 12, HP 4/10)"]) {
    await db.insert(gameEvents).values({ session_id: sessionId, event_type: "narration", message })
    await expect(startDuel()).rejects.toThrow("STORY_TURN_PENDING")
    await db.delete(gameEvents).where(eq(gameEvents.session_id, sessionId))
  }
  expect((await seat()).hit_points).toBe(before.hit_points)
  expect((await saved()).explore?.combat).toBeUndefined()
})

it("does not let a second tab travel or rewind past an active fight", async () => {
  const player = await prepareDuel()
  await startDuel()
  await expect(choose(0, "writ")).rejects.toThrow("UNAVAILABLE")
  expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: false, code: "NO_TURN" })
  expect((await seat()).location).toBe(player.location)
  expect((await saved()).explore.combat.ownerPlayerId).toBe(player.id)
})

async function addCombatSeat() {
  const owner = await prepareDuel()
  const second = "guest-" + sessionId
  await db.insert(user).values({ id: second, name: "Guest", email: second + "@example.invalid" })
  const [guest] = await db
    .insert(players)
    .values({
      user_id: second,
      session_id: sessionId,
      location: "Lantern Quay",
      character_name: "Lee",
      character_class: "Ranger",
      hit_points: 40,
      max_hit_points: 40,
    })
    .returning()
  await db
    .update(gameSessions)
    .set({ max_players: 2, current_turn_player_id: owner.id })
    .where(eq(gameSessions.id, sessionId))
  return { owner, guest }
}

it("hands a party fight back to the next seat and clears it on a host skip", async () => {
  const { owner, guest } = await addCombatSeat()
  const { combat } = await startDuel()
  const leave = duelMove(combat, "wait", COMBAT_FLEE_CHOICE)
  actor.id = guest.user_id
  await expect(takeExploreCombatTurn(sessionId, leave)).rejects.toThrow("NOT_YOUR_TURN")
  actor.id = owner.user_id
  await takeExploreCombatTurn(sessionId, leave)
  await expect(startDuel()).rejects.toThrow("NOT_YOUR_TURN")
  actor.id = guest.user_id
  expect((await startDuel()).combat.ownerPlayerId).toBe(guest.id)
  actor.id = owner.user_id
  await advanceTurn(sessionId)
  expect((await saved()).explore.combat).toBeUndefined()
  expect((await startDuel()).combat.ownerPlayerId).toBe(owner.id)
})

it("removing a combatant cannot strand the table in their turn", async () => {
  const { owner, guest } = await addCombatSeat()
  await advanceTurn(sessionId)
  actor.id = guest.user_id
  await startDuel()
  actor.id = owner.user_id
  expect(await kickPlayer(sessionId, guest.id)).toEqual({ ok: true })
  expect((await saved()).explore.combat).toBeUndefined()
  expect((await startDuel()).combat.ownerPlayerId).toBe(owner.id)
})

it("heals the catalog amount for a food drop and never spends a buff as a potion", async () => {
  const player = await hero()
  await db.update(players).set({ hit_points: 1 }).where(eq(players.id, player.id))
  const [cakes, elixir] = await db
    .insert(inventory)
    .values([
      {
        player_id: player.id,
        item_name: "Honey cakes",
        item_type: "consumable",
        quantity: 2,
        properties: { catalogItemId: "i_honey_cakes" },
      },
      {
        player_id: player.id,
        item_name: "Cinderwatch Elixir",
        item_type: "consumable",
        quantity: 1,
        properties: { catalogItemId: "i_am_war_draught" },
      },
    ])
    .returning()
  expect(await useInventoryItem(sessionId, cakes.id)).toMatchObject({ used: true })
  expect((await seat()).hit_points).toBe(3)
  expect((await kit()).find((item) => item.id === cakes.id).quantity).toBe(1)
  await expect(useInventoryItem(sessionId, elixir.id)).rejects.toThrow("no healing effect")
  expect((await kit()).some((item) => item.id === elixir.id)).toBe(true)
})

it("keeps combat rewards through a delayed story update, the next turn and its rewind", async () => {
  await prepareDuel()
  let finish
  narrator.memory.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve
    }),
  )
  streamFare(false)
  await sendPlayerAction(sessionId, "I call for the dock guard.")
  await vi.waitFor(() => expect(narrator.memory).toHaveBeenCalledOnce())
  const before = await seat()
  let { combat } = await startDuel()
  for (let i = 0; i < 40 && combat.status === "active"; i++) {
    const move = combat.actionRemaining
      ? duelMove(combat, "cast")
      : duelMove(combat, "wait", COMBAT_END_TURN_CHOICE)
    combat = (await takeExploreCombatTurn(sessionId, move)).combat
  }
  expect(combat.status).toBe("victory")
  expect((await seat()).gold).toBe(before.gold + 8)
  const won = await seat()
  const wonKit = await kit()
  expect(combat.fighters[0].maxHp).toBe(won.max_hit_points)
  expect(combat.fighters[0].hp).toBe(won.hit_points)
  finish(memoryUpdate)
  await vi.waitFor(() =>
    expect(narrator.audit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "memory", sessionId }),
    ),
  )
  expect((await saved()).questFlags.dock_thug_done).toBe(true)
  streamFare(false)
  narrator.memory.mockResolvedValueOnce(memoryUpdate)
  await sendPlayerAction(sessionId, "I ask about the ferryman.")
  await vi.waitFor(async () => expect((await saved()).facts).toContain("Winter fares are waived."))
  await expect(startDuel()).rejects.toThrow("ENCOUNTER_CLEARED")
  expect(await rewindLastTurn(sessionId)).toMatchObject({ ok: true })
  expect((await saved()).questFlags.dock_thug_done).toBe(true)
  expect(await seat()).toMatchObject({
    level: won.level,
    experience_points: won.experience_points,
    gold: won.gold,
  })
  expect(await kit()).toHaveLength(wonKit.length)
  await expect(startDuel()).rejects.toThrow("ENCOUNTER_CLEARED")
})

it("does not offer or execute combat actions for a downed character", async () => {
  const player = await hero()
  await db.update(players).set({ hit_points: 0, is_dying: true }).where(eq(players.id, player.id))
  expect((await getRoundSummary(sessionId)).availableActions).toEqual([])
  await expect(startCombat({ session_id: sessionId, enemyNames: ["Bandit"] })).rejects.toThrow(
    "COMBAT_UNAVAILABLE",
  )
  for (const action of ["attack", "help", "dodge", "disengage"]) {
    expect((await performCombatAction({ session_id: sessionId, action })).success).toBe(false)
  }
})

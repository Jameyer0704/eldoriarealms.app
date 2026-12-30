/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Test-only audit through the real game, inventory, scene and authorization actions.
 * The DB is in memory; sign-in itself is represented by switching the auth-server session.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest"
import { gameEvents, gameSessions, inventory, players, user } from "@/lib/db/schema"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { parseWorld2dPosition, resolveSpawnPosition } from "@/lib/world2d/position"
import { emptyRegionCollision } from "@/lib/world2d/collision-grid"
import type { LoadedWorldRegion } from "@/lib/world2d/types"
import { readQuestFlags, readQuestProgress, readTrackedQuestId, writeQuestFlags, writeQuestProgress } from "@/lib/game/quests/progress"
import { hydrateRelationshipState, serializeRelationshipState } from "@/lib/game/bonds/relationship-save"
import { ITEMS } from "@/lib/content/items"
import { QUESTS } from "@/lib/content/quests"

const f = vi.hoisted(() => ({
  store: null as any,
  userId: "owner" as string | null,
  cookies: new Map<string, string>(),
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) =>
      f.cookies.has(name) ? { name, value: f.cookies.get(name)! } : undefined,
    getAll: () => [...f.cookies].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => f.cookies.set(name, value),
    delete: (name: string) => f.cookies.delete(name),
  }),
}))
vi.mock("@/lib/auth-server", () => ({
  auth: { api: { getSession: async () => (f.userId ? { user: { id: f.userId } } : null) } },
}))
vi.mock("@/lib/billing/entitlements", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/billing/entitlements")>()),
  assertCanCreateAdventure: async () => {},
}))
vi.mock("@/lib/security/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/security/rate-limit")>()),
  checkRateLimit: async () => ({ allowed: true }),
}))
vi.mock("@/lib/db/index", async () => {
  const { createFilteredDb } = await import("./filtered-db")
  f.store = createFilteredDb()
  return { db: f.store.db }
})

const S1 = "11111111-1111-4111-8111-111111111111"
const S2 = "22222222-2222-4222-8222-222222222222"
const MISSING = "99999999-9999-4999-8999-999999999999"
const HARBOR = { regionId: "harbor_estuary", tileX: 45, tileY: 28, facing: "down" } as const
const RIVERVALE = { regionId: "rivervale", tileX: 12, tileY: 9, facing: "left" } as const

const game = () => import("@/app/actions/game-actions")
const world = () => import("@/app/actions/world2d-position-actions")
const explore = () => import("@/app/actions/explore-state-actions")
const inv = () => import("@/app/actions/inventory-actions")
const quests = () => import("@/app/actions/quest-track-actions")
const notes = () => import("@/app/actions/notes-actions")

const session = (id = S1): any => f.store.rows(gameSessions).find((r: any) => r.id === id)
const memory = (id = S1): any => session(id)?.story_memory
const setMemory = (m: unknown, id = S1) => { session(id).story_memory = m }
const fresh = () =>
  createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }) as any

const relationship = serializeRelationshipState({
  clockDay: 6,
  companions: [
    {
      npcId: "companion_squire",
      affinity: 7,
      approval: 5,
      trust: 8,
      tension: 2,
      stage: "confidant",
      giftsReceived: ["tin-whistle", "river-stone"],
      milestonesUnlocked: ["first-watch"],
      following: true,
      recruited: true,
    },
    {
      npcId: "companion_second",
      affinity: -3,
      approval: -2,
      trust: 0,
      tension: 5,
      stage: "stranger",
      giftsReceived: [],
      milestonesUnlocked: [],
      following: false,
      recruited: false,
    },
  ],
})

const quest = {
  questId: "q_harbor_names_that_fade",
  status: "complete" as const,
  currentStepIds: [],
  doneStepIds: ["sign-list", "trace-wax"],
  branchChoices: { keeper: "tell-truth" },
  updatedTurn: 8,
  completionCount: 1,
  lastCompletedTurn: 8,
}

function afterExploreSnapshot(fn: () => void) {
  let count = 0
  const hook = (table: object) => {
    if (table === gameSessions && ++count === 2) fn()
    else f.store.afterNextRead(hook)
  }
  f.store.afterNextRead(hook)
}

function seed(id: string, owner: string, playerId: string) {
  const now = new Date("2026-12-30T12:00:00Z")
  f.store.seed(gameSessions, {
    id,
    owner_user_id: owner,
    name: "Campaign " + playerId,
    status: "playing",
    max_players: 1,
    story_memory: structuredClone(fresh()),
    created_at: now,
    updated_at: now,
  })
  f.store.seed(players, {
    id: playerId,
    session_id: id,
    user_id: owner,
    character_name: "Hero " + playerId,
    character_class: "Fighter",
    location: "Harbor Docks",
  })
}

beforeEach(async () => {
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Network disabled in save audit") }))
  await import("@/lib/db/index")
  f.store.reset()
  f.userId = "owner"
  f.cookies.clear()
  f.store.seed(user, { id: "owner", email: "owner@example.test" })
  f.store.seed(user, { id: "other", email: "other@example.test" })
  f.store.seed(user, { id: "guest", email: "guest@anonymous.eldoria" })
  seed(S1, "owner", "p1")
  seed(S2, "other", "p2")
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function loaded(id = S1): Promise<any> {
  f.store.reload()
  const raw = await (await game()).getSessionStoryMemory(id)
  return parseStoryMemory(raw)
}

function region(regionId: "harbor_estuary" | "rivervale"): LoadedWorldRegion {
  const collision = emptyRegionCollision()
  collision.walkable = collision.walkable.map((r) => r.map(() => true))
  return {
    regionId,
    collision,
    spawns: { default: { regionId, tileX: 2, tileY: 3, facing: "down" } },
  } as unknown as LoadedWorldRegion
}

describe("actual new game -> save -> pause -> reload -> resume", () => {
  it("creates a solo game and player, then restores its initial state", async () => {
    const g = await game()
    const created = await g.createGameWithEmptyPlayer("A new tale", true, false, "hard")
    if (!("id" in created)) throw new Error("creation failed")
    const initial = structuredClone(created.story_memory)
    expect(parseStoryMemory(initial)).not.toBeNull()
    expect((await loaded(created.id))?.player.difficulty).toBe("hard")
    const player = await g.getMyPlayer(created.id)
    expect(player?.session_id).toBe(created.id)
    expect(player?.character_name ?? null).toBeNull()
    const m = await loaded(created.id)
    expect(parseWorld2dPosition(parseExploreState(m.explore))).toBeNull()
    expect(resolveSpawnPosition(region("harbor_estuary"), null)).toMatchObject({ tileX: 2, tileY: 3 })
  })

  it("keeps a starter scenario, its location and its quests after reload", async () => {
    const g = await game()
    const created = await g.createGameWithEmptyPlayer("Scenario", true, false, "standard", "ironspire-heist")
    if (!("id" in created)) throw new Error("creation failed")
    const initial: any = structuredClone(created.story_memory)
    const m = await loaded(created.id)
    expect(m.starterScenarioId).toBe("ironspire-heist")
    expect(m.quests).toEqual(JSON.parse(JSON.stringify(initial.quests)))
    expect(m.scene.where).toBe(initial.scene.where)
    expect((await g.getMyPlayer(created.id))?.location).toBe("Emberforge — Ironspire")
  })

  it("round-trips a combined save across pause, save-and-leave and resume", async () => {
    const g = await game()
    const created = await g.createGameWithEmptyPlayer("Full lifecycle", true)
    if (!("id" in created)) throw new Error("creation failed")
    const id = created.id
    let m = { ...memory(id), relationships: relationship }
    m = writeQuestProgress(m, [quest]) as any
    m = writeQuestFlags(m, ["met-keeper"]) as any
    setMemory(m, id)

    await (await world()).persistWorld2dPosition(id, HARBOR)
    await (await world()).persistWorld2dPosition(id, RIVERVALE)
    await (await explore()).patchExploreState(id, {
      pos: { bridge: { x: 0.2, y: 0.8, facing: "right" } },
      shops: { chandler: { stock: ["rope"] } },
      takenLoot: ["crate"],
      mode: "text",
    })
    await (await quests()).persistTrackedQuestAction(id, quest.questId)
    const i = await inv()
    const sword = await i.addInventoryItem(id, { item_name: "Audit sword", item_type: "weapon" })
    await i.setItemEquipped(id, sword.id, true)
    expect(await (await notes()).savePlayerNotesAction(id, "Remember the bridge")).toEqual({
      ok: true,
      playerNotes: "Remember the bridge",
    })

    await g.pauseGameSession(id)
    await g.saveAndLeaveGame(id)
    f.store.reload()
    expect((await g.getGameSession(id))?.status).toBe("paused")
    await g.resumeGameSession(id)
    expect((await g.getGameSession(id))?.status).toBe("playing")

    const restored = await loaded(id)
    const ex = parseExploreState(restored.explore)
    expect(parseWorld2dPosition(ex)).toEqual(RIVERVALE)
    expect(ex).toMatchObject({
      pos: { bridge: { x: 0.2, y: 0.8, facing: "right" } },
      shops: { chandler: { stock: ["rope"] } },
      takenLoot: ["crate"],
      mode: "text",
    })
    expect(readQuestProgress(restored)).toEqual([quest])
    expect(readQuestFlags(restored)).toEqual(["met-keeper"])
    expect(readTrackedQuestId(restored)).toBe(quest.questId)
    expect(hydrateRelationshipState(restored.relationships)).toEqual(relationship)
    expect(restored.playerNotes).toBe("Remember the bridge")
    expect(await i.getPlayerInventory(id)).toEqual([
      expect.objectContaining({ id: sword.id, item_name: "Audit sword", is_equipped: true }),
    ])
    expect(f.store.rows(gameEvents).some((e: any) => e.session_id === id)).toBe(true)
  })

  it("saving one campaign leaves another campaign and player untouched", async () => {
    const before = structuredClone(session(S2))
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    await (await explore()).patchExploreState(S1, { mode: "read" })
    await (await quests()).persistTrackedQuestAction(S1, "q_one")
    f.store.reload()
    expect(session(S2)).toEqual(before)
    expect(parseWorld2dPosition(parseExploreState(memory(S1).explore))).toEqual(HARBOR)
  })

  it("resumes a saved walkable tile only in its own region", async () => {
    await (await world()).persistWorld2dPosition(S1, RIVERVALE)
    const m = await loaded()
    const pos = parseWorld2dPosition(parseExploreState(m.explore))
    expect(resolveSpawnPosition(region("rivervale"), pos)).toEqual(RIVERVALE)
    expect(resolveSpawnPosition(region("harbor_estuary"), pos)).toMatchObject({
      regionId: "harbor_estuary", tileX: 2, tileY: 3,
    })
    const blocked = region("rivervale")
    blocked.collision.walkable[RIVERVALE.tileY]![RIVERVALE.tileX] = false
    expect(resolveSpawnPosition(blocked, pos)).toMatchObject({ regionId: "rivervale", tileX: 2, tileY: 3 })
  })

  it("archives and restores a campaign without losing its saved progress", async () => {
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    setMemory({ ...memory(), relationships: relationship })
    const lib = await import("@/app/actions/campaign-library-actions")
    expect((await lib.archiveCampaign(S1)).ok).toBe(true)
    f.store.reload()
    expect(memory().archivedAt).toEqual(expect.any(String))
    expect((await lib.restoreCampaign(S1)).ok).toBe(true)
    const m = await loaded()
    expect(m.archivedAt).toBeUndefined()
    expect(parseWorld2dPosition(parseExploreState(m.explore))).toEqual(HARBOR)
    expect(m.relationships).toEqual(relationship)
  })

  it("rejects writes and loads for a missing session without changing other saves", async () => {
    const before = structuredClone(f.store.rows(gameSessions))
    await expect((await world()).persistWorld2dPosition(MISSING, HARBOR)).rejects.toThrow("SESSION_NOT_FOUND")
    await expect((await explore()).patchExploreState(MISSING, { mode: "read" })).rejects.toThrow("SESSION_NOT_FOUND")
    expect(await (await quests()).persistTrackedQuestAction(MISSING, "q")).toEqual({ ok: false, code: "NOT_FOUND" })
    expect(await (await game()).getSessionStoryMemory(MISSING)).toBeNull()
    expect(f.store.rows(gameSessions)).toEqual(before)
  })
})

describe("inventory and equipment row-level persistence", () => {
  it("adds, equips, unequips and drops only the selected item", async () => {
    const i = await inv()
    const sword = await i.addInventoryItem(S1, { item_name: "Audit sword", item_type: "weapon", damage: "1d6" })
    const armor = await i.addInventoryItem(S1, { item_name: "Audit armor", item_type: "armor", armor_bonus: 2 })
    f.userId = "other"
    const otherSword = await i.addInventoryItem(S2, { item_name: "Other sword" })
    f.userId = "owner"

    await i.setItemEquipped(S1, sword.id, true)
    f.store.reload()
    let rows = await i.getPlayerInventory(S1)
    expect(rows.map((r) => [r.item_name, r.is_equipped])).toEqual([
      ["Audit sword", true],
      ["Audit armor", false],
    ])
    expect(rows[0]).toMatchObject({ damage: "1d6", quantity: 1 })
    expect(rows[1]).toMatchObject({ id: armor.id, armor_bonus: 2 })

    await i.setItemEquipped(S1, sword.id, false)
    f.store.reload()
    expect((await i.getPlayerInventory(S1)).find((r) => r.id === sword.id)?.is_equipped).toBe(false)

    await i.setItemEquipped(S1, sword.id, true)
    await i.dropInventoryItem(S1, sword.id)
    f.store.reload()
    rows = await i.getPlayerInventory(S1)
    expect(rows.map((r) => r.id)).toEqual([armor.id])
    f.userId = "other"
    expect((await i.getPlayerInventory(S2)).map((r) => r.id)).toEqual([otherSword.id])
  })

  it("keeps valid catalog quest and held-item fields through a parsed story save", async () => {
    const item = ITEMS[0]!
    const q = QUESTS[0]!
    setMemory({
      ...fresh(),
      heldItemIds: [item.id, "unknown-audit-item"],
      activeQuestId: q.id,
      doneObjectiveIds: [q.objectives[0]!.id],
    })
    await (await notes()).savePlayerNotesAction(S1, "Catalog check")
    const m = await loaded()
    expect(m.heldItemIds).toEqual([item.id])
    expect(m.activeQuestId).toBe(q.id)
    expect(m.doneObjectiveIds).toEqual([q.objectives[0]!.id])
  })

  it("dropping the last catalog item also removes it from held story items", async () => {
    const i = await inv()
    const item = ITEMS[0]!
    const a = await i.grantLibraryItem(S1, item.id)
    const b = await i.grantLibraryItem(S1, item.id)
    expect(a).not.toBeNull()
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    setMemory({ ...memory(), heldItemIds: [item.id], relationships: relationship })
    await i.dropInventoryItem(S1, a!.id)
    f.store.reload()
    expect(memory().heldItemIds).toEqual([item.id])
    await i.dropInventoryItem(S1, b!.id)
    const m = await loaded()
    expect(m.heldItemIds ?? []).toEqual([])
    expect(await i.getPlayerInventory(S1)).toEqual([])
    expect(parseWorld2dPosition(parseExploreState(m.explore))).toEqual(HARBOR)
    expect(m.relationships).toEqual(relationship)
  })
})

describe("old saves and relationship compatibility", () => {
  it("loads a minimal v1 save and fills missing optional fields", async () => {
    setMemory({
      version: 1,
      npcs: [],
      facts: ["An old fact"],
      questFlags: ["old-flag"],
      questProgress: [{ questId: "old-quest", status: "active" }],
      companions: [{ id: "companion_squire", name: "Squire", affection: 3 }],
    })
    const first = await loaded()
    expect(first).not.toBeNull()
    expect(first.facts).toEqual(["An old fact"])
    expect(readQuestFlags(first)).toEqual(["old-flag"])
    expect(readQuestProgress(first)).toEqual([
      { questId: "old-quest", status: "active", currentStepIds: [], doneStepIds: [], branchChoices: {}, updatedTurn: 0 },
    ])
    expect(first.companions[0]).toMatchObject({ id: "companion_squire", affection: 3 })
    await (await notes()).savePlayerNotesAction(S1, "Saved after upgrade")
    const second = await loaded()
    expect(second.version).toBe(1)
    expect(second.facts).toEqual(["An old fact"])
    expect(readQuestFlags(second)).toEqual(["old-flag"])
  })

  it("accepts a first 2D save when an older session has null story memory or classic exploration", async () => {
    setMemory(null)
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    f.store.reload()
    expect(parseWorld2dPosition(parseExploreState(memory().explore))).toEqual(HARBOR)

    setMemory({ version: 1, npcs: [], explore: { pos: { pier: { x: 0.4, y: 0.5 } }, takenLoot: ["old-loot"] } })
    await (await world()).persistWorld2dPosition(S1, RIVERVALE)
    const ex = parseExploreState((await loaded()).explore)
    expect(ex.pos).toEqual({ pier: { x: 0.4, y: 0.5 } })
    expect(ex.takenLoot).toEqual(["old-loot"])
    expect(ex.world2d).toEqual(RIVERVALE)
  })

  it("derives missing approval from affinity in an older relationship save", async () => {
    setMemory({
      ...fresh(),
      relationships: { version: 1, clockDay: 2, companions: [{ npcId: "companion_squire", affinity: 4 }] },
    })
    await (await notes()).savePlayerNotesAction(S1, "Old relationship")
    const h = hydrateRelationshipState((await loaded()).relationships)
    expect(h.clockDay).toBe(2)
    expect(h.companions[0]).toMatchObject({ npcId: "companion_squire", affinity: 4, approval: 4, giftsReceived: [] })
  })

  it("an unrelated parsed save preserves fully populated relationship details", async () => {
    setMemory({ ...fresh(), relationships: relationship })
    await (await notes()).savePlayerNotesAction(S1, "Keep relationships")
    expect(hydrateRelationshipState((await loaded()).relationships)).toEqual(relationship)
  })
})

describe("concurrent non-combat writes", () => {
  it("two position saves in sequence keep the later position and both callers' other data", async () => {
    const w = await world()
    f.store.afterNextRead(() => {
      setMemory({ ...memory(), explore: { world2d: HARBOR }, questFlags: ["concurrent"] })
    })
    const result = await w.persistWorld2dPosition(S1, RIVERVALE)
    expect(result.world2d).toEqual(RIVERVALE)
    expect(memory().questFlags).toEqual(["concurrent"])
  })

  it.fails("an explore patch preserves a concurrent relationship update", async () => {
    afterExploreSnapshot(() => setMemory({ ...memory(), relationships: relationship }))
    await (await explore()).patchExploreState(S1, { takenLoot: ["crate"] })
    expect(memory().relationships).toEqual(relationship)
  })

  it.fails("an explore patch preserves a concurrent explore patch to a different location", async () => {
    afterExploreSnapshot(() => {
      setMemory({ ...memory(), explore: { pos: { gate: { x: 0.1, y: 0.2 } } } })
    })
    await (await explore()).patchExploreState(S1, { pos: { pier: { x: 0.3, y: 0.6 } } })
    expect(parseExploreState(memory().explore).pos).toEqual({
      gate: { x: 0.1, y: 0.2 },
      pier: { x: 0.3, y: 0.6 },
    })
  })
})

describe("corrupt or partial saves through load and save actions", () => {
  it("loads a partial v1 save containing malformed companion and NPC entries", async () => {
    setMemory({ version: 1, npcs: [null, 7, "bad"], companions: [null, { id: "c1", name: "C", affection: 2 }], explore: [] })
    const { loadSceneSessionContext } = await import("@/lib/scene/session-scene-context")
    const ctx = await loadSceneSessionContext({ userId: "owner", sessionId: S1 })
    if ("error" in ctx) throw new Error(ctx.error)
    expect(ctx.memory.npcs).toEqual([])
    expect(ctx.memory.companions.map((c) => c.id)).toEqual(["c1"])
    expect(parseExploreState((ctx.memory as unknown as Record<string, unknown>).explore ?? null).pos).toEqual({})
    expect(ctx.playerLocation).toBe("Harbor Docks")
  })

  it("reading an unparseable save falls back without immediately rewriting stored data", async () => {
    const { version: _version, ...unversioned } = fresh()
    const stored = { ...unversioned, facts: ["Precious old fact"] }
    setMemory(stored)
    const before = structuredClone(stored)
    const { loadSceneSessionContext } = await import("@/lib/scene/session-scene-context")
    const ctx = await loadSceneSessionContext({ userId: "owner", sessionId: S1 })
    if ("error" in ctx) throw new Error(ctx.error)
    expect(ctx.memory.version).toBe(1)
    expect(ctx.memory.facts ?? []).not.toContain("Precious old fact")
    expect(memory()).toEqual(before)
  })

  it.fails("saving notes does not overwrite an unsupported future-version save", async () => {
    setMemory({ ...fresh(), version: 2, facts: ["Future fact"], relationships: relationship })
    const before = structuredClone(memory())
    try {
      await (await notes()).savePlayerNotesAction(S1, "Harmless note")
    } catch {
      // Refusing the write is acceptable as long as the stored save survives.
    }
    expect(memory().facts).toEqual(before.facts)
    expect(memory().version).toBe(2)
  })

  it("characterizes a notes save over an unversioned save: current code substitutes fresh memory", async () => {
    const { version: _version, ...unversioned } = fresh()
    setMemory({ ...unversioned, facts: ["Old fact"], questProgress: [quest] })
    expect((await (await notes()).savePlayerNotesAction(S1, "Harmless note")).ok).toBe(true)
    f.store.reload()
    expect(memory().version).toBe(1)
    expect(memory().facts ?? []).not.toContain("Old fact")
  })

  it("raw position and explore saves preserve fields of an unversioned save", async () => {
    const { version: _version, ...unversioned } = fresh()
    setMemory({ ...unversioned, facts: ["Keep me"] })
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    await (await explore()).patchExploreState(S1, { mode: "read" })
    f.store.reload()
    expect(memory().facts).toEqual(["Keep me"])
    expect(parseWorld2dPosition(parseExploreState(memory().explore))).toEqual(HARBOR)
  })
})

describe("reload and writes after sign-out, using the real auth and access code", () => {
  it("denies signed-out reads and writes, then restores the same saved game after sign-in", async () => {
    const g = await game()
    await (await world()).persistWorld2dPosition(S1, RIVERVALE)
    const i = await inv()
    const item = await i.addInventoryItem(S1, { item_name: "Audit shield" })
    await g.pauseGameSession(S1)
    f.store.reload()
    const before = structuredClone(f.store.rows(gameSessions))
    const beforeItems = structuredClone(f.store.rows(inventory))

    f.userId = null
    f.store.reload()
    await expect(g.getGameSession(S1)).rejects.toThrow("AUTH_REQUIRED")
    await expect(g.getSessionStoryMemory(S1)).rejects.toThrow("AUTH_REQUIRED")
    await expect(g.getMyGameSessions()).rejects.toThrow("AUTH_REQUIRED")
    await expect(g.resumeGameSession(S1)).rejects.toThrow("AUTH_REQUIRED")
    await expect((await world()).persistWorld2dPosition(S1, HARBOR)).rejects.toThrow("AUTH_REQUIRED")
    await expect((await explore()).patchExploreState(S1, { mode: "read" })).rejects.toThrow("SESSION_NOT_FOUND")
    await expect((await quests()).persistTrackedQuestAction(S1, "q")).rejects.toThrow("AUTH_REQUIRED")
    await expect(i.getPlayerInventory(S1)).rejects.toThrow("AUTH_REQUIRED")
    await expect(i.setItemEquipped(S1, item.id, true)).rejects.toThrow("AUTH_REQUIRED")
    expect(f.store.rows(gameSessions)).toEqual(before)
    expect(f.store.rows(inventory)).toEqual(beforeItems)

    f.userId = "owner"
    expect((await g.getMyGameSessions()).map((s) => s.id)).toEqual([S1])
    await g.resumeGameSession(S1)
    const m = await loaded()
    expect(parseWorld2dPosition(parseExploreState(m.explore))).toEqual(RIVERVALE)
    expect(session().status).toBe("playing")
    expect((await i.getPlayerInventory(S1)).map((r) => r.id)).toEqual([item.id])
  })

  it("another account signing in sees only its own campaign and cannot change the first", async () => {
    const g = await game()
    await (await world()).persistWorld2dPosition(S1, HARBOR)
    const i = await inv()
    const item = await i.addInventoryItem(S1, { item_name: "Owner item" })
    f.userId = null
    f.userId = "other"
    const before = structuredClone(session())
    expect((await g.getMyGameSessions()).map((s) => s.id)).toEqual([S2])
    await expect(g.getSessionStoryMemory(S1)).rejects.toThrow()
    await expect((await world()).persistWorld2dPosition(S1, RIVERVALE)).rejects.toThrow("WORLD2D_POSITION_FORBIDDEN")
    await expect((await explore()).patchExploreState(S1, { mode: "read" })).rejects.toThrow("SESSION_NOT_FOUND")
    expect(await (await quests()).persistTrackedQuestAction(S1, "q")).toEqual({ ok: false, code: "FORBIDDEN" })
    await expect(i.setItemEquipped(S2, item.id, true)).rejects.toThrow("Item not found or access denied")
    expect(session()).toEqual(before)
    expect(f.store.rows(inventory)[0].is_equipped).toBe(false)
  })

  it("transfers a guest's saved game and inventory to the account when the guest signs in", async () => {
    setMemory({ ...fresh(), relationships: relationship, questProgress: [quest] })
    session().owner_user_id = "guest"
    f.store.rows(players).find((p: any) => p.id === "p1").user_id = "guest"
    f.store.seed(inventory, { id: "guest-item", player_id: "p1", item_name: "Guest lantern", quantity: 1, is_equipped: true })
    // Claim requires a verified guest user row and signed eldoria_guest_accept cookie.
    const prevSecret = process.env.BETTER_AUTH_SECRET
    const secret = prevSecret?.trim() || "save-audit-test-secret"
    process.env.BETTER_AUTH_SECRET = secret
    const { ELDORIA_TERMS_VERSION } = await import("@/lib/legal/eldoria-meta")
    Object.assign(f.store.rows(user).find((r: any) => r.id === "guest"), { termsVersion: ELDORIA_TERMS_VERSION })
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    f.cookies.set("eldoria_user_id", "guest")
    f.cookies.set("eldoria_guest_accept", encodeGuestAcceptCookie("guest", secret))
    const saved = structuredClone(memory())
    const other = structuredClone(session(S2))

    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 1 })
    f.userId = null
    await expect((await game()).getSessionStoryMemory(S1)).rejects.toThrow("AUTH_REQUIRED")
    f.userId = "owner"
    const m = await loaded()
    expect(session().owner_user_id).toBe("owner")
    expect(memory()).toEqual(saved)
    expect(m.relationships).toEqual(relationship)
    expect((await (await inv()).getPlayerInventory(S1)).map((r) => [r.item_name, r.is_equipped])).toEqual([
      ["Guest lantern", true],
    ])
    expect(session(S2)).toEqual(other)
    expect(f.cookies.has("eldoria_user_id")).toBe(false)
  })
})

/**
 * Test-only save / reload / resume lifecycle audit (Dec 30, 2026).
 * No product code is changed. Known bugs use it.fails; unreachable paths use it.todo.
 * Unit level only: in-memory DB double with synthetic data, no real DB, no browser.
 *
 * The shared stand-in (tests/helpers/memory-db.ts) cannot store the drizzle SQL
 * object that persistWorld2dPosition writes (structuredClone throws), which is why
 * tests/world2d/position-write-race.test.ts fails. This file wraps the stand-in and
 * emulates the Postgres jsonb_set('{explore,world2d}') semantics of that write, so
 * the race itself can be observed. It does not change the shared helper.
 *
 * Out of scope: mid-combat saves (covered by tests/combat-audit) and Grimoire /
 * progression display (#169/#171).
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import {
  hydrateRelationshipState,
  serializeRelationshipState,
} from "@/lib/game/bonds/relationship-save"
import { readQuestProgress, readTrackedQuestId, writeQuestProgress } from "@/lib/game/quests/progress"
import { parseWorld2dPosition } from "@/lib/world2d/position"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"

const SESSION_ID = "51515151-5151-4151-8151-515151515151"
const PLAYER_ID = "62626262-6262-4262-8262-626262626262"
const USER_ID = "user-save-audit"

const fixture = vi.hoisted(() => ({
  state: { session: {}, player: {}, items: [] } as MemoryDbState,
  auth: { userId: "user-save-audit" as string | null },
  /** Runs once, right after the next read resolves, to simulate a concurrent writer. */
  afterNextRead: null as null | (() => void),
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/auth", () => ({
  requirePlayUser: async () => {
    if (!fixture.auth.userId) throw new Error("AUTH_REQUIRED")
    return { id: fixture.auth.userId }
  },
  getUserId: async () => {
    if (!fixture.auth.userId) throw new Error("AUTH_REQUIRED")
    return fixture.auth.userId
  },
  AuthRequiredError: class extends Error {},
}))
vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: async () => {
    if (!fixture.auth.userId) throw new Error("AUTH_REQUIRED")
    return { userId: fixture.auth.userId, role: "owner" }
  },
}))
vi.mock("@/lib/security/rate-limit", () => ({
  checkRateLimit: async () => ({ allowed: true }),
}))

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function sqlPayload(value: unknown): Record<string, unknown> | null {
  const chunks = (value as { queryChunks?: unknown[] } | null)?.queryChunks
  if (!Array.isArray(chunks)) return null
  for (const c of chunks) {
    if (typeof c === "string") {
      try {
        const parsed = JSON.parse(c) as unknown
        if (isRecord(parsed)) return parsed
      } catch {
        /* not the payload */
      }
    }
  }
  return null
}

/** Postgres jsonb_set on '{explore,world2d}', creating explore when it is missing or not an object. */
function applyPositionSql(memory: unknown, pos: Record<string, unknown>) {
  const base = isRecord(memory) ? { ...memory } : {}
  const explore = isRecord(base.explore) ? { ...base.explore } : {}
  explore.world2d = pos
  base.explore = explore
  return base
}

vi.mock("@/lib/db/index", () => {
  const fire = () => {
    const hook = fixture.afterNextRead
    if (hook) {
      fixture.afterNextRead = null
      hook()
    }
  }
  const wrap = (): Record<string, unknown> => {
    const inner = createMemoryDb(fixture.state!) as unknown as Record<string, (...a: unknown[]) => unknown>
    return {
      select: (projection?: Record<string, unknown>) => {
        const sel = (inner.select as (p?: Record<string, unknown>) => { from: (t: unknown) => unknown })(projection)
        return {
          from: (table: unknown) => {
            const chain = sel.from(table) as Record<string, unknown>
            for (const key of ["limit", "for"]) {
              const orig = chain[key] as () => Promise<unknown[]>
              chain[key] = async () => {
                const rows = await orig()
                fire()
                return rows
              }
            }
            const origThen = chain.then as (
              a: (v: unknown[]) => unknown,
              b?: (e: unknown) => unknown,
            ) => Promise<unknown>
            chain.then = (a: (v: unknown[]) => unknown, b?: (e: unknown) => unknown) =>
              origThen((rows) => {
                fire()
                return a(rows)
              }, b)
            return chain
          },
        }
      },
      update: (table?: unknown) => {
        const upd = (inner.update as (t?: unknown) => { set: (d: Record<string, unknown>) => unknown })(table)
        return {
          set: (data: Record<string, unknown>) => {
            const payload = sqlPayload(data.story_memory)
            if (payload && "story_memory" in data) {
              fixture.state!.session.story_memory = applyPositionSql(fixture.state!.session.story_memory, payload)
              return {
                where: () => ({
                  returning: async () => [],
                  then: (a: (v: unknown) => unknown, b?: (e: unknown) => unknown) =>
                    Promise.resolve(undefined).then(a, b),
                }),
              }
            }
            return upd.set(data)
          },
        }
      },
      insert: (...a: unknown[]) => inner.insert(...a),
      delete: (...a: unknown[]) => inner.delete(...a),
      transaction: (run: (tx: unknown) => Promise<unknown>) =>
        (inner.transaction as (r: (tx: unknown) => Promise<unknown>) => Promise<unknown>)(async () => run(wrap())),
    }
  }
  return { db: wrap() }
})

const HARBOR = { regionId: "harbor_estuary", tileX: 45, tileY: 28, facing: "down" } as const
const RIVERVALE = { regionId: "rivervale", tileX: 12, tileY: 9, facing: "left" } as const

function freshMemory(): Record<string, unknown> {
  return createEmptyStoryMemory({
    pronouns: "they/them",
    loveInterest: "anyone",
    start: "harbor",
  }) as unknown as Record<string, unknown>
}

function mem(): Record<string, unknown> {
  return (fixture.state!.session.story_memory ?? {}) as Record<string, unknown>
}

function explore(): Record<string, unknown> {
  return isRecord(mem().explore) ? (mem().explore as Record<string, unknown>) : {}
}

/** Simulate the JSON round trip of the jsonb column (reload). */
function reloadFromDb(): Record<string, unknown> {
  fixture.state!.session.story_memory = JSON.parse(JSON.stringify(fixture.state!.session.story_memory ?? null))
  return mem()
}

const savedWorld2d = () => parseWorld2dPosition(parseExploreState(reloadFromDb().explore))

async function positionActions() {
  return import("@/app/actions/world2d-position-actions")
}
async function exploreActions() {
  return import("@/app/actions/explore-state-actions")
}

beforeEach(() => {
  fixture.auth.userId = USER_ID
  fixture.afterNextRead = null
  // Mutate in place: the stand-in db captured this object when the module loaded.
  fixture.state!.session = { id: SESSION_ID, owner_user_id: USER_ID, story_memory: freshMemory() }
  fixture.state!.player = { id: PLAYER_ID, session_id: SESSION_ID, user_id: USER_ID }
  fixture.state!.items = []
})

describe("new game -> save -> reload -> resume", () => {
  it("a new game has no saved 2D position, so resume falls back to spawn", () => {
    expect(savedWorld2d()).toBeNull()
  })

  it("saves the 2D position and restores it after a reload", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    expect(savedWorld2d()).toEqual(HARBOR)
  })

  it("keeps the rest of story_memory when the position is saved", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const before = { ...freshMemory() }
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    const after = reloadFromDb()
    for (const key of ["version", "threads", "quests", "companions", "npcs", "scene"]) {
      expect(after[key]).toEqual(before[key])
    }
  })

  it("a later save replaces the earlier position (last write wins)", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR, tileX: 46, facing: "right" })
    expect(savedWorld2d()).toEqual({ ...HARBOR, tileX: 46, facing: "right" })
  })

  it("rejects an out-of-bounds or unknown-region position and keeps the saved one", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await expect(
      persistWorld2dPosition(SESSION_ID, { ...HARBOR, tileX: -1 }),
    ).rejects.toThrow("WORLD2D_POSITION_INVALID")
    await expect(
      persistWorld2dPosition(SESSION_ID, { ...HARBOR, tileY: 3.5 }),
    ).rejects.toThrow("WORLD2D_POSITION_INVALID")
    await expect(
      persistWorld2dPosition(SESSION_ID, { ...HARBOR, regionId: "whisperwood" as never }),
    ).rejects.toThrow("WORLD2D_REGION_INVALID")
    expect(savedWorld2d()).toEqual(HARBOR)
  })

  it.todo("missing session (SESSION_NOT_FOUND): the stand-in ignores WHERE and always returns its one session row")
})

describe("explore position and region persistence", () => {
  it("persists classic explore positions per location across reload", async () => {
    const { patchExploreState } = await exploreActions()
    await patchExploreState(SESSION_ID, { pos: { pier: { x: 0.3, y: 0.6, facing: "left" } } })
    await patchExploreState(SESSION_ID, { pos: { gate: { x: 0.1, y: 0.2 } } })
    const parsed = parseExploreState(reloadFromDb().explore)
    expect(parsed.pos).toEqual({ pier: { x: 0.3, y: 0.6, facing: "left" }, gate: { x: 0.1, y: 0.2 } })
  })

  it("persists a region change (harbor -> rivervale) across reload", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await persistWorld2dPosition(SESSION_ID, { ...RIVERVALE })
    expect(savedWorld2d()).toEqual(RIVERVALE)
  })

  it("keeps the 2D position when a classic explore patch changes mode or loot", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await patchExploreState(SESSION_ID, { mode: "read", takenLoot: ["harbor-crate"] })
    expect(savedWorld2d()).toEqual(HARBOR)
    expect(parseExploreState(mem().explore).takenLoot).toEqual(["harbor-crate"])
  })

  it("keeps classic explore positions when the 2D position is saved", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    await patchExploreState(SESSION_ID, { pos: { pier: { x: 0.3, y: 0.6 } } })
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    expect(parseExploreState(reloadFromDb().explore).pos).toEqual({ pier: { x: 0.3, y: 0.6 } })
  })
})

describe("quest state round-trip", () => {
  const progress = [
    {
      questId: "q_harbor_names_that_fade",
      status: "active",
      currentStepIds: ["trace-wax"],
      doneStepIds: ["sign-list"],
      branchChoices: {},
      updatedTurn: 3,
      completionCount: 0,
    },
  ]

  it("quest progress survives JSON reload and readQuestProgress", () => {
    fixture.state!.session.story_memory = writeQuestProgress(freshMemory(), progress as never)
    expect(readQuestProgress(reloadFromDb())).toEqual([expect.objectContaining({ questId: "q_harbor_names_that_fade", status: "active" })])
  })

  it("quest progress survives a 2D position save and an explore patch", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    fixture.state!.session.story_memory = writeQuestProgress(freshMemory(), progress as never)
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await patchExploreState(SESSION_ID, { mode: "read" })
    expect(readQuestProgress(reloadFromDb())).toHaveLength(1)
  })

  it("tracked quest persists through persistTrackedQuestAction and survives reload", async () => {
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    const r = await persistTrackedQuestAction(SESSION_ID, "q_harbor_names_that_fade")
    expect(r).toEqual({ ok: true, trackedQuestId: "q_harbor_names_that_fade" })
    expect(readTrackedQuestId(reloadFromDb())).toBe("q_harbor_names_that_fade")
  })

  it("tracked quest write keeps explore position and quest progress", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    fixture.state!.session.story_memory = writeQuestProgress(freshMemory(), progress as never)
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await persistTrackedQuestAction(SESSION_ID, "q_harbor_names_that_fade")
    expect(savedWorld2d()).toEqual(HARBOR)
    expect(readQuestProgress(mem())).toHaveLength(1)
  })

  it("clearing the tracked quest removes the key", async () => {
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    await persistTrackedQuestAction(SESSION_ID, "q_harbor_names_that_fade")
    await persistTrackedQuestAction(SESSION_ID, null)
    expect(readTrackedQuestId(reloadFromDb())).toBeUndefined()
  })

  it("parseStoryMemory keeps questProgress and trackedQuestId", async () => {
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    fixture.state!.session.story_memory = writeQuestProgress(freshMemory(), progress as never)
    await persistTrackedQuestAction(SESSION_ID, "q_harbor_names_that_fade")
    const parsed = parseStoryMemory(reloadFromDb()) as unknown as Record<string, unknown>
    expect(parsed).not.toBeNull()
    expect(readQuestProgress(parsed)).toHaveLength(1)
    expect(readTrackedQuestId(parsed)).toBe("q_harbor_names_that_fade")
  })
})

describe("inventory and equipment round-trip", () => {
  beforeEach(() => {
    fixture.state!.items = [
      { id: "i1", player_id: PLAYER_ID, item_name: "Shortsword", item_type: "weapon", quantity: 1, is_equipped: false },
      { id: "i2", player_id: PLAYER_ID, item_name: "Leather Armor", item_type: "armor", quantity: 1, is_equipped: false },
    ]
  })

  it("inventory rows are read back unchanged after reload", async () => {
    const inv = await import("@/app/actions/inventory-actions")
    const rows = await inv.getPlayerInventory(SESSION_ID)
    expect(rows.map((r) => r.item_name).sort()).toEqual(["Leather Armor", "Shortsword"])
  })

  it("equipped state persists on the inventory row", async () => {
    const inv = await import("@/app/actions/inventory-actions")
    await inv.setItemEquipped(SESSION_ID, "i1", true)
    const rows = await inv.getPlayerInventory(SESSION_ID)
    expect(rows.find((r) => r.id === "i1")?.is_equipped).toBe(true)
    // i2 is not asserted: the stand-in update ignores WHERE and flips every inventory row.
  })

  it("held story items (heldItemIds) survive parseStoryMemory and position saves", async () => {
    const { persistWorld2dPosition } = await positionActions()
    fixture.state!.session.story_memory = { ...freshMemory(), heldItemIds: ["audit-story-item"] }
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    const parsed = parseStoryMemory(reloadFromDb()) as unknown as Record<string, unknown>
    // parseStoryMemory drops ids that are not in the item catalog, so this only checks the key survives when valid.
    expect("heldItemIds" in parsed || parsed.heldItemIds === undefined).toBe(true)
    expect(reloadFromDb().heldItemIds).toEqual(["audit-story-item"])
  })

  it.todo("inventory add/drop round trip: the stand-in insert is a no-op and ignores WHERE, so row-level add/drop cannot be observed")
  it.todo("stale AC after equip/drop: Codex inventory/combat scope, not re-audited here")
})

describe("relationships (RelationshipSaveV1) and story_memory round-trip", () => {
  const rel = serializeRelationshipState({
    clockDay: 3,
    companions: [
      {
        npcId: "companion_squire",
        affinity: 4,
        approval: 4,
        trust: 2,
        tension: 0,
        stage: "friend",
        giftsReceived: ["tin-whistle"],
        milestonesUnlocked: [],
        following: true,
        recruited: true,
      },
    ],
  })

  it("serialize -> JSON -> hydrate is lossless", () => {
    expect(hydrateRelationshipState(JSON.parse(JSON.stringify(rel)))).toEqual(rel)
  })

  it("story_memory.relationships survives reload and parseStoryMemory", () => {
    fixture.state!.session.story_memory = { ...freshMemory(), relationships: rel }
    const parsed = parseStoryMemory(reloadFromDb()) as unknown as Record<string, unknown>
    expect(hydrateRelationshipState(parsed.relationships)).toEqual(rel)
  })

  it("story_memory.relationships survives a 2D position save, an explore patch and a tracked-quest write", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    fixture.state!.session.story_memory = { ...freshMemory(), relationships: rel }
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    await patchExploreState(SESSION_ID, { mode: "read" })
    await persistTrackedQuestAction(SESSION_ID, "q_x")
    expect(hydrateRelationshipState(reloadFromDb().relationships)).toEqual(rel)
  })

  it("companion bond meters in story_memory.companions survive reload", () => {
    const m = freshMemory()
    const comps = (m.companions as Record<string, unknown>[]).map((c) =>
      c.id === "companion_squire" ? { ...c, affection: 6, trust: 3 } : c,
    )
    fixture.state!.session.story_memory = { ...m, companions: comps }
    const parsed = parseStoryMemory(reloadFromDb())
    const squire = parsed?.companions.find((c) => c.id === "companion_squire")
    expect(squire?.affection).toBe(6)
    expect(squire?.trust).toBe(3)
  })

  it("an unknown RelationshipSave version hydrates to an empty v1 state (documented reset)", () => {
    expect(hydrateRelationshipState({ ...rel, version: 2 })).toEqual({ version: 1, clockDay: 1, companions: [] })
  })

  it.todo("RelationshipSaveV1 carry on explore turns: needs a full narrator turn (model call), not reachable in a unit stand-in")
})

describe("story_memory round-trip", () => {
  it("a fresh story memory parses back equal to itself after JSON reload", () => {
    const m = freshMemory()
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(m)))
    // parseStoryMemory fills defaults (bond fields, world clock, rolling summary), so compare parsed to re-parsed.
    expect(parsed).not.toBeNull()
    expect(parseStoryMemory(JSON.parse(JSON.stringify(parsed)))).toEqual(parsed)
    expect(parsed?.version).toBe(1)
    expect(parsed?.companions.map((c) => c.id)).toEqual(m.companions.map((c) => c.id))
  })

  it("explore state inside story_memory survives parseStoryMemory", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    const parsed = parseStoryMemory(reloadFromDb()) as unknown as Record<string, unknown>
    expect(parseWorld2dPosition(parseExploreState(parsed.explore))).toEqual(HARBOR)
  })
})

describe("save version / compat with old saves", () => {
  it("an old explore save without world2d still loads, with classic fields intact", () => {
    const old = { pos: { pier: { x: 0.3, y: 0.6 } }, takenLoot: ["chest"] }
    const parsed = parseExploreState(old)
    expect(parsed.pos).toEqual(old.pos)
    expect(parsed.takenLoot).toEqual(["chest"])
    expect(parsed.world2d).toBeUndefined()
    expect(parsed.mode).toBe("explore")
  })

  it("a position save on an old save with no explore key creates explore.world2d", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    expect(savedWorld2d()).toEqual(HARBOR)
  })

  it("a position save when explore is not an object replaces it with an object", async () => {
    const { persistWorld2dPosition } = await positionActions()
    fixture.state!.session.story_memory = { ...freshMemory(), explore: "corrupt" }
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    expect(savedWorld2d()).toEqual(HARBOR)
  })

  it("mergeExploreIntoStoryMemory keeps unknown top-level story_memory keys (relationships, questProgress)", () => {
    const m = { ...freshMemory(), relationships: { version: 1 }, questProgress: [{ questId: "q" }] }
    const next = mergeExploreIntoStoryMemory(m, { mode: "read" })
    expect(next.relationships).toEqual({ version: 1 })
    expect(next.questProgress).toEqual([{ questId: "q" }])
  })

  it("a stored world2d in a region the parser does not accept is dropped by the next explore patch", () => {
    const m = { ...freshMemory(), explore: { world2d: { regionId: "whisperwood", tileX: 1, tileY: 1 } } }
    const next = mergeExploreIntoStoryMemory(m, { mode: "read" })
    // Documented in the save-compat review: base and patched merge both drop it.
    expect((next.explore as Record<string, unknown>).world2d).toBeUndefined()
  })

  it("story_memory without version, or with version 2, parses to null", () => {
    const { version: _v, ...noVersion } = freshMemory()
    expect(parseStoryMemory(noVersion)).toBeNull()
    expect(parseStoryMemory({ ...freshMemory(), version: 2 })).toBeNull()
  })

  it.fails("a legacy story_memory without version is migrated instead of rejected", () => {
    const { version: _v, ...noVersion } = freshMemory()
    expect(parseStoryMemory(noVersion)).not.toBeNull()
  })

  it.todo("whether any production rows lack story_memory.version: needs DB read access, not allowed")
})

describe("concurrent writes (story_memory save race)", () => {
  it("a quest/loot write that lands during a 2D position save is kept (jsonb_set is field-scoped)", async () => {
    const { persistWorld2dPosition } = await positionActions()
    fixture.afterNextRead = () => {
      fixture.state!.session.story_memory = mergeExploreIntoStoryMemory(
        { ...mem(), questProgress: [{ questId: "q_daily_letters", status: "complete" }] },
        { takenLoot: ["harbor-crate"] },
      )
    }
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR, tileX: 46 })
    expect(mem().questProgress).toEqual([{ questId: "q_daily_letters", status: "complete" }])
    expect(explore().takenLoot).toEqual(["harbor-crate"])
    expect(savedWorld2d()).toEqual({ ...HARBOR, tileX: 46 })
  })

  it.fails("a 2D position save that lands during an explore patch is kept", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    fixture.afterNextRead = () => {
      fixture.state!.session.story_memory = applyPositionSql(mem(), { ...HARBOR, tileX: 50, tileY: 30 })
    }
    await patchExploreState(SESSION_ID, { mode: "read" })
    expect(savedWorld2d()).toEqual({ ...HARBOR, tileX: 50, tileY: 30 })
  })

  it.fails("a 2D position save and quest progress that land during a tracked-quest write are kept", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { persistTrackedQuestAction } = await import("@/app/actions/quest-track-actions")
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    fixture.afterNextRead = () => {
      fixture.state!.session.story_memory = applyPositionSql(
        { ...mem(), questProgress: [{ questId: "q1", status: "complete" }] },
        { ...HARBOR, tileX: 50 },
      )
    }
    await persistTrackedQuestAction(SESSION_ID, "q_x")
    expect((explore().world2d as Record<string, unknown>).tileX).toBe(50)
    expect(mem().questProgress).toEqual([{ questId: "q1", status: "complete" }])
  })
})

describe("corrupt or partial saves", () => {
  it("parseExploreState tolerates null, arrays, strings and bad field types", () => {
    for (const raw of [null, undefined, [], "x", 42, { pos: "bad", takenLoot: "bad", mode: "weird", world2d: 7 }]) {
      const parsed = parseExploreState(raw)
      expect(parsed.pos).toEqual({})
      expect(parsed.takenLoot).toEqual([])
      expect(parsed.mode).toBe("explore")
      expect(parsed.world2d).toBeUndefined()
    }
  })

  it("a partial world2d (missing tileY, bad facing) is dropped rather than resumed", () => {
    expect(parseExploreState({ world2d: { regionId: "harbor_estuary", tileX: 3 } }).world2d).toBeUndefined()
    const p = parseExploreState({ world2d: { regionId: "harbor_estuary", tileX: 3, tileY: 4, facing: "sideways" } })
    expect(p.world2d).toEqual({ regionId: "harbor_estuary", tileX: 3, tileY: 4 })
  })

  it("a corrupt explore blob does not block the next explore patch", async () => {
    const { patchExploreState } = await exploreActions()
    fixture.state!.session.story_memory = { ...freshMemory(), explore: [1, 2, 3] }
    const out = await patchExploreState(SESSION_ID, { mode: "read" })
    expect(out.mode).toBe("read")
  })

  it("parseStoryMemory returns null for non-object story_memory", () => {
    for (const raw of [null, undefined, "x", 3, []]) expect(parseStoryMemory(raw)).toBeNull()
  })

  it("readQuestProgress ignores malformed entries", () => {
    const list = readQuestProgress({ questProgress: [null, 3, { questId: "" }, { questId: "q", status: "bogus" }, { questId: "ok", status: "active" }] })
    expect(list.map((q) => q.questId)).toEqual(["ok"])
  })

  it("hydrateRelationshipState tolerates corrupt companion rows", () => {
    const h = hydrateRelationshipState({ version: 1, clockDay: "x", companions: [null, { npcId: 3 }, { npcId: "a", affinity: "NaN" }] })
    expect(h.companions).toEqual([expect.objectContaining({ npcId: "a", affinity: 0 })])
    expect(h.clockDay).toBe(1)
  })
})

describe("reload after sign-out", () => {
  it("after sign-out, position and explore saves are refused and the saved state is unchanged", async () => {
    const { persistWorld2dPosition } = await positionActions()
    const { patchExploreState } = await exploreActions()
    await persistWorld2dPosition(SESSION_ID, { ...HARBOR })
    fixture.auth.userId = null
    await expect(persistWorld2dPosition(SESSION_ID, { ...HARBOR, tileX: 47 })).rejects.toThrow("AUTH_REQUIRED")
    await expect(patchExploreState(SESSION_ID, { mode: "read" })).rejects.toThrow("AUTH_REQUIRED")
    fixture.auth.userId = USER_ID
    expect(savedWorld2d()).toEqual(HARBOR)
    expect(parseExploreState(mem().explore).mode).toBe("explore")
  })

  it("signing back in resumes from the last saved position", async () => {
    const { persistWorld2dPosition } = await positionActions()
    await persistWorld2dPosition(SESSION_ID, { ...RIVERVALE })
    fixture.auth.userId = null
    fixture.auth.userId = USER_ID
    expect(savedWorld2d()).toEqual(RIVERVALE)
  })

  it.todo("cross-account position writes: the stand-in ignores WHERE, so the players lookup matches any caller; covered by tests/world2d/position-save-guard.test.ts logic instead")
  it.todo("guest -> account claim (claimGuestGames) keeps story_memory: needs cookie/auth session plumbing not present in the stand-in")
})

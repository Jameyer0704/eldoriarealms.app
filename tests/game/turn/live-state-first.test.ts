import { beforeEach, describe, expect, it, vi } from "vitest"

type Row = Record<string, unknown>
const SESSION_ID = "55555555-5555-4555-8555-555555555555"
const PLAYER_ID = "66666666-6666-4666-8666-666666666666"
const USER_ID = "user-state-first"

const st = vi.hoisted(() => ({
  tables: new Map<unknown, Record<string, unknown>[]>(),
  narration: "The committed scene holds.\n[CHOICES]\nLook around\nWait\nLeave",
  dmCalls: 0,
}))

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => undefined }),
}))
vi.mock("@/lib/auth", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  requireSignedInAccount: vi.fn(async () => ({ id: USER_ID })),
  requireAuth: vi.fn(async () => undefined),
  getUserId: vi.fn(async () => USER_ID),
  isAdultAccount: vi.fn(async () => false),
  isGuest: vi.fn(async () => false),
}))
vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: vi.fn(async () => ({ userId: USER_ID, role: "owner" })),
}))
vi.mock("@/lib/billing/quota", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  checkAiQuota: vi.fn(async () => ({ allowed: true, tier: "free", creditSpend: 0, window: "day" })),
  spendCredits: vi.fn(async () => true),
  recordAiCall: vi.fn(async () => "audit-state"),
  updateAiCallCost: vi.fn(async () => undefined),
}))
vi.mock("@/lib/billing/spend-breaker", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  evaluateSpendBreaker: vi.fn(async () => ({ allowed: true })),
}))
vi.mock("@/lib/security/rate-limit", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  checkRateLimit: vi.fn(async () => ({ allowed: true })),
}))
vi.mock("ai", async (orig) => {
  const actual = await orig<Record<string, unknown>>()
  return {
    ...actual,
    streamText: vi.fn(() => {
      st.dmCalls++
      const text = st.narration
      return {
        textStream: (async function* () {
          yield text
        })(),
        text: Promise.resolve(text),
        finishReason: Promise.resolve("stop"),
        usage: Promise.resolve({ inputTokens: 1, outputTokens: 1 }),
      }
    }),
    generateText: vi.fn(async () => ({ text: "Summary.", usage: {} })),
  }
})
vi.mock("@/lib/db/index", async () => {
  const rows = (t: unknown) => {
    if (!st.tables.has(t)) st.tables.set(t, [])
    return st.tables.get(t)!
  }
  const chain = (t?: unknown) => {
    let table = t
    let patch: Row | undefined
    let inserted: Row[] | undefined
    const c: Record<string, unknown> = {}
    const result = () => {
      if (inserted) return inserted
      if (patch) {
        for (const r of rows(table)) Object.assign(r, patch)
        return rows(table)
      }
      return rows(table).map((r) => ({ ...r }))
    }
    c.from = (x: unknown) => {
      table = x
      return c
    }
    for (const m of ["where", "limit", "offset", "for", "leftJoin", "innerJoin", "groupBy", "orderBy"]) c[m] = () => c
    c.set = (p: Row) => {
      patch = p
      return c
    }
    c.values = (v: Row | Row[]) => {
      const list = (Array.isArray(v) ? v : [v]).map((r) => ({
        id: r.id ?? "id-" + Math.random().toString(36).slice(2),
        created_at: new Date(),
        ...r,
      }))
      rows(table).push(...list)
      inserted = list
      return c
    }
    c.returning = () => Promise.resolve(result())
    c.onConflictDoNothing = () => c
    c.onConflictDoUpdate = () => c
    c.then = (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve(result()).then(ok, bad)
    return c
  }
  const api: Record<string, unknown> = {
    select: () => chain(),
    selectDistinct: () => chain(),
    insert: (t: unknown) => chain(t),
    update: (t: unknown) => chain(t),
    delete: (t: unknown) => chain(t),
    execute: async () => ({ rows: [] }),
    transaction: async (run: (tx: unknown) => Promise<unknown>) => run(api),
  }
  return { db: api }
})

import { streamText } from "ai"
import { gameEvents, gameSessions, inventory, players } from "@/lib/db/schema"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { resolveLocationId } from "@/lib/game/locations"

function seed() {
  st.tables.clear()
  st.dmCalls = 0
  const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }) as unknown as Row
  memory.scene = { ...(memory.scene as Row), where: "Harbor Docks" }
  memory.world = { currentLocationId: "loc_harbor_docks", discoveredLocationIds: ["loc_harbor_docks"] }
  memory.questFlags = { opening_done: true }
  memory.clock = { day: 1, time: "dusk" }
  st.tables.set(gameSessions, [
    {
      id: SESSION_ID,
      owner_user_id: USER_ID,
      status: "playing",
      content_mode: "standard",
      story_memory: memory,
      max_players: 1,
      current_turn_player_id: null,
      story_summary: null,
      summary_events_count: 0,
      updated_at: new Date(),
    },
  ])
  st.tables.set(players, [
    {
      id: PLAYER_ID,
      session_id: SESSION_ID,
      user_id: USER_ID,
      character_name: "Tester",
      character_class: "Rogue",
      character_race: "Human",
      background: "urchin",
      alignment: "Balanced",
      conditions: [],
      hit_points: 10,
      max_hit_points: 10,
      constitution: 10,
      spells: null,
      is_dying: false,
      location: "Harbor Docks",
      level: 1,
      gold: 0,
      experience_points: 0,
      death_save_successes: 0,
      death_save_failures: 0,
      spell_slots: {},
      spell_slots_max: {},
    },
  ])
  st.tables.set(gameEvents, [
    {
      id: "open-1",
      session_id: SESSION_ID,
      event_type: "narration",
      message: JSON.stringify({ narration: "You stand at the Harbor Docks.", choices: ["Look around"] }),
      created_at: new Date(Date.now() - 1000),
    },
  ])
  st.tables.set(inventory, [])
}

const mem = () => st.tables.get(gameSessions)![0].story_memory as Row
const player = () => st.tables.get(players)![0]

describe("live state-first turns", () => {
  beforeEach(() => {
    process.env.XAI_API_KEY = "dummy-not-a-key"
    process.env.OPENROUTER_API_KEY = "dummy-not-a-key"
    seed()
    vi.mocked(streamText).mockClear()
  })

  it("moves the player on typed travel before the narrator describes arrival", async () => {
    st.narration = "You arrive at the Tide Observatory under a clear dusk sky.\n[CHOICES]\nLook around\nWait\nLeave"
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    await sendPlayerAction(SESSION_ID, "I go to the Tide Observatory.", false)
    expect(resolveLocationId(String(player().location))).toBe("loc_tide_observatory")
    expect(resolveLocationId(String((mem().world as Row).currentLocationId))).toBe("loc_tide_observatory")
    const prompt = JSON.stringify(vi.mocked(streamText).mock.calls[0] ?? [])
    expect(prompt).toContain("AUTHORITATIVE TURN FACTS")
    expect(prompt).toContain("Tide Observatory")
  }, 40000)

  it("puts a typed salt-glass pickup into inventory before narration", async () => {
    st.narration = "You do not find anything of note.\n[CHOICES]\nLook around\nWait\nLeave"
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    await sendPlayerAction(SESSION_ID, "I pick up the salt glass bead.", false)
    const bag = st.tables.get(inventory) ?? []
    expect(bag.some((row) => String(row.item_name).toLowerCase().includes("salt glass"))).toBe(true)
    const taken = ((mem().explore as Row | undefined)?.takenLoot as string[] | undefined) ?? []
    expect(taken).toContain("hs-salt-glass-bead")
    const prompt = JSON.stringify(vi.mocked(streamText).mock.calls[0] ?? [])
    expect(prompt).toContain("Salt glass bead")
  }, 40000)

  it("commits map travel and keeps the narration instead of Turn unconfirmed", async () => {
    st.narration = "The observatory stair opens onto the dusk wind.\n[CHOICES]\nLook around\nWait\nLeave"
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    await sendPlayerAction(SESSION_ID, "I set out for Tide Observatory.", false, {
      exploreTurn: {
        locationId: "loc-harbor-docks",
        action: {
          id: "map-1",
          sessionId: SESSION_ID,
          source: "map",
          verb: "travel",
          target: { kind: "location", id: "loc_tide_observatory" },
          clientTurn: 1,
        },
        exploreState: { pos: {}, takenLoot: [] },
      } as never,
    })
    expect(resolveLocationId(String(player().location))).toBe("loc_tide_observatory")
    const narrations = (st.tables.get(gameEvents) ?? []).filter((row) => row.event_type === "narration")
    expect(narrations.length).toBeGreaterThan(1)
    expect(String(narrations.at(-1)?.message)).toMatch(/observatory|dusk/i)
  }, 40000)
})

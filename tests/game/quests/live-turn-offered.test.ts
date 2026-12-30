/**
 * WAEG-18 fix 2: live-turn offered quest state (stubbed DB and narrator).
 * WAEG-18 fix 2: live-turn offered quest state (stubbed DB and narrator).
 * WAEG-18 fix 2: live-turn offered quest state (stubbed DB and narrator).
 * WAEG-18 fix 2: live-turn offered quest state (stubbed DB and narrator).
 * WAEG-18 fix 2: live-turn offered quest state (stubbed DB and narrator).
 * dummy key names only), @/lib/db/index in-memory tables, @/lib/auth, quota/spend breaker/rate
 * limit, next/cache. Spies wrap the REAL evaluateQuestTurn and resolveAuthoredTurn.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"

type Row = Record<string, unknown>
const SESSION_ID = "33333333-3333-4333-8333-333333333333"
const PLAYER_ID = "44444444-4444-4444-8444-444444444444"
const USER_ID = "user-gap2"

const st = vi.hoisted(() => ({
  tables: new Map<unknown, Record<string, unknown>[]>(),
  narration: "",
  dmCalls: 0,
  writes: [] as string[],
}))

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => undefined }) }))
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
  recordAiCall: vi.fn(async () => "audit-gap"),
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

// STUB narrator: canned text, never leaves the process.
vi.mock("ai", async (orig) => {
  const actual = await orig<Record<string, unknown>>()
  return {
    ...actual,
    streamText: vi.fn(() => {
      st.dmCalls++
      const text = st.narration
      return {
        textStream: (async function* () { yield text })(),
        text: Promise.resolve(text),
        finishReason: Promise.resolve("stop"),
        usage: Promise.resolve({ inputTokens: 1, outputTokens: 1 }),
      }
    }),
    generateText: vi.fn(async () => ({ text: "Summary.", usage: {} })),
  }
})

vi.mock("@/lib/game/quests/settle-turn", async (orig) => {
  const actual = await orig<typeof import("@/lib/game/quests/settle-turn")>()
  return { ...actual, settleAuthoredTurnOnSave: (...a: Parameters<typeof actual.settleAuthoredTurnOnSave>) => { evalSpy.settle(); return actual.settleAuthoredTurnOnSave(...a) } }
})
vi.mock("@/lib/ai/story-memory-updater", async (orig) => {
  const actual = await orig<typeof import("@/lib/ai/story-memory-updater")>()
  return { ...actual, updateStoryMemoryFromTurn: (...a: Parameters<typeof actual.updateStoryMemoryFromTurn>) => { evalSpy.mem(); return actual.updateStoryMemoryFromTurn(...a) } }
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
      if (patch) { for (const r of rows(table)) Object.assign(r, patch); return rows(table) }
      return rows(table).map((r) => ({ ...r }))
    }
    c.from = (x: unknown) => { table = x; return c }
    for (const m of ["where", "orderBy", "limit", "offset", "for", "leftJoin", "innerJoin", "groupBy"]) c[m] = () => c
    c.set = (p: Row) => { patch = p; if (p && "story_memory" in p) { const m = p.story_memory as Row; st.writes.push(Object.keys(m).filter((k) => ["questProgress","questFlags","clock","canonVersion"].includes(k)).join("+")) } return c }
    c.values = (v: Row | Row[]) => {
      const list = (Array.isArray(v) ? v : [v]).map((r) => ({ id: r.id ?? "id-" + Math.random().toString(36).slice(2), created_at: new Date(), ...r }))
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

const evalSpy = vi.hoisted(() => ({ evaluate: vi.fn(), resolve: vi.fn(), settle: vi.fn(), mem: vi.fn() }))
vi.mock("@/lib/game/quests/evaluate", async (orig) => {
  const actual = await orig<typeof import("@/lib/game/quests/evaluate")>()
  return { ...actual, evaluateQuestTurn: (...a: Parameters<typeof actual.evaluateQuestTurn>) => { evalSpy.evaluate(); return actual.evaluateQuestTurn(...a) } }
})
vi.mock("@/lib/game/quests/resolve", async (orig) => {
  const actual = await orig<typeof import("@/lib/game/quests/resolve")>()
  return { ...actual, resolveAuthoredTurn: (...a: Parameters<typeof actual.resolveAuthoredTurn>) => { evalSpy.resolve(); return actual.resolveAuthoredTurn(...a) } }
})

import { gameSessions, players, gameEvents } from "@/lib/db/schema"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

function seed(where: "docks" | "rivervale" = "rivervale") {
  st.tables.clear()
  const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }) as unknown as Row
  memory.scene = { ...(memory.scene as Row), where: (where === "docks" ? "Harbor Docks" : "Rivervale Quays") }
  memory.world = { currentLocationId: (where === "docks" ? "loc_harbor_docks" : "loc_rivervale_quays"), discoveredLocationIds: [(where === "docks" ? "loc_harbor_docks" : "loc_rivervale_quays")] }
  st.tables.set(gameSessions, [{
    id: SESSION_ID, owner_user_id: USER_ID, status: "playing", content_mode: "standard",
    story_memory: memory, max_players: 1, current_turn_player_id: null, story_summary: null,
    summary_events_count: 0, updated_at: new Date(),
  }])
  st.tables.set(players, [{
    id: PLAYER_ID, session_id: SESSION_ID, user_id: USER_ID, character_name: "Tester",
    character_class: "Rogue", character_race: "Human", background: "urchin", alignment: "Balanced",
    conditions: [], hit_points: 10, max_hit_points: 10, spells: null, is_dying: false, location: (where === "docks" ? "Harbor Docks" : "Rivervale Quays"), level: 1, gold: 0, experience_points: 0, death_save_successes: 0, death_save_failures: 0, spell_slots: {}, spell_slots_max: {},
  }])
  st.tables.set(gameEvents, [{
    id: "open-1", session_id: SESSION_ID, event_type: "narration",
    message: JSON.stringify({ narration: "You stand at the Harbor Docks beside the tide register.", choices: ["Read the register"] }),
    created_at: new Date(Date.now() - 1000),
  }])
}

const mem = () => st.tables.get(gameSessions)![0].story_memory as Row


const qp = () => ((mem().questProgress ?? []) as Row[])
const jq = () => ((mem().quests ?? []) as Row[])
const NAMES = ["q_names_that_fade", "q_harbor_names_that_fade", "q-harbor-names-that-fade"]
const names = (rows: Row[], key: string) => rows.filter((r) => NAMES.includes(String(r[key])))
async function turn(action: string) {
  st.narration = "The river wind carries a rumor about twelve names missing from the ferry list.\n[CHOICES]\nAsk about the rumor\nLook around\nWait"
  const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
  await sendPlayerAction(SESSION_ID, action)
  await new Promise((r) => setTimeout(r, 1500))
}
/** Simulated reload: the persisted JSON is what a fresh page load reads back. */
const persisted = () => JSON.parse(JSON.stringify(mem())) as Row

describe("live turn offered quest state", () => {
  beforeEach(() => {
    evalSpy.evaluate.mockClear()
    st.dmCalls = 0
    process.env.XAI_API_KEY = "dummy-not-a-key"
    process.env.OPENROUTER_API_KEY = "dummy-not-a-key"
  })

  it("a live turn away from the Docks offers the main quest in quest state and the journal, and reload keeps it offered", async () => {
    seed("rivervale")
    await turn("I look around the quays")
    expect(st.dmCalls).toBeGreaterThan(0)
    expect(evalSpy.evaluate.mock.calls.length).toBeGreaterThan(0)
    const rows = names(qp(), "questId")
    console.log("[offered] qp", JSON.stringify(qp().map((p) => p.questId + ":" + p.status)), "quests", JSON.stringify(jq().map((q) => q.id + ":" + q.status)), "world", JSON.stringify(mem().world))
    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe("available")
    const journal = names(jq(), "id")
    expect(journal).toHaveLength(1)
    expect(journal[0].status).toBe("available")

    const saved = persisted()
    expect(names((saved.questProgress ?? []) as Row[], "questId")[0]?.status).toBe("available")
    expect(names((saved.quests ?? []) as Row[], "id")[0]?.status).toBe("available")
    const { buildQuestJournalView } = await import("@/lib/game/adventure-journal")
    const view = buildQuestJournalView(saved as never)
    const cards = [...view.main, ...view.world].filter((c) => c.questId === "q_names_that_fade")
    expect(cards).toHaveLength(1)
    expect(cards[0].status).toBe("available")

    await turn("I wait by the river")
    expect(names(qp(), "questId")[0].status).toBe("available")
  }, 40000)

  it("acceptance (heart choice recorded) moves the offered quest to active, and reload keeps it active", async () => {
    seed("rivervale")
    await turn("I look around the quays")
    expect(names(qp(), "questId")[0].status).toBe("available")
    mem().provisionalTurn1Hook = { answered: "heart" }
    await turn("I accept the ferry note")
    const rows = names(qp(), "questId")
    console.log("[accept] qp", JSON.stringify(qp().map((p) => p.questId + ":" + p.status)), "quests", JSON.stringify(jq().map((q) => q.id + ":" + q.status)))
    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe("active")
    const journal = names(jq(), "id")
    expect(journal).toHaveLength(1)
    expect(journal[0].status).toBe("active")
    const saved = persisted()
    expect(names((saved.questProgress ?? []) as Row[], "questId")[0]?.status).toBe("active")
    expect(names((saved.quests ?? []) as Row[], "id")[0]?.status).toBe("active")
  }, 40000)

  it("a Docks start keeps the authored opening: the main quest is active, not offered", async () => {
    seed("docks")
    await turn("I read the tide register")
    const rows = names(qp(), "questId")
    console.log("[docks] qp", JSON.stringify(qp().map((p) => p.questId + ":" + p.status)))
    expect(rows).toHaveLength(1)
    expect(rows[0].status).toBe("active")
  }, 40000)
})

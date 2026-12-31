// Synthetic live turns with a stubbed database and narrator.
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
  return { ...actual, settleAuthoredTurnOnSave: (...a: Parameters<typeof actual.settleAuthoredTurnOnSave>) => { control.inputs.push(a[1] as unknown as Record<string, unknown>); return actual.settleAuthoredTurnOnSave(...a) } }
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
    let condition: unknown
    let ordered = false
    let limit: number | undefined
    const matches = (r: Row, q: unknown): boolean => {
      if (!q || typeof q !== "object") return true
      const chunks = (q as { queryChunks?: unknown[] }).queryChunks
      if (!Array.isArray(chunks)) return true
      const text = (x: unknown) => {
        if (x && typeof x === "object" && Array.isArray((x as { value?: unknown }).value))
          return ((x as { value: string[] }).value).join("")
        return ""
      }
      if (chunks.some((x) => x && typeof x === "object" && Array.isArray((x as { queryChunks?: unknown }).queryChunks))) {
        if (chunks.some((x) => text(x).includes(" or "))) {
          return chunks.filter((x) => x && typeof x === "object" && Array.isArray((x as { queryChunks?: unknown }).queryChunks)).some((x) => matches(r, x))
        }
        return chunks.every((x) => matches(r, x))
      }
      for (let i = 0; i + 2 < chunks.length; i++) {
        const col = chunks[i] as { name?: string; dataType?: string } | null
        if (!col || typeof col !== "object" || !col.name || !col.dataType) continue
        const op = text(chunks[i + 1]).trim()
        const right = chunks[i + 2] as { value?: unknown } | unknown[]
        if (op === "=" && right && typeof right === "object" && "value" in right) return r[col.name] === (right as { value: unknown }).value
        if (op === "in" && Array.isArray(right)) return right.map((x) => (x as { value: unknown }).value).includes(r[col.name])
      }
      return true
    }
    const result = () => {
      if (inserted) return inserted
      if (patch) { for (const r of rows(table)) if (!control.dice || matches(r, condition)) Object.assign(r, patch); return rows(table) }
      let out = rows(table).map((r): Row => ({ ...r }))
      if (control.dice) {
        out = out.filter((r) => matches(r, condition))
        if (ordered) out.reverse()
        if (limit !== undefined) out = out.slice(0, limit)
        if (projection) {
          out = out.map((r) => {
            const item: Row = { ...r }
            for (const [key, col] of Object.entries(projection!)) {
              const name = (col as { name?: string })?.name
              if (name && name in r) item[key] = r[name]
            }
            return item
          })
        }
      }
      return out
    }
    let projection: Record<string, unknown> | undefined
    c.project = (v: Record<string, unknown> | undefined) => { projection = v; return c }
    c.from = (x: unknown) => { table = x; return c }
    for (const m of ["where", "orderBy", "limit", "offset", "for", "leftJoin", "innerJoin", "groupBy"]) c[m] = () => c
    c.where = (v: unknown) => { condition = v; return c }
    c.orderBy = () => { ordered = true; return c }
    c.limit = (n: number) => { limit = n; return c }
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
    select: (v?: Record<string, unknown>) => (chain() as unknown as { project: (v?: Record<string, unknown>) => unknown }).project(v),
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
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { readQuestProgress } from "@/lib/game/quests/progress"

vi.mock("@/lib/game/explore/dm-sentence", async (orig) => {
  const actual = await orig<typeof import("@/lib/game/explore/dm-sentence")>()
  return {
    ...actual,
    buildExploreCanonicalSentence: (...a: Parameters<typeof actual.buildExploreCanonicalSentence>) =>
      control.pronounAction ? "confront him" : actual.buildExploreCanonicalSentence(...a),
  }
})

vi.mock("@/lib/game/explore/hotspot-overlays", async (orig) => {
  const actual = await orig<typeof import("@/lib/game/explore/hotspot-overlays")>()
  return {
    ...actual,
    sceneForRenderer: (...a: Parameters<typeof actual.sceneForRenderer>) => {
      const scene = actual.sceneForRenderer(...a)
      if (scene.locationId.replaceAll("_", "-") !== "loc-maren-manor") return scene
      const cael = scene.hotspots.find((h) => h.refId === "cael-maren")
      if (!cael) return scene
      return {
        ...scene,
        hotspots: [...scene.hotspots, { ...cael, id: "hs-npc-miri-lark", refId: "miri-lark", label: "Miri" }],
      }
    },
  }
})

const control = vi.hoisted(() => ({ pronounAction: false, dice: false, inputs: [] as Record<string, unknown>[] }))

function turnMemory(m: StoryMemory, input: Record<string, unknown>): StoryMemory {
  return settleAuthoredTurnOnSave(m, { turn: 1, presentNpcIds: [], storyItemIds: [], ...input } as never).memory
}

function npc(id: string, name: string) {
  return {
    id, name, role: "local", voice: "calm", want: "answers", secret: "", gender: "man",
    romanceable: false, affection: 0, disposition: "curious", lastSeen: "",
  }
}

function atTraceBuyer(): StoryMemory {
  let m = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" })
  m = { ...m, world: { currentLocationId: "loc_harbor_docks", discoveredLocationIds: ["loc_harbor_docks"], deadNpcIds: [] } } as unknown as StoryMemory
  m = completeOpeningScene(m)
  m = turnMemory(m, {
    locationId: "loc_harbor_docks",
    lastChoiceText: "Give the register to Ysra and cast off",
    presentNpcIds: ["ysra_venn", "orren_vale"],
  })
  m = turnMemory(m, { locationId: "loc_harbor_docks", storyItemIds: ["i_salt_glass_bead"] })
  m = turnMemory(m, { locationId: "loc_salt_archive", dice: { skill: "Investigation", dc: 13, success: true } })
  expect(progress(m)?.currentStepIds).toEqual(["trace_buyer"])
  return {
    ...m,
    npcs: [npc("cael_maren", "Lord Cael Maren"), { ...npc("miri_lark", "Miri"), gender: "woman" }],
    scene: { ...m.scene, where: "Maren Manor", present: ["cael_maren", "miri_lark"], timeOfDay: "night" },
    world: { ...(m.world as object), currentLocationId: "loc_maren_manor", discoveredLocationIds: ["loc_harbor_docks", "loc_maren_manor"] },
  } as unknown as StoryMemory
}

const progress = (m: unknown) => readQuestProgress(m).find((p) => ["q_harbor_names_that_fade", "q_names_that_fade"].includes(p.questId))
const mem = () => st.tables.get(gameSessions)![0].story_memory as Row
const doneCount = () => (progress(mem())?.doneStepIds ?? []).filter((id) => id === "trace_buyer").length

function seed() {
  st.tables.clear()
  st.tables.set(gameSessions, [{
    id: SESSION_ID, owner_user_id: USER_ID, status: "playing", content_mode: "standard",
    story_memory: JSON.parse(JSON.stringify(atTraceBuyer())), max_players: 1, current_turn_player_id: null,
    story_summary: null, summary_events_count: 0, updated_at: new Date(),
  }])
  st.tables.set(players, [{
    id: PLAYER_ID, session_id: SESSION_ID, user_id: USER_ID, character_name: "Tester",
    character_class: "Rogue", character_race: "Human", background: "urchin", alignment: "Balanced",
    conditions: [], hit_points: 10, max_hit_points: 10, spells: null, is_dying: false,
    location: "Maren Manor", level: 1, gold: 0, experience_points: 0, death_save_successes: 0,
    death_save_failures: 0, spell_slots: {}, spell_slots_max: {},
  }])
  st.tables.set(gameEvents, [{
    id: "open-1", session_id: SESSION_ID, event_type: "narration", player_id: PLAYER_ID,
    message: JSON.stringify({ narration: "Rain falls on Maren Manor.", choices: ["Wait"] }),
    created_at: new Date(Date.now() - 1000),
  }])
  control.inputs.length = 0
  control.pronounAction = false
  control.dice = false
}

type Selected = "cael" | "other" | "none"

function exploreTurn(selected: Selected) {
  if (selected === "none") return undefined
  return {
    locationId: "loc-maren-manor",
    action: {
      id: "talk-1",
      sessionId: SESSION_ID,
      source: "tap" as const,
      verb: "talk" as const,
      target: { kind: "npc" as const, id: selected === "cael" ? "hs-npc-cael-maren" : "hs-npc-miri-lark" },
      clientTurn: 1,
    },
  }
}

const NARRATION = "Rain taps against the windows of Maren Manor.\n[CHOICES]\nWait\nLook around\nLeave"
const TAG = "\n[QUEST: q-harbor-names-that-fade | trace-buyer]"

async function normal(selected: Selected, tagged = false) {
  st.narration = NARRATION.replace("\n[CHOICES]", (tagged ? TAG : "") + "\n[CHOICES]")
  const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
  const before = control.inputs.length
  await sendPlayerAction(SESSION_ID, "confront him", false, { exploreTurn: exploreTurn(selected) as never })
  await vi.waitFor(() => {
    expect(control.inputs.length).toBeGreaterThan(before)
  }, { timeout: 10000 })
  await new Promise((r) => setTimeout(r, 100))
}

describe("live turns pass the selected NPC to the quest engine", () => {
  beforeEach(() => {
    process.env.XAI_API_KEY = "dummy-not-a-key"
    process.env.OPENROUTER_API_KEY = "dummy-not-a-key"
    seed()
  })

  it("normal turn: confront him with Cael selected completes trace-buyer without a tag", async () => {
    control.pronounAction = true
    await normal("cael")
    expect(control.inputs.at(-1)).toMatchObject({ lastChoiceText: "confront him", interactedNpcId: "cael_maren", questTags: [] })
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(doneCount()).toBe(1)
  }, 40000)

  it("normal turn: confront him with no NPC selected leaves the selection unset and does not complete", async () => {
    await normal("none")
    expect(control.inputs.at(-1)?.interactedNpcId).toBeUndefined()
    expect(progress(mem())?.currentStepIds).toEqual(["trace_buyer"])
  }, 40000)

  it("normal turn: explicitly naming Lord Cael Maren with no explore click still completes trace-buyer", async () => {
    st.narration = NARRATION
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    const before = control.inputs.length
    await sendPlayerAction(SESSION_ID, "I confront Lord Cael Maren about the forged wax seal.", false)
    await vi.waitFor(() => {
      expect(control.inputs.length).toBeGreaterThan(before)
    }, { timeout: 10000 })
    await new Promise((r) => setTimeout(r, 100))
    expect(control.inputs.at(-1)).toMatchObject({ interactedNpcId: "cael_maren", questTags: [] })
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(doneCount()).toBe(1)
  }, 40000)

  it("normal turn: confront him with a different NPC selected does not complete trace-buyer", async () => {
    control.pronounAction = true
    await normal("other")
    expect(control.inputs.at(-1)).toMatchObject({ interactedNpcId: "miri_lark" })
    expect(progress(mem())?.currentStepIds).toEqual(["trace_buyer"])
  }, 40000)

  it("normal turn: narrator tag plus Cael selection completes trace-buyer once", async () => {
    control.pronounAction = true
    await normal("cael", true)
    expect(control.inputs.at(-1)).toMatchObject({
      interactedNpcId: "cael_maren",
      questTags: [{ questId: "q-harbor-names-that-fade", stepId: "trace-buyer" }],
    })
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(doneCount()).toBe(1)
    const before = JSON.stringify(mem().grantedQuestRewardKeys ?? [])
    await normal("cael", true)
    expect(doneCount()).toBe(1)
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(JSON.stringify(mem().grantedQuestRewardKeys ?? [])).toEqual(before)
  }, 40000)

  async function dice(selected: Selected, tagged = false) {
    const previous =
      selected === "cael" ? "I talk to Lord Cael Maren." :
      selected === "other" ? "I talk to Miri." : "confront him"
    control.dice = true
    st.tables.set(gameEvents, [
      {
        id: "action-1", session_id: SESSION_ID, event_type: "player_action", player_id: PLAYER_ID,
        message: "**Tester:** " + previous, created_at: new Date(Date.now() - 2000),
      },
      {
        id: "roll-request-1", session_id: SESSION_ID, event_type: "narration", player_id: PLAYER_ID,
        message: "He waits for your answer by the rain-streaked window.\n🎲 ROLL: d20 for Persuasion Check (DC 12)",
        created_at: new Date(Date.now() - 1000),
      },
    ])
    st.narration = NARRATION.replace("\n[CHOICES]", (tagged ? TAG : "") + "\n[CHOICES]")
    const { resolvePendingRoll } = await import("@/app/actions/game-engine-actions")
    const before = control.inputs.length
    await resolvePendingRoll(SESSION_ID)
    await vi.waitFor(() => {
      expect(control.inputs.length).toBeGreaterThan(before)
    }, { timeout: 10000 })
  }

  it("dice turn: a previous talk to Cael completes trace-buyer without a tag", async () => {
    await dice("cael")
    expect(String(control.inputs.at(-1)?.lastChoiceText)).toContain("[DICE ROLL RESULT]")
    expect(control.inputs.at(-1)).toMatchObject({ interactedNpcId: "cael_maren", questTags: [] })
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(doneCount()).toBe(1)
  }, 40000)

  it("dice turn: no selected NPC leaves the selection unset and does not complete", async () => {
    await dice("none")
    expect(String(control.inputs.at(-1)?.lastChoiceText)).toContain("[DICE ROLL RESULT]")
    expect(control.inputs.at(-1)?.interactedNpcId).toBeUndefined()
    expect(progress(mem())?.currentStepIds).toEqual(["trace_buyer"])
  }, 40000)

  it("dice turn: a previous talk to a different NPC does not complete trace-buyer", async () => {
    await dice("other")
    expect(control.inputs.at(-1)).toMatchObject({ interactedNpcId: "miri_lark" })
    expect(progress(mem())?.currentStepIds).toEqual(["trace_buyer"])
  }, 40000)

  it("dice turn: narrator tag plus Cael selection completes trace-buyer once", async () => {
    await dice("cael", true)
    expect(control.inputs.at(-1)).toMatchObject({
      interactedNpcId: "cael_maren",
      questTags: [{ questId: "q-harbor-names-that-fade", stepId: "trace-buyer" }],
    })
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
    expect(doneCount()).toBe(1)
    await dice("cael", true)
    expect(doneCount()).toBe(1)
    expect(progress(mem())?.currentStepIds).toEqual(["vane_ambush"])
  }, 40000)

  it("live turn: a previously shown PG-13 greeting reaches the narrator once with the selected NPC", async () => {
    const { streamText } = await import("ai")
    const { loadAuthoredDialogue } = await import("@/lib/content/authored")
    const greeting = loadAuthoredDialogue().find(
      (row) => row.npc_id === "cael-maren" && row.context === "greeting" && row.rating === "pg13",
    )!
    expect(greeting).toBeTruthy()
    vi.mocked(streamText).mockClear()
    st.narration = NARRATION
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    control.pronounAction = true
    await sendPlayerAction(SESSION_ID, "confront him", false, {
      exploreTurn: { ...exploreTurn("cael"), authoredGreetingId: greeting.id } as never,
    })
    await vi.waitFor(() => expect(vi.mocked(streamText)).toHaveBeenCalledTimes(1), { timeout: 10000 })
    const prompt = JSON.stringify(vi.mocked(streamText).mock.calls[0])
    expect(prompt).toContain("NPC just said:")
    const firstLine = greeting.lines[0].text!
    expect(prompt).toContain(JSON.stringify(JSON.stringify(firstLine).slice(1, -1)).slice(1, -1))
    await vi.waitFor(() =>
      expect(control.inputs.at(-1)).toMatchObject({ interactedNpcId: "cael_maren" }),
    )

    vi.mocked(streamText).mockClear()
    await sendPlayerAction(SESSION_ID, "I talk to Miri.", false, {
      exploreTurn: {
        ...exploreTurn("other"),
        action: { ...exploreTurn("other")!.action, id: "talk-2" },
        authoredGreetingId: greeting.id,
      } as never,
    })
    await vi.waitFor(() => expect(vi.mocked(streamText)).toHaveBeenCalledTimes(1), { timeout: 10000 })
    expect(JSON.stringify(vi.mocked(streamText).mock.calls[0])).not.toContain("NPC just said:")
  }, 40000)
})

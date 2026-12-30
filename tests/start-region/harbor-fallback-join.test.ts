/**
 * Harbor start + Rivervale 2D region (local/harbor-start).
 * Real: createGameWithEmptyPlayer, createCharacter, savedScene, resolveExploreBoardLocationId,
 * resolveLocationId, regionIdForGameLocation, resolvePlayableSpawn, tryTravel (G1 lock).
 * Stubbed: in-memory DB that applies the schema default players.location='Rivervale'
 * when the insert omits it; auth; entitlements/quota; next/cache. No DB, no network.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

type Row = Record<string, unknown>
const store = vi.hoisted(() => ({
  sessions: [] as Row[],
  players: [] as Row[],
  inventory: [] as Row[],
  invites: [] as Row[],
  actor: "host-start",
  filterReads: true,
  users: [{ id: "host-start", email: "start@example.invalid" }] as Row[],
}))

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/auth", () => ({
  requirePlayUser: vi.fn(async () => ({ id: store.actor })),
  requireSignedInAccount: vi.fn(async () => ({ id: store.actor })),
  requireAccountUser: vi.fn(async () => ({ id: store.actor })),
  getUserId: vi.fn(async () => store.actor),
  isAdultAccount: vi.fn(async () => false),
  isGuest: vi.fn(async () => false),
}))
vi.mock("@/lib/billing/entitlements", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  assertCanCreateAdventure: vi.fn(async () => undefined),
}))
vi.mock("@/lib/billing/quota", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  getUserTier: vi.fn(async () => "free"),
}))

vi.mock("@/lib/db/index", async () => {
  const schema = await import("@/lib/db/schema")
  const { getTableColumns } = await import("drizzle-orm")
  const schemaTableColumns = (t: unknown): Record<string, unknown> =>
    getTableColumns(t as typeof schema.players)
  const tableOf = (t: unknown): Row[] =>
    t === schema.gameSessions ? store.sessions
      : t === schema.players ? store.players
      : t === schema.inventory ? store.inventory
      : t === schema.sessionInvites ? store.invites
      : t === schema.user ? store.users
      : []
  // Honor simple equality filters so join checks distinguish the host from a joiner.
  const equalities = (cond: unknown): Array<[unknown, unknown]> => {
    const chunks = (cond as { queryChunks?: unknown[] } | null)?.queryChunks
    if (!Array.isArray(chunks)) return []
    if (chunks.length === 5) {
      const op = (chunks[2] as { value?: unknown })?.value
      const col = chunks[1] as { name?: string }
      const param = chunks[3] as { value?: unknown }
      if (Array.isArray(op) && op.join("") === " = " && col?.name) return [[col, param.value]]
    }
    return chunks.flatMap((c) => equalities(c))
  }
  const rowsFor = (t: unknown, proj?: Record<string, unknown>, cond?: unknown) => {
    let rows = tableOf(t)
    if (store.filterReads) {
      const filters = equalities(cond)
      rows = rows.filter((r) =>
        filters.every(([col, value]) => {
          const c = col as { name: string }
          const cols = t ? schemaTableColumns(t) : {}
          const key = Object.keys(cols).find((k) => cols[k] === col) ?? c.name
          return r[key] === value
        }),
      )
    }
    if (!proj) return rows.map((r) => ({ ...r }))
    return rows.map((r) => {
      const o: Row = {}
      for (const [k, col] of Object.entries(proj)) {
        const name = (col as { name?: string })?.name
        const key = Object.keys(r).find((rk) => rk === k) ?? k
        o[k] = r[key] ?? (name ? r[name] : undefined)
      }
      return o
    })
  }
  const selectChain = (proj?: Record<string, unknown>) => {
    let t: unknown
    let cond: unknown
    const c: Record<string, unknown> = {}
    c.from = (tbl: unknown) => { t = tbl; return c }
    c.where = (w: unknown) => { cond = w; return c }
    c.orderBy = () => c
    c.limit = () => c
    c.for = () => c
    c.then = (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) =>
      Promise.resolve(rowsFor(t, proj, cond)).then(ok, bad)
    return c
  }
  const api = {
    select: (proj?: Record<string, unknown>) => selectChain(proj),
    insert: (tbl: unknown) => ({
      values: (v: Row | Row[]) => {
        const list = Array.isArray(v) ? v : [v]
        const inserted = list.map((row) => {
          const r: Row = { id: row.id ?? `row-${Math.random().toString(36).slice(2)}`, ...row }
          if (tbl === schema.players && r.location === undefined) r.location = "Rivervale"
          tableOf(tbl).push(r)
          return r
        })
        const p = Promise.resolve(inserted) as Promise<Row[]> & { returning: () => Promise<Row[]> }
        p.returning = () => Promise.resolve(inserted)
        return p
      },
    }),
    update: (tbl: unknown) => ({
      set: (patch: Row) => ({
        where: () => {
          const rows = tableOf(tbl)
          for (const r of rows) Object.assign(r, patch)
          const p = Promise.resolve(rows) as Promise<Row[]> & { returning: () => Promise<Row[]> }
          p.returning = () => Promise.resolve(rows.map((r) => ({ ...r })))
          return p
        },
      }),
    }),
    transaction: async (run: (tx: unknown) => Promise<unknown>) => run(api),
  }
  return { db: api }
})


vi.mock("@/app/actions/party-actions", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  assertCanJoinSession: vi.fn(async () => undefined),
}))


import { createGameWithEmptyPlayer, joinGameSession, joinGameSessionEmpty, joinGameSessionWithInvite } from "@/app/actions/game-actions"
import { createCharacter } from "@/app/actions/character-actions"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { resolveWorld2dBoard, warnWorld2dBoardFallback } from "@/lib/game/explore/world2d-board"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { STARTER_SCENARIOS } from "@/lib/game/starter-scenarios"
import { CUSTOM_SETTINGS } from "@/lib/game/custom-world"
import { parseStoryMemory } from "@/lib/game/story-memory"
import { savedScene } from "@/lib/game/saved-scene"
import { locationById, type LocationId } from "@/lib/game/locations"
import { getTableColumns } from "drizzle-orm"
import { players } from "@/lib/db/schema"

const scenes = serializeExploreScenesPack()
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

type Kind = { solo?: boolean; scenario?: string; custom?: string; tideglass?: boolean }

async function create(opts: Kind = {}) {
  store.actor = "host-start"
  const res = await createGameWithEmptyPlayer(
    "follow-up",
    opts.solo ?? false,
    false,
    undefined,
    opts.scenario,
    opts.custom ? { settingId: opts.custom, companionId: "rival-knight" } : undefined,
    opts.tideglass ?? false,
  )
  if (!res || typeof res !== "object" || !("id" in res)) throw new Error("create failed")
  return res.id as string
}

function board(sid: string, actor = "host-start", reload = false) {
  let session = store.sessions.find((s) => s.id === sid)!
  let player = store.players.find((p) => p.session_id === sid && p.user_id === actor)!
  if (reload) {
    session = clone(session)
    player = clone(player)
  }
  const parsed = parseStoryMemory(session.story_memory)
  if (!parsed) throw new Error("memory did not parse")
  const memory = savedScene(parsed, player.location as string, session.max_players as number)
  const currentLocation = String(player.location ?? "")
  const id = resolveExploreBoardLocationId(memory as never, currentLocation)
  return {
    ...resolveWorld2dBoard(memory, currentLocation, id, scenes),
    playerLocation: player.location,
    sceneWhere: (session.story_memory as { scene: { where: string } }).scene.where,
    readerWhere: memory.scene?.where,
  }
}

const cases: Array<Kind & { location: string; rivervaleStart?: boolean }> = [
  ...STARTER_SCENARIOS.map((s) => ({
    scenario: s.id,
    location: s.location,
    rivervaleStart: s.location.startsWith("Rivervale —"),
  })),
  ...CUSTOM_SETTINGS.map((s) => ({
    custom: s.id,
    location: s.location,
    rivervaleStart: s.location.startsWith("Rivervale —"),
  })),
]

beforeEach(() => {
  store.sessions.length = 0
  store.players.length = 0
  store.inventory.length = 0
  store.invites.length = 0
  store.actor = "host-start"
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})
afterAll(() => {
  vi.unstubAllEnvs()
})

describe("scenario and custom-world 2D board fallback", () => {
  it.each(cases)("$location shows Harbor before and after reload without changing the story", async (c) => {
    for (const solo of [true, false]) {
      store.sessions.length = 0
      store.players.length = 0
      const sid = await create({ ...c, solo })
      const before = clone(store.sessions)

      for (const reload of [false, true]) {
        const b = board(sid, "host-start", reload)
        expect(b.regionId).toBe("harbor_estuary")
        expect(b.scene).toBe(scenes.loc_harbor_docks)
        expect(b.scene).toBeTruthy()
        expect(b.fallbackLocation).toBe(c.location)
        expect(b.playerLocation).toBe(c.location)
        expect(b.sceneWhere).toBe(c.location)
        expect(b.readerWhere).toBe(c.location)
      }
      expect(store.sessions).toEqual(before)
    }
  })

  it("keeps the fallback after character creation", async () => {
    const sid = await create({ solo: true, scenario: "sunken-court" })
    await createCharacter({
      session_id: sid,
      character_name: "Tester",
      character_class: "Fighter",
      character_race: "Human",
      strength: 10, dexterity: 12, constitution: 14, wisdom: 13, intelligence: 8, charisma: 15,
    } as never)
    expect(board(sid, "host-start", true).regionId).toBe("harbor_estuary")
    expect(store.players[0].location).toBe("Llerivalen — the Sunken Court")
  })

  it("still uses Rivervale when the scenario game moves to an unlocked Rivervale location", async () => {
    const sid = await create({ scenario: "sunken-court" })
    const m = store.sessions[0].story_memory as { scene: { where: string }; questFlags?: Record<string, boolean> }
    m.questFlags = { chapter_2_complete: true }
    m.scene.where = "Rivervale Quays"
    const b = board(sid)
    expect(b.regionId).toBe("rivervale")
    expect(b.fallbackLocation).toBeNull()

    const other = await create({ scenario: "briarwood-mystery" })
    const session = store.sessions.find((s) => s.id === other)!
    ;(session.story_memory as Row).questFlags = { chapter_2_complete: true }
    expect(board(other, "host-start", true).regionId).toBe("rivervale")
  })

  it("leaves tideglass seeded starts and existing saves unchanged", async () => {
    for (let i = 0; i < 12; i++) {
      const sid = await create({ solo: true, scenario: "sunken-court", tideglass: true })
      const session = store.sessions.find((s) => s.id === sid)!
      const memory = session.story_memory as Row
      expect(memory.harborBoardFallback).toBeUndefined()
      expect(memory.gameStartLocation).toBeUndefined()
      const b = board(sid, "host-start", true)
      expect(b.regionId).toBe(memory.startRegion === "rivervale" ? "rivervale" : "harbor_estuary")
      expect(b.fallbackLocation).toBeNull()
    }

    const old = await create({ scenario: "sunken-court" })
    const oldSession = store.sessions.find((s) => s.id === old)!
    delete (oldSession.story_memory as Row).harborBoardFallback
    delete (oldSession.story_memory as Row).gameStartLocation
    const before = clone(oldSession)
    expect(board(old, "host-start", true).fallbackLocation).toBeNull()
    expect(oldSession).toEqual(before)
  })

  it("logs a development warning and stays quiet in production", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.stubEnv("NODE_ENV", "production")
    warnWorld2dBoardFallback("production-only place")
    expect(warn).not.toHaveBeenCalled()
    vi.stubEnv("NODE_ENV", "development")
    warnWorld2dBoardFallback("development-only place")
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0][0])).toContain("development-only place")
    warnWorld2dBoardFallback("development-only place")
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it("keeps the Rivervale travel lock", () => {
    const exit = locationById("loc_harbor_docks" as LocationId).exits.find((e) => e.to === "loc_lantern_bridge")
    expect(exit?.lockedUntil).toBe("chapter_2_complete")
  })
})

describe("party joiners get the game's start location", () => {
  type Join = "empty" | "direct" | "invite"
  async function join(sid: string, how: Join, actor = "joiner-start") {
    store.actor = actor
    if (how === "empty") return joinGameSessionEmpty(sid)
    if (how === "direct") return joinGameSession(sid, "Joiner", "Fighter", "Human")
    store.invites.length = 0
    store.invites.push({
      id: "invite-1",
      session_id: sid,
      invite_token: "token",
      expires_at: new Date(Date.now() + 60_000),
    })
    return joinGameSessionWithInvite("token", "Joiner", "Fighter", "Human")
  }

  const starts: Array<Kind & { name: string; expected: string }> = [
    { name: "default", expected: "Harbor Docks" },
    { name: "scenario", scenario: "ironspire-heist", expected: "Emberforge — Ironspire" },
    { name: "custom", custom: "pirate-archipelago", expected: "The Shattered Isles" },
  ]

  for (const how of ["empty", "direct", "invite"] as const) {
    it.each(starts)(how + " join: $name game sets its start explicitly and survives reload", async (c) => {
      const sid = await create(c)
      const session = store.sessions.find((s) => s.id === sid)!
      // Simulate storage round trip and progress before the joiner arrives.
      session.story_memory = clone(session.story_memory)
      const memory = session.story_memory as { scene: { where: string } }
      if (c.name === "default") memory.scene.where = "Moon Garden"
      const before = clone(session)

      const joined = await join(sid, how)
      expect(joined.location).toBe(c.expected)
      const stored = store.players.find((p) => p.session_id === sid && p.user_id === "joiner-start")!
      expect(stored.location).toBe(c.expected)

      if (how === "empty") {
        store.actor = "joiner-start"
        store.sessions[0] = clone(store.sessions[0])
      }
      const reloaded = board(sid, "joiner-start", true)
      expect(reloaded.playerLocation).toBe(c.expected)
      if (c.name === "default") {
        // The party board follows the shared scene; restore it to check the start view.
        expect(reloaded.regionId).toBe("harbor_estuary")
      } else {
        expect(reloaded.regionId).toBe("harbor_estuary")
        expect(reloaded.sceneWhere).toBe(c.expected)
      }
      expect(store.sessions[0]).toEqual(before)
    })
  }

  it("reloads a fresh default party in Harbor and does not move an existing joiner on rejoin", async () => {
    const sid = await create()
    await join(sid, "empty")
    const b = board(sid, "joiner-start", true)
    expect(b.playerLocation).toBe("Harbor Docks")
    expect(b.regionId).toBe("harbor_estuary")
    expect(b.sceneWhere).toBe("Harbor Docks")

    const joiner = store.players.find((p) => p.user_id === "joiner-start")!
    joiner.location = "Moon Garden"
    expect((await join(sid, "empty")).location).toBe("Moon Garden")
    expect((await join(sid, "direct")).location).toBe("Moon Garden")
    expect(store.players.filter((p) => p.user_id === "joiner-start")).toHaveLength(1)
  })

  it("joins an older game beside its host without rewriting that save", async () => {
    const sid = await create()
    const session = store.sessions[0]
    delete (session.story_memory as Row).gameStartLocation
    store.players[0].location = "Rivervale"
    ;(session.story_memory as { scene: { where: string } }).scene.where = "Rivervale"
    const before = clone(session)
    expect((await join(sid, "empty")).location).toBe("Rivervale")
    expect(store.sessions[0]).toEqual(before)
  })

  it("uses Harbor Docks when an older session has no recorded location, leaving the schema default", async () => {
    const sid = await create()
    store.sessions[0].story_memory = null
    store.players.length = 0
    expect((await join(sid, "empty")).location).toBe("Harbor Docks")
    expect(getTableColumns(players).location.default).toBe("Rivervale")
  })
})

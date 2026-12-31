/**
 * Harbor start + Rivervale 2D region (local/harbor-start).
 * Real: createGameWithEmptyPlayer, createCharacter, savedScene, resolveExploreBoardLocationId,
 * resolveLocationId, regionIdForGameLocation, resolvePlayableSpawn, tryTravel (G1 lock).
 * Stubbed: in-memory DB that applies the schema default players.location='Rivervale'
 * when the insert omits it; auth; entitlements/quota; next/cache. No DB, no network.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"

type Row = Record<string, unknown>
const store = vi.hoisted(() => ({
  sessions: [] as Row[],
  players: [] as Row[],
  inventory: [] as Row[],
  users: [{ id: "user-start", email: "start@example.invalid" }] as Row[],
}))

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/auth", () => ({
  requirePlayUser: vi.fn(async () => ({ id: "user-start" })),
  requireSignedInAccount: vi.fn(async () => ({ id: "user-start" })),
  requireAccountUser: vi.fn(async () => ({ id: "user-start" })),
  getUserId: vi.fn(async () => "user-start"),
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
  const tableOf = (t: unknown): Row[] =>
    t === schema.gameSessions ? store.sessions
      : t === schema.players ? store.players
      : t === schema.inventory ? store.inventory
      : t === schema.user ? store.users
      : []
  const rowsFor = (t: unknown, proj?: Record<string, unknown>) => {
    const rows = tableOf(t)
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
    const c: Record<string, unknown> = {}
    c.from = (tbl: unknown) => { t = tbl; return c }
    c.where = () => c
    c.orderBy = () => c
    c.limit = () => c
    c.for = () => c
    c.then = (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) =>
      Promise.resolve(rowsFor(t, proj)).then(ok, bad)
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

import { createGameWithEmptyPlayer } from "@/app/actions/game-actions"
import { createCharacter } from "@/app/actions/character-actions"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { resolveLocationId, locationById } from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"
import { regionMapUrl as mapUrl } from "@/lib/world2d/tile-manifest"
import { resolvePlayableSpawn } from "@/lib/world2d/spawn"
import { savedScene } from "@/lib/game/saved-scene"
import { tryTravel } from "@/lib/game/hook/first-turn-hook"
import { getTableColumns } from "drizzle-orm"
import { players } from "@/lib/db/schema"


const hero = (session_id: string, cls: string, race: string) => ({
  session_id,
  character_name: "Tester",
  character_class: cls,
  character_race: race,
  strength: 10, dexterity: 12, constitution: 14, wisdom: 13, intelligence: 8, charisma: 15,
}) as never

const CLASSES = ["Fighter", "Rogue", "Bard", "Wizard", "Sorcerer", "Warlock", "Cleric", "Ranger", "Druid", "Paladin", "Monk", "Barbarian"]
const RACES = ["Human", "Elf", "Dwarf", "Halfling", "Dragonborn", "Tiefling", "Half-Elf"]

async function create(opts: { solo?: boolean; scenario?: string; tideglass?: boolean; guest?: boolean; mature?: boolean } = {}) {
  const res = await createGameWithEmptyPlayer(
    "start", opts.solo ?? true, opts.mature ?? false, undefined, opts.scenario, undefined, opts.tideglass ?? false,
    opts.guest ? "guest-start" : undefined,
  )
  if (!res || typeof res !== "object" || !("id" in res)) throw new Error("create failed")
  return res.id as string
}

/** Mirrors components/game-board.tsx: readerMemory = savedScene(...), then board id, then region. */
function boardRegion(sessionId: string, reload = false) {
  let session = store.sessions.find((s) => s.id === sessionId)!
  let player = store.players.find((p) => p.session_id === sessionId)!
  if (reload) {
    // Simulate a reload: rows come back as fresh JSON copies from storage.
    session = JSON.parse(JSON.stringify(session))
    player = JSON.parse(JSON.stringify(player))
  }
  const seats = (session.max_players as number) ?? 1
  const mem = savedScene(session.story_memory as never, player.location as string, session.max_players === 1 ? 1 : seats)
  const boardId = resolveExploreBoardLocationId(mem as never, String(player.location ?? ""))
  const region = boardId ? regionIdForGameLocation(boardId) : undefined
  return { playerLocation: player.location, boardId, region, seats }
}

describe("new games start in Harbor", () => {
  beforeEach(() => {
    store.sessions.length = 0
    store.players.length = 0
    store.inventory.length = 0
  })

  it("leaves the schema default untouched (no migration)", () => {
    expect(getTableColumns(players).location.default).toBe("Rivervale")
  })

  it("every class/ancestry path, solo and guest, starts in the Harbor 2D region", async () => {
    let n = 0
    for (const cls of CLASSES) for (const race of RACES) {
      const sid = await create({ guest: n % 2 === 0 })
      const inserted = store.players.find((p) => p.session_id === sid)!
      expect(inserted.location).toBe("Harbor Docks")
      await createCharacter(hero(sid, cls, race))
      const r = boardRegion(sid)
      expect(r.playerLocation, `${cls}/${race}`).toBe("Harbor Docks")
      expect(r.region, `${cls}/${race}`).toBe("harbor_estuary")
      n++
    }
    expect(n).toBe(84)
  })

  it("multiplayer default games start in Harbor from the scene alone", async () => {
    const sid = await create({ solo: false })
    const r = boardRegion(sid)
    expect(r.seats).toBe(4)
    expect(r.region).toBe("harbor_estuary")
  })

  it("the tideglass + sunken-court path still reaches a playable 2D region", async () => {
    const seen = new Set<string | undefined>()
    for (let i = 0; i < 30; i++) {
      const sid = await create({ scenario: "sunken-court", tideglass: true, guest: i % 3 === 0 })
      await createCharacter(hero(sid, CLASSES[i % CLASSES.length], RACES[i % RACES.length]))
      const r = boardRegion(sid)
      seen.add(r.region)
      expect(["harbor_estuary", "rivervale"]).toContain(r.region)
    }
    expect(seen.has("harbor_estuary")).toBe(true)
  })

  it("reload after start keeps the Harbor region", async () => {
    const sid = await create()
    await createCharacter(hero(sid, "Rogue", "Elf"))
    expect(boardRegion(sid).region).toBe("harbor_estuary")
    expect(boardRegion(sid, true).region).toBe("harbor_estuary")
    const party = await create({ solo: false })
    expect(boardRegion(party, true).region).toBe("harbor_estuary")
  })

  it("keeps the seeded random tile spawn inside the start region", async () => {
    const sid = await create()
    await createCharacter(hero(sid, "Wizard", "Human"))
    const tiles = new Set<string>()
    for (let seed = 1; seed <= 40; seed++) {
      const s = resolvePlayableSpawn({ sessionId: sid, regionId: "harbor_estuary", persisted: null, seed })
      expect(s.regionId).toBe("harbor_estuary")
      tiles.add(`${s.tileX},${s.tileY}`)
    }
    expect(tiles.size).toBeGreaterThan(1)
  })
})

describe("Rivervale resolves to a playable 2D region", () => {
  const forms = [
    "Rivervale", "rivervale", "The Rivervale", "loc-rivervale", "loc_rivervale",
    "Rivervale — the Briarwood", "Rivervale — the village green",
    "Rivervale Quays", "Rivervale Priory", "Lantern Bridge",
  ]
  it.each(forms)("%s -> rivervale region with a shipped map", (form) => {
    const id = resolveLocationId(form)
    expect(id, form).toBeDefined()
    const region = regionIdForGameLocation(id!)
    expect(region).toBe("rivervale")
    expect(mapUrl(region)).toBeTruthy()
  })

  it("does not swallow other regions' prose", () => {
    expect(resolveLocationId("Llerivalen — the Sunken Court")).toBeUndefined()
    expect(resolveLocationId("Rivervale Quays")).toBe("loc_rivervale_quays")
    expect(resolveLocationId("Rivervale Priory")).toBe("loc_rivervale_priory")
  })

  it("a saved Rivervale location resolves on the board and survives reload", () => {
    const memory = { scene: { where: "Rivervale" } }
    const id = resolveExploreBoardLocationId(memory, "Rivervale")
    expect(id && regionIdForGameLocation(id)).toBe("rivervale")
    const reloaded = JSON.parse(JSON.stringify(memory))
    const id2 = resolveExploreBoardLocationId(reloaded, "Rivervale")
    expect(id2 && regionIdForGameLocation(id2)).toBe("rivervale")
  })
})

describe("G1 Rivervale lock stays intact", () => {
  it("both authored exits keep lockedUntil chapter_2_complete", () => {
    const docks = locationById("loc_harbor_docks" as never).exits.find((e) => e.to === "loc_lantern_bridge")
    const bridge = locationById("loc_lantern_bridge" as never).exits.find((e) => e.to === "loc_harbor_docks")
    expect(docks?.lockedUntil).toBe("chapter_2_complete")
    expect(bridge?.lockedUntil).toBe("chapter_2_complete")
  })

  it("blocks early travel into and out of Rivervale, opens after chapter_2_complete", () => {
    expect(tryTravel({}, "loc_harbor_docks", "loc_lantern_bridge").ok).toBe(false)
    expect(tryTravel({}, "loc_lantern_bridge", "loc_harbor_docks").ok).toBe(false)
    const done = { questFlags: { chapter_2_complete: true } }
    expect(tryTravel(done, "loc_harbor_docks", "loc_lantern_bridge").ok).toBe(true)
    expect(tryTravel(done, "loc_lantern_bridge", "loc_harbor_docks").ok).toBe(true)
  })
})

  it("guest quick start stays at Harbor Docks for a high-elf sorcerer", async () => {
    const previous = store.users[0]!.email
    store.users[0]!.email = "guest@anonymous.eldoria"
    try {
      const sid = await create({ scenario: "sunken-court", tideglass: true, guest: true })
      await createCharacter({
        ...(hero(sid, "Sorcerer", "Half-Elf") as Record<string, unknown>),
        character_meta: { appearance: {
          lineage: "high-elf",
          presentation: "feminine",
          build: "statuesque",
          height: "average",
          eyeShape: "almond",
          hairLength: "long",
          hairStyle: "braided-crown",
          features: ["pointed-ears"],
          attire: "starlight-robes",
          vibe: "guarded",
        } },
      } as never)
      const player = store.players.find((row) => row.session_id === sid)!
      expect(placeLabel(String(player.location))).toBe("Harbor Docks")
      const r = boardRegion(sid)
      expect(r.region).toBe("harbor_estuary")
    } finally {
      store.users[0]!.email = previous
    }
  })

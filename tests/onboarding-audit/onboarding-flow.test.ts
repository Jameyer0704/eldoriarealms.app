/**
 * TEST-ONLY onboarding / guest-flow audit (Dec 30, 2026).
 * Asserts CURRENT behaviour. Confirmed bugs use it.fails; unreachable paths use it.todo.
 * Unit level: in-memory DB stand-in, mocked cookies/headers. No real DB, no browser.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createAuditDb, type Tables } from "./audit-db"

const SECRET = "audit-test-secret-not-real"

const fx = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  cookies: {} as Record<string, string>,
  session: null as null | { user: { id: string; name?: string } },
  headers: new Headers({ "x-forwarded-for": "203.0.113.9" }),
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (fx.cookies[name] !== undefined ? { name, value: fx.cookies[name] } : undefined),
    set: (name: string, value: string) => {
      fx.cookies[name] = value
    },
    delete: (name: string) => {
      delete fx.cookies[name]
    },
  }),
  headers: async () => fx.headers,
}))
vi.mock("@/lib/auth-server", () => ({
  auth: { api: { getSession: async () => fx.session } },
}))
vi.mock("@/lib/db/index", () => {
  const db = createAuditDb(fx.tables as Tables)
  return { db }
})

process.env.BETTER_AUTH_SECRET = SECRET

const ACCOUNT = "account-user-1"
const ACCOUNT2 = "account-user-2"

function reset() {
  for (const k of Object.keys(fx.tables)) delete fx.tables[k]
  for (const k of Object.keys(fx.cookies)) delete fx.cookies[k]
  fx.session = null
  fx.tables.user = [
    { id: ACCOUNT, email: "acct1@example.test", name: "A1", termsVersion: null },
    { id: ACCOUNT2, email: "acct2@example.test", name: "A2", termsVersion: null },
  ]
}

const rows = (t: string) => fx.tables[t] ?? []

beforeEach(reset)

describe("character creator validation", () => {
  const valid = {
    character_class: "Wizard",
    character_race: "Elf",
    spells: ["Mage Hand"],
    strength: 8,
    dexterity: 14,
    constitution: 12,
    intelligence: 15,
    wisdom: 13,
    charisma: 10,
  }

  it("accepts a valid class/race/score payload", async () => {
    const { parseCreateCharacterActionInput } = await import("@/lib/game/schemas")
    expect(parseCreateCharacterActionInput(valid).characterClass).toBe("Wizard")
  })

  it("rejects an invalid class or race", async () => {
    const { parseCreateCharacterActionInput } = await import("@/lib/game/schemas")
    expect(() => parseCreateCharacterActionInput({ ...valid, character_class: "Necromancer" })).toThrow(
      "Character details are invalid.",
    )
    expect(() => parseCreateCharacterActionInput({ ...valid, character_race: "Goblin" })).toThrow(
      "Character details are invalid.",
    )
  })

  it("rejects non-integer and out-of-range ability scores", async () => {
    const { parseCreateCharacterActionInput } = await import("@/lib/game/schemas")
    expect(() => parseCreateCharacterActionInput({ ...valid, strength: 10.5 })).toThrow()
    expect(() => parseCreateCharacterActionInput({ ...valid, wisdom: 21 })).toThrow()
    expect(() => parseCreateCharacterActionInput({ ...valid, charisma: 2 })).toThrow()
  })

  it("createCharacter rejects an invalid class before writing anything", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    const { createCharacter } = await import("@/app/actions/character-actions")
    fx.session = { user: { id: ACCOUNT } }
    const s = (await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)) as { id: string }
    const before = structuredClone(rows("players"))
    await expect(
      createCharacter({
        session_id: s.id,
        character_name: "Audit Hero",
        character_class: "Necromancer" as never,
        character_race: "Elf" as never,
        ...(({ character_class, character_race, ...rest }) => rest)(valid),
      }),
    ).rejects.toThrow("Character details are invalid.")
    expect(rows("players")).toEqual(before)
    expect(rows("inventory")).toHaveLength(0)
  })

  it("createCharacter rejects a blocked/empty hero name", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    fx.session = { user: { id: ACCOUNT } }
    await expect(
      createCharacter({
        session_id: "00000000-0000-4000-8000-000000000000",
        character_name: "   ",
        ...valid,
        character_class: "Wizard" as never,
        character_race: "Elf" as never,
      }),
    ).rejects.toThrow("That name can't be used.")
  })
})

describe("new game insert and starting location", () => {
  async function regionFor(sessionId: string) {
    const { resolveExploreBoardLocationId } = await import("@/lib/game/explore/board-location")
    const { regionIdForGameLocation } = await import("@/lib/world/regions/location-bridge")
    const { isWorld2dSliceRegion } = await import("@/lib/world2d/region-slice")
    const session = rows("game_sessions").find((r) => r.id === sessionId)!
    const player = rows("players").find((r) => r.session_id === sessionId)!
    const boardId = resolveExploreBoardLocationId(
      session.story_memory as Record<string, unknown>,
      String(player.location ?? ""),
    )
    const region = boardId ? regionIdForGameLocation(boardId) : null
    return { player, session, boardId, region, slice: region ? isWorld2dSliceRegion(region) : false }
  }

  it("signed-in solo sunken-court/tideglass game inserts a session plus an empty player seat", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    const s = (await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)) as { id: string; owner_user_id: string }
    expect(s.owner_user_id).toBe(ACCOUNT)
    const seats = rows("players").filter((p) => p.session_id === s.id)
    expect(seats).toHaveLength(1)
    expect(seats[0]!.character_name ?? null).toBeNull()
  })

  it("tideglass/sunken-court solo starts resolve to a 2D slice region (Harbor or Rivervale)", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    const seen = new Set<string>()
    for (let i = 0; i < 12; i += 1) {
      fx.tables.game_sessions = []
      fx.tables.players = []
      const s = (await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)) as { id: string }
      const r = await regionFor(s.id)
      if (r.slice && r.region) seen.add(r.region)
    }
    expect(seen.size).toBeGreaterThan(0)
    for (const r of seen) expect(["harbor_estuary", "rivervale"]).toContain(r)
  })

  it("CURRENT: a new game without tideglass/sunken-court leaves players.location at the schema default 'Rivervale'", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    const s = (await createGameWithEmptyPlayer("Party tale", false, false)) as { id: string }
    const player = rows("players").find((p) => p.session_id === s.id)!
    expect(player.location).toBe("Rivervale")
  })

  it("CURRENT: the default 'Rivervale' label resolves to the Lantern Bridge board in the Rivervale 2D slice", async () => {
    const { resolveExploreBoardLocationId } = await import("@/lib/game/explore/board-location")
    const { regionIdForGameLocation } = await import("@/lib/world/regions/location-bridge")
    const { serializeExploreScenesPack } = await import("@/lib/game/explore/explore-scenes-pack")
    const board = resolveExploreBoardLocationId({}, "Rivervale")
    expect(board).toBe("loc_lantern_bridge")
    expect(regionIdForGameLocation(board!)).toBe("rivervale")
    expect(serializeExploreScenesPack()[board!]).toBeTruthy()
  })

  it("CURRENT (pending Jaden decision): a non-slice new game keeps the schema default and lands on Rivervale", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    const s = (await createGameWithEmptyPlayer("Party tale", false, false)) as { id: string }
    const r = await regionFor(s.id)
    expect(r.player.location).toBe("Rivervale")
    expect(r.region).toBe("rivervale")
  })

  it("the label 'Rivervale' still counts as Rivervale for the tutorial gate", async () => {
    const { isRivervaleSliceLocation } = await import("@/lib/world2d/tutorial")
    expect(isRivervaleSliceLocation("Rivervale")).toBe(true)
    expect(isRivervaleSliceLocation("loc-harbor-docks")).toBe(false)
  })

  it("rejects an empty or over-long session name", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    await expect(createGameWithEmptyPlayer("", true)).rejects.toThrow()
    await expect(createGameWithEmptyPlayer("x".repeat(101), true)).rejects.toThrow()
    expect(rows("game_sessions")).toHaveLength(0)
  })

  it("missing session: creating a game with no account and no guest cookie is refused", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    await expect(createGameWithEmptyPlayer("Audit", true)).rejects.toThrow("AUTH_REQUIRED")
    expect(rows("game_sessions")).toHaveLength(0)
  })

  it("double submit: a second create on the free tier is refused with ADVENTURE_LIMIT (free savedAdventures = 1)", async () => {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)
    const second = await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)
    expect(second).toMatchObject({ ok: false, code: "ADVENTURE_LIMIT" })
    expect(rows("game_sessions")).toHaveLength(1)
  })
})

describe("character creation persistence and failure cases", () => {
  const hero = {
    character_name: "Audit Hero",
    character_class: "Fighter" as never,
    character_race: "Human" as never,
    strength: 15,
    dexterity: 13,
    constitution: 14,
    intelligence: 10,
    wisdom: 12,
    charisma: 8,
  }

  async function newSeat() {
    const { createGameWithEmptyPlayer } = await import("@/app/actions/game-actions")
    fx.session = { user: { id: ACCOUNT } }
    const s = (await createGameWithEmptyPlayer("Audit", true, false, undefined, "sunken-court", undefined, true)) as { id: string }
    return s.id
  }

  it("fills the empty seat and grants starting kit once", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    const id = await newSeat()
    const p = await createCharacter({ session_id: id, ...hero })
    expect(p.character_name).toBe("Audit Hero")
    expect(rows("inventory").length).toBeGreaterThan(0)
  })

  it("double submit (sequential): the second createCharacter returns the same hero without a second kit", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    const id = await newSeat()
    const a = await createCharacter({ session_id: id, ...hero })
    const kit = rows("inventory").length
    const b = await createCharacter({ session_id: id, ...hero, character_name: "Other Name" })
    expect(b.id).toBe(a.id)
    expect(b.character_name).toBe("Audit Hero")
    expect(rows("inventory")).toHaveLength(kit)
  })

  it("reload during creation: an unfinished seat stays empty and can be completed after reload", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    const id = await newSeat()
    // simulate a failed submit before reload
    await expect(
      createCharacter({ session_id: id, ...hero, character_race: "Goblin" as never }),
    ).rejects.toThrow()
    const seat = rows("players").find((p) => p.session_id === id)!
    expect(seat.character_name ?? null).toBeNull()
    const p = await createCharacter({ session_id: id, ...hero })
    expect(p.character_name).toBe("Audit Hero")
  })

  it("missing session: createCharacter for a session with no seat for this user fails", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    fx.session = { user: { id: ACCOUNT } }
    await expect(
      createCharacter({ session_id: "00000000-0000-4000-8000-000000000000", ...hero }),
    ).rejects.toThrow("Player not found in this session")
  })

  it("missing session: createCharacter with no auth is refused", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    await expect(
      createCharacter({ session_id: "00000000-0000-4000-8000-000000000000", ...hero }),
    ).rejects.toThrow("AUTH_REQUIRED")
  })

  it("another account cannot create a hero in someone else's seat", async () => {
    const { createCharacter } = await import("@/app/actions/character-actions")
    const id = await newSeat()
    fx.session = { user: { id: ACCOUNT2 } }
    await expect(createCharacter({ session_id: id, ...hero })).rejects.toThrow(
      "Player not found in this session",
    )
  })
})

import { beforeEach, describe, expect, it, vi } from "vitest"
import { getTableName, type SQL, type Table } from "drizzle-orm"

type Row = Record<string, unknown>
const state = vi.hoisted(() => ({
  caller: "member" as string | null,
  tables: {} as Record<string, Record<string, unknown>[]>,
  reads: [] as string[],
  limits: [] as number[],
  inserts: [] as string[],
}))

vi.mock("@/lib/auth", async () => {
  class AuthRequiredError extends Error {
    constructor() { super("AUTH_REQUIRED") }
  }
  const current = async () => {
    if (!state.caller) throw new AuthRequiredError()
    return { id: state.caller }
  }
  return {
    AuthRequiredError,
    requirePlayUser: current,
    requireSignedInAccount: current,
    requireAccountUser: current,
    requireAuth: current,
    getAuthSession: async () => state.caller ? { user: { id: state.caller } } : null,
    isAdultAccount: async () => true,
    isAdultUserId: async () => true,
  }
})
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error("REDIRECT:" + url) },
}))
vi.mock("@/app/actions/party-actions", () => ({ assertCanJoinSession: vi.fn() }))
vi.mock("@/app/join/[sessionId]/client", () => ({ JoinGameClient: function JoinGameClient() { return null } }))

vi.mock("@/lib/db/index", async () => {
  const drizzle = await import("drizzle-orm")
  const { PgDialect: Dialect } = await import("drizzle-orm/pg-core")
  const dialect = new Dialect()

  function matching(table: Table, condition?: SQL): Row[] {
    const name = drizzle.getTableName(table)
    const rows = state.tables[name] ?? []
    if (!condition) return rows
    const query = dialect.sqlToQuery(condition)
    const columns = drizzle.getTableColumns(table)
    const pattern = /"[^"]+"\."([^"]+)"\s*=\s*\$(\d+)/g
    const filters = [...query.sql.matchAll(pattern)]
    if (!filters.length) throw new Error("Unsupported test condition: " + query.sql)
    return rows.filter(row => filters.every(f => {
      const key = Object.keys(columns).find(k => columns[k].name === f[1]) ?? f[1]
      return row[key] === query.params[Number(f[2]) - 1]
    }))
  }

  const db = {
    select: () => ({
      from: (table: Table) => {
        let condition: SQL | undefined
        let max: number | undefined
        const run = () => {
          state.reads.push(drizzle.getTableName(table))
          const rows = matching(table, condition)
          return max === undefined ? rows : rows.slice(0, max)
        }
        const chain = {
          where: (c: SQL) => { condition = c; return chain },
          orderBy: () => chain,
          for: () => chain,
          limit: (n: number) => { state.limits.push(n); max = n; return chain },
          then: (resolve: (v: Row[]) => unknown, reject?: (e: unknown) => unknown) =>
            Promise.resolve().then(run).then(resolve, reject),
        }
        return chain
      },
    }),
    insert: (table: Table) => ({
      values: (value: Row) => {
        const name = drizzle.getTableName(table)
        state.inserts.push(name)
        const row = { id: "created-" + state.inserts.length, ...value }
        ;(state.tables[name] ??= []).push(row)
        const result = Promise.resolve([row])
        return Object.assign(result, { returning: () => result })
      },
    }),
    transaction: async (fn: (tx: unknown) => unknown) => fn(db),
  }
  return { db }
})

import { gameSessions, players, gameEvents, user } from "@/lib/db/schema"
import {
  addGameEvent, getCurrentTurnPlayer, getGameEvents, joinGameSession, joinGameSessionEmpty,
} from "@/app/actions/game-actions"
import JoinGamePage from "@/app/join/[sessionId]/page"
import { JoinGameClient } from "@/app/join/[sessionId]/client"
import { renderToStaticMarkup } from "react-dom/server"

const SESSION = "11111111-1111-4111-8111-111111111111"
const OTHER = "22222222-2222-4222-8222-222222222222"
const sessions = getTableName(gameSessions)
const seats = getTableName(players)
const events = getTableName(gameEvents)
const users = getTableName(user)

function session() { return state.tables[sessions][0] }

beforeEach(() => {
  state.caller = "member"
  state.reads = []
  state.limits = []
  state.inserts = []
  state.tables = {
    [sessions]: [{
      id: SESSION, owner_user_id: "owner", name: "Harbor tale", max_players: 4,
      status: "playing", invite_only: false, current_turn_player_id: "p1",
      content_mode: "standard", story_memory: null,
    }],
    [seats]: [{ id: "p1", session_id: SESSION, user_id: "member", character_name: "Mira" }],
    [events]: [
      { id: "e1", session_id: SESSION, event_type: "narration", message: "Welcome" },
      { id: "e2", session_id: SESSION, event_type: "moderation_report", message: "Private report" },
    ],
    [users]: [
      { id: "owner", email: "owner@example.test" },
      { id: "member", email: "member@example.test" },
      { id: "stranger", email: "stranger@example.test" },
    ],
  }
})

describe("current-turn player access", () => {
  it.each(["owner", "member"])("returns the current player to %s", async caller => {
    state.caller = caller
    await expect(getCurrentTurnPlayer(SESSION)).resolves.toMatchObject({ id: "p1" })
  })

  it.each(["stranger", null])("hides the current player from %s", async caller => {
    state.caller = caller
    await expect(getCurrentTurnPlayer(SESSION)).rejects.toThrow("SESSION_NOT_FOUND")
    expect(state.reads).toEqual(caller ? [sessions, users, seats] : [])
  })

  it("does not return a player belonging to another session", async () => {
    state.tables[seats][0].session_id = OTHER
    state.caller = "owner"
    await expect(getCurrentTurnPlayer(SESSION)).resolves.toBeNull()
  })

  it("still denies a stranger when the session has no current player", async () => {
    state.caller = "stranger"
    session().current_turn_player_id = null
    await expect(getCurrentTurnPlayer(SESSION)).rejects.toThrow("SESSION_NOT_FOUND")
  })
})

describe("game event reads and writes", () => {
  it.each([
    [undefined, 50], [10, 10], [5000, 100], [0, 1], [-5, 1],
    [3.8, 3], [Number.NaN, 50], [Number.POSITIVE_INFINITY, 50],
  ])("bounds requested event limit %s to %s", async (requested, expected) => {
    const result = await getGameEvents(SESSION, requested)
    expect(state.limits).toEqual([expected])
    expect(result.map(e => e.id)).toEqual(["e1"])
  })

  it("denies event reads to a non-member", async () => {
    state.caller = "stranger"
    await expect(getGameEvents(SESSION, 10)).rejects.toThrow()
    expect(state.reads).not.toContain(events)
  })

  it.each(["owner", "member", "stranger", null])("rejects direct client event writes from %s", async caller => {
    state.caller = caller
    await expect(addGameEvent(SESSION, "narration", "Synthetic narration")).rejects.toThrow("SESSION_NOT_FOUND")
    expect(state.inserts).toEqual([])
    expect(state.tables[events]).toHaveLength(2)
  })
})

describe("joining solo and multiplayer sessions", () => {
  const join = () => joinGameSession(SESSION, "Arin", "fighter", "human")

  it.each([1, 0, null])("blocks a new player from joining a solo session (max_players=%s)", async max => {
    state.caller = "stranger"
    session().max_players = max
    state.tables[seats] = []
    await expect(join()).rejects.toThrow("Game session not found")
    await expect(joinGameSessionEmpty(SESSION)).rejects.toThrow("Game session not found")
    expect(state.inserts).toEqual([])
  })

  it("keeps returning an existing member of a solo session", async () => {
    session().max_players = 1
    await expect(join()).resolves.toMatchObject({ id: "p1" })
    await expect(joinGameSessionEmpty(SESSION)).resolves.toMatchObject({ id: "p1" })
    expect(state.inserts).toEqual([])
  })

  it.each(["character", "empty"])("allows a new %s player to join a multiplayer session", async kind => {
    state.caller = "stranger"
    const joined = kind === "empty" ? await joinGameSessionEmpty(SESSION) : await join()
    expect(joined).toMatchObject({ session_id: SESSION, user_id: "stranger" })
    expect(state.inserts).toEqual([seats])
  })

  it.each([1, null])("hides the solo join preview from non-members (max_players=%s)", async max => {
    state.caller = "stranger"
    session().max_players = max
    const page = await JoinGamePage({ params: Promise.resolve({ sessionId: SESSION }) })
    expect(page.type).not.toBe(JoinGameClient)
    expect(renderToStaticMarkup(page)).toContain("Game Not Found")
  })

  it("redirects an existing solo member to the game", async () => {
    session().max_players = 1
    await expect(JoinGamePage({ params: Promise.resolve({ sessionId: SESSION }) }))
      .rejects.toThrow("REDIRECT:/game/" + SESSION)
  })

  it("shows the join preview for a multiplayer session", async () => {
    state.caller = "stranger"
    const page = await JoinGamePage({ params: Promise.resolve({ sessionId: SESSION }) })
    expect(page.type).toBe(JoinGameClient)
  })
})

/**
 * Dev-only local play harness: flag gating, production lockout, and
 * create / turn / save / reload / resume against the SQLite stand-in.
 * No database, no secrets, synthetic data only.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

type Jar = Record<string, string>
const jar: Jar = {}
const reqHeaders = new Headers({ "x-forwarded-for": "203.0.113.10", "user-agent": "harness-test" })

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar[name] !== undefined ? { name, value: jar[name] } : undefined),
    getAll: () => Object.entries(jar).map(([name, value]) => ({ name, value })),
    has: (name: string) => jar[name] !== undefined,
    set: (name: string, value: string) => {
      jar[name] = value
    },
    delete: (name: string) => {
      delete jar[name]
    },
  }),
  headers: async () => {
    const h = new Headers(reqHeaders)
    const cookie = Object.entries(jar)
      .map(([k, v]) => k + "=" + v)
      .join("; ")
    if (cookie) h.set("cookie", cookie)
    return h
  },
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

function clearJar() {
  for (const k of Object.keys(jar)) delete jar[k]
}

describe("dev harness gate", () => {
  it("is off unless ELDORIA_DEV_HARNESS=1", async () => {
    const { isDevHarnessEnabled } = await import("@/lib/dev-harness/gate")
    expect(isDevHarnessEnabled({ NODE_ENV: "development" })).toBe(false)
    expect(isDevHarnessEnabled({ NODE_ENV: "development", ELDORIA_DEV_HARNESS: "0" })).toBe(false)
    expect(isDevHarnessEnabled({ NODE_ENV: "development", ELDORIA_DEV_HARNESS: "true" })).toBe(false)
    expect(isDevHarnessEnabled({ NODE_ENV: "development", ELDORIA_DEV_HARNESS: "1" })).toBe(true)
    expect(isDevHarnessEnabled({ NODE_ENV: "test", ELDORIA_DEV_HARNESS: "1" })).toBe(true)
  })

  it("cannot be enabled in production", async () => {
    const { isDevHarnessEnabled } = await import("@/lib/dev-harness/gate")
    expect(isDevHarnessEnabled({ NODE_ENV: "production", ELDORIA_DEV_HARNESS: "1" })).toBe(false)
  })

  it("production mode: the db factory ignores the flag and keeps the Postgres client", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ELDORIA_DEV_HARNESS", "1")
    vi.stubEnv("DATABASE_URL", "")
    vi.resetModules()
    try {
      const { db } = await import("@/lib/db/index")
      expect((db as unknown as { $sqlite?: unknown }).$sqlite).toBeUndefined()
      const identity = await import("@/lib/dev-harness/identity")
      await expect(identity.createHarnessSignedInSession()).rejects.toThrow("DEV_HARNESS_DISABLED")
      const before = globalThis.fetch
      const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
      installOfflineNarrator()
      expect(globalThis.fetch).toBe(before)
      const harnessDb = await import("@/lib/dev-harness/sqlite-db")
      expect(db).not.toBeInstanceOf(Object.getPrototypeOf(harnessDb.createHarnessDb()).constructor)
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })

  it("flag off: the db factory builds the Postgres client, not the harness", async () => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "")
    vi.resetModules()
    const { db } = await import("@/lib/db/index")
    expect((db as unknown as { $sqlite?: unknown }).$sqlite).toBeUndefined()
    const harnessDb = await import("@/lib/dev-harness/sqlite-db")
    expect(db).not.toBeInstanceOf(Object.getPrototypeOf(harnessDb.createHarnessDb()).constructor)
    vi.unstubAllEnvs()
  })

  it("flag off: local placeholder secrets are never injected", async () => {
    const { ensureHarnessLocalSecrets } = await import("@/lib/dev-harness/gate")
    const env = { NODE_ENV: "production", ELDORIA_DEV_HARNESS: "1" } as NodeJS.ProcessEnv
    ensureHarnessLocalSecrets(env)
    expect(env.BETTER_AUTH_SECRET).toBeUndefined()
    const env2 = { NODE_ENV: "development" } as NodeJS.ProcessEnv
    ensureHarnessLocalSecrets(env2)
    expect(env2.BETTER_AUTH_SECRET).toBeUndefined()
  })

  it("flag off: the dev-harness route is 404 and sets no cookie", async () => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "")
    const { GET } = await import("@/app/api/dev-harness/route")
    const res = await GET(new Request("http://localhost:3000/api/dev-harness?as=signed-in"))
    expect(res.status).toBe(404)
    expect(res.headers.get("set-cookie")).toBeNull()
    vi.unstubAllEnvs()
  })

  it("production: the dev-harness route is 404 even with the flag on", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("ELDORIA_DEV_HARNESS", "1")
    const { GET } = await import("@/app/api/dev-harness/route")
    const res = await GET(new Request("http://localhost:3000/api/dev-harness?as=signed-in"))
    expect(res.status).toBe(404)
    expect(res.headers.get("set-cookie")).toBeNull()
    vi.unstubAllEnvs()
  })

  it("flag off: the offline narrator does not replace fetch", async () => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "")
    const before = globalThis.fetch
    const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
    installOfflineNarrator()
    expect(globalThis.fetch).toBe(before)
    vi.unstubAllEnvs()
  })

  it("reinstalls the offline narrator after Next restores the original fetch", async () => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "1")
    vi.stubEnv("NODE_ENV", "test")
    const original = globalThis.fetch
    const { installOfflineNarrator, HARNESS_NARRATION } = await import("@/lib/dev-harness/offline-narrator")
    try {
      installOfflineNarrator()
      const installed = globalThis.fetch
      expect(installed).not.toBe(original)
      globalThis.fetch = original
      installOfflineNarrator()
      expect(globalThis.fetch).not.toBe(original)
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        body: JSON.stringify({ stream: false }),
      })
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] }
      expect(body.choices?.[0]?.message?.content).toContain(HARNESS_NARRATION)
    } finally {
      globalThis.fetch = original
      vi.unstubAllEnvs()
    }
  })
})

describe("dev harness play (SQLite stand-in, real auth code)", () => {
  beforeAll(() => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "1")
    vi.stubEnv("NODE_ENV", "test")
    vi.stubEnv("DATABASE_URL", "")
    vi.resetModules()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
  })
  beforeEach(async () => {
    clearJar()
    // Keep the shared synthetic account under the free saved-adventure limit.
    const { db } = await import("@/lib/db/index")
    const sqlite = (db as unknown as { $sqlite?: { exec: (s: string) => void } }).$sqlite
    sqlite?.exec("DELETE FROM players WHERE session_id IN (SELECT id FROM game_sessions WHERE owner_user_id = 'dev-harness-signed-in-user'); DELETE FROM game_sessions WHERE owner_user_id = 'dev-harness-signed-in-user';")
  })

  async function signInSynthetic() {
    const { createHarnessSignedInSession, HARNESS_SESSION_COOKIE } = await import("@/lib/dev-harness/identity")
    const { cookieValue, userId } = await createHarnessSignedInSession()
    jar[HARNESS_SESSION_COOKIE] = decodeURIComponent(cookieValue)
    return userId
  }

  it("uses the SQLite stand-in when the flag is on", async () => {
    const { db } = await import("@/lib/db/index")
    expect((db as unknown as { $sqlite?: unknown }).$sqlite).toBeDefined()
  })

  it("signed-in: create game, take turns, save, reload, resume", { timeout: 60000 }, async () => {
    const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
    installOfflineNarrator()
    const userId = await signInSynthetic()
    const { getAuthSession } = await import("@/lib/auth")
    expect((await getAuthSession())?.user?.id).toBe(userId)

    const game = await import("@/app/actions/game-actions")
    const created = await game.createGameWithEmptyPlayer("Harness Tale", true, false)
    expect("id" in created).toBe(true)
    const sessionId = (created as { id: string }).id

    const loaded = await game.getGameSession(sessionId)
    expect(loaded?.id).toBe(sessionId)
    expect(loaded?.owner_user_id).toBe(userId)

    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    await sendPlayerAction(sessionId, "I look around the quay.")
    const events = await game.getGameEvents(sessionId)
    expect(events.some((e) => /Lantern light/.test(String(e.message)))).toBe(true)

    const explore = await import("@/app/actions/explore-state-actions")
    const saved = await explore.patchExploreState(sessionId, {
      takenLoot: ["harness-lantern"],
      mode: "explore",
      world2d: { regionId: "harbor_estuary", tileX: 5, tileY: 5, facing: "down" },
    })
    expect(saved.takenLoot).toEqual(["harness-lantern"])
    const quest = await import("@/app/actions/quest-track-actions")
    expect(await quest.persistTrackedQuestAction(sessionId, "q_names_that_fade")).toEqual({
      ok: true,
      trackedQuestId: "q_names_that_fade",
    })
    const pos = await import("@/app/actions/world2d-position-actions")
    await pos.persistWorld2dPosition(sessionId, { regionId: "harbor_estuary", tileX: 6, tileY: 5, facing: "down" })

    // Reload: re-read from the store as a fresh page load would.
    const reloaded = await game.getGameSession(sessionId)
    const mem = (reloaded?.story_memory ?? {}) as {
      explore?: { takenLoot?: string[]; world2d?: { regionId: string; tileX: number; tileY: number } }
    }
    expect(mem.explore?.takenLoot).toEqual(["harness-lantern"])
    expect(mem.explore?.world2d).toMatchObject({ regionId: "harbor_estuary", tileX: 6, tileY: 5 })
    expect(JSON.stringify(mem)).toContain("q_names_that_fade")

    // Resume: another turn after reload.
    await sendPlayerAction(sessionId, "I walk toward the lantern.")
    const after = await game.getGameEvents(sessionId)
    expect(after.length).toBeGreaterThan(events.length)
    const mine = await game.getMyGameSessions()
    expect(mine.some((s) => s.id === sessionId)).toBe(true)
  })

  it("guest: begin solo play sets the signed guest cookie and creates a session", { timeout: 60000 }, async () => {
    const guest = await import("@/app/actions/guest-actions")
    const res = await guest.beginGuestSoloPlay({ accepted: true, pageUrl: "http://localhost:3000/" })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(jar["eldoria_user_id"]).toBe(res.guestUserId)
    expect(jar["eldoria_guest_accept"]).toBeTruthy()
    const { requirePlayUser } = await import("@/lib/auth")
    expect((await requirePlayUser()).id).toBe(res.guestUserId)
    const game = await import("@/app/actions/game-actions")
    expect((await game.getGameSession(res.sessionId))?.id).toBe(res.sessionId)
  })

  it("guest: lifetime turn cap of 4 is enforced", { timeout: 60000 }, async () => {
    const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
    installOfflineNarrator()
    const guest = await import("@/app/actions/guest-actions")
    const res = await guest.beginGuestSoloPlay({ accepted: true })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    const { sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    const { GUEST_TURN_CAP, countGuestTurnsForUser } = await import("@/lib/billing/guest-turns")
    expect(GUEST_TURN_CAP).toBe(4)
    const errors: string[] = []
    for (let i = 0; i < GUEST_TURN_CAP + 2; i++) {
      try {
        await sendPlayerAction(res.sessionId, "I look around. Turn " + (i + 1))
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e))
      }
    }
    const used = await countGuestTurnsForUser(res.guestUserId)
    expect(used).toBeLessThanOrEqual(GUEST_TURN_CAP)
    expect(errors.some((m) => m.includes("GUEST_TURN_LIMIT"))).toBe(true)
  })

  it("missing session gives a clean SESSION_NOT_FOUND", async () => {
    await signInSynthetic()
    const explore = await import("@/app/actions/explore-state-actions")
    await expect(
      explore.patchExploreState("00000000-0000-4000-8000-00000000dead", { locationId: "x" } as never),
    ).rejects.toThrow("SESSION_NOT_FOUND")
    const pos = await import("@/app/actions/world2d-position-actions")
    await expect(
      pos.persistWorld2dPosition("00000000-0000-4000-8000-00000000dead", {
        regionId: "harbor_estuary",
        tileX: 5,
        tileY: 5,
      } as never),
    ).rejects.toThrow("SESSION_NOT_FOUND")
  })

  it("no identity at all is AUTH_REQUIRED (real auth path, not bypassed)", async () => {
    const { requirePlayUser } = await import("@/lib/auth")
    await expect(requirePlayUser()).rejects.toThrow("AUTH_REQUIRED")
  })

  it("sign-out mid-session ends access", async () => {
    const userId = await signInSynthetic()
    const game = await import("@/app/actions/game-actions")
    const created = await game.createGameWithEmptyPlayer("Sign-out Tale", true, false)
    const sessionId = (created as { id: string }).id
    expect((await game.getGameSession(sessionId))?.owner_user_id).toBe(userId)

    const { revokeHarnessSignedInSessions, HARNESS_SESSION_COOKIE } = await import("@/lib/dev-harness/identity")
    // Browser keeps a stale cookie, but the server session is revoked.
    await revokeHarnessSignedInSessions()
    const { getAuthSession, requirePlayUser } = await import("@/lib/auth")
    expect(await getAuthSession()).toBeNull()
    await expect(requirePlayUser()).rejects.toThrow("AUTH_REQUIRED")
    await expect(game.getGameSession(sessionId)).rejects.toThrow("AUTH_REQUIRED")

    // Cookie cleared too.
    delete jar[HARNESS_SESSION_COOKIE]
    await expect(game.getGameSession(sessionId)).rejects.toThrow("AUTH_REQUIRED")
  })
  it("guest: the per-IP daily cap is enforced for a fresh guest", async () => {
    const guest = await import("@/app/actions/guest-actions")
    const attested = await guest.attestGuestPlay({ accepted: true })
    expect(attested.ok).toBe(true)
    if (!attested.ok) return
    const { db } = await import("@/lib/db/index")
    const { guestIpTurns } = await import("@/lib/db/schema")
    const { eq } = await import("drizzle-orm")
    const { hashGuestConsentIpFromHeaders } = await import("@/lib/auth/guest-legal")
    const limits = await import("@/lib/billing/guest-turns")
    const ipHash = hashGuestConsentIpFromHeaders(reqHeaders)
    const utcDay = new Date().toISOString().slice(0, 10)
    await db.delete(guestIpTurns).where(eq(guestIpTurns.ipHash, ipHash))
    try {
      await db.insert(guestIpTurns).values({ ipHash, utcDay, turns: limits.GUEST_IP_DAILY_CAP })
      expect(await limits.countGuestTurnsForUser(attested.guestUserId)).toBe(0)
      await expect(limits.assertGuestTurnAllowed(attested.guestUserId)).rejects.toThrow("GUEST_TURN_LIMIT")
    } finally {
      await db.delete(guestIpTurns).where(eq(guestIpTurns.ipHash, ipHash))
    }
    await expect(limits.assertGuestTurnAllowed(attested.guestUserId)).resolves.toBeUndefined()
  })

  it("file-backed store keeps a saved game across closing and reopening", async () => {
    const fs = await import("node:fs")
    const os = await import("node:os")
    const path = await import("node:path")
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eldoria-harness-"))
    const file = path.join(dir, "harness.sqlite")
    const { createHarnessDb } = await import("@/lib/dev-harness/sqlite-db")
    const { gameSessions } = await import("@/lib/db/schema")
    try {
      const first = createHarnessDb(file)
      const [created] = await first.insert(gameSessions).values({
        owner_user_id: "synthetic-owner",
        name: "Persistent tale",
        story_memory: { explore: { takenLoot: ["harness-lantern"] } },
      }).returning()
      first.$sqlite.close()
      const second = createHarnessDb(file)
      const rows = await second.select().from(gameSessions)
      second.$sqlite.close()
      expect(rows.map((r) => r.id)).toEqual([created.id])
      expect(rows[0].story_memory).toEqual({ explore: { takenLoot: ["harness-lantern"] } })
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

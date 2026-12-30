/**
 * TEST-ONLY guest start, guest cap, guest->account conversion, signup age, sharing.
 * Asserts CURRENT behaviour. In-memory stand-ins only.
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
vi.mock("@/lib/db/index", () => ({ db: createAuditDb(fx.tables as Tables) }))

process.env.BETTER_AUTH_SECRET = SECRET

const ACCOUNT = "account-user-1"
const ACCOUNT2 = "account-user-2"
const rows = (t: string) => fx.tables[t] ?? []

beforeEach(() => {
  for (const k of Object.keys(fx.tables)) delete fx.tables[k]
  for (const k of Object.keys(fx.cookies)) delete fx.cookies[k]
  fx.session = null
  fx.headers = new Headers({ "x-forwarded-for": "203.0.113.9" })
  fx.tables.user = [
    { id: ACCOUNT, email: "acct1@example.test", name: "A1" },
    { id: ACCOUNT2, email: "acct2@example.test", name: "A2" },
  ]
})

async function startGuest() {
  const { beginGuestSoloPlay } = await import("@/app/actions/guest-actions")
  const res = await beginGuestSoloPlay({ accepted: true })
  if (!res.ok) throw new Error("guest start failed: " + res.code)
  return res
}

describe("guest cookie start", () => {
  it("refuses without the consent checkbox and sets no cookies", async () => {
    const { beginGuestSoloPlay } = await import("@/app/actions/guest-actions")
    expect(await beginGuestSoloPlay({ accepted: false })).toEqual({ ok: false, code: "CHECKBOX_REQUIRED" })
    expect(Object.keys(fx.cookies)).toHaveLength(0)
    expect(rows("game_sessions")).toHaveLength(0)
  })

  it("refuses when already signed in", async () => {
    const { beginGuestSoloPlay } = await import("@/app/actions/guest-actions")
    fx.session = { user: { id: ACCOUNT } }
    expect(await beginGuestSoloPlay({ accepted: true })).toEqual({ ok: false, code: "SIGNED_IN" })
  })

  it("creates an anonymous guest user, sets guest cookies, a solo standard game and a play ticket", async () => {
    const res = await startGuest()
    const guest = rows("user").find((u) => u.id === res.guestUserId)!
    expect(String(guest.email)).toMatch(/@anonymous\.eldoria$/)
    expect(fx.cookies.eldoria_user_id).toBe(res.guestUserId)
    expect(fx.cookies.eldoria_guest_accept).toBeTruthy()
    const session = rows("game_sessions").find((s) => s.id === res.sessionId)!
    expect(session.owner_user_id).toBe(res.guestUserId)
    expect(session.max_players).toBe(1)
    expect(session.content_mode).toBe("standard")
    const { verifyGuestPlayTicket } = await import("@/lib/auth/guest-play-ticket")
    expect(verifyGuestPlayTicket(res.playTicket, res.sessionId, SECRET)).toBe(res.guestUserId)
    expect(verifyGuestPlayTicket(res.playTicket, "other-session", SECRET)).toBeNull()
  })

  it("a second guest start with the same cookies reuses the same guest user", async () => {
    const a = await startGuest()
    fx.tables.game_sessions = []
    fx.tables.players = []
    const b = await startGuest()
    expect(b.guestUserId).toBe(a.guestUserId)
    expect(rows("user").filter((u) => String(u.email).endsWith("@anonymous.eldoria"))).toHaveLength(1)
  })

  it("a tampered guest accept cookie is not trusted", async () => {
    const a = await startGuest()
    fx.cookies.eldoria_guest_accept = fx.cookies.eldoria_guest_accept + "x"
    const { readVerifiedGuestId } = await import("@/lib/auth/guest-session")
    expect(await readVerifiedGuestId()).toBeNull()
    expect(a.guestUserId).toBeTruthy()
  })

  it("guest play ticket expires after 10 minutes", async () => {
    const { encodeGuestPlayTicket, verifyGuestPlayTicket } = await import("@/lib/auth/guest-play-ticket")
    const now = 1_800_000_000_000
    const t = encodeGuestPlayTicket("s1", "g1", SECRET, now)
    expect(verifyGuestPlayTicket(t, "s1", SECRET, now + 9 * 60_000)).toBe("g1")
    expect(verifyGuestPlayTicket(t, "s1", SECRET, now + 11 * 60_000)).toBeNull()
  })
})

describe("guest cap enforcement", () => {
  function meter(guestId: string, n: number, kind = "turn") {
    fx.tables.ai_audit_log = fx.tables.ai_audit_log ?? []
    for (let i = 0; i < n; i += 1) fx.tables.ai_audit_log.push({ id: `a${kind}${i}${Math.random()}`, user_id: guestId, kind })
  }

  it("GUEST_TURN_CAP is 4 and the IP daily cap is 12 (asserted, not changed)", async () => {
    const { GUEST_TURN_CAP, GUEST_IP_DAILY_CAP } = await import("@/lib/billing/guest-turns")
    expect(GUEST_TURN_CAP).toBe(4)
    expect(GUEST_IP_DAILY_CAP).toBe(12)
  })

  it("guest turns 1-4 are allowed; the 5th is refused with GUEST_TURN_LIMIT", async () => {
    const g = await startGuest()
    const { assertGuestTurnAllowed } = await import("@/lib/billing/guest-turns")
    for (const used of [0, 1, 2, 3]) {
      fx.tables.ai_audit_log = []
      meter(g.guestUserId, used)
      await expect(assertGuestTurnAllowed(g.guestUserId)).resolves.toBeUndefined()
    }
    fx.tables.ai_audit_log = []
    meter(g.guestUserId, 4)
    await expect(assertGuestTurnAllowed(g.guestUserId)).rejects.toThrow("GUEST_TURN_LIMIT")
    meter(g.guestUserId, 1)
    await expect(assertGuestTurnAllowed(g.guestUserId)).rejects.toThrow("GUEST_TURN_LIMIT")
  })

  it("non-turn audit rows (tts/image) do not count toward the lifetime cap", async () => {
    const g = await startGuest()
    const { assertGuestTurnAllowed } = await import("@/lib/billing/guest-turns")
    fx.tables.ai_audit_log = []
    meter(g.guestUserId, 3)
    meter(g.guestUserId, 5, "tts")
    await expect(assertGuestTurnAllowed(g.guestUserId)).resolves.toBeUndefined()
  })

  it("signed-in accounts are not subject to the guest cap", async () => {
    const { assertGuestTurnAllowed } = await import("@/lib/billing/guest-turns")
    fx.tables.ai_audit_log = []
    meter(ACCOUNT, 10)
    await expect(assertGuestTurnAllowed(ACCOUNT)).resolves.toBeUndefined()
  })

  it("guestTurnsRemaining counts down from 4", async () => {
    const g = await startGuest()
    const { guestTurnsRemaining } = await import("@/lib/billing/guest-turns")
    fx.tables.ai_audit_log = []
    expect(await guestTurnsRemaining(g.guestUserId)).toBe(4)
    meter(g.guestUserId, 3)
    expect(await guestTurnsRemaining(g.guestUserId)).toBe(1)
    meter(g.guestUserId, 3)
    expect(await guestTurnsRemaining(g.guestUserId)).toBe(0)
  })

  it("IP cap: 12 turns from one IP today blocks a fresh guest from that IP", async () => {
    const g = await startGuest()
    const { assertGuestTurnAllowed, recordGuestIpTurnAfterSpend } = await import("@/lib/billing/guest-turns")
    for (let i = 0; i < 11; i += 1) await recordGuestIpTurnAfterSpend(g.guestUserId)
    fx.tables.ai_audit_log = []
    await expect(assertGuestTurnAllowed(g.guestUserId)).resolves.toBeUndefined()
    await recordGuestIpTurnAfterSpend(g.guestUserId)
    expect(rows("guest_ip_turns")[0]?.turns).toBe(12)
    await expect(assertGuestTurnAllowed(g.guestUserId)).rejects.toThrow("GUEST_TURN_LIMIT")
  })

  it("IP cap stores only a hashed IP", async () => {
    const g = await startGuest()
    const { recordGuestIpTurnAfterSpend } = await import("@/lib/billing/guest-turns")
    await recordGuestIpTurnAfterSpend(g.guestUserId)
    const row = rows("guest_ip_turns")[0]!
    expect(String(row.ipHash)).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(row)).not.toContain("203.0.113.9")
  })

  it("fails closed: if the IP hash secret is missing, a guest turn is refused", async () => {
    const g = await startGuest()
    const { assertGuestTurnAllowed } = await import("@/lib/billing/guest-turns")
    const prev = process.env.CONSENT_IP_SALT
    delete process.env.CONSENT_IP_SALT
    delete process.env.BETTER_AUTH_SECRET
    try {
      await expect(assertGuestTurnAllowed(g.guestUserId)).rejects.toThrow("GUEST_TURN_LIMIT")
    } finally {
      process.env.BETTER_AUTH_SECRET = SECRET
      if (prev !== undefined) process.env.CONSENT_IP_SALT = prev
    }
  })
})

describe("guest to signed-in conversion", () => {
  it("claimGuestGames moves the guest's sessions, seats and turn audit rows to the account", async () => {
    const g = await startGuest()
    fx.tables.ai_audit_log = [{ id: "t1", user_id: g.guestUserId, kind: "turn" }]
    fx.session = { user: { id: ACCOUNT } }
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    const res = await claimGuestGames()
    expect(res.claimed).toBe(1)
    expect(rows("game_sessions")[0]!.owner_user_id).toBe(ACCOUNT)
    expect(rows("players")[0]!.user_id).toBe(ACCOUNT)
    expect(rows("ai_audit_log")[0]!.user_id).toBe(ACCOUNT)
    expect(fx.cookies.eldoria_user_id).toBeUndefined()
    expect(fx.cookies.eldoria_guest_accept).toBeUndefined()
  })

  it("claimGuestGames is a no-op without a signed-in session", async () => {
    const g = await startGuest()
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expect(rows("game_sessions")[0]!.owner_user_id).toBe(g.guestUserId)
  })

  it("after conversion the guest lifetime cap no longer applies to the claimed turns", async () => {
    const g = await startGuest()
    fx.tables.ai_audit_log = Array.from({ length: 4 }, (_, i) => ({ id: "t" + i, user_id: g.guestUserId, kind: "turn" }))
    fx.session = { user: { id: ACCOUNT } }
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    await claimGuestGames()
    const { assertGuestTurnAllowed } = await import("@/lib/billing/guest-turns")
    await expect(assertGuestTurnAllowed(ACCOUNT)).resolves.toBeUndefined()
  })

  it("claimGuestGames only moves games owned by a guest user, never another account's games", async () => {
    // Another signed-in account's game, with the cookie naming that account id.
    fx.tables.game_sessions = [{ id: "s-acct2", owner_user_id: ACCOUNT2 }]
    fx.tables.players = [{ id: "p-acct2", session_id: "s-acct2", user_id: ACCOUNT2 }]
    fx.cookies.eldoria_user_id = ACCOUNT2
    fx.session = { user: { id: ACCOUNT } }
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expect(rows("game_sessions")[0]!.owner_user_id).toBe(ACCOUNT2)
    expect(rows("players")[0]!.user_id).toBe(ACCOUNT2)
  })

  async function otherGuestGame() {
    const { ELDORIA_TERMS_VERSION } = await import("@/lib/legal/eldoria-meta")
    const victim = "victim-guest-1"
    fx.tables.user!.push({ id: victim, email: victim + "@anonymous.eldoria", name: "Guest", termsVersion: ELDORIA_TERMS_VERSION })
    fx.tables.game_sessions = [{ id: "s-victim", owner_user_id: victim }]
    fx.tables.players = [{ id: "p-victim", session_id: "s-victim", user_id: victim }]
    fx.tables.ai_audit_log = [{ id: "t-victim", user_id: victim, kind: "turn" }]
    fx.session = { user: { id: ACCOUNT } }
    return victim
  }

  function expectVictimUntouched(victim: string) {
    expect(rows("game_sessions")[0]!.owner_user_id).toBe(victim)
    expect(rows("players")[0]!.user_id).toBe(victim)
    expect(rows("ai_audit_log")[0]!.user_id).toBe(victim)
  }

  it("forged id: a bare eldoria_user_id naming another guest, with no accept cookie, moves nothing", async () => {
    const victim = await otherGuestGame()
    fx.cookies.eldoria_user_id = victim
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expectVictimUntouched(victim)
  })

  it("invalid signature: a tampered accept cookie moves nothing", async () => {
    const victim = await otherGuestGame()
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    const good = encodeGuestAcceptCookie(victim, SECRET)
    fx.cookies.eldoria_user_id = victim
    fx.cookies.eldoria_guest_accept = good.slice(0, -2) + (good.endsWith("AA") ? "BB" : "AA")
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expectVictimUntouched(victim)
  })

  it("missing signature: an unsigned accept payload moves nothing", async () => {
    const victim = await otherGuestGame()
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    const good = encodeGuestAcceptCookie(victim, SECRET)
    fx.cookies.eldoria_user_id = victim
    fx.cookies.eldoria_guest_accept = good.slice(0, good.lastIndexOf("."))
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expectVictimUntouched(victim)
  })

  it("accept cookie signed with a different secret moves nothing", async () => {
    const victim = await otherGuestGame()
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    fx.cookies.eldoria_user_id = victim
    fx.cookies.eldoria_guest_accept = encodeGuestAcceptCookie(victim, "some-other-secret")
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expectVictimUntouched(victim)
  })

  it("mismatched ids: a valid accept cookie for one guest with eldoria_user_id of another moves nothing", async () => {
    const g = await startGuest()
    const victim = await otherGuestGame()
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    fx.cookies.eldoria_guest_accept = encodeGuestAcceptCookie(g.guestUserId, SECRET)
    fx.cookies.eldoria_user_id = victim
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expectVictimUntouched(victim)
  })

  it("real-account id: a correctly signed accept cookie for a non-guest account moves nothing", async () => {
    fx.tables.game_sessions = [{ id: "s-acct2", owner_user_id: ACCOUNT2 }]
    fx.tables.players = [{ id: "p-acct2", session_id: "s-acct2", user_id: ACCOUNT2 }]
    const { encodeGuestAcceptCookie } = await import("@/lib/auth/guest-age-token")
    fx.cookies.eldoria_user_id = ACCOUNT2
    fx.cookies.eldoria_guest_accept = encodeGuestAcceptCookie(ACCOUNT2, SECRET)
    fx.session = { user: { id: ACCOUNT } }
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 0 })
    expect(rows("game_sessions")[0]!.owner_user_id).toBe(ACCOUNT2)
  })

  it("valid guest: signed accept cookie matching eldoria_user_id for a guest moves the guest's game", async () => {
    const g = await startGuest()
    fx.session = { user: { id: ACCOUNT } }
    const { claimGuestGames } = await import("@/app/actions/auth-actions")
    expect(await claimGuestGames()).toEqual({ claimed: 1 })
    expect(rows("game_sessions").find((s) => s.id === g.sessionId)!.owner_user_id).toBe(ACCOUNT)
  })
})

describe("signup age checks", () => {
  it("under 13 is blocked, 13+ allowed, invalid dates rejected", async () => {
    const { isUnder13, parseSignupDateOfBirth } = await import("@/lib/auth/signup-age")
    const now = new Date("2026-12-30T00:00:00Z")
    expect(isUnder13(parseSignupDateOfBirth("2014-01-01", now)!, now)).toBe(true)
    expect(isUnder13(parseSignupDateOfBirth("2013-12-30", now)!, now)).toBe(false)
    expect(isUnder13(parseSignupDateOfBirth("2013-12-31", now)!, now)).toBe(true)
    expect(parseSignupDateOfBirth("2013-02-30", now)).toBeNull()
    expect(parseSignupDateOfBirth("not-a-date", now)).toBeNull()
  })

  it("setSignupAgeAttestation refuses under-13 and sets no attestation cookie", async () => {
    const { setSignupAgeAttestation } = await import("@/lib/auth/signup-age-attestation")
    const res = await setSignupAgeAttestation("2020-01-01")
    expect(res.ok).toBe(false)
    expect(Object.keys(fx.cookies)).toHaveLength(0)
  })

  it("account creation without an age attestation is refused; guest emails are exempt", async () => {
    const { requireSignupAgeAttestationForCreate } = await import("@/lib/auth/signup-age-attestation")
    await expect(requireSignupAgeAttestationForCreate("new@example.test")).rejects.toThrow(
      "Complete age verification before creating an account.",
    )
    await expect(requireSignupAgeAttestationForCreate("abc@anonymous.eldoria")).resolves.toBeUndefined()
  })

  it("a valid 13+ attestation satisfies account creation", async () => {
    const { setSignupAgeAttestation, requireSignupAgeAttestationForCreate } = await import(
      "@/lib/auth/signup-age-attestation"
    )
    expect((await setSignupAgeAttestation("2000-01-01")).ok).toBe(true)
    await expect(requireSignupAgeAttestationForCreate("new@example.test")).resolves.toBeUndefined()
  })
})

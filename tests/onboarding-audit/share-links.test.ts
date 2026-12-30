/**
 * TEST-ONLY sharing link audit. Share actions run against mocked store/access;
 * share id rules are tested directly.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"

const fx = vi.hoisted(() => ({
  access: null as null | { userId: string; role: string },
  created: [] as string[],
}))

vi.mock("@/lib/auth/assert-session-access", () => {
  class SessionNotFoundError extends Error {}
  return {
    SessionNotFoundError,
    assertSessionAccess: async () => {
      if (!fx.access) throw new SessionNotFoundError("missing")
      return fx.access
    },
  }
})
vi.mock("@/lib/security/rate-limit", () => ({ checkRateLimit: async () => ({ allowed: true }) }))
vi.mock("@/components/share/share-store", () => ({
  readActiveShareForTurn: async () => null,
  createShareSnapshot: async () => {
    const id = "sm_" + "a".repeat(32)
    fx.created.push(id)
    return { ok: true, id }
  },
  revokeShareSnapshot: async () => ({ ok: true }),
}))

const SESSION = "11111111-1111-4111-8111-111111111111"
const TURN = "22222222-2222-4222-8222-222222222222"

beforeEach(() => {
  fx.access = null
  fx.created = []
})

describe("sharing links", () => {
  it("share ids are sm_ plus 32 hex chars and never a session uuid", async () => {
    const { isShareId, sharePath } = await import("@/components/share/share-ids")
    expect(isShareId("sm_" + "0123456789abcdef".repeat(2))).toBe(true)
    expect(isShareId(SESSION)).toBe(false)
    expect(isShareId("sm_XYZ")).toBe(false)
    expect(isShareId(null)).toBe(false)
    expect(sharePath("sm_" + "a".repeat(32))).toBe("/s/sm_" + "a".repeat(32))
  })

  it("missing session: publishing with no access returns NOT_FOUND", async () => {
    const { publishShareMoment } = await import("@/components/share/share-actions")
    expect(await publishShareMoment(SESSION, TURN)).toEqual({ ok: false, code: "NOT_FOUND" })
  })

  it("a guest owner can publish a share link", async () => {
    fx.access = { userId: "guest-1", role: "guest_owner" }
    const { publishShareMoment } = await import("@/components/share/share-actions")
    const res = await publishShareMoment(SESSION, TURN)
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.link.path).toMatch(/^\/s\/sm_[a-f0-9]{32}$/)
  })

  it("a non-owner participant cannot publish", async () => {
    fx.access = { userId: "player-2", role: "player" }
    const { publishShareMoment } = await import("@/components/share/share-actions")
    expect(await publishShareMoment(SESSION, TURN)).toEqual({ ok: false, code: "FORBIDDEN" })
    expect(fx.created).toHaveLength(0)
  })

  it("an invalid session id is rejected before access checks", async () => {
    fx.access = { userId: "owner", role: "owner" }
    const { publishShareMoment } = await import("@/components/share/share-actions")
    expect(await publishShareMoment("not-a-uuid", TURN)).toEqual({ ok: false, code: "INVALID" })
  })

  it("revoking with a malformed share id is INVALID", async () => {
    fx.access = { userId: "owner", role: "owner" }
    const { revokeShareMoment } = await import("@/components/share/share-actions")
    expect(await revokeShareMoment(SESSION, SESSION)).toEqual({ ok: false, code: "INVALID" })
  })

  it.todo("public /s/[id] page hides mature or opening-turn snapshots (needs DB-backed share_snapshots; not reachable with the stand-in)")
  it.todo("browser reload during character creation (needs a browser; covered only at action level)")
  it.todo("concurrent double submit of createCharacter relies on SELECT ... FOR UPDATE row locks (stand-in serializes transactions, cannot model lock contention)")
})

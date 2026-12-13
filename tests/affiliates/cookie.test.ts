import { describe, expect, it } from "vitest"
import { decideCookieWrite, signAttributionCookie, verifyAttributionCookie } from "@/lib/affiliates/cookie"

const pepper = "test-pepper"
const now = 1_700_000_000

describe("eld_ref cookie", () => {
  it("round-trips a first click", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: "tiktok-bio", clickId: "c1", iat: now, exp: now + 60 * 60 * 24 * 60 },
      pepper,
    )
    expect(verifyAttributionCookie(token, pepper, now + 10)).toEqual({
      code: "ada",
      campaign: "tiktok-bio",
      clickId: "c1",
      iat: now,
      exp: now + 60 * 60 * 24 * 60,
    })
  })

  it("rejects a tampered code", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 100 },
      pepper,
    )
    const [, payload, sig] = token.split(".")
    const forged = `v1.${Buffer.from(JSON.stringify({ code: "eve", campaign: null, clickId: "c1", iat: now, exp: now + 100 })).toString("base64url")}.${sig}`
    expect(verifyAttributionCookie(forged, pepper, now)).toBeNull()
    expect(payload.length).toBeGreaterThan(0)
  })

  it("rejects an expired cookie", () => {
    const token = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 10 },
      pepper,
    )
    expect(verifyAttributionCookie(token, pepper, now + 11)).toBeNull()
  })

  it("keeps the first valid cookie", () => {
    const existing = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 1000 },
      pepper,
    )
    expect(
      decideCookieWrite({ existingToken: existing, pepper, now: now + 5, incomingCode: "grace" }),
    ).toEqual({ set: false })
  })

  it("replaces a missing or expired cookie", () => {
    expect(decideCookieWrite({ existingToken: null, pepper, now, incomingCode: "grace" }).set).toBe(true)
    const stale = signAttributionCookie(
      { code: "ada", campaign: null, clickId: "c1", iat: now, exp: now + 10 },
      pepper,
    )
    expect(decideCookieWrite({ existingToken: stale, pepper, now: now + 11, incomingCode: "grace" }).set).toBe(true)
  })
})
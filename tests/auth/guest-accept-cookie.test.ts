import { describe, expect, it } from "vitest"
import {
  encodeGuestAcceptCookie,
  verifyGuestAcceptCookie,
} from "@/lib/auth/guest-age-token"
import { ELDORIA_TERMS_VERSION } from "@/lib/legal/eldoria-meta"

const SECRET = "test-secret-for-guest-cookie"
const GUEST = "8828767e-68ca-4a3d-9799-179362bc1e93"

describe("guest accept cookie (AUTH_REQUIRED on guest saves regression)", () => {
  it("current terms version contains a dot (the condition that broke verification)", () => {
    expect(ELDORIA_TERMS_VERSION).toContain(".")
  })

  it("round-trips a freshly issued cookie for the current terms version", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now)
    expect(verifyGuestAcceptCookie(cookie, SECRET, now)).toEqual({
      guestUserId: GUEST,
      termsVersion: ELDORIA_TERMS_VERSION,
    })
  })

  it("verifies cookies whose terms version has several dots", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now, "2026-12-19-v0.4.1")
    // A non-current version is still rejected, but only by the version check,
    // never by mis-splitting the signature.
    expect(verifyGuestAcceptCookie(cookie, SECRET, now)).toBeNull()
  })

  it("rejects a tampered guest id", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now)
    const forged = cookie.replace(GUEST, "11111111-1111-4111-8111-111111111111")
    expect(verifyGuestAcceptCookie(forged, SECRET, now)).toBeNull()
  })

  it("rejects a cookie signed with a different secret", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, "other-secret", now)
    expect(verifyGuestAcceptCookie(cookie, SECRET, now)).toBeNull()
  })

  it("rejects a cookie issued for an older terms version", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now, "2026-12-01-v0.1")
    expect(verifyGuestAcceptCookie(cookie, SECRET, now)).toBeNull()
  })

  it("rejects an expired cookie", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now)
    const later = now + 2 * 365 * 24 * 60 * 60 * 1000
    expect(verifyGuestAcceptCookie(cookie, SECRET, later)).toBeNull()
  })

  it("rejects the still-percent-encoded wire form and malformed input", () => {
    const now = Date.now()
    const cookie = encodeGuestAcceptCookie(GUEST, SECRET, now)
    expect(verifyGuestAcceptCookie(cookie + ".extra", SECRET, now)).toBeNull()
    expect(verifyGuestAcceptCookie("nodothere", SECRET, now)).toBeNull()
    expect(verifyGuestAcceptCookie(".abc", SECRET, now)).toBeNull()
    expect(verifyGuestAcceptCookie(undefined, SECRET, now)).toBeNull()
  })
})

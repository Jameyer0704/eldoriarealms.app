import { describe, expect, it } from "vitest"
import {
  encodeSignupAgeAttestationCookie,
  parseSignupAgeAttestationPayload,
  verifySignupAgeAttestationToken,
} from "@/lib/auth/signup-age-attestation-token"
import { isUnder13 } from "@/lib/auth/signup-age"

const SECRET = "test-attestation-secret"

describe("signup age attestation token", () => {
  it("round-trips DOB from a 1995-01-01 date input (production failure case)", () => {
    const now = Date.UTC(2026, 11, 14, 14, 0, 0)
    const token = encodeSignupAgeAttestationCookie("1995-01-01", SECRET, now, 1800)
    expect(token).toBeTruthy()
    const dob = verifySignupAgeAttestationToken(token!, SECRET, now)
    expect(dob).not.toBeNull()
    expect(dob && isUnder13(dob, new Date(now))).toBe(false)
    expect(dob?.getUTCFullYear()).toBe(1995)
  })

  it("reproduces the merged bug: ISO timestamps in the cookie payload could not be read", () => {
    const exp = Date.UTC(2026, 11, 14, 15, 0, 0)
    const brokenPayload = `${new Date("1995-01-01T00:00:00.000Z").toISOString()}:${exp}`
    const [dobIso, expStr] = brokenPayload.split(":")
    expect(dobIso).toBe("1995-01-01T00")
    expect(expStr).toBe("00")
    expect(parseSignupAgeAttestationPayload(brokenPayload, Date.UTC(2026, 11, 14, 14, 0, 0))).toBeNull()

    const fixedPayload = `${Date.parse("1995-01-01")}:${exp}`
    expect(parseSignupAgeAttestationPayload(fixedPayload, Date.UTC(2026, 11, 14, 14, 0, 0))).not.toBeNull()
  })
})
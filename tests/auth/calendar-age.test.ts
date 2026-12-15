import { describe, expect, it } from "vitest"
import { isAtLeastAge } from "@/lib/ai/content-mode"
import { isUnder13, parseSignupDateOfBirth } from "@/lib/auth/signup-age"
import { resolveAdultGateStatus } from "@/lib/auth/adult-status"

describe("UTC birthday boundaries", () => {
  const before = new Date("2026-12-04T23:59:59.999Z")
  const birthday = new Date("2026-12-05T00:00:00Z")
  it("keeps both gates closed until the birthday", () => {
    const child = new Date("2013-12-05")
    const teen = new Date("2008-12-05")
    expect(isUnder13(child, before)).toBe(true)
    expect(isAtLeastAge(teen, 18, before)).toBe(false)
    expect(isUnder13(child, birthday)).toBe(false)
    expect(isAtLeastAge(teen, 18, birthday)).toBe(true)
  })

  it("never rolls a missing birthday backwards or March 1 forwards", () => {
    expect(isAtLeastAge(new Date("2008-02-29"), 18, new Date("2026-02-28"))).toBe(false)
    expect(isAtLeastAge(new Date("2008-02-29"), 18, new Date("2026-03-01"))).toBe(true)
    expect(isUnder13(new Date("2011-03-01"), new Date("2024-02-29"))).toBe(true)
    expect(isUnder13(new Date("2012-02-29"), new Date("2025-02-28"))).toBe(true)
  })

  it("round trips a real calendar day including the oldest accepted year", () => {
    expect(parseSignupDateOfBirth("2008-02-29", before)?.toISOString()).toBe("2008-02-29T00:00:00.000Z")
    expect(parseSignupDateOfBirth("1906-01-01", before)).toEqual(new Date("1906-01-01"))
  })

  it.each(["", " 1990-01-02", "01/02/1990", "1990-1-2", "1990-02-29",
    "2000-04-31", "1990-01-02T00:00:00Z", "1990-01-02T12:00:00+05:30",
    "1905-12-31", "2026-12-05", null, 123])("rejects invalid input %j", raw => {
    expect(parseSignupDateOfBirth(raw, before)).toBeNull()
  })

  it("denies ambiguous stored times and invalid clocks or thresholds", () => {
    for (const dob of [new Date(NaN), new Date("1980-01-01T23:00Z"), birthday]) {
      expect(isAtLeastAge(dob, 18, before)).toBe(false)
      expect(isUnder13(dob, before)).toBe(true)
    }
    const valid = new Date("1990-01-01")
    expect(isUnder13(valid, new Date(NaN))).toBe(true)
    expect(isAtLeastAge(valid, NaN, before)).toBe(false)
    expect(isAtLeastAge(valid, 0, before)).toBe(false)
    const year = new Date().getUTCFullYear()
    expect(resolveAdultGateStatus({ userId: "fixture", dateOfBirth: new Date(Date.UTC(year - 16, 0)), minAge: 13 }).kind).toBe("underage")
  })
})

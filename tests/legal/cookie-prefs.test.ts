import { describe, expect, it } from "vitest"
import {
  analyticsAllowed,
  parseCookiePrefs,
  serializeCookiePrefs,
} from "@/lib/legal/cookie-prefs"

describe("cookie prefs", () => {
  it("parseCookiePrefs(null) is null", () => {
    expect(parseCookiePrefs(null)).toBeNull()
  })

  it("round-trips via serialize", () => {
    const prefs = { v: 1 as const, analytics: true }
    expect(parseCookiePrefs(serializeCookiePrefs(prefs))).toEqual(prefs)
  })

  it("garbage returns null", () => {
    expect(parseCookiePrefs("not-json")).toBeNull()
    expect(parseCookiePrefs('{"v":2}')).toBeNull()
  })

  it("analyticsAllowed respects prefs and GPC", () => {
    expect(analyticsAllowed(null, false)).toBe(false)
    expect(analyticsAllowed({ v: 1, analytics: true }, false)).toBe(true)
    expect(analyticsAllowed({ v: 1, analytics: true }, true)).toBe(false)
  })
})
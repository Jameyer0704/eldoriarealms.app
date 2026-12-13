import { describe, expect, it } from "vitest"
import {
  FORBIDDEN_LAUNCH_HEADERS,
  LAUNCH_SECURITY_HEADERS,
} from "../../lib/security/launch-headers.mjs"

describe("launch security headers", () => {
  it("sets nosniff, a strict referrer, and SAMEORIGIN", () => {
    const keys = LAUNCH_SECURITY_HEADERS.map((h) => h.key)
    expect(keys).toContain("X-Content-Type-Options")
    expect(keys).toContain("Referrer-Policy")
    expect(keys).toContain("X-Frame-Options")
    expect(LAUNCH_SECURITY_HEADERS.find((h) => h.key === "X-Frame-Options")?.value).toBe(
      "SAMEORIGIN",
    )
  })

  it("does not set a CSP, COEP, or CORP", () => {
    for (const key of FORBIDDEN_LAUNCH_HEADERS) {
      expect(LAUNCH_SECURITY_HEADERS.map((h) => h.key)).not.toContain(key)
    }
  })
})
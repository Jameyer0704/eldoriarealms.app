import { describe, expect, it } from "vitest"
import {
  FORBIDDEN_LAUNCH_HEADERS,
  LAUNCH_SECURITY_HEADERS,
} from "../../lib/security/launch-headers.mjs"

describe("launch security headers", () => {
  it("sets nosniff, DENY, a strict referrer, a locked permissions policy, and HSTS", () => {
    const byKey = new Map(LAUNCH_SECURITY_HEADERS.map((header) => [header.key, header.value]))
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff")
    expect(byKey.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin")
    expect(byKey.get("X-Frame-Options")).toBe("DENY")
    expect(byKey.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()")
    expect(byKey.get("Strict-Transport-Security")).toBe("max-age=15552000")
    expect(byKey.get("Strict-Transport-Security")).not.toMatch(/includeSubDomains|preload/)
    expect(LAUNCH_SECURITY_HEADERS).toHaveLength(5)
  })

  it("does not set a CSP, COEP, or CORP", () => {
    expect([...FORBIDDEN_LAUNCH_HEADERS]).toEqual([
      "Content-Security-Policy",
      "Content-Security-Policy-Report-Only",
      "Cross-Origin-Embedder-Policy",
      "Cross-Origin-Resource-Policy",
    ])
    for (const key of FORBIDDEN_LAUNCH_HEADERS) {
      expect(LAUNCH_SECURITY_HEADERS.map((header) => header.key)).not.toContain(key)
    }
  })
})
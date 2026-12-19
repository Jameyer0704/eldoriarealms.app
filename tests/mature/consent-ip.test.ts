import { describe, expect, it } from "vitest"
import { hashConsentIp } from "@/lib/mature/consent-ip"

describe("hashConsentIp", () => {
  it("uses CONSENT_IP_SALT with BETTER_AUTH_SECRET fallback", () => {
    const a = hashConsentIp("203.0.113.1", { CONSENT_IP_SALT: "pepper-a" })
    const b = hashConsentIp("203.0.113.1", { BETTER_AUTH_SECRET: "pepper-a" })
    expect(a).toBe(b)
    expect(a).toMatch(/^[a-f0-9]{64}$/)
  })
})
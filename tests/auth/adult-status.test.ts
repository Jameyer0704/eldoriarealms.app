import { describe, expect, it } from "vitest"
import { adultGateToLegacy, resolveAdultGateStatus } from "@/lib/auth/adult-status"

describe("resolveAdultGateStatus", () => {
  it("maps guests, missing DOB, underage, and verified adults", () => {
    expect(resolveAdultGateStatus({ userId: null, dateOfBirth: null }).kind).toBe("sign_in_required")

    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: null }).kind).toBe("needs_dob")

    const under18 = new Date()
    under18.setUTCFullYear(under18.getUTCFullYear() - 17)
    under18.setUTCHours(0, 0, 0, 0)
    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: under18 }).kind).toBe("underage")

    const adult = new Date()
    adult.setUTCFullYear(adult.getUTCFullYear() - 25)
    adult.setUTCHours(0, 0, 0, 0)
    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: adult }).kind).toBe("verified_adult")
  })

  it("converts to the legacy shape used by matureRequirementMessage", () => {
    const adult = new Date()
    adult.setUTCFullYear(adult.getUTCFullYear() - 30)
    adult.setUTCHours(0, 0, 0, 0)
    const status = resolveAdultGateStatus({ userId: "u1", dateOfBirth: adult })
    expect(adultGateToLegacy(status)).toEqual({ signedIn: true, adult: true, dobSet: true })
  })
})
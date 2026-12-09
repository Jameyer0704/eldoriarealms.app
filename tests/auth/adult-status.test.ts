import { describe, expect, it } from "vitest"
import { adultGateToLegacy, resolveAdultGateStatus } from "@/lib/auth/adult-status"

describe("resolveAdultGateStatus", () => {
  it("maps guests, missing DOB, underage, and verified adults", () => {
    expect(resolveAdultGateStatus({ userId: null, dateOfBirth: null }).kind).toBe("sign_in_required")

    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: null }).kind).toBe("needs_dob")

    const under21 = new Date()
    under21.setFullYear(under21.getFullYear() - 20)
    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: under21 }).kind).toBe("underage")

    const adult = new Date()
    adult.setFullYear(adult.getFullYear() - 25)
    expect(resolveAdultGateStatus({ userId: "u1", dateOfBirth: adult }).kind).toBe("verified_adult")
  })

  it("converts to the legacy shape used by matureRequirementMessage", () => {
    const adult = new Date()
    adult.setFullYear(adult.getFullYear() - 30)
  const status = resolveAdultGateStatus({ userId: "u1", dateOfBirth: adult })
    expect(adultGateToLegacy(status)).toEqual({ signedIn: true, adult: true, dobSet: true })
  })
})
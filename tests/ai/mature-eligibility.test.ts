import { describe, expect, it } from "vitest"
import {
  MATURE_ATTESTATION_CHECKBOX_LABEL,
  MATURE_ATTESTATION_MODAL_BODY,
  MATURE_ATTESTATION_MODAL_TITLE,
} from "@/lib/ai/mature-attestation-copy"
import { MATURE_AGE_REQUIRED } from "@/lib/ai/content-mode"
import {
  isExplicitHeatEligible,
  isMatureNarrationEligible,
  resolveMatureAccess,
  resolveStrictEffectiveContentMode,
} from "@/lib/ai/mature-eligibility"

const matureCampaign = {
  isGuest: false,
  isAdult: true,
  accountMatureOptIn: true,
  hasRecordedMatureAttestation: true,
  sessionContentMode: "mature" as const,
}

describe("mature eligibility", () => {
  it("exports verbatim attestation copy from the guidelines", () => {
    expect(MATURE_ATTESTATION_MODAL_TITLE).toBe("Turn on Mature Mode?")
    expect(MATURE_ATTESTATION_MODAL_BODY).toMatch(/explicit sexual scenes/)
    expect(MATURE_ATTESTATION_CHECKBOX_LABEL).toMatch(/^I am 18 or older/)
    expect(MATURE_ATTESTATION_CHECKBOX_LABEL).not.toMatch(/age has been verified/i)
  })

  it("requires sign-in, adult DOB, opt-in, attestation, and mature session", () => {
    expect(
      isMatureNarrationEligible({ ...matureCampaign, isGuest: true }),
    ).toBe(false)
    expect(
      isMatureNarrationEligible({ ...matureCampaign, isAdult: false }),
    ).toBe(false)
    expect(
      isMatureNarrationEligible({ ...matureCampaign, accountMatureOptIn: false }),
    ).toBe(false)
    expect(
      isMatureNarrationEligible({
        ...matureCampaign,
        hasRecordedMatureAttestation: false,
      }),
    ).toBe(false)
    expect(
      isMatureNarrationEligible({ ...matureCampaign, sessionContentMode: "standard" }),
    ).toBe(false)
    expect(isMatureNarrationEligible(matureCampaign)).toBe(true)
  })

  it("strict content mode matrix", () => {
    expect(
      resolveStrictEffectiveContentMode({
        ...matureCampaign,
        isGuest: true,
      }),
    ).toBe("standard")
    expect(
      resolveStrictEffectiveContentMode({
        ...matureCampaign,
        hasRecordedMatureAttestation: false,
      }),
    ).toBe("standard")
    expect(resolveStrictEffectiveContentMode(matureCampaign)).toBe("mature")
  })

  it("resolveMatureAccess falls back to closed-door on any gate failure", () => {
    expect(
      resolveMatureAccess({
        ...matureCampaign,
        isGuest: true,
        requestedHeat: "explicit",
      }),
    ).toBe("closed-door")
    expect(
      resolveMatureAccess({
        ...matureCampaign,
        hasRecordedMatureAttestation: false,
        requestedHeat: "steamy",
      }),
    ).toBe("closed-door")
  })

  it("clamps explicit to steamy for eligible mature accounts while legal gate is off", () => {
    expect(
      resolveMatureAccess({
        ...matureCampaign,
        requestedHeat: "explicit",
        req: {
          headers: {
            "x-vercel-ip-country": "US",
            "x-vercel-ip-country-region": "TX",
          },
        },
      }),
    ).toBe("steamy")
  })

  it("isExplicitHeatEligible is false when region is ineligible even if mature", () => {
    expect(
      isExplicitHeatEligible({
        ...matureCampaign,
        req: { headers: { "x-vercel-ip-country": "GB" } },
      }),
    ).toBe(false)
  })

  it("downshifts explicit to steamy when per-tale cap would be exceeded", () => {
    expect(
      resolveMatureAccess({
        ...matureCampaign,
        requestedHeat: "explicit",
        beatCounts: {
          rollingTotal: 5,
          rollingExplicit: 2,
          taleTotal: 5,
          taleExplicit: 2,
        },
      }),
    ).toBe("steamy")
  })

  it("exposes mature age error code for under-18 gating", () => {
    expect(MATURE_AGE_REQUIRED).toBe("MATURE_AGE_REQUIRED")
  })
})
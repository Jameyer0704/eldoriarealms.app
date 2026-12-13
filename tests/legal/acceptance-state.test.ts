import { describe, expect, it } from "vitest"
import { legalAcceptanceState } from "@/lib/legal/acceptance-state"

describe("legalAcceptanceState", () => {
  const current = { currentTerms: "2026-12-13", currentPrivacy: "2026-12-13" }

  it('returns unavailable when columns are missing', () => {
    expect(
      legalAcceptanceState({ columnAvailable: false, termsVersion: null, privacyVersion: null, ...current }),
    ).toBe("unavailable")
  })

  it('returns required when versions are null', () => {
    expect(
      legalAcceptanceState({ columnAvailable: true, termsVersion: null, privacyVersion: null, ...current }),
    ).toBe("required")
  })

  it('returns current when versions match', () => {
    expect(
      legalAcceptanceState({
        columnAvailable: true,
        termsVersion: "2026-12-13",
        privacyVersion: "2026-12-13",
        ...current,
      }),
    ).toBe("current")
  })

  it('returns required when terms version is stale', () => {
    expect(
      legalAcceptanceState({
        columnAvailable: true,
        termsVersion: "2020-01-01",
        privacyVersion: "2026-12-13",
        ...current,
      }),
    ).toBe("required")
  })
})
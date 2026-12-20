import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { SIGNUP_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/signup-consent-copy"

describe("signup legal checkbox", () => {
  it("matches published terms sign-up box without a US residence statement", () => {
    expect(SIGNUP_LEGAL_CHECKBOX_TEXT).toBe(
      "I agree to the Eldoria: Living Realms Terms of Service and Privacy Policy, including individual arbitration and the class and jury waiver (opt-out within 30 days), and I confirm that I am at least 13 years old.",
    )
    expect(SIGNUP_LEGAL_CHECKBOX_TEXT.toLowerCase()).not.toContain("united states")
  })

  it("is stored on recordLegalAcceptance", () => {
    const src = readFileSync("app/actions/auth-actions.ts", "utf8")
    expect(src).toMatch(/signupLegalCheckboxText:\s*SIGNUP_LEGAL_CHECKBOX_TEXT/)
  })
})
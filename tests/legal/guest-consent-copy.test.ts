import { describe, expect, it } from "vitest"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"

describe("guest consent copy", () => {
  it("matches the law-bot sentence exactly", () => {
    expect(GUEST_LEGAL_CHECKBOX_TEXT).toBe(
      "I am at least 13 years old, I live in the United States, and I agree to the Eldoria: Living Realms Terms of Service and Privacy Policy, including individual arbitration and the class and jury waiver (opt-out within 30 days).",
    )
  })
})
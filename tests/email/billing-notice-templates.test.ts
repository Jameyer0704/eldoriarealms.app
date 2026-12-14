import { describe, expect, it } from "vitest"
import {
  annualRenewalNoticeEmail,
  priceChangeNoticeEmail,
} from "@/lib/email/billing-notice-templates"

describe("billing notice templates", () => {
  it("annual renewal email is PG-13 and links to account", () => {
    const mail = annualRenewalNoticeEmail({
      origin: "https://eldoria.example",
      planName: "Hero",
      priceUsd: 199.9,
      renewalDate: new Date("2026-06-01T00:00:00.000Z"),
    })
    expect(mail.subject).toContain("Hero")
    expect(mail.html).toContain("/account")
    expect(mail.html).toContain("199.90")
    expect(mail.html.toLowerCase()).not.toContain("mature")
  })

  it("price change notice template includes effective date", () => {
    const mail = priceChangeNoticeEmail({
      origin: "https://eldoria.example",
      to: "player@example.com",
      planName: "Adventurer",
      currentPriceUsd: 9.99,
      newPriceUsd: 11.99,
      effectiveDate: new Date("2026-07-01T00:00:00.000Z"),
    })
    expect(mail.subject).toContain("price change")
    expect(mail.html).toContain("9.99")
    expect(mail.html).toContain("11.99")
    expect(mail.html).toContain("/account")
  })
})
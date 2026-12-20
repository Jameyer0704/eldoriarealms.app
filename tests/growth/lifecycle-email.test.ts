import { describe, expect, it } from "vitest"
import { lifecycleEmailHtml, sendLifecycleEmail } from "@/lib/email"

describe("lifecycle email", () => {
  it("renders four PG-13 notes with a legal footer", () => {
    const origin = "https://eldoria.app"
    for (const kind of ["welcome", "activation", "receipt", "winback"] as const) {
      const mail = lifecycleEmailHtml(kind, origin)
      expect(mail.subject.length).toBeGreaterThan(0)
      expect(mail.html).toContain(`${origin}/privacy`)
      expect(mail.html).toContain(`${origin}/terms`)
      expect(mail.html).toContain(`${origin}/account`)
      expect(mail.html).not.toMatch(/mature|nsfw|21\+/i)
      expect(`${mail.subject}\n${mail.html}`).not.toMatch(/Rivervale/)
    }
    const welcome = lifecycleEmailHtml("welcome", origin)
    expect(welcome.html).toContain("Harbor Docks")
  })

  it("includes plan and terms link on subscription purchase mail", () => {
    const origin = "https://v0-dungeons-and-dragons-game-silk.vercel.app"
    const mail = lifecycleEmailHtml("subscription_purchase", origin, {
      subscriptionPurchase: {
        planName: "Hero",
        priceLabel: "$19.99",
        interval: "month",
      },
    })
    expect(mail.html).toContain("Plan: Hero")
    expect(mail.html).toContain("$19.99 per month")
    expect(mail.html).toContain(`${origin}/terms`)
  })

  it("does not send when Resend is unset", async () => {
    const previous = process.env.RESEND_API_KEY
    delete process.env.RESEND_API_KEY
    const sent = await sendLifecycleEmail("welcome", "ada@example.com")
    expect(sent).toBe(false)
    if (previous === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = previous
  })
})
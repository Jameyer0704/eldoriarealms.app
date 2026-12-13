import { describe, expect, it } from "vitest"
import { keepsakeQuote, keepsakeShareText, keepsakeShareUrl } from "@/lib/game/keepsake-card"

describe("keepsake card", () => {
  it("appends /r/code only for an active affiliate", () => {
    expect(
      keepsakeShareUrl({ origin: "https://eldoria.app/", affiliateCode: "mira-1", affiliateStatus: "active" }),
    ).toEqual({ url: "https://eldoria.app/r/mira-1", kind: "referral" })
    for (const status of ["pending", "paused", "banned", null]) {
      expect(
        keepsakeShareUrl({ origin: "https://eldoria.app", affiliateCode: "mira-1", affiliateStatus: status }),
      ).toEqual({ url: "https://eldoria.app/", kind: "home" })
    }
    expect(
      keepsakeShareUrl({ origin: "https://eldoria.app", affiliateCode: "Bad Code", affiliateStatus: "active" }),
    ).toEqual({ url: "https://eldoria.app/", kind: "home" })
  })

  it("strips the hidden choice payload and caps the quote", () => {
    const raw = "Rain on the square.\n__choices__:[\"Run\",\"Hide\",\"Speak\"]"
    expect(keepsakeQuote(raw)).toBe("Rain on the square.")
    expect(keepsakeQuote("word ".repeat(80), 40).endsWith("…")).toBe(true)
    expect(keepsakeQuote(raw)).not.toMatch(/__choices__|\[CHOICES\]/)
  })

  it("share text is PG-13 and includes the url", () => {
    const text = keepsakeShareText({
      quote: "Rain on the square.",
      characterName: "Mira",
      chapterTitle: "Rivervale",
      url: "https://eldoria.app/",
    })
    expect(text).toContain("Rain on the square.")
    expect(text).toContain("Mira")
    expect(text).toContain("Rivervale")
    expect(text).toContain("https://eldoria.app/")
    expect(text).not.toMatch(/mature|nsfw|21\+/i)
  })
})
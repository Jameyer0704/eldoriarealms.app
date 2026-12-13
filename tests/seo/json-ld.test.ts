import { describe, expect, it } from "vitest"
import { audienceJsonLd, breadcrumbJsonLd } from "@/lib/seo/json-ld"

describe("json-ld", () => {
  it("describes Eldoria as a free browser game", () => {
    const data = audienceJsonLd({
      origin: "https://eldoria.app",
      path: "/play/solo-rpg",
      name: "Solo Tabletop RPG — Eldoria",
      description: "Play a solo tabletop RPG in the browser.",
    })
    expect(data["@type"]).toEqual(["WebApplication", "VideoGame"])
    expect(data.offers).toEqual({ "@type": "Offer", price: "0", priceCurrency: "USD" })
    expect(JSON.stringify(data)).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("builds a three-level breadcrumb", () => {
    const data = breadcrumbJsonLd({
      origin: "https://eldoria.app",
      slug: "rivervale",
      title: "Rivervale",
    })
    const items = data.itemListElement as { item: string }[]
    expect(items.map((i) => i.item)).toEqual([
      "https://eldoria.app",
      "https://eldoria.app/world",
      "https://eldoria.app/world/rivervale",
    ])
  })
})
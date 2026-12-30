import { describe, expect, it } from "vitest"
import {
  audienceJsonLd,
  creativeWorkJsonLd,
  faqPageJsonLd,
  homepageVideoGameJsonLd,
  organizationJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from "@/lib/seo/json-ld"

describe("json-ld serialization", () => {
  it("escapes angle brackets so a script tag cannot close early", () => {
    const raw = serializeJsonLd({ name: "</script><script>alert(1)</script>" })
    expect(raw).not.toContain("</")
    expect(raw).toContain("\\u003c")
    expect(JSON.parse(raw).name).toBe("</script><script>alert(1)</script>")
  })

  it("builds a FAQPage and keeps VideoGame on the audience object", () => {
    const faq = faqPageJsonLd([
      {
        question: "How many turns are free?",
        answer: "Try 4 turns as a guest; a free account gets 12 turns a day.",
      },
    ])
    expect(faq["@type"]).toBe("FAQPage")
    expect(faq.mainEntity[0]?.acceptedAnswer.text).toMatch(/4 turns as a guest/)
    expect(faq.mainEntity[0]?.acceptedAnswer.text).toMatch(/12 turns a day/)
    const game = audienceJsonLd({
      origin: "https://eldoria.app",
      path: "/play/cozy-fantasy",
      name: "Cozy Fantasy RPG — Eldoria",
      description: "A free cozy fantasy RPG in the browser.",
    })
    expect(game["@type"]).toEqual(["WebApplication", "VideoGame"])
  })

  it("builds a CreativeWork without a rating or an offer", () => {
    const work = creativeWorkJsonLd({
      origin: "https://eldoria.app/",
      path: "/world/sunken-court",
      name: "The Sunken Court",
      description: "A tide-flooded palace.",
    })
    expect(work["@type"]).toBe("CreativeWork")
    expect(work.url).toBe("https://eldoria.app/world/sunken-court")
    expect(work.isPartOf).toEqual({ "@type": "WebSite", name: "Eldoria", url: "https://eldoria.app" })
    expect(JSON.stringify(work)).not.toMatch(/aggregateRating|offers|mature|nsfw|21\+/i)
  })

  it("builds homepage WebSite, Organization, and VideoGame graphs", () => {
    const origin = "https://eldoriarealms.app"
    const site = websiteJsonLd({
      origin,
      name: "Eldoria Realms",
      description: "Eldoria: a free AI fantasy RPG in your browser",
    })
    expect(site["@type"]).toBe("WebSite")
    expect(site.publisher).toMatchObject({ "@type": "Organization", name: "ValidatedHire" })
    const org = organizationJsonLd({ origin })
    expect(org["@type"]).toBe("Organization")
    expect(org.name).toBe("ValidatedHire")
    expect(org.owns).toMatchObject({ "@type": "WebSite", name: "Eldoria Realms", url: origin })
    const game = homepageVideoGameJsonLd({
      origin,
      name: "Eldoria Realms",
      description: "Eldoria: a free AI fantasy RPG you play in your browser.",
    })
    expect(game["@type"]).toBe("VideoGame")
    expect(game.offers).toMatchObject({ price: "0", priceCurrency: "USD" })
    expect(JSON.stringify([site, org, game])).not.toMatch(/mature|nsfw|21\+/i)
  })
})
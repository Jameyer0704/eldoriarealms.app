import { describe, expect, it } from "vitest"
import { audienceJsonLd, creativeWorkJsonLd, faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"

describe("json-ld serialization", () => {
  it("escapes angle brackets so a script tag cannot close early", () => {
    const raw = serializeJsonLd({ name: "</script><script>alert(1)</script>" })
    expect(raw).not.toContain("</")
    expect(raw).toContain("\\u003c")
    expect(JSON.parse(raw).name).toBe("</script><script>alert(1)</script>")
  })

  it("builds a FAQPage and keeps VideoGame on the audience object", () => {
    const faq = faqPageJsonLd([
      { question: "How many turns are free?", answer: "Twelve turns a day are free." },
    ])
    expect(faq["@type"]).toBe("FAQPage")
    expect(faq.mainEntity[0]?.acceptedAnswer.text).toMatch(/Twelve turns/)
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
})
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { pricingFaqs } from "@/lib/pricing/faq"

describe("pricing JSON-LD", () => {
  it("emits one sanitized FAQPage whose text matches the visible FAQ", () => {
    const faqs = pricingFaqs()
    const json = faqPageJsonLd(faqs.map((item) => ({ question: item.question, answer: item.answer })))
    expect(json["@type"]).toBe("FAQPage")
    expect(json.mainEntity).toHaveLength(5)
    expect(json.mainEntity.map((entity) => entity.name)).toEqual(faqs.map((item) => item.question))
    expect(json.mainEntity.map((entity) => entity.acceptedAnswer.text)).toEqual(faqs.map((item) => item.answer))
    const raw = serializeJsonLd(json)
    expect(raw).not.toContain("</")
    expect(raw).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(JSON.parse(raw)["@type"]).toBe("FAQPage")
    const page = readFileSync("app/pricing/page.tsx", "utf8")
    expect(page).toMatch(/serializeJsonLd\(faqPageJsonLd/)
    expect(page.match(/application\/ld\+json/g)).toHaveLength(1)
  })
})
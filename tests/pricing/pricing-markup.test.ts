import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("pricing mobile markup", () => {
  it("stacks the comparison on small screens and uses a tall FAQ trigger", () => {
    const compare = read("components/marketing/pricing-compare.tsx")
    expect(compare).toMatch(/md:hidden/)
    expect(compare).toMatch(/hidden md:block/)
    expect(compare).toMatch(/overflow-x-auto/)
    expect(compare).not.toMatch(/min-w-\[640px\]/)
    expect(compare).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const faq = read("components/marketing/pricing-faq.tsx")
    expect(faq).toMatch(/<details/)
    expect(faq).toMatch(/<summary/)
    expect(faq).toMatch(/min-h-\[44px\]/)
    expect(faq).toMatch(/text-base/)
    expect(faq).toMatch(/\[&::-webkit-details-marker\]:hidden/)
    expect(faq).not.toMatch(/dangerouslySetInnerHTML/)
    expect(faq).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const client = read("app/pricing/pricing-client.tsx")
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/<PricingCompare/)
    expect(client).toMatch(/<PricingFaq/)
    expect(client).not.toMatch(/min-w-\[640px\]/)

    const page = read("app/pricing/page.tsx")
    expect(page).toMatch(/pricingFaqs\(/)
    expect(page).toMatch(/serializeJsonLd\(faqPageJsonLd/)
    expect(page).not.toMatch(/"use client"/)
  })
})
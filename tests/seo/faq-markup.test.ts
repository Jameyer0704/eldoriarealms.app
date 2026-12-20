import { describe, expect, it } from "vitest"
import fs from "node:fs"

const banned = /mature|adult|nsfw|18\+|21\+|erotica|spicy/i

describe("faq markup", () => {
  it("exposes metadata, accordion, and links", () => {
    const page = fs.readFileSync("app/faq/page.tsx", "utf8")
    expect(page).toContain("publicPageMetadata")
    expect(page).toContain("faqPageJsonLd")
    expect(page).toContain("breadcrumbListJsonLd")
    expect(page).toContain("serializeJsonLd")
    expect(page).toContain("faqGuide")
    expect(page).toContain("<details")
    expect(page).toMatch(/min-h-11/)
    expect(page).toMatch(/text-base/)
    expect(page).toMatch(/overflow-x-hidden/)
    expect(page).toContain("signupRedirect")
    expect(page).toContain('href="/pricing"')
    expect(page).toContain("Back to Eldoria")
    expect(page).toContain('href="/"')
    expect(page).toContain("ChevronDown")
    expect(page).toMatch(/group-open:rotate-180/)
    expect(page).not.toMatch(/"use client"/)
    expect(page).not.toMatch(banned)

    const data = fs.readFileSync("lib/seo/faq-data.ts", "utf8")
    expect(data).not.toMatch(banned)

    const routes = fs.readFileSync("lib/seo/public-routes.ts", "utf8")
    expect(routes).toContain('"/faq"')

    const footer = fs.readFileSync("components/legal/site-footer.tsx", "utf8")
    expect(footer).toContain('href: "/faq"')
    expect(footer).toContain('label: "FAQ"')

    const pricing = fs.readFileSync("app/pricing/pricing-client.tsx", "utf8")
    expect(pricing).toContain('href="/faq"')
    expect(pricing).toContain("Help and players guide")
  })
})
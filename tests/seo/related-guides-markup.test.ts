import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("related guides markup", () => {
  it("stacks 44px links and a pricing link on realm and play pages", () => {
    const guides = read("components/marketing/related-guides.tsx")
    expect(guides).toMatch(/Explore More of Eldoria/)
    expect(guides).toMatch(/min-h-\[44px\]/)
    expect(guides).toMatch(/grid-cols-1/)
    expect(guides).toMatch(/overflow-x-hidden/)
    expect(guides).toMatch(/break-words/)
    expect(guides).toMatch(/href="\/pricing"/)
    expect(guides).toMatch(/See plans/)
    expect(guides).not.toMatch(/whitespace-nowrap/)
    expect(guides).not.toMatch(/@\/components\/ui\/button/)
    expect(guides).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const article = read("components/marketing/realm-article.tsx")
    expect(article).toMatch(/RelatedGuides/)
    expect(article).toMatch(/getRelatedContentForWorld/)
    expect(article.indexOf("Continue the tale")).toBeLessThan(article.indexOf("<RelatedGuides"))
    const landing = read("components/marketing/play-landing.tsx")
    expect(landing).toMatch(/RelatedGuides/)
    expect(landing).toMatch(/getRelatedContentForPlay/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/slug=\{page\.slug\}/)
    expect(read("lib/seo/related-links.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("components/marketing/lore-article.tsx")).not.toMatch(/RelatedGuides/)
  })
})
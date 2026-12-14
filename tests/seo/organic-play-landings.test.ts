import { describe, expect, it } from "vitest"
import {
  ORGANIC_PLAY_LANDINGS,
  ORGANIC_PLAY_SLUGS,
} from "@/lib/seo/organic-play-landings"
import { PUBLIC_SITEMAP_PATHS, allPublicSitemapPaths } from "@/lib/seo/public-routes"
import type { PlayLandingPage } from "@/lib/seo/play-landings"

function bodyWordCount(page: PlayLandingPage): number {
  const chunks: string[] = [page.lede, ...page.points]
  for (const section of page.sections ?? []) {
    if (section.heading) chunks.push(section.heading)
    chunks.push(...section.paragraphs)
  }
  for (const faq of page.faqs) {
    chunks.push(faq.answer)
  }
  return chunks.join(" ").split(/\s+/).filter(Boolean).length
}

describe("organic play landings", () => {
  it("registers eight SEO slugs with unique meta on the sitemap", () => {
    expect(ORGANIC_PLAY_LANDINGS.map((p) => p.slug)).toEqual([...ORGANIC_PLAY_SLUGS])
    const titles = new Set(ORGANIC_PLAY_LANDINGS.map((p) => p.title))
    const descriptions = new Set(ORGANIC_PLAY_LANDINGS.map((p) => p.description))
    const headings = new Set(ORGANIC_PLAY_LANDINGS.map((p) => p.heading))
    expect(titles.size).toBe(8)
    expect(descriptions.size).toBe(8)
    expect(headings.size).toBe(8)
    for (const page of ORGANIC_PLAY_LANDINGS) {
      expect(PUBLIC_SITEMAP_PATHS).toContain(page.path)
      expect(allPublicSitemapPaths()).toContain(page.path)
      expect(page.faqs.length).toBeGreaterThanOrEqual(3)
      expect(page.faqs.length).toBeLessThanOrEqual(5)
      expect(page.primaryCtaLabel).toBe("Start your story free")
      const blob = JSON.stringify(page)
      expect(blob).not.toMatch(/mature|nsfw|18\+|21\+/i)
    }
  })

  it("keeps 400–700 words of feature copy per page", () => {
    for (const page of ORGANIC_PLAY_LANDINGS) {
      const words = bodyWordCount(page)
      expect(words, page.slug).toBeGreaterThanOrEqual(400)
      expect(words, page.slug).toBeLessThanOrEqual(700)
    }
  })
})
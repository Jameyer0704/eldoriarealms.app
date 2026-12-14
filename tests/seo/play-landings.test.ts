import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { ORGANIC_PLAY_SLUGS } from "@/lib/seo/organic-play-landings"
import { PUBLIC_SITEMAP_PATHS, allPublicSitemapPaths } from "@/lib/seo/public-routes"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import { serializeJsonLd } from "@/lib/seo/json-ld"

const LEGACY_SLUGS = [
  "fantasy-romance",
  "solo-rpg",
  "gothic-romance",
  "cozy-fantasy",
  "dark-fantasy",
  "coop-rpg",
] as const

const ALL_PLAY_SLUGS = [...LEGACY_SLUGS, ...ORGANIC_PLAY_SLUGS] as const

describe("play landings", () => {
  it("registers fourteen unique PG-13 pages on real scenarios", () => {
    expect(PLAY_LANDINGS.map((page) => page.slug)).toEqual([...ALL_PLAY_SLUGS])
    const paths = PLAY_LANDINGS.map((page) => page.path)
    expect(new Set(paths).size).toBe(14)
    for (const page of PLAY_LANDINGS) {
      expect(page.path).toBe(`/play/${page.slug}`)
      expect(starterScenarioById(page.scenarioId)?.id).toBe(page.scenarioId)
      expect(page.faqs.length).toBeGreaterThanOrEqual(3)
      expect(page.points.length).toBeGreaterThanOrEqual(3)
      const blob = JSON.stringify(page)
      expect(blob).not.toMatch(/mature|nsfw|21\+/i)
      expect(blob).not.toMatch(/\d\s*stars|testimonial|only \d+ left/i)
      expect(PUBLIC_SITEMAP_PATHS).toContain(page.path)
    }
    expect(playLandingBySlug("missing")).toBeUndefined()
    expect(allPublicSitemapPaths().filter((p) => p.startsWith("/play/")).sort()).toEqual(
      [...ALL_PLAY_SLUGS].map((slug) => `/play/${slug}`).sort(),
    )
  })

  it("keeps the original fantasy-romance and solo-rpg paragraphs", () => {
    const romance = playLandingBySlug("fantasy-romance")
    expect(romance?.heading).toBe("A fantasy romance you play")
    expect(romance?.description).toMatch(/keep a story that remembers you/)
    expect(romance?.scenarioId).toBe("blackmere-castle")
    const solo = playLandingBySlug("solo-rpg")
    expect(solo?.heading).toBe("A solo tabletop RPG in your browser")
    expect(solo?.points[1]).toBe("Rolls are real. Failed checks change the scene.")
    expect(solo?.scenarioId).toBe("starfall-academy")
  })

  it("serializes FAQ JSON-LD from the dynamic route and does not keep the old pages", () => {
    const page = fs.readFileSync(path.join(process.cwd(), "app/play/[slug]/page.tsx"), "utf8")
    const landing = fs.readFileSync(path.join(process.cwd(), "components/marketing/play-landing.tsx"), "utf8")
    expect(page).toMatch(/generateStaticParams/)
    expect(page).toMatch(/dynamicParams = false/)
    expect(page).toMatch(/force-static/)
    expect(page).toMatch(/notFound\(\)/)
    expect(page).not.toMatch(/mature|nsfw|21\+/i)
    expect(landing).toMatch(/serializeJsonLd/)
    expect(landing).toMatch(/<details/)
    expect(landing).toMatch(/min-h-11/)
    expect(landing).not.toMatch(/dangerouslySetInnerHTML=\{\{ __html: JSON\.stringify/)
    expect(landing).not.toMatch(/mature|nsfw|21\+/i)
    expect(fs.existsSync(path.join(process.cwd(), "app/play/fantasy-romance/page.tsx"))).toBe(false)
    expect(fs.existsSync(path.join(process.cwd(), "app/play/solo-rpg/page.tsx"))).toBe(false)
    const shell = fs.readFileSync(path.join(process.cwd(), "components/marketing/public-shell.tsx"), "utf8")
    expect(shell).toMatch(/PageFrame/)
    expect(shell).toMatch(/PrimaryAction/)
    expect(landing).toMatch(/signupRedirect/)
    expect(landing).toMatch(/Play this tale|Start your story free/)
    const sample = PLAY_LANDINGS.find((item) => item.slug === "gothic-romance")
    expect(sample?.playLabel).toBe("Play The Sunken Court")
    expect(serializeJsonLd({ a: "<" })).toContain("\\u003c")
  })
})
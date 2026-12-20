import { describe, expect, it } from "vitest"
import {
  PUBLIC_SITEMAP_PATHS,
  ROBOTS_ALLOW,
  ROBOTS_DISALLOW,
  SEO_DESCRIPTION,
  allPublicSitemapPaths,
  publicPageMetadata,
  siteOriginFromEnv,
} from "@/lib/seo/public-routes"

describe("public seo routes", () => {
  it("lists the launch pages and no app surfaces", () => {
    expect([...PUBLIC_SITEMAP_PATHS]).toEqual([
      "/",
      "/pricing",
      "/faq",
      "/terms",
      "/privacy",
      "/refunds",
      "/content-policy",
      "/cookies",
      "/dmca",
      "/acceptable-use",
      "/ai-disclosure",
      "/affiliate-terms",
      "/worlds",
      "/guides",
      "/play/fantasy-romance",
      "/play/solo-rpg",
      "/play/gothic-romance",
      "/play/cozy-fantasy",
      "/play/dark-fantasy",
      "/play/coop-rpg",
      "/play/ai-fantasy-rpg",
      "/play/ai-romance-adventure-game",
      "/play/text-adventure-game-online",
      "/play/choose-your-own-adventure-romance",
      "/play/ai-dungeon-alternative",
      "/play/dnd-solo-campaign-ai",
      "/play/fantasy-story-game-for-women",
      "/play/cozy-fantasy-rpg-browser",
    ])
    expect(PUBLIC_SITEMAP_PATHS.join(" ")).not.toMatch(
      /\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\/|\/invite/,
    )
  })

  it("disallows private trees", () => {
    expect([...ROBOTS_DISALLOW]).toEqual([
      "/api/",
      "/admin/",
      "/game/",
      "/account",
      "/dev/",
      "/join/",
      "/invite/",
      "/adventures",
    ])
    expect([...ROBOTS_ALLOW]).toEqual(["/", "/s/"])
  })

  it("description is PG-13", () => {
    expect(SEO_DESCRIPTION).not.toMatch(/mature|nsfw|21\+/i)
    expect(SEO_DESCRIPTION).toBe("Eldoria: a free AI fantasy RPG in your browser")
  })

  it("adds lore urls without app surfaces", () => {
    const paths = allPublicSitemapPaths()
    expect(paths).not.toContain("/world")
    expect(paths).toContain("/worlds")
    expect(paths).toContain("/world/rivervale")
    expect(paths).toContain("/world/kael_rivervale")
    expect(paths).toContain("/world/sunken-court")
    expect(paths).toContain("/world/ironspire-heist")
    expect(paths).toContain("/world/blackmere-castle")
    expect(paths).toContain("/world/starfall-academy")
    expect(paths).toContain("/world/briarwood-mystery")
    expect(paths).toContain("/world/ashen-frontier")
    expect(paths).toContain("/world/silkwood")
    expect(paths).toContain("/play/fantasy-romance")
    expect(paths).toContain("/play/solo-rpg")
    expect(paths).toContain("/play/gothic-romance")
    expect(paths).toContain("/play/cozy-fantasy")
    expect(paths).toContain("/play/dark-fantasy")
    expect(paths).toContain("/play/coop-rpg")
    expect(paths).toContain("/play/ai-fantasy-rpg")
    expect(paths).toContain("/play/cozy-fantasy-rpg-browser")
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.join(" ")).not.toMatch(
      /\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\/|\/invite/,
    )
  })

  it("canonical for pricing is absolute", () => {
    const previous = process.env.BETTER_AUTH_URL
    process.env.BETTER_AUTH_URL = "https://eldoriarealms.app/"
    expect(siteOriginFromEnv()).toBe("https://eldoriarealms.app")
    const meta = publicPageMetadata({ title: "Pricing — Eldoria", path: "/pricing" })
    expect(meta.alternates).toEqual({ canonical: "https://eldoriarealms.app/pricing" })
    process.env.BETTER_AUTH_URL = previous
  })
})
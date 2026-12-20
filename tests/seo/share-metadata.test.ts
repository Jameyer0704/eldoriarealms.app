import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import robots from "@/app/robots"
import sitemap from "@/app/sitemap"
import { POSITIONING_LINE } from "@/lib/seo/positioning"
import { publicPageMetadata } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("share metadata", () => {
  it("uses the positioning line on the homepage, layout, and manifest", () => {
    expect(read("app/page.tsx")).toContain("POSITIONING_LINE")
    expect(read("app/layout.tsx")).toContain("POSITIONING_LINE")
    expect(read("app/manifest.ts")).toContain("POSITIONING_LINE")
    expect(POSITIONING_LINE).toBe("Eldoria: a free AI fantasy RPG in your browser")
    expect(read("components/game-lobby.tsx")).toContain("One world. <em>Your story.</em>")
    expect(read("app/page.tsx")).toContain("websiteJsonLd")
    expect(read("app/page.tsx")).toContain("organizationJsonLd")
    expect(read("app/page.tsx")).toContain("homepageVideoGameJsonLd")
    expect(read("components/marketing/explore-eldoria.tsx")).toContain("Explore Eldoria")
  })

  it("gives pricing, terms, worlds, and guides unique descriptions and an og image", () => {
    const pages = [
      ["app/pricing/page.tsx", "/pricing"],
      ["app/terms/page.tsx", "/terms"],
      ["app/worlds/page.tsx", "/worlds"],
      ["app/guides/page.tsx", "/guides"],
    ] as const
    const descriptions = pages.map(([file]) => {
      const source = read(file)
      expect(source).toMatch(/image:\s*true/)
      const match = source.match(
        /(?:description:\s*|DESCRIPTION =\s*\n\s*|DESCRIPTION =\s*)"([^"]+)"/,
      )
      expect(match, file).toBeTruthy()
      return match?.[1]
    })
    expect(new Set(descriptions).size).toBe(4)
    for (const description of descriptions) {
      expect(description).not.toBe(POSITIONING_LINE)
      expect(description).not.toMatch(/mature|nsfw|21\+/i)
    }
    const meta = publicPageMetadata({
      title: "Pricing — Eldoria",
      path: "/pricing",
      description: descriptions[0],
    })
    expect(meta.openGraph?.images).toEqual([
      expect.objectContaining({ url: "/og.png", width: 1200, height: 630 }),
    ])
    expect(meta.twitter?.images).toEqual(["/og.png"])
  })

  it("gives every public page an og and twitter image, and unique legal descriptions", () => {
    const bare = publicPageMetadata({ title: "FAQ — Eldoria", path: "/faq" })
    expect(bare.openGraph?.images).toEqual([
      expect.objectContaining({ url: "/og.png", width: 1200, height: 630 }),
    ])
    expect(bare.twitter?.images).toEqual(["/og.png"])
    const routeCard = publicPageMetadata({
      title: "Rivervale — Eldoria",
      path: "/world/rivervale",
      image: false,
    })
    expect(routeCard.openGraph).not.toHaveProperty("images")
    expect(routeCard.twitter).not.toHaveProperty("images")

    const legal = [
      "app/privacy/page.tsx",
      "app/refunds/page.tsx",
      "app/content-policy/page.tsx",
      "app/cookies/page.tsx",
      "app/dmca/page.tsx",
      "app/acceptable-use/page.tsx",
      "app/ai-disclosure/page.tsx",
      "app/affiliate-terms/page.tsx",
    ]
    const descriptions = legal.map((file) => {
      const source = read(file)
      const match = source.match(/description:\s*\n?\s*"([^"]+)"/)
      expect(match, file).toBeTruthy()
      return match?.[1]
    })
    expect(new Set(descriptions).size).toBe(legal.length)
    for (const description of descriptions) {
      expect(description).not.toBe(POSITIONING_LINE)
      expect(description).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("keeps account and game sessions out of the index", () => {
    expect(read("app/account/page.tsx")).toMatch(/robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/)
    expect(read("app/game/[sessionId]/page.tsx")).toMatch(
      /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/,
    )
    const robot = robots()
    const rule = Array.isArray(robot.rules) ? robot.rules[0] : robot.rules
    const disallow = Array.isArray(rule?.disallow) ? rule.disallow : [rule?.disallow]
    expect(disallow).toContain("/account")
    expect(disallow).toContain("/game/")
  })

  it("ships a favicon and an OG PNG under 300 KB", () => {
    expect(fs.existsSync(path.join(process.cwd(), "app/favicon.ico"))).toBe(true)
    const og = fs.statSync(path.join(process.cwd(), "public/og.png"))
    const generated = fs.statSync(path.join(process.cwd(), "app/opengraph-image.png"))
    expect(og.size).toBeLessThan(300 * 1024)
    expect(generated.size).toBeLessThan(300 * 1024)
    expect(og.size).toBeGreaterThan(10_000)
  })

  it("emits sitemap lastmod and allows the future share route", () => {
    const entries = sitemap()
    expect(entries.length).toBeGreaterThan(10)
    expect(entries.every((entry) => Boolean(entry.lastModified))).toBe(true)
    expect(entries.some((entry) => entry.url.endsWith("/worlds"))).toBe(true)
    expect(entries.some((entry) => entry.url.endsWith("/world"))).toBe(false)
    expect(entries.some((entry) => entry.url.endsWith("/world/rivervale"))).toBe(true)
    const robot = robots()
    const rule = Array.isArray(robot.rules) ? robot.rules[0] : robot.rules
    expect(rule?.allow).toEqual(["/", "/s/"])
  })
})

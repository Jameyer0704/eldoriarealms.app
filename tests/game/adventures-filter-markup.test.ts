import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("adventures filter markup", () => {
  it("keeps toolbar and routes iPhone-safe", () => {
    const toolbar = fs.readFileSync("components/game/adventures-toolbar.tsx", "utf8")
    expect(toolbar).toMatch(/text-base/)
    expect(toolbar).toMatch(/min-h-\[44px\]/)
    expect(toolbar).toContain("Search adventures")
    expect(toolbar).toContain("Clear filters")
    expect(toolbar).toMatch(/overflow-x-hidden/)
    expect(toolbar).toMatch(/flex-wrap/)
    expect(toolbar).not.toMatch(/md:text-sm/)
    expect(toolbar).not.toMatch(/@\/components\/ui\/input/)
    expect(toolbar).not.toMatch(/whitespace-nowrap/)
    expect(toolbar).not.toMatch(/min-w-\[640px\]/)

    const page = fs.readFileSync("app/adventures/page.tsx", "utf8")
    expect(page).toContain("force-dynamic")
    expect(page).not.toMatch(/"use client"/)

    const routes = fs.readFileSync("lib/seo/public-routes.ts", "utf8")
    expect(routes).toMatch(/ROBOTS_DISALLOW[\s\S]*"\/adventures"/)
    const sitemapSlice = routes.slice(
      routes.indexOf("PUBLIC_SITEMAP_PATHS"),
      routes.indexOf("ROBOTS_DISALLOW"),
    )
    expect(sitemapSlice).not.toMatch(/"\/adventures"/)

    const library = fs.readFileSync("components/game/campaign-library.tsx", "utf8")
    expect(library).toContain('href="/adventures"')
    expect(library).toContain("My Adventures")
  })
})
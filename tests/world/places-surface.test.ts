import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { lorePageBySlug } from "@/lib/world/lore-pages"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("place surfaces", () => {
  it("names three moods on a region page and does not add a button", () => {
    const page = lorePageBySlug("frosthold")
    expect(page?.places).toHaveLength(3)
    expect(page?.places?.map((place) => place.name)).toEqual([
      "The Iron Gate",
      "The Wolf Yard",
      "Scar Hall",
    ])
    const article = read("components/marketing/lore-article.tsx")
    expect(article).toMatch(/Places/)
    expect(article).toMatch(/Begin your tale/)
    expect(page?.places?.[0]?.hook).toBeTruthy()
    const silk = lorePageBySlug("silkwood")
    expect(silk?.related.some((link) => link.href.startsWith("/world/") && link.href !== "/world")).toBe(false)
  })

  it("wraps region chips and lists places in the map", () => {
    const map = read("components/world-map.tsx")
    expect(map).toMatch(/flex flex-wrap/)
    expect(map).toMatch(/placesInRegion|PLACES/)
    expect(map).not.toMatch(/overflow-x-auto/)
  })
})
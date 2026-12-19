import { describe, expect, it } from "vitest"

import { loadAuthoredLocations } from "@/lib/content/authored"
import { clearExploreCatalogCache, loadExploreShops, loadExploreTemplates } from "@/lib/game/explore/load-catalog"
import {
  clearExploreSceneCache,
  collectEmbeddedExploreValidationIssues,
  loadAllExploreScenes,
} from "@/lib/game/explore/load-scenes"

describe("Sage embedded explore blocks (batches 01–04)", () => {
  it("validates every embedded explore block against X-S schema", () => {
    const locations = loadAuthoredLocations()
    const issues = collectEmbeddedExploreValidationIssues(locations)
    if (issues.length > 0) {
      const report = issues
        .map((row) => `${row.locationId}: ${row.issues.join("; ")}`)
        .join("\n")
      expect(issues, `embedded explore validation failures:\n${report}`).toEqual([])
    }
    expect(issues).toEqual([])
  })

  it("indexes 33 explore scenes from authored locations", () => {
    clearExploreSceneCache()
    const locations = loadAuthoredLocations()
    const embedded = locations.filter(
      (loc) => (loc as { explore?: unknown }).explore !== undefined,
    )
    expect(embedded).toHaveLength(34)

    const { byLocationId } = loadAllExploreScenes({ locations })
    expect(byLocationId.size).toBeGreaterThanOrEqual(34)
    expect(byLocationId.get("loc-harbor-docks")?.locationId).toBe("loc-harbor-docks")
    expect(byLocationId.get("loc-privy-vault")?.combat?.bossId).toBe("boss-malcor")
  })

  it("loads shops and templates catalogs from content/eldoria/explore", () => {
    clearExploreCatalogCache()
    const shops = loadExploreShops()
    expect(shops.length).toBeGreaterThanOrEqual(8)
    expect(shops.some((shop) => shop.id === "shop-harbor-rope")).toBe(true)

    const templates = loadExploreTemplates()
    expect(templates.schema).toBe(1)
    expect(templates.templates.tavern?.walkable).toHaveLength(18)
    expect(templates.templates.shop?.sceneKey).toMatch(/^scene-template-/)
  })
})
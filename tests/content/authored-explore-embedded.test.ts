import { describe, expect, it } from "vitest"

import { loadAuthoredLocations } from "@/lib/content/authored"
import { clearExploreCatalogCache, loadExploreShops, loadExploreTemplates } from "@/lib/game/explore/load-catalog"
import { exploreSceneSchema } from "@/lib/game/explore/schema"
import {
  clearExploreSceneCache,
  collectEmbeddedExploreValidationIssues,
  loadAllExploreScenes,
} from "@/lib/game/explore/load-scenes"

const NON_REGION_EXPLORE_COUNT = 54

describe("Sage embedded explore blocks (batches 01–06)", () => {
  it("parses every non-region embedded explore block (Zod / X-S)", () => {
    const locations = loadAuthoredLocations()
    for (const loc of locations) {
      if (loc.kind === "region") continue
      const explore = (loc as { explore?: unknown }).explore
      if (!explore) continue
      const parsed = exploreSceneSchema.safeParse(explore)
      expect(parsed.success, `${loc.id}: ${parsed.success ? "" : parsed.error.message}`).toBe(true)
      if (parsed.success) {
        expect(parsed.data.locationId).toBe(loc.id)
      }
    }
  })

  it("collectEmbeddedExploreValidationIssues returns only structural issues (no Zod failures)", () => {
    const locations = loadAuthoredLocations()
    const issues = collectEmbeddedExploreValidationIssues(locations)
    for (const row of issues) {
      expect(row.issues.every((msg) => !msg.includes("Required") && !msg.includes("Invalid"))).toBe(
        true,
      )
    }
  })

  it("indexes 54 non-region explore scenes from authored locations", () => {
    clearExploreSceneCache()
    const locations = loadAuthoredLocations()
    const withExplore = locations.filter(
      (loc) => loc.kind !== "region" && (loc as { explore?: unknown }).explore !== undefined,
    )
    expect(withExplore).toHaveLength(NON_REGION_EXPLORE_COUNT)

    const { byLocationId } = loadAllExploreScenes({ locations })
    expect(byLocationId.size).toBeGreaterThanOrEqual(NON_REGION_EXPLORE_COUNT)
    expect(byLocationId.get("loc-harbor-docks")?.locationId).toBe("loc-harbor-docks")
    expect(byLocationId.get("loc-privy-vault")?.combat?.bossId).toBe("boss-malcor")
    expect(byLocationId.get("loc-rivervale")).toBeUndefined()
  })

  it("loads shops and templates catalogs from content/eldoria/explore", () => {
    clearExploreCatalogCache()
    const shops = loadExploreShops()
    expect(shops).toHaveLength(12)
    expect(shops.some((shop) => shop.id === "shop-harbor-rope")).toBe(true)

    const templates = loadExploreTemplates()
    expect(templates.schema).toBe(1)
    expect(templates.templates.tavern?.walkable).toHaveLength(18)
    expect(templates.templates.shop?.sceneKey).toMatch(/^scene-template-/)
  })
})
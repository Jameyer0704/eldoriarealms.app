import { describe, expect, it } from "vitest"
import {
  CREATOR_PREVIEW_MANIFEST,
  listShippedCreatorLayerIds,
  previewLayersForAppearance,
  resolveCreatorPreview,
} from "@/lib/character-creator/preview-manifest"
import { presetAppearance } from "@/lib/game/appearance"

describe("creator preview manifest", () => {
  it("lists shipped layer ids from the manifest", () => {
    const ids = listShippedCreatorLayerIds()
    expect(ids.length).toBeGreaterThan(10)
    expect(ids).toContain("body-feminine-athletic-base")
    expect(CREATOR_PREVIEW_MANIFEST.layers.outfits).toContain("outfit-court-gown")
  })

  it("resolves layers for a preset appearance", () => {
    const appearance = presetAppearance("enchantress")
    const { layers } = resolveCreatorPreview({
      appearance,
      hair: "Auburn",
      eyes: "Green",
      skinTone: "Warm beige",
      archetypeId: "enchantress",
    })
    expect(layers.bodyId).toMatch(/^body-/)
    expect(layers.outfitId).toMatch(/^outfit-/)
    expect(previewLayersForAppearance(appearance).hairFrontId).toBe("hair-loose-waves-long-front")
  })

  it("uses the archetype accessory until the player picks one, and None clears it", () => {
    const appearance = presetAppearance("enchantress")
    const base = {
      appearance,
      hair: "Auburn",
      eyes: "Green",
      skinTone: "Warm beige",
      archetypeId: "enchantress",
    }
    expect(resolveCreatorPreview(base).layers.accessoryIds).toEqual(["acc-circlet"])
    expect(resolveCreatorPreview({ ...base, accessoryId: "acc-scarf" }).layers.accessoryIds).toEqual(["acc-scarf"])
    expect(resolveCreatorPreview({ ...base, accessoryId: null }).layers.accessoryIds).toEqual([])
  })
})
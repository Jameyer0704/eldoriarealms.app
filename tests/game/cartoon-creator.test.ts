import { describe, expect, it } from "vitest"
import { defaultAppearanceForLegacyMeta, presetAppearance } from "@/lib/game/appearance"
import {
  colorsFromLegacyLook,
  creatorAssetPath,
  DEFAULT_CREATOR_LAYERS,
  hairFrontLayerId,
  outfitLayerId,
  resolveCreatorLayers,
  SHIPPED_CREATOR_ASSETS,
} from "@/lib/game/cartoon-creator"
import { playerCartoonVisual } from "@/lib/art/canonical-characters"
import fs from "node:fs"
import path from "node:path"

describe("cartoon creator layers", () => {
  it("maps attire and hair styles to shipped asset ids", () => {
    expect(hairFrontLayerId("loose-waves")).toBe("hair-loose-waves-long-front")
    expect(hairFrontLayerId("braided-crown")).toBe("hair-braided-crown-front")
    expect(outfitLayerId("court-gown")).toBe("outfit-court-gown")
    expect(outfitLayerId("travel-cloak")).toBe("outfit-travel-cloak")
    expect(outfitLayerId("silver-armor")).toBe(DEFAULT_CREATOR_LAYERS.outfitId)
  })

  it("resolves layers from appearance without extra stored fields", () => {
    const app = presetAppearance("enchantress")
    const layers = resolveCreatorLayers(app)
    expect(layers.bodyId).toBe("body-feminine-athletic-base")
    expect(layers.hairFrontId).toBeTruthy()
    expect(layers.outfitId).toBeTruthy()
  })

  it("maps legacy meta swatches to cartoon hex colors", () => {
    const colors = colorsFromLegacyLook("Warm beige", "Auburn", "Green")
    expect(colors.skinHex).toBe("#E8B48F")
    expect(colors.hairHex).toBe("#8A5A32")
    expect(colors.eyeHex).toBe("#5C7A4A")
  })

  it("gives old saves a default appearance object", () => {
    const app = defaultAppearanceForLegacyMeta()
    expect(app.lineage).toBeTruthy()
    expect(app.attire).toBeTruthy()
  })

  it("ships proof webp assets under 250kb", () => {
    const root = path.join(process.cwd(), "public/images/eldoria/cartoon/creator")
    for (const folder of ["body", "hair", "outfit"] as const) {
      for (const file of fs.readdirSync(path.join(root, folder))) {
        if (!file.endsWith(".webp")) continue
        const size = fs.statSync(path.join(root, folder, file)).size
        expect(size).toBeLessThan(250 * 1024)
        expect(creatorAssetPath(folder, file.replace(/\.webp$/, ""))).toMatch(
          `/images/eldoria/cartoon/creator/${folder}/`,
        )
      }
    }
    expect(SHIPPED_CREATOR_ASSETS.bodies.length).toBeGreaterThan(0)
  })

  it("wraps player summaries with cartoon style lock", () => {
    const line = playerCartoonVisual("tall elf with auburn hair")
    expect(line).toContain("premium cartoon fantasy")
    expect(line).toContain("auburn")
  })
})
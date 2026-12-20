import { describe, expect, it } from "vitest"
import { defaultAppearanceForLegacyMeta, presetAppearance } from "@/lib/game/appearance"
import {
  ACCESSORY_OPTIONS,
  bodyLayerId,
  colorsFromLegacyLook,
  creatorAssetPath,
  DEFAULT_CREATOR_LAYERS,
  hairFrontLayerId,
  outfitLayerId,
  resolveCreatorLayers,
  SHIPPED_CREATOR_ASSETS,
} from "@/lib/game/cartoon-creator"
import { CREATOR_OUTLINE_HEX } from "@/lib/game/hair-recolor"
import { playerCartoonVisual } from "@/lib/art/canonical-characters"
import fs from "node:fs"
import path from "node:path"

describe("cartoon creator layers", () => {
  it("maps presentation and attire to shipped asset ids", () => {
    expect(bodyLayerId("masculine", "athletic")).toBe("body-masculine-athletic-base")
    expect(bodyLayerId("androgynous", "willowy")).toBe("body-androgynous-slim-base")
    expect(hairFrontLayerId("braided-crown")).toBe("hair-braided-crown-front")
    expect(hairFrontLayerId("loose-waves")).toBe("hair-loose-waves-long-front")
    expect(hairFrontLayerId("long-straight")).toBe("hair-long-straight-front")
    expect(outfitLayerId("court-gown")).toBe("outfit-court-gown")
    expect(outfitLayerId("silver-armor")).toBe("outfit-armor-lite")
    expect(outfitLayerId("velvet-corset")).toBe("outfit-romance-evening")
  })

  it("resolves layers with optional accessories", () => {
    const app = presetAppearance("enchantress")
    const layers = resolveCreatorLayers(app, { accessoryId: ACCESSORY_OPTIONS[0]!.layerId })
    expect(layers.bodyId).toBe("body-feminine-athletic-base")
    expect(layers.accessoryIds).toEqual([ACCESSORY_OPTIONS[0]!.layerId])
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

  it("ships Lyra creator webp assets under public/assets below 250kb", () => {
    const root = path.join(process.cwd(), "public/assets/cartoon/creator")
    const counts = { body: 0, hair: 0, outfit: 0, accessory: 0 }
    for (const folder of ["body", "hair", "outfit", "accessory"] as const) {
      for (const file of fs.readdirSync(path.join(root, folder))) {
        if (!file.endsWith(".webp")) continue
        counts[folder] += 1
        const size = fs.statSync(path.join(root, folder, file)).size
        expect(size).toBeLessThan(250 * 1024)
        expect(creatorAssetPath(folder, file.replace(/\.webp$/, ""))).toBe(
          `/assets/cartoon/creator/${folder}/${file}`,
        )
      }
    }
    expect(counts.body).toBe(SHIPPED_CREATOR_ASSETS.bodies.length)
    expect(counts.hair).toBe(SHIPPED_CREATOR_ASSETS.hairFront.length)
    expect(counts.outfit).toBe(SHIPPED_CREATOR_ASSETS.outfits.length)
    expect(counts.accessory).toBe(SHIPPED_CREATOR_ASSETS.accessories.length)
    expect(fs.existsSync(path.join(root, "template/pose-template-keypoints.json"))).toBe(true)
  })

  it("uses plum outline token for hair recolor", () => {
    expect(CREATOR_OUTLINE_HEX).toBe("#2A1B33")
    expect(DEFAULT_CREATOR_LAYERS.outfitId).toBeTruthy()
  })

  it("wraps player summaries with cartoon style lock", () => {
    const line = playerCartoonVisual("tall elf with auburn hair")
    expect(line).toContain("premium cartoon fantasy")
    expect(line).toContain("auburn")
  })
})
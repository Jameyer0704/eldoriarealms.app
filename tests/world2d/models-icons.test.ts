import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  getItemIcon,
  ITEM_ICON_KEYS,
  MAPPED_CATALOG_ICON_IDS,
  resolveItemIconKey,
} from "@/lib/world2d/models/icons"

describe("item icon lookup", () => {
  it("resolves catalog ids, hyphen aliases, and unknown keys", () => {
    expect(getItemIcon("i_pear_blossom_comb").frame).toBe("icon-pearl-comb")
    expect(getItemIcon("i-harbor-lantern").frame).toBe("icon-harbor-lantern")
    expect(getItemIcon("archive_key").frame).toBe("icon-vault-key")
    expect(getItemIcon("icon-iron-sword").frame).toBe("icon-iron-sword")
    expect(getItemIcon("totally-unknown-relic").frame).toBe("icon-unknown")
    expect(resolveItemIconKey("steel-dagger")).toBe("icon-steel-dagger")
    expect(getItemIcon("i-brass-star-chart").frame).toBe("icon-star-chart")
    expect(getItemIcon("i-moonpetal-night-bloom").frame).toBe("icon-moonpetal")
    expect(getItemIcon("i-am-war-draught").frame).toBe("icon-war-elixir")
    expect(getItemIcon("longsword").frame).toBe("icon-iron-sword")
    expect(getItemIcon("shortbow").frame).toBe("icon-hunting-bow")
    expect(getItemIcon("i-ll-silver-hairpin").frame).toBe("icon-steel-dagger")
  })

  it("maps every authored catalog id onto a slice icon", () => {
    expect(MAPPED_CATALOG_ICON_IDS.length).toBe(134)
    for (const id of MAPPED_CATALOG_ICON_IDS) {
      const frame = getItemIcon(id).frame
      expect(ITEM_ICON_KEYS, id).toContain(frame)
      expect(frame, id).not.toBe("icon-unknown")
      expect(getItemIcon(id.replace(/-/g, "_")).frame).toBe(frame)
    }
  })

  it("always returns the shared atlas contract", () => {
    const icon = getItemIcon("i-leg-cindervow")
    expect(icon.atlasKey).toBe("eldoria-item-icons")
    expect(icon.atlasPng).toBe("/game/sprites/icons/item-icons.png")
    expect(icon.atlasJson).toBe("/game/sprites/icons/item-icons.json")
    expect(icon.frameSize).toBe(64)
    expect(ITEM_ICON_KEYS.length).toBeGreaterThanOrEqual(16)
  })

  it("ships the slice icon atlas files", () => {
    expect(existsSync(path.join(process.cwd(), "public/game/sprites/icons/item-icons.png"))).toBe(true)
    const atlas = JSON.parse(
      readFileSync(path.join(process.cwd(), "public/game/sprites/icons/item-icons.json"), "utf8"),
    ) as { frames: Record<string, { frame?: { w: number; h: number } }> }
    for (const key of ITEM_ICON_KEYS) {
      expect(atlas.frames[key]?.frame).toEqual(expect.objectContaining({ w: 64, h: 64 }))
    }
  })

  it("draws a distinct silhouette in every slice icon frame", async () => {
    const sharp = (await import("sharp")).default
    const atlas = JSON.parse(
      readFileSync(path.join(process.cwd(), "public/game/sprites/icons/item-icons.json"), "utf8"),
    ) as { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> }
    const sheet = path.join(process.cwd(), "public/game/sprites/icons/item-icons.png")
    for (const key of ITEM_ICON_KEYS) {
      const frame = atlas.frames[key].frame
      const { data } = await sharp(sheet)
        .extract({ left: frame.x, top: frame.y, width: frame.w, height: frame.h })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      let opaque = 0
      let minX = 64
      let minY = 64
      let maxX = -1
      let maxY = -1
      for (let y = 0; y < 64; y++) {
        for (let x = 0; x < 64; x++) {
          if (data[(y * 64 + x) * 4 + 3] <= 20) continue
          opaque++
          if (x < minX) minX = x
          if (y < minY) minY = y
          if (x > maxX) maxX = x
          if (y > maxY) maxY = y
        }
      }
      expect(opaque, key).toBeGreaterThan(40)
      expect(minX, `${key} left`).toBeGreaterThanOrEqual(1)
      expect(minY, `${key} top`).toBeGreaterThanOrEqual(1)
      expect(maxX, `${key} right`).toBeLessThanOrEqual(62)
      expect(maxY, `${key} bottom`).toBeLessThanOrEqual(62)
    }
  })
})

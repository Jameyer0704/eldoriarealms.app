import {
  CARTOON_LOCATION_SLUGS,
  cartoonLocationPlateUrl,
  defaultCartoonLayers,
  effectiveCartoonPlateVariant,
} from "@/components/scene/scene-plates"
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const LOC_DIR = path.join(process.cwd(), "public/assets/cartoon/locations")

describe("cartoon location plates (S2)", () => {
  it("ships 34 webp plates per art-direction §10.1f", () => {
    const files = fs.readdirSync(LOC_DIR).filter((f) => f.endsWith(".webp"))
    expect(files.length).toBe(34)
  })

  it("builds public URLs for each slug × variant", () => {
    for (const slug of CARTOON_LOCATION_SLUGS) {
      for (const variant of ["day", "dusk", "night"] as const) {
        const fileVariant = effectiveCartoonPlateVariant(slug, variant)
        const desktop = cartoonLocationPlateUrl(slug, variant, false)
        const mobile = cartoonLocationPlateUrl(slug, variant, true)
        expect(desktop).toMatch(/^\/assets\/cartoon\/locations\/location-/)
        expect(mobile).toMatch(/-mobile\.webp$/)
        expect(desktop).toContain(`-${fileVariant}`)
        expect(fs.existsSync(path.join(process.cwd(), "public", desktop))).toBe(true)
        expect(fs.existsSync(path.join(process.cwd(), "public", mobile))).toBe(true)
      }
    }
  })

  it("uses the day plate when a night asset is missing", () => {
    expect(cartoonLocationPlateUrl("starting-village", "night", false)).toBe(
      "/assets/cartoon/locations/location-harbor-docks-day.webp",
    )
    expect(cartoonLocationPlateUrl("harbor-estuary", "night", true)).toBe(
      "/assets/cartoon/locations/location-harbor-docks-day-mobile.webp",
    )
    expect(cartoonLocationPlateUrl("moon-garden", "night", false)).toContain("moon-garden-night")
  })

  it("defaults parallax stack to bg plate only", () => {
    const layers = defaultCartoonLayers("harbor-docks", "dusk", false)
    expect(layers.mid).toBeNull()
    expect(layers.fg).toBeNull()
    expect(layers.bg).toContain("harbor-docks-dusk")
  })
})
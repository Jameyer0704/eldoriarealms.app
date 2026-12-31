import { existsSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  ELDORIA_STATIC_PLATE_PATHS,
  eldoriaLocationPlatePath,
  eldoriaPortraitPath,
  normalizeTimeOfDay,
} from "@/lib/art/eldoria-plates"

const publicRoot = join(process.cwd(), "public")

describe("eldoria static plates", () => {
  it("commits all 30 WebP files at the documented paths", () => {
    expect(ELDORIA_STATIC_PLATE_PATHS).toHaveLength(30)
    for (const webPath of ELDORIA_STATIC_PLATE_PATHS) {
      const disk = join(publicRoot, webPath.replace(/^\//, ""))
      expect(existsSync(disk)).toBe(true)
      expect(statSync(disk).size).toBeGreaterThan(0)
    }
  })

  it("resolves Harbor Docks dawn, dusk, and night plates", () => {
    expect(eldoriaLocationPlatePath("loc_harbor_docks", "dawn")).toBe(
      "/images/eldoria/locations/location-harbor-docks-day.webp",
    )
    expect(eldoriaLocationPlatePath("loc_harbor_docks", "dusk")).toBe(
      "/images/eldoria/locations/location-harbor-docks-dusk.webp",
    )
    expect(eldoriaLocationPlatePath("loc_harbor_docks", "night")).toBe(
      "/images/eldoria/locations/location-harbor-docks-night.webp",
    )
  })

  it("resolves Moon Garden day and night plates", () => {
    expect(eldoriaLocationPlatePath("loc_moon_garden", "morning")).toBe(
      "/images/eldoria/locations/location-moon-garden-day.webp",
    )
    expect(eldoriaLocationPlatePath("loc_moon_garden", "night")).toBe(
      "/images/eldoria/locations/location-moon-garden-night.webp",
    )
  })

  it("maps evening to dusk buckets for plates", () => {
    expect(normalizeTimeOfDay("evening")).toBe("dusk")
    expect(eldoriaLocationPlatePath("loc_lantern_lark", "evening")).toBe(
      "/images/eldoria/locations/location-lantern-and-lark-night.webp",
    )
  })

  it("returns neutral portrait paths by npc slug", () => {
    expect(eldoriaPortraitPath("ysra-venn")).toBe(
      "/images/eldoria/portraits/portrait-ysra-venn-neutral.webp",
    )
    expect(eldoriaPortraitPath("kael_rivervale")).toBe(
      "/images/eldoria/portraits/portrait-kael-thornmantle-neutral.webp",
    )
    expect(eldoriaPortraitPath("nerissa-tide")).toBe(
      "/assets/cartoon/portraits/portrait-nerissa-solis-neutral.webp",
    )
  })

  it("keeps the moon garden day plate under the 250 KB budget", () => {
    const disk = join(publicRoot, "images/eldoria/locations/location-moon-garden-day.webp")
    expect(statSync(disk).size).toBeGreaterThan(0)
    expect(readFileSync(disk).byteLength).toBeLessThan(250 * 1024)
  })
})

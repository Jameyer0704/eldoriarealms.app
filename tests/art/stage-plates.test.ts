import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { allStageArtPaths, STAGE_LOCATION_SLUGS } from "@/lib/art/stage-catalog"
import { resolveStagePlate } from "@/lib/art/stage-plates"

const publicRoot = join(process.cwd(), "public")

describe("scene stage plates", () => {
  it("commits every catalogued stage asset", () => {
    for (const webPath of allStageArtPaths()) {
      const disk = join(publicRoot, webPath.replace(/^\//, ""))
      expect(existsSync(disk), webPath).toBe(true)
    }
  })

  it("resolves every shipped location for day, dusk, night, and rain without leaving the catalog", () => {
    for (const slug of STAGE_LOCATION_SLUGS) {
      for (const time of ["morning", "dusk", "night"] as const) {
        for (const weather of ["clear", "rain"] as const) {
          const plate = resolveStagePlate(slug, time, weather)
          expect(plate.src.startsWith("/images/eldoria/locations/location-")).toBe(true)
          expect(existsSync(join(publicRoot, plate.src.replace(/^\//, "")))).toBe(true)
          expect(plate.rain).toBe(weather === "rain")
        }
      }
    }
  })

  it("uses the dedicated Harbor dusk plate and grades dusk elsewhere", () => {
    expect(resolveStagePlate("loc_harbor_docks", "dusk").src).toBe(
      "/images/eldoria/locations/location-harbor-docks-dusk.webp",
    )
    const manor = resolveStagePlate("loc_maren_manor", "dusk")
    expect(manor.src).toBe("/images/eldoria/locations/location-maren-manor-day.webp")
    expect(manor.duskGrade).toBe(true)
  })

  it("falls back missing slugs to a shipped painted plate", () => {
    const missing = resolveStagePlate("loc_lantern_bridge", "night", "rain")
    expect(missing.fallback).toBe(true)
    expect(missing.src).toBe("/images/eldoria/locations/location-harbor-docks-night.webp")
    expect(existsSync(join(publicRoot, missing.src.replace(/^\//, "")))).toBe(true)

    const nonsense = resolveStagePlate("not-a-real-room", "afternoon")
    expect(nonsense.fallback).toBe(true)
    expect(nonsense.src).toBe("/images/eldoria/locations/location-harbor-docks-day.webp")
  })
})

import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

import {
  exploreLayerSrc,
  explorePlateTime,
  wrenExploreKeyToLayerStem,
} from "@/lib/game/explore/scene-layer-paths"

describe("explore scene layer paths", () => {
  it("maps Wren keys to Lyra layer stems (amendments)", () => {
    expect(wrenExploreKeyToLayerStem("scene-harbor-docks-sky-day", "sky", "day")).toBe(
      "location-harbor-docks-day-sky",
    )
    expect(wrenExploreKeyToLayerStem("location-harbor-docks-dusk", "mid", "dusk")).toBe(
      "location-harbor-docks-dusk-mid",
    )
    expect(wrenExploreKeyToLayerStem("scene-harbor-docks-fg", "fg", "night")).toBe(
      "location-harbor-docks-night-fg",
    )
  })

  it("serves mobile variants under 768px / Save-Data paths", () => {
    const stem = "location-harbor-docks-day-mid"
    expect(exploreLayerSrc(stem, false)).toBe(`/images/eldoria/cartoon/locations/layers/${stem}.webp`)
    expect(exploreLayerSrc(stem, true)).toBe(`/images/eldoria/cartoon/locations/layers/${stem}-mobile.webp`)
  })

  it("maps clock buckets to plate times", () => {
    expect(explorePlateTime("morning")).toBe("day")
    expect(explorePlateTime("dusk")).toBe("dusk")
    expect(explorePlateTime("night")).toBe("night")
  })

  it("ships Harbor Docks parallax layer files", () => {
    const root = path.join(process.cwd(), "public/images/eldoria/cartoon/locations/layers")
    for (const time of ["day", "dusk", "night"] as const) {
      for (const slot of ["sky", "mid", "fg"] as const) {
        const stem = `location-harbor-docks-${time}-${slot}`
        expect(fs.existsSync(path.join(root, `${stem}.webp`))).toBe(true)
        expect(fs.existsSync(path.join(root, `${stem}-mobile.webp`))).toBe(true)
      }
    }
  })
})
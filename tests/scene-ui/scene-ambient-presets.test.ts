import { ambientPresetsFor } from "@/components/scene/scene-ambient-presets"
import { describe, expect, it } from "vitest"

describe("scene ambient presets", () => {
  it("matches batch-09 harbor night stack", () => {
    expect(ambientPresetsFor("harbor-docks", "night")).toEqual([
      "lantern-flicker",
      "fog-low",
      "water-shimmer",
    ])
  })

  it("returns empty for unknown slug", () => {
    expect(ambientPresetsFor("unknown-place", "day")).toEqual([])
  })
})
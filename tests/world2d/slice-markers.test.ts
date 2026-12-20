import { describe, expect, it } from "vitest"
import {
  doorIconFrame,
  hotspotMarkerKind,
  inspectMarkerFrame,
  interactSparkleAnim,
  sliceMarkerAnimations,
  sliceMarkerVariant,
} from "@/lib/world2d/slice-markers"

describe("slice markers", () => {
  it("uses night frames at dusk and night", () => {
    expect(sliceMarkerVariant("afternoon")).toBe("day")
    expect(sliceMarkerVariant("dawn")).toBe("day")
    expect(sliceMarkerVariant("dusk")).toBe("night")
    expect(sliceMarkerVariant("night")).toBe("night")
    expect(doorIconFrame("night", false)).toBe("door-entrance-night")
    expect(doorIconFrame("day", true)).toBe("door-locked-day")
    expect(inspectMarkerFrame("night")).toBe("inspect-night")
    expect(interactSparkleAnim("day")).toBe("interact-sparkle-day")
  })

  it("registers the sparkle animations from the atlas", () => {
    const anims = sliceMarkerAnimations()
    expect(anims.map((a) => a.key).sort()).toEqual(["interact-sparkle-day", "interact-sparkle-night"])
    expect(anims[0]?.frames).toHaveLength(3)
  })

  it("picks door, inspect, and interact markers from hotspot actions", () => {
    expect(hotspotMarkerKind({ type: "door", defaultAction: "go_through" })).toBe("door")
    expect(hotspotMarkerKind({ type: "object", defaultAction: "inspect" })).toBe("inspect")
    expect(hotspotMarkerKind({ type: "container", defaultAction: "open" })).toBe("interact")
    expect(hotspotMarkerKind({ type: "npc", defaultAction: "talk" })).toBeNull()
  })
})

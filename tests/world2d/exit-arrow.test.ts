import { describe, expect, it } from "vitest"
import {
  exitArrowFrameForTile,
  exitArrowLabelOffset,
  shortenExitLabel,
} from "@/lib/world2d/exit-arrow"

describe("world2d exit arrows", () => {
  it("picks edge-facing frames from tile position", () => {
    expect(exitArrowFrameForTile(48, 53, 96, 54)).toBe("exit-arrow-down")
    expect(exitArrowFrameForTile(1, 20, 96, 54)).toBe("exit-arrow-left")
    expect(exitArrowFrameForTile(20, 1, 96, 54)).toBe("exit-arrow-up")
  })

  it("offsets labels away from the arrow glyph", () => {
    expect(exitArrowLabelOffset("exit-arrow-down", 0.5).y).toBeGreaterThan(0)
    expect(exitArrowLabelOffset("exit-arrow-left", 0.5).align).toBe("right")
  })

  it("shortens long warp labels deterministically", () => {
    const long = "Sail upriver to Rivervale and beyond the mist"
    expect(shortenExitLabel(long).endsWith("…")).toBe(true)
    expect(shortenExitLabel("Harbor Docks")).toBe("Harbor Docks")
  })
})
import { describe, expect, it } from "vitest"
import { exitArrowFrameForTile } from "@/lib/world2d/exit-arrow"

describe("world2d exit arrows", () => {
  it("picks edge-facing frames from tile position", () => {
    expect(exitArrowFrameForTile(48, 53, 96, 54)).toBe("exit-arrow-down")
    expect(exitArrowFrameForTile(1, 20, 96, 54)).toBe("exit-arrow-left")
    expect(exitArrowFrameForTile(20, 1, 96, 54)).toBe("exit-arrow-up")
  })
})
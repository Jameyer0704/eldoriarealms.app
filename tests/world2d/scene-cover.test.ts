import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  WORLD2D_SCENE_COVER_COLOR,
  paintWorld2dSceneCover,
} from "@/lib/world2d/player/scene-cover"

const src = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d region remount cover", () => {
  it("keeps the previous frame when the canvas can be copied", () => {
    const calls: string[] = []
    const cover = {
      width: 0,
      height: 0,
      getContext: () => ({
        drawImage: () => {
          calls.push("frame")
        },
        fillRect: () => {
          calls.push("color")
        },
        getImageData: () => ({ data: new Uint8ClampedArray([12, 24, 36, 255]) }),
        fillStyle: "",
      }),
    }
    const source = { width: 64, height: 32 }
    expect(paintWorld2dSceneCover(cover, source)).toBe("frame")
    expect(calls).toEqual(["frame"])
    expect(cover.width).toBe(64)
    expect(cover.height).toBe(32)
  })

  it("paints a cover color when the previous canvas is missing or blank", () => {
    const calls: string[] = []
    const cover = {
      width: 80,
      height: 40,
      getContext: () => ({
        drawImage: () => {
          calls.push("frame")
        },
        fillRect: () => {
          calls.push("color")
        },
        getImageData: () => ({ data: new Uint8ClampedArray([0, 0, 0, 0]) }),
        fillStyle: "",
      }),
    }
    expect(paintWorld2dSceneCover(cover, null)).toBe("color")
    expect(paintWorld2dSceneCover(cover, { width: 80, height: 40 })).toBe("color")
    expect(calls).toContain("color")
    expect(WORLD2D_SCENE_COVER_COLOR).toBe("#1a1f28")
  })

  it("holds the cover across region remount until the next scene renders", () => {
    expect(src).toContain("paintWorld2dSceneCover")
    expect(src).toContain("holdWorld2dSceneCover")
    expect(src).toContain("releaseWorld2dSceneCover")
    expect(src).toMatch(/holdWorld2dSceneCover\(\)[\s\S]*phaserGame\?\.destroy\(true\)/)
    expect(src).toContain("POST_RENDER")
    expect(src).toContain("canvasShowsWorld2dScene")
    expect(src).toContain("preserveDrawingBuffer")
    expect(src).toContain('data-testid="world2d-scene-cover"')
  })

  it("freezes the live frame before the travel fade and keeps that frame", () => {
    expect(src).toContain("freezeWorld2dSceneCover")
    expect(src).toMatch(/freezeWorld2dSceneCover\(\)[\s\S]*onDoorTravel/)
    expect(src).toContain("coverFrameHeld")
  })
})

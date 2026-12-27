import { describe, expect, it } from "vitest"
import {
  MIN_ACCEPTABLE_FPS,
  pixelRatioForViewport,
  renderScaleForViewport,
} from "@/lib/world2d/player/performance"

describe("world2d viewport fps budget", () => {
  it("keeps the phone pixel ratio and lowers fill cost at 1440 CSS pixels", () => {
    expect(MIN_ACCEPTABLE_FPS).toBe(55)
    expect(pixelRatioForViewport(390, 2)).toBe(1.5)
    expect(pixelRatioForViewport(1440, 2)).toBe(1)
    expect(renderScaleForViewport(390, 2)).toBe(1.5)
    expect(renderScaleForViewport(1440, 1)).toBe(0.55)
  })
})

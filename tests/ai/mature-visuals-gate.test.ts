import { describe, expect, it } from "vitest"
import {
  MATURE_EXPLICIT_IMAGES_ENABLED,
  matureVisualsAllowed,
} from "@/lib/ai/mature-visuals-gate"

describe("matureVisualsAllowed", () => {
  it("explicit images are always off in this release", () => {
    expect(MATURE_EXPLICIT_IMAGES_ENABLED).toBe(false)
    expect(matureVisualsAllowed({})).toBe(false)
    expect(
      matureVisualsAllowed({
        MATURE_VISUALS_ENABLED: "1",
        LEGAL_GATE_MATURE_VISUALS: "signed-off",
      }),
    ).toBe(false)
  })
})
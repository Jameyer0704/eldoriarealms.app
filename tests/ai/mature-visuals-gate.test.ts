import { describe, expect, it } from "vitest"
import { matureVisualsAllowed } from "@/lib/ai/mature-visuals-gate"

describe("matureVisualsAllowed", () => {
  it("is false by default", () => {
    expect(matureVisualsAllowed({})).toBe(false)
    expect(matureVisualsAllowed({ MATURE_VISUALS_ENABLED: "1" })).toBe(false)
  })

  it("is true only when both env gates are set", () => {
    expect(
      matureVisualsAllowed({
        MATURE_VISUALS_ENABLED: "1",
        LEGAL_GATE_MATURE_VISUALS: "signed-off",
      }),
    ).toBe(true)
  })
})
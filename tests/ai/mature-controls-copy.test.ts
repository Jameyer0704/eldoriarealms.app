import { describe, expect, it } from "vitest"
import { MATURE_CONTROLS_COPY } from "@/lib/ai/mature-controls-copy"

describe("mature controls copy", () => {
  it("says 18+ and never 21+", () => {
    const blob = JSON.stringify(MATURE_CONTROLS_COPY)
    expect(blob).toMatch(/18\+/)
    expect(blob).not.toMatch(/21\+/)
    expect(blob).not.toMatch(/21 years/i)
  })
})
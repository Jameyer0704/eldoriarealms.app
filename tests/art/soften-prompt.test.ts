import { describe, expect, it } from "vitest"
import { isRetryableArtFailure, softenArtPrompt } from "@/lib/art/soften-prompt"

describe("softenArtPrompt", () => {
  it("softens edgy tokens for retry", () => {
    const out = softenArtPrompt("rogue in leather alley night mist threatening")
    expect(out.toLowerCase()).toContain("wholesome")
    expect(out.toLowerCase()).not.toContain("threatening")
  })

  it("treats empty image and timeouts as retryable", () => {
    expect(isRetryableArtFailure("empty_image")).toBe(true)
    expect(isRetryableArtFailure("timeout", 504)).toBe(true)
    expect(isRetryableArtFailure("OPENROUTER_NOT_CONFIGURED")).toBe(false)
  })
})
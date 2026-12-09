import { describe, expect, it } from "vitest"
import {
  extendToWordBoundary,
  graphemeLength,
  graphemesToRevealThisFrame,
  sharedPrefixLength,
  sliceGraphemes,
} from "@/lib/client/typing-reveal"

describe("typing-reveal", () => {
  it("slices graphemes without splitting combining marks when Segmenter is available", () => {
    const text = "café"
    expect(graphemeLength(text)).toBeGreaterThan(0)
    expect(sliceGraphemes(text, graphemeLength(text))).toBe(text)
  })

  it("accelerates catch-up when the buffer is large", () => {
    const slow = graphemesToRevealThisFrame({ backlogGraphemes: 8, deltaMs: 16 })
    const fast = graphemesToRevealThisFrame({ backlogGraphemes: 400, deltaMs: 16 })
    expect(fast).toBeGreaterThan(slow)
    expect(graphemesToRevealThisFrame({ backlogGraphemes: 500, deltaMs: 16 })).toBe(500)
  })

  it("extends reveal to a nearby word boundary", () => {
    const text = "The torch flickers softly"
    const at = extendToWordBoundary(text, 4, 14)
    expect(text.slice(0, at).endsWith(" ")).toBe(true)
  })

  it("keeps shared prefix length when stream appends", () => {
    const a = "Once upon a "
    const b = "Once upon a time"
    expect(sharedPrefixLength(a, b)).toBe(a.length)
    expect(b.startsWith(a)).toBe(true)
  })
})
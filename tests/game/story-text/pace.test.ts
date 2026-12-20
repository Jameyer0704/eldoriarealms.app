import { describe, expect, it } from "vitest"
import { visiblePaceCount } from "@/lib/game/story-text/pace"

describe("visiblePaceCount", () => {
  it("reveals all blocks when reduced motion is preferred", () => {
    expect(
      visiblePaceCount({
        blockCount: 5,
        streaming: false,
        reducedMotion: true,
        elapsedMs: 0,
      }),
    ).toBe(5)
  })

  it("reveals all blocks while streaming", () => {
    expect(
      visiblePaceCount({
        blockCount: 4,
        streaming: true,
        reducedMotion: false,
        elapsedMs: 0,
      }),
    ).toBe(4)
  })

  it("staggers blocks after the stream completes", () => {
    expect(
      visiblePaceCount({
        blockCount: 8,
        streaming: false,
        reducedMotion: false,
        elapsedMs: 0,
      }),
    ).toBe(1)
    expect(
      visiblePaceCount({
        blockCount: 8,
        streaming: false,
        reducedMotion: false,
        elapsedMs: 1350,
      }),
    ).toBe(8)
  })
})
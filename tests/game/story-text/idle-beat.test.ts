// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { StoryBeatView } from "@/components/story-text/story-beat-view"
import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { portraitFallbackChain, slugFromDisplayName } from "@/components/bonds/cartoon-portrait"

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it("does not run a render loop after the last story block", () => {
  vi.useFakeTimers()
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  const container = document.createElement("div")
  const root = createRoot(container)
  try {
    const narration = "First.\n\nSecond.\n\nThird."
    const idleTimers = vi.getTimerCount()
    React.act(() => root.render(React.createElement(StoryBeatView, { narration })))
    React.act(() => vi.advanceTimersByTime(1600))
    expect(container.textContent).toContain("Third.")
    expect(vi.getTimerCount()).toBe(idleTimers)
  } finally {
    React.act(() => root.unmount())
  }
})

it("uses the shipped portrait for a first-name attribution", () => {
  expect(slugFromDisplayName("Ysra")).toBe("ysra-venn")
  expect(slugFromDisplayName("Orren Vale")).toBe("orren-vale")
  expect(slugFromDisplayName("New speaker")).toBe("new-speaker")
  expect(boardPortraitSrc("Ysra")).toBe("/assets/cartoon/portraits/portrait-ysra-venn-neutral.webp")
  const painted = "/images/eldoria/portraits/portrait-seraphine-dumont-neutral.webp"
  expect(boardPortraitSrc("sera_llerivalen", "warm")).toBe(painted)
  expect(portraitFallbackChain("seraphine", "warm")).toEqual([painted])
})

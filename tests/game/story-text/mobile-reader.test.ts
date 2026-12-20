// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import { StoryBeatView } from "@/components/story-text/story-beat-view"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { READER_PREFS_KEY } from "@/lib/game/reader-preferences"

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it("keeps the reader and controls in sync even when local storage is blocked", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const blocked = () => {
    throw new DOMException("Storage is disabled", "SecurityError")
  }
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked })
  function Controls() {
    const { setFontSize, setLineComfort } = useReaderPreferences()
    return React.createElement("button", {
      onClick: () => {
        setFontSize("xl")
        setLineComfort("relaxed")
      },
    })
  }
  function Passage() {
    const { prefs } = useReaderPreferences()
    return `${prefs.fontSize} ${prefs.lineComfort}`
  }
  const container = document.createElement("div")
  const root = createRoot(container)
  try {
    React.act(() =>
      root.render(
        React.createElement(
          React.Fragment,
          null,
          React.createElement(Controls),
          React.createElement(Passage),
        ),
      ),
    )
    React.act(() => container.querySelector("button")!.click())
    expect(container.textContent).toBe("xl relaxed")
    React.act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: READER_PREFS_KEY, newValue: null }))
    })
    expect(container.textContent).toBe("base normal")
  } finally {
    React.act(() => root.unmount())
  }
})

it("stops scheduling work after the last paragraph appears", () => {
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
    React.act(() =>
      root.render(React.createElement(StoryBeatView, { narration: "First.\n\nSecond." })),
    )
    const [first, second] = container.querySelectorAll("p")
    expect(first.parentElement!.className).not.toBe(second.parentElement!.className)
    React.act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(first.parentElement!.className).toBe(second.parentElement!.className)
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    React.act(() => root.unmount())
  }
})

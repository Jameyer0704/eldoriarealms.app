// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"
import { useIosVisualViewport } from "@/lib/client/use-ios-visual-viewport"

function Viewport() {
  useIosVisualViewport()
  return null
}

it("batches keyboard and toolbar changes per frame and cancels pending updates on exit", () => {
  vi.useFakeTimers()
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("innerHeight", 840)
  const viewport = Object.assign(new EventTarget(), { height: 840, offsetTop: 0 })
  vi.stubGlobal("visualViewport", viewport)
  const root = createRoot(document.createElement("div"))
  const style = document.documentElement.style
  try {
    React.act(() => root.render(React.createElement(Viewport)))
    vi.advanceTimersByTime(20)
    const set = vi.spyOn(style, "setProperty")
    viewport.height = 600
    viewport.dispatchEvent(new Event("resize"))
    viewport.height = 490
    viewport.offsetTop = 10
    viewport.dispatchEvent(new Event("scroll"))
    window.dispatchEvent(new Event("resize"))
    expect(set).not.toHaveBeenCalled()
    vi.advanceTimersByTime(20)
    expect(set).toHaveBeenCalledTimes(3)
    expect(style.getPropertyValue("--app-height")).toBe("490px")
    expect(style.getPropertyValue("--ios-keyboard-offset")).toBe("340px")
    viewport.dispatchEvent(new Event("resize"))
  } finally {
    React.act(() => root.unmount())
    vi.advanceTimersByTime(20)
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
  expect(style.getPropertyValue("--app-height")).toBe("")
})

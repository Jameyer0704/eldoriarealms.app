// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { ExploreStage } from "@/components/explore/explore-stage"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

const scene = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
const act = React.act
let root: ReturnType<typeof createRoot>
let band: HTMLElement

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width"),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  root = createRoot(document.body.appendChild(document.createElement("div")))
  act(() => root.render(React.createElement(ExploreStage, { scene })))
  band = document.querySelector("[data-read]")!
})

afterEach(() => {
  act(() => root.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function move(pointerType: string, x: number) {
  band.dispatchEvent(new PointerEvent("pointermove", { pointerType, clientX: x, clientY: 100, bubbles: true }))
}

it("ignores touch drags and batches mouse parallax to one layout read per frame", () => {
  const rect = vi.spyOn(band, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 400))
  act(() => {
    for (let i = 0; i < 12; i++) move("touch", i)
    vi.advanceTimersByTime(20)
  })
  expect(rect).not.toHaveBeenCalled()
  act(() => {
    move("mouse", 500)
    move("mouse", 600)
    vi.advanceTimersByTime(20)
  })
  expect(rect).toHaveBeenCalledTimes(1)
  const stack = band.querySelector<HTMLElement>("[data-layer=mid]")!.parentElement!
  expect(stack.style.getPropertyValue("--pan-x")).toBe("3px")
})

it("keeps timing local, starts each walk at the last cell and cancels on unmount", () => {
  const stepRight = () => {
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" })))
    act(() => vi.advanceTimersByTime(1000))
  }
  const position = () => band.querySelector<HTMLElement>('[data-testid="explore-avatar"]')!.parentElement!.style.transform
  stepRight()
  expect(document.documentElement.style.getPropertyValue("--explore-step-ms")).toBe("")
  const first = position()
  expect(first).toContain("translate3d")
  stepRight()
  expect(position()).not.toBe(first)
  const onArriveAtHotspot = vi.fn()
  act(() => root.render(React.createElement(ExploreStage, { scene, onArriveAtHotspot })))
  act(() => band.querySelector<HTMLButtonElement>('button[aria-label$=", door"]')!.click())
  act(() => root.render(null))
  act(() => vi.runAllTimers())
  expect(onArriveAtHotspot).not.toHaveBeenCalled()
})

it("honors changes to Save-Data independently of the desktop viewport", () => {
  const connection = Object.assign(new EventTarget(), { saveData: true })
  vi.stubGlobal("navigator", { connection })
  act(() => root.render(React.createElement(ExploreStage, { scene, key: "constrained" })))
  const source = document.querySelector<HTMLSourceElement>("[data-layer=mid] source")!
  expect(source.media).toBe("all")
  expect(source.srcset).toContain("-mobile.webp")
  connection.saveData = false
  act(() => connection.dispatchEvent(new Event("change")))
  expect(source.media).toBe("(max-width: 767px)")
})

it("moves through intermediate cells without rendering the board on each step", () => {
  const render = vi.fn()
  act(() => root.render(React.createElement(React.Profiler, { id: "explore", onRender: render },
    React.createElement(ExploreStage, { scene }),
  )))
  const plane = document.querySelector<HTMLButtonElement>('[aria-label="Walk in scene"]')!
  vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 390, 220))
  act(() => plane.dispatchEvent(new MouseEvent("click", { clientX: 320, clientY: 132, bubbles: true })))
  const track = document.querySelector<HTMLElement>('[data-testid="explore-avatar"]')!.parentElement!
  const start = track.style.transform
  render.mockClear()
  act(() => vi.advanceTimersByTime(180))
  expect(track.style.transform).not.toBe(start)
  expect(render).not.toHaveBeenCalled()
})

// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))
vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreState: vi.fn().mockResolvedValue({}),
  patchExploreCombat: vi.fn().mockResolvedValue(undefined),
}))

const docks = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))

let root: ReturnType<typeof createRoot>

function avatarPos() {
  const avatar = document.querySelector<HTMLElement>('[data-testid="explore-avatar"]')
  expect(avatar).toBeTruthy()
  return [avatar!.style.left, avatar!.style.top]
}

function dispatchKey(target: EventTarget, init: KeyboardEventInit) {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(390)
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(320)
  root = createRoot(document.body.appendChild(document.createElement("div")))
  act(() =>
    root.render(
      createElement(ExploreBoardMount, {
        sessionId: "session",
        scene: docks,
        storyMemory: {},
        allowMature: false,
        persistProgress: false,
        onSubmitExploreTurn: vi.fn().mockResolvedValue(undefined),
      }),
    ),
  )
})

afterEach(() => {
  act(() => root.unmount())
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe("classic explore board world keys", () => {
  it("does not move the hero or eat letters while typing in the action box", () => {
    const box = document.body.appendChild(document.createElement("textarea"))
    box.setAttribute("aria-label", "Player action")
    box.focus()
    const start = avatarPos()

    const typed: string[] = []
    for (const key of ["w", "a", "s", "d", " ", "w", "a", "s", " ", "s", "a", "d", " ", "d", "a", "d"]) {
      const event = dispatchKey(box, { key })
      expect(event.defaultPrevented).toBe(false)
      if (key.length === 1) typed.push(key)
    }
    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(typed.join("")).toBe("wasd was sad dad")
    expect(avatarPos()).toEqual(start)
  })

  it("ignores keys from input, select, contenteditable, and data-no-world-keys", () => {
    const start = avatarPos()
    const input = document.body.appendChild(document.createElement("input"))
    input.setAttribute("aria-label", "Pinned fact")
    const select = document.body.appendChild(document.createElement("select"))
    const editable = document.body.appendChild(document.createElement("div"))
    editable.setAttribute("contenteditable", "true")
    editable.tabIndex = 0
    const region = document.body.appendChild(document.createElement("div"))
    region.setAttribute("data-no-world-keys", "")
    const nested = region.appendChild(document.createElement("button"))

    for (const target of [input, select, editable, nested]) {
      target.focus()
      const event = dispatchKey(target, { key: "a" })
      expect(event.defaultPrevented).toBe(false)
    }
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(avatarPos()).toEqual(start)
  })

  it("does not preventDefault when a modifier is held or the event is composing", () => {
    const start = avatarPos()
    document.body.focus()
    for (const init of [
      { key: "a", metaKey: true },
      { key: "a", ctrlKey: true },
      { key: "a", altKey: true },
      { key: "a", isComposing: true },
    ] satisfies KeyboardEventInit[]) {
      const event = dispatchKey(window, init)
      expect(event.defaultPrevented).toBe(false)
    }
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(avatarPos()).toEqual(start)
  })

  it("runs two cells with Shift held and no field focused", () => {
    const start = avatarPos()
    document.body.focus()
    const event = dispatchKey(window, { key: "D", shiftKey: true })
    expect(event.defaultPrevented).toBe(true)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(avatarPos()).not.toEqual(start)
  })

  it("ignores Shift+letter while a field is focused", () => {
    const start = avatarPos()
    const input = document.createElement("input")
    document.body.appendChild(input)
    input.focus()
    const event = dispatchKey(input, { key: "D", shiftKey: true })
    expect(event.defaultPrevented).toBe(false)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(avatarPos()).toEqual(start)
    input.remove()
  })

  it("still walks on WASD when no field is focused", () => {
    const start = avatarPos()
    document.body.focus()
    const event = dispatchKey(window, { key: "a" })
    expect(event.defaultPrevented).toBe(true)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(avatarPos()).not.toEqual(start)
  })
})

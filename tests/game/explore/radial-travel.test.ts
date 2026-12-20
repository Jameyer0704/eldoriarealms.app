// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { patchExploreState } from "@/app/actions/explore-state-actions"
import DevExplorePage from "@/app/dev/explore/page"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { ExploreStage } from "@/components/explore/explore-stage"
import {
  clearExploreActionIdempotencyCache,
  resolveExplorePlayerAction,
} from "@/lib/game/explore/action-resolve"
import {
  exploreActionRequestSchema,
  validateExplorePlayerAction,
} from "@/lib/game/explore/action-validate"
import type { ActionResult, ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { snapToNearestWalkable } from "@/lib/game/explore/path"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { parseDMResponse } from "@/lib/game/response-parser"
import { resolveMapArrival, travelGuidance } from "@/lib/game/world-view"
import { parseDmStreamFields } from "@/lib/security/request-body"

const { push } = vi.hoisted(() => ({ push: vi.fn() }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))
vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreState: vi.fn().mockResolvedValue({}),
  patchExploreCombat: vi.fn().mockResolvedValue(undefined),
}))

let root: ReturnType<typeof createRoot>
const docks = sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))
const tavern = docks.exits.find((e) => e.to === "loc-lantern-lark")!
const action = vi.fn<(req: ExploreActionRequest) => ActionResult>()
const turn = vi.fn<(req: ExploreActionRequest, hint: string) => Promise<void>>()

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
  action.mockImplementation((req) => resolveExplorePlayerAction(req, docks))
  turn.mockResolvedValue(undefined)
  vi.stubGlobal("fetch", async (url: string, opts: RequestInit) => {
    expect(url).toBe("/api/explore/action")
    const req = exploreActionRequestSchema.parse(JSON.parse(String(opts.body)))
    return Response.json(action(req))
  })
})

afterEach(() => {
  act(() => root.unmount())
  document.body.replaceChildren()
  clearExploreActionIdempotencyCache()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function renderBoard(storyMemory: Record<string, unknown> = {}, disabled = false) {
  act(() =>
    root.render(
      createElement(ExploreBoardMount, {
        sessionId: "session",
        scene: docks,
        storyMemory,
        allowMature: false,
        disabled,
        onSubmitExploreTurn: turn,
      }),
    ),
  )
}

function button(label: string) {
  return [...document.querySelectorAll("button")].find(
    (el) => el.getAttribute("aria-label") === label || el.textContent === label,
  )
}

async function enter(label: string) {
  const door = button(`${label}, door`)
  expect(door, label).toBeDefined()
  act(() => {
    door!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  })
  await act(async () => {
    button("Go through")!.click()
  })
}

describe("radial travel", () => {
  it.each(["Salt Market", "Moon Garden", "Tide Observatory"])(
    "carries the %s trip through stream parsing and records the departure with existing saves",
    async (name) => {
      const saved = {
        explore: { pos: { "loc-lantern-lark": { x: 0.2, y: 0.7 } }, takenLoot: ["old"] },
      }
      renderBoard(saved)
      act(() => button(`${name}, door`)!.click())
      await act(async () => {
        button("Go through")!.click()
      })
      expect(action).toHaveBeenCalledTimes(1)
      expect(turn).toHaveBeenCalledTimes(1)
      const [req, hint] = turn.mock.calls[0]!
      const parsed = parseDmStreamFields({ sessionId: "session", action: hint, exploreAction: req })
      if (!parsed.ok) throw new Error(parsed.error)
      const throughStream = exploreActionRequestSchema.parse(parsed.body.exploreAction)
      const checked = validateExplorePlayerAction(throughStream, docks)
      if (!checked.ok) throw new Error(checked.reason)
      expect(checked.hotspot?.label).toBe(name)
      expect(hint).toBe(buildExploreCanonicalSentence(docks, throughStream.action, checked.hotspot))
      expect(mergeExploreIntoStoryMemory(saved, throughStream.exploreState!)).toMatchObject({
        explore: {
          pos: {
            ...saved.explore.pos,
            [docks.locationId]: snapToNearestWalkable(
              docks.walkable,
              checked.hotspot!.standAt.x,
              checked.hotspot!.standAt.y,
            ),
          },
          takenLoot: ["old"],
        },
      })
      const tag = `[LOCATION: ${name}]`
      expect(travelGuidance(hint)).toContain(tag)
      const arrival = parseDMResponse(`You arrive at ${name}. ${tag}`)
      expect(resolveMapArrival(hint, arrival.narration, arrival.newLocation, false)).toBe(name)
      expect(resolveMapArrival(hint, "The road is blocked.", undefined, false)).toBeUndefined()
    },
  )

  it("consumes one travel effect and hands a recognized destination to the saved game", async () => {
    renderBoard()
    await enter(tavern.label)
    expect(action).toHaveBeenCalledTimes(1)
    expect(turn).toHaveBeenCalledTimes(1)
    const [req, hint] = turn.mock.calls[0]!
    expect(req.action).toMatchObject({
      id: action.mock.calls[0]![0].action.id,
      source: "radial",
      sessionId: "session",
      verb: "travel",
      target: { kind: "door", id: tavern.hotspotId },
    })
    expect(req.locationId).toBe(docks.locationId)
    const checked = validateExplorePlayerAction(req, docks)
    if (!checked.ok) throw new Error(checked.reason)
    expect(hint).toBe(buildExploreCanonicalSentence(docks, req.action, checked.hotspot))
    expect(harborDoorJourney(hint, "Lantern Quay")?.to).toContain("Lantern")
  })

  it("hands off the actual door approach without writing an old spawn after departure", async () => {
    renderBoard()
    act(() => button(`${tavern.label}, door`)!.click())
    await act(async () => {
      button("Go through")!.click()
    })
    const { x, y } = docks.hotspots.find((h) => h.id === tavern.hotspotId)!.standAt
    const pos = { [docks.locationId]: snapToNearestWalkable(docks.walkable, x, y) }
    expect(turn.mock.calls[0]![0].exploreState?.pos).toEqual(pos)
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(patchExploreState).not.toHaveBeenCalled()
  })

  it("walks from the current position when approaching the same door again", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const stage = createElement(ExploreStage, { scene: docks })
    act(() => root.render(stage))
    const door = button(`${tavern.label}, door`)!
    act(() => door.click())
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    act(() => button("Close action menu")!.click())
    const avatar = document.querySelector<HTMLElement>('[data-testid="explore-avatar"]')!
    const atDoor = [avatar.style.left, avatar.style.top]
    act(() => door.click())
    expect([avatar.style.left, avatar.style.top]).toEqual(atDoor)
  })

  it.each(["unmounted", "disabled", "relocked"])(
    "ignores a delayed travel result once the door is %s",
    async (state) => {
      const unlocked = { questFlags: ["archive_key"] }
      renderBoard(unlocked)
      let resolve!: (response: Response) => void
      const promise = new Promise<Response>((done) => {
        resolve = done
      })
      vi.stubGlobal("fetch", () => promise)
      await enter("Harbor Vaults")
      if (state === "unmounted") act(() => root.render(null))
      else if (state === "disabled") renderBoard(unlocked, true)
      else renderBoard()
      await act(async () => {
        resolve(
          Response.json({
            actionId: "late",
            applied: [{ type: "travel", locationId: "loc-harbor-vaults" }],
          }),
        )
      })
      expect(turn).not.toHaveBeenCalled()
    },
  )

  it("delivers a resolved exit to a standalone stage once, even with a duplicated effect", async () => {
    const onTravel = vi.fn()
    act(() => root.render(createElement(ExploreStage, { scene: docks, onTravel })))
    const travel = { type: "travel" as const, locationId: tavern.to }
    action.mockImplementationOnce((req) => ({
      actionId: req.action.id,
      applied: [travel, travel],
      narrationHint: "To the tavern",
    }))
    await enter(tavern.label)
    expect(onTravel).toHaveBeenCalledTimes(1)
    expect(onTravel.mock.calls[0]![0]).toEqual(tavern)
  })

  it("never forwards a refused action, a mismatched destination or a disabled click", async () => {
    renderBoard()
    action.mockImplementationOnce((req) => ({
      actionId: req.action.id,
      applied: [{ type: "travel", locationId: tavern.to }],
      refused: { reason: "Locked" },
      narrationHint: "",
    }))
    await enter(tavern.label)
    expect(document.body.textContent).toContain("Locked")
    action.mockImplementationOnce((req) => ({
      actionId: req.action.id,
      applied: [{ type: "travel", locationId: "loc-harbor-vaults" }],
      narrationHint: "Wrong room",
    }))
    await enter(tavern.label)
    renderBoard({}, true)
    await enter(tavern.label)
    expect(action).toHaveBeenCalledTimes(2)
    expect(turn).not.toHaveBeenCalled()
  })

  it.each([
    { questFlags: ["archive_key"] },
    { heldItemIds: ["archive-key"] },
    {
      questProgress: [
        {
          questId: "q-harbor-names-that-fade",
          status: "active",
          currentStepIds: ["other", "vane-ambush"],
        },
      ],
    },
  ])("forwards the Vaults door for a valid saved unlock (%j)", async (memory) => {
    renderBoard(memory)
    await enter("Harbor Vaults")
    expect(turn).toHaveBeenCalledTimes(1)
    expect(turn.mock.calls[0]![0].action.target?.id).toBe("hs-exit-harbor-vaults")
  })

  it("travels in the local preview and places the avatar at the incoming door", async () => {
    const preview = await DevExplorePage({ searchParams: Promise.resolve({}) })
    act(() => root.render(preview))
    await enter(tavern.label)
    expect(push).toHaveBeenCalledTimes(1)
    const url = new URL(push.mock.calls[0]![0], "http://localhost")
    const page = await DevExplorePage({
      searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
    })
    act(() => root.render(page))
    expect(button("Harbor Docks, door")).toBeDefined()
    const next = requireExploreSceneByLocationId(tavern.to)
    const spawn = next.spawns["from:loc-harbor-docks"]
    const avatar = document.querySelector<HTMLElement>('[data-testid="explore-avatar"]')!
    expect(parseFloat(avatar.style.left)).toBeCloseTo(spawn.x * 100)
    expect(parseFloat(avatar.style.top)).toBeCloseTo(spawn.y * 100)
    expect(turn).not.toHaveBeenCalled()
  })

  it.each(["hs-exit-harbor-vaults", "hs-tide-register", "missing"])(
    "refuses a locked or invalid preview door %s",
    async (via) => {
      await expect(
        DevExplorePage({ searchParams: Promise.resolve({ from: docks.locationId, via }) }),
      ).rejects.toThrow("NOT_FOUND")
    },
  )

  it("does not show the Vaults door for an absent key or a completed ambush", () => {
    renderBoard({
      questProgress: [
        {
          questId: "q-harbor-names-that-fade",
          status: "complete",
          currentStepIds: ["vane-ambush"],
        },
      ],
    })
    expect(button("Harbor Vaults, door")).toBeUndefined()
  })
})

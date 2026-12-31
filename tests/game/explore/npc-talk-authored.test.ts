// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { finishOtherQuestOffers } from "@/tests/helpers/finished-quest-offers"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreCombat: vi.fn(async () => undefined),
  patchExploreState: vi.fn(async () => undefined),
}))

const auth = vi.hoisted(() => ({ requirePlayUser: vi.fn(async () => ({ id: "guest-test" })) }))
vi.mock("@/lib/auth", () => ({ requirePlayUser: auth.requirePlayUser }))

const dialogue = vi.hoisted(() => ({ none: false }))
vi.mock("@/app/actions/world2d-dialogue-actions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/app/actions/world2d-dialogue-actions")>()
  return {
    ...actual,
    getWorld2dNpcDialogue: async (...args: Parameters<typeof actual.getWorld2dNpcDialogue>) =>
      dialogue.none ? null : actual.getWorld2dNpcDialogue(...args),
  }
})

function memory(time: string) {
  const m = structuredClone(createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })) as unknown as Record<string, unknown>
  m.clock = { day: 1, time }
  return finishOtherQuestOffers(m)
}

describe("explore board NPC talk uses authored dialogue", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() { return false },
      onchange: null,
    }))
    container = document.createElement("div")
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  async function talkTo(label: string, time: string) {
    const submit = vi.fn(async () => undefined)
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    await act(async () => {
      root.render(
        createElement(ExploreBoardMount, {
          sessionId: "guest-test",
          scene,
          storyMemory: memory(time),
          allowMature: false,
          persistProgress: false,
          onSubmitExploreTurn: submit,
        }),
      )
    })
    const read = [...container.querySelectorAll("button")].find((b) => b.textContent === "Read")
    expect(read).toBeTruthy()
    await act(async () => read!.click())
    const row = [...container.querySelectorAll("button")].find((b) => (b.textContent ?? "").includes(label))
    expect(row, label + " row").toBeTruthy()
    await act(async () => row!.click())
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    return { submit, text: container.textContent ?? "" }
  }

  it("shows Nerissa Solis's authored greeting and does not send a narrator turn", async () => {
    const { submit, text } = await talkTo("Nerissa Solis", "night")
    expect(text).toContain("Salt water beads on the sea-stairs")
    expect(submit).not.toHaveBeenCalled()
  })

  it("still sends the narrator turn when no authored greeting or idle line is available", async () => {
    dialogue.none = true
    try {
      const { submit, text } = await talkTo("Nerissa Solis", "night")
      expect(text).not.toContain("Salt water beads on the sea-stairs")
      expect(submit).toHaveBeenCalled()
    } finally {
      dialogue.none = false
    }
  })

  it("shows Orren Vale's authored greeting and does not send a narrator turn", async () => {
    const { submit, text } = await talkTo("Orren Vale", "dusk")
    expect(text).toContain("The dome is closed to visitors")
    expect(submit).not.toHaveBeenCalled()
  })
})

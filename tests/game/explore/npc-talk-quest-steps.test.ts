// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { finishOtherQuestOffers } from "@/tests/helpers/finished-quest-offers"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { finishWorld2dNpcTalk } from "@/lib/world2d/interact/authored-talk"
import { createWorld2dDmHandlers } from "@/lib/world2d/interact/handoff"
import { selectNpcTalkDialogue } from "@/lib/world2d/npc/select-talk-dialogue"
import { commitNpcTalk } from "@/lib/world2d/npc/talk"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"

vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreCombat: vi.fn(async () => undefined),
  patchExploreState: vi.fn(async () => undefined),
}))
vi.mock("@/lib/auth", () => ({ requirePlayUser: vi.fn(async () => ({ id: "guest-test" })) }))

type Mem = StoryMemory & Record<string, any>

function save(step = "trace_buyer", status = "active"): Mem {
  const m = structuredClone(
    createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
  ) as unknown as Mem
  m.clock = { day: 1, time: "night" }
  m.world = {
    ...(m.world ?? {}),
    currentLocationId: "loc_maren_manor",
    discoveredLocationIds: ["loc_maren_manor"],
    deadNpcIds: [],
  } as Mem["world"]
  m.questProgress = [
    {
      questId: "q_harbor_names_that_fade",
      status,
      currentStepIds: [step],
      doneStepIds: [],
      branchChoices: {},
      updatedTurn: 1,
    },
  ] as unknown as Mem["questProgress"]
  m.quests = []
  return m
}

const progress = (m: StoryMemory) =>
  readQuestProgress(m).find((p) => p.questId === "q_harbor_names_that_fade")

function narrator(memory: Mem) {
  const state = { memory }
  const submit = vi.fn(async (request: ExploreActionRequest, hint: string) => {
    const scene = requireExploreSceneByLocationId(request.locationId)
    const target = request.action.target
    const hotspot = scene.hotspots.find(
      (h) =>
        h.id === target?.id ||
        h.refId === target?.id ||
        (target?.id ? canonicalHotspotId(h.id) === canonicalHotspotId(target.id) : false),
    )
    state.memory = settleAuthoredTurnOnSave(state.memory, {
      turn: 2,
      locationId: request.locationId,
      presentNpcIds: ["cael_maren"],
      storyItemIds: [],
      lastChoiceText: hint,
      ...(request.action.verb === "talk" && hotspot?.type === "npc"
        ? { interactedNpcId: hotspot.refId }
        : {}),
    }).memory as Mem
  })
  return { state, submit }
}

describe("NPC talk preserves narrator turns for active quest steps", () => {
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
      dispatchEvent() {
        return false
      },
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

  async function explore(memory: Mem) {
    const scene = requireExploreSceneByLocationId("loc-maren-manor")
    const n = narrator(memory)
    await act(async () => {
      root.render(
        createElement(ExploreBoardMount, {
          sessionId: "guest-test",
          scene,
          storyMemory: memory,
          allowMature: false,
          persistProgress: false,
          onSubmitExploreTurn: n.submit,
        }),
      )
    })
    const read = [...container.querySelectorAll("button")].find((b) => b.textContent === "Read")!
    await act(async () => read.click())
    const row = [...container.querySelectorAll('[role="listitem"]')].find((b) =>
      (b.textContent ?? "").includes("Lord Cael Maren"),
    ) as HTMLButtonElement | undefined
    expect(row).toBeTruthy()
    await act(async () => row!.click())
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    return { ...n, panel: container.querySelector('[data-testid="dialogue-panel"]') }
  }

  async function world2d(memory: Mem) {
    const scene = requireExploreSceneByLocationId("loc-maren-manor")
    const n = narrator(memory)
    const context = commitNpcTalk({
      npcId: "cael-maren",
      mapId: "harbor_estuary",
      locationId: "loc-maren-manor",
      memory,
      hotspotId: "hs-npc-cael-maren",
    })
    const handlers = createWorld2dDmHandlers({
      dmCtx: {
        sessionId: "guest-test",
        clientTurn: 0,
        scene,
        exploreState: parseExploreState({}),
        conditionContext: { time: "night", allowMature: false, questFlags: {} },
      },
      submit: n.submit,
      mapId: "harbor_estuary",
      memory,
    })
    await finishWorld2dNpcTalk(context, handlers.onTalk)
    return {
      ...n,
      displayed: selectNpcTalkDialogue(context.dialogueRequest!),
    }
  }

  it.each([
    ["explore", explore],
    ["2D", world2d],
  ] as const)(
    "completes trace-buyer by talking to Cael at Maren Manor on the %s path",
    async (_, talk) => {
      const result = await talk(save())
      expect(result.submit).toHaveBeenCalledTimes(1)
      expect(result.submit.mock.calls[0][0].action).toMatchObject({
        verb: "talk",
        target: { kind: "npc" },
      })
      expect(progress(result.state.memory)?.doneStepIds).toContain("trace_buyer")
      expect(progress(result.state.memory)?.currentStepIds).toEqual(["vane_ambush"])
    },
  )

  it.each([
    ["future step", "archive_search", "active"],
    ["another current step", "vane_ambush", "active"],
    ["completed quest", "trace_buyer", "complete"],
  ])("uses authored Cael dialogue with %s on both paths", async (_, step, status) => {
    const explored = await explore(finishOtherQuestOffers(save(step, status)))
    expect(explored.submit).not.toHaveBeenCalled()
    expect(explored.panel?.textContent?.trim()).toBeTruthy()

    const world = await world2d(finishOtherQuestOffers(save(step, status)))
    expect(world.submit).not.toHaveBeenCalled()
    expect(world.displayed?.text).toBeTruthy()
    expect(explored.panel?.textContent).toContain(world.displayed!.text)
    expect(progress(world.state.memory)?.doneStepIds ?? []).not.toContain("trace_buyer")
  })

  it("recognizes dashed saved ids", async () => {
    const memory = save("trace-buyer")
    ;(memory.questProgress as any)[0].questId = "q-harbor-names-that-fade"
    const world = await world2d(memory)
    expect(world.submit).toHaveBeenCalledTimes(1)
  })
})

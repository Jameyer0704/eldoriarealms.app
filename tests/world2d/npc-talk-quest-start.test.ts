// @vitest-environment jsdom
import { act, createElement, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { DialoguePanel } from "@/components/world2d/dialogue-panel"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { finishWorld2dNpcTalk } from "@/lib/world2d/interact/authored-talk"
import { createWorld2dDmHandlers } from "@/lib/world2d/interact/handoff"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import { talkDialogueNpcId } from "@/lib/world2d/npc/dialogue-request"
import { commitNpcTalk } from "@/lib/world2d/npc/talk"

vi.mock("@/app/actions/explore-state-actions", () => ({
  patchExploreCombat: vi.fn(async () => undefined),
  patchExploreState: vi.fn(async () => undefined),
}))
vi.mock("@/lib/auth", () => ({ requirePlayUser: vi.fn(async () => ({ id: "guest-test" })) }))

type Mem = Record<string, any>
const NERISSA = { id: "nerissa-tide", label: "Nerissa Solis", time: "night" }
const ORREN = { id: "orren-vale", label: "Orren Vale", time: "dusk" }
const CAEL = { id: "cael-maren", label: "Lord Cael Maren", time: "night" }
const QUEST = "q_harbor_nerissa_pearl_dividend"

function save(time = "night", status?: string, questId = QUEST): Mem {
  const m = structuredClone(
    createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
  ) as unknown as Mem
  m.clock = { day: 1, time }
  m.world = {
    ...m.world,
    currentLocationId: "loc_harbor_docks",
    discoveredLocationIds: ["loc_harbor_docks"],
    deadNpcIds: [],
  }
  m.questProgress = status
    ? [{ questId, status, currentStepIds: [], doneStepIds: [], branchChoices: {}, updatedTurn: 1 }]
    : []
  m.quests = []
  return m
}

describe("NPC talk starts available quests and leaves them to the narrator", () => {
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
      dispatchEvent() {},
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

  function narrator(memory: Mem, npc = NERISSA) {
    const state = { memory }
    const submit = vi.fn(async (request: ExploreActionRequest) => {
      const id = talkDialogueNpcId(npc.id)
      state.memory = settleAuthoredTurnOnSave(state.memory as StoryMemory, {
        turn: 2,
        locationId: request.locationId,
        presentNpcIds: [id],
        storyItemIds: [],
        interactedNpcId: id,
      }).memory as unknown as Mem
    })
    return { state, submit }
  }

  const panel = () => container.querySelector('[data-testid="dialogue-panel"]')

  async function explore(memory: Mem, npc = NERISSA) {
    const n = narrator(memory, npc)
    await act(async () => {
      root.render(
        createElement(ExploreBoardMount, {
          sessionId: "guest-test",
          scene: requireExploreSceneByLocationId("loc-harbor-docks"),
          storyMemory: memory,
          allowMature: false,
          persistProgress: false,
          onSubmitExploreTurn: n.submit,
        }),
      )
    })
    const read = [...container.querySelectorAll("button")].find((b) => b.textContent === "Read")!
    await act(async () => read.click())
    const row = [...container.querySelectorAll("button")].find((b) =>
      (b.textContent ?? "").includes(npc.label),
    )!
    expect(row).toBeTruthy()
    await act(async () => row.click())
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    return { ...n, text: panel()?.textContent ?? "" }
  }

  async function world2d(memory: Mem, npc = NERISSA, locationId = "loc-harbor-docks") {
    const n = narrator(memory, npc)
    const scene = requireExploreSceneByLocationId(locationId)
    const context = commitNpcTalk({
      npcId: npc.id,
      mapId: "harbor_estuary",
      locationId,
      memory,
      hotspotId: scene.hotspots.find((h) => h.refId === npc.id)?.id,
    })
    const handlers = createWorld2dDmHandlers({
      dmCtx: {
        sessionId: "guest-test",
        clientTurn: 0,
        scene,
        exploreState: parseExploreState({}),
        conditionContext: { time: memory.clock.time, allowMature: false, questFlags: {} },
      },
      submit: n.submit,
      mapId: "harbor_estuary",
      memory,
    })
    let hide: (() => void) | undefined
    function Host() {
      const [dialogue, setDialogue] = useState<NpcTalkContext | null>(context)
      hide = () => setDialogue((current) => (current === context ? null : current))
      return createElement(DialoguePanel, {
        open: Boolean(dialogue),
        context: dialogue,
        hideForQuestNarration: true,
      })
    }
    await act(async () => root.render(createElement(Host)))
    await act(async () => {
      await finishWorld2dNpcTalk(context, handlers.onTalk, () => hide?.())
    })
    return { ...n, context, text: panel()?.textContent ?? "" }
  }

  it.each([
    ["explore", undefined],
    ["2D", undefined],
    ["explore", "available"],
    ["2D", "available"],
  ])(
    "keeps the narrator turn for a quest-start NPC on %s (saved status %s)",
    async (path, status) => {
      const memory = save("night", status)
      const result = path === "explore" ? await explore(memory) : await world2d(memory)
      expect(result.submit).toHaveBeenCalledTimes(1)
      expect(result.submit.mock.calls[0][0].action).toMatchObject({
        verb: "talk",
        target: { kind: "npc" },
      })
      expect(readQuestProgress(result.state.memory).find((p) => p.questId === QUEST)?.status).toBe(
        "active",
      )
      expect(result.text).toBe("")
    },
  )

  it("gives an unrelated NPC at the docks its authored line on both paths", async () => {
    // Orren's quests start at other locations.
    const explored = await explore(save("dusk"), ORREN)
    expect(explored.submit).not.toHaveBeenCalled()
    expect(explored.text).toContain("The dome is closed to visitors")

    const world = await world2d(save("dusk"), ORREN)
    expect(world.submit).not.toHaveBeenCalled()
    expect(world.text).toContain("The dome is closed to visitors")
  })

  it.each(["complete", "active", "failed"])(
    "does not restart a %s quest on either path",
    async (status) => {
      const explored = await explore(save("night", status))
      expect(explored.submit).not.toHaveBeenCalled()
      expect(explored.text).toContain("Salt water beads on the sea-stairs")
      const world = await world2d(save("night", status))
      expect(world.submit).not.toHaveBeenCalled()
      expect(world.text).toContain("Salt water beads on the sea-stairs")
    },
  )

  it("uses the narrator for a giver whose quest starts by visiting this location", async () => {
    const result = await world2d(save(), CAEL, "loc-maren-manor")
    expect(result.submit).toHaveBeenCalledTimes(1)
    expect(result.text).toBe("")
  })

  it("respects quest prerequisites before diverting the giver to the narrator", async () => {
    const corwin = (memory: Mem) =>
      commitNpcTalk({
        npcId: "corwin-tamsell",
        mapId: "harbor_estuary",
        locationId: "loc-harbor-docks",
        memory,
      }).dialogueRequest!
    const locked = save()
    locked.questFlags = ["faction_hook"]
    await expect(getWorld2dNpcDialogue(corwin(locked))).resolves.not.toMatchObject({
      narrator: "quest",
    })
    const unlocked = save("night", "complete", "q-harbor-names-that-fade")
    unlocked.questFlags = ["faction_hook"]
    await expect(getWorld2dNpcDialogue(corwin(unlocked))).resolves.toEqual({
      text: "",
      narrator: "quest",
    })
  })

  it("hides the 2D panel for an active quest talk", async () => {
    const memory = save()
    memory.questProgress = [
      {
        questId: "q_harbor_names_that_fade",
        status: "active",
        currentStepIds: ["trace_buyer"],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: 1,
      },
    ]
    const result = await world2d(memory, CAEL, "loc-maren-manor")
    expect(result.submit).toHaveBeenCalledTimes(1)
    expect(panel()).toBeNull()

    // Remains hidden even when the host still has the conversation context.
    await act(async () => {
      root.render(
        createElement(DialoguePanel, {
          key: "still-open",
          open: true,
          context: result.context,
          hideForQuestNarration: true,
        }),
      )
    })
    expect(panel()).toBeNull()
  })

  it("keeps the generic 2D panel for a non-quest NPC with no authored line", async () => {
    const context = commitNpcTalk({
      npcId: "nobody-xyz",
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
      memory: save(),
    })
    const narrate = vi.fn(async () => undefined)
    const hide = vi.fn()
    await act(async () => {
      root.render(
        createElement(DialoguePanel, { open: true, context, hideForQuestNarration: true }),
      )
      await finishWorld2dNpcTalk(context, narrate, hide)
    })
    expect(narrate).toHaveBeenCalledWith(context)
    expect(hide).not.toHaveBeenCalled()
    expect(panel()?.textContent).toContain(
      context.name + " is here at " + context.locationName + ".",
    )
  })
})

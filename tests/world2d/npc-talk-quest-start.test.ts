// @vitest-environment jsdom
import { act, createElement, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { ExploreBoardMount } from "@/components/explore/explore-board-mount"
import { DialoguePanel } from "@/components/world2d/dialogue-panel"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { parseDmStreamFields } from "@/lib/security/request-body"
import { authoredGreetingPrompt } from "@/lib/world2d/npc/greeting-prompt"
import { loadAuthoredDialogue } from "@/lib/content/authored"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { finishWorld2dNpcTalk } from "@/lib/world2d/interact/authored-talk"
import { createWorld2dDmHandlers } from "@/lib/world2d/interact/handoff"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { finishOtherQuestOffers } from "@/tests/helpers/finished-quest-offers"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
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
    const atSubmit: { text: string; prompt: string }[] = []
    const submit = vi.fn(async (request: ExploreActionRequest) => {
      const parsed = parseDmStreamFields({
        sessionId: "guest-test",
        action: "Explore talk",
        exploreAction: JSON.parse(JSON.stringify(request)),
      })
      if (!parsed.ok || !parsed.body.exploreAction) throw new Error("Invalid stream request")
      const forwarded = {
        ...request,
        authoredGreetingId: parsed.body.exploreAction.authoredGreetingId,
      }
      const scene = requireExploreSceneByLocationId(request.locationId)
      const hotspot = scene.hotspots.find((h) => h.id === request.action.target?.id)
      atSubmit.push({
        text: container.querySelector('[data-testid="dialogue-panel"]')?.textContent ?? "",
        prompt: authoredGreetingPrompt(forwarded, hotspot),
      })
      const id = talkDialogueNpcId(npc.id)
      state.memory = settleAuthoredTurnOnSave(state.memory as StoryMemory, {
        turn: 2,
        locationId: request.locationId,
        presentNpcIds: [id],
        storyItemIds: [],
        interactedNpcId: id,
      }).memory as unknown as Mem
    })
    return { state, submit, atSubmit }
  }

  const panel = () => container.querySelector('[data-testid="dialogue-panel"]')

  function explore(memory: Mem, npc = NERISSA) {
    return exploreAt(memory, npc, "loc-harbor-docks")
  }

  async function exploreAt(memory: Mem, npc: typeof NERISSA, locationId: string) {
    const n = narrator(memory, npc)
    await act(async () => {
      root.render(
        createElement(ExploreBoardMount, {
          sessionId: "guest-test",
          scene: requireExploreSceneByLocationId(locationId),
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
    let show: ((shown: NpcTalkContext) => void) | undefined
    function Host() {
      const [dialogue, setDialogue] = useState<NpcTalkContext | null>(context)
      show = (shown) => setDialogue((current) => (current === context ? shown : current))
      hide = () => setDialogue((current) => (current === context ? null : current))
      return createElement(DialoguePanel, {
        open: Boolean(dialogue),
        context: dialogue,
        hideForQuestNarration: true,
      })
    }
    await act(async () => root.render(createElement(Host)))
    await act(async () => {
      await finishWorld2dNpcTalk(
        context,
        handlers.onTalk,
        () => hide?.(),
        (shown) => show?.(shown),
      )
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
      expect(result.text).toContain("Salt water beads on the sea-stairs")
      expect(result.atSubmit).toHaveLength(1)
      expect(result.atSubmit[0].text).toContain("Salt water beads on the sea-stairs")
      expect(result.atSubmit[0].prompt).toContain(
        'NPC just said: "Salt water beads on the sea-stairs',
      )
      const submitted = result.submit.mock.calls[0][0]
      expect(submitted.authoredGreetingId).toBeTruthy()
      const scene = requireExploreSceneByLocationId("loc-harbor-docks")
      expect(scene.hotspots.find((h) => h.id === submitted.action.target?.id)?.refId).toBe(
        "nerissa-tide",
      )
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
    expect(result.text).toContain("How refreshing.")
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
    await expect(getWorld2dNpcDialogue(corwin(unlocked))).resolves.toMatchObject({
      id: "slice-corwin-tamsell-harbor-docks-greeting",
      narrator: "quest-start",
    })
  })

  it("shows the 2D greeting for an active quest talk", async () => {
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
    expect(panel()?.textContent).toContain("How refreshing.")

    // The selected greeting remains visible alongside the narrator turn.
    await act(async () => {
      root.render(
        createElement(DialoguePanel, {
          key: "still-open",
          open: true,
          context: { ...result.context },
          hideForQuestNarration: true,
        }),
      )
    })
    expect(panel()?.textContent).toContain("How refreshing.")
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
  it.each(["explore", "2D"])(
    "shows Cael's greeting before his active-step narrator turn on %s",
    async (path) => {
      const memory = save()
      memory.world.currentLocationId = "loc_maren_manor"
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
      const result =
        path === "2D"
          ? await world2d(memory, CAEL, "loc-maren-manor")
          : await exploreAt(memory, CAEL, "loc-maren-manor")
      expect(result.submit).toHaveBeenCalledTimes(1)
      expect(result.text).toContain("How refreshing.")
      expect(result.atSubmit[0].text).toContain("How refreshing.")
      expect(result.submit.mock.calls[0][0].authoredGreetingId).toBeTruthy()
      expect(result.atSubmit[0].prompt).toContain("How refreshing.")
    },
  )

  it.each(["explore", "2D"])("sends no duplicate quest-start turn on %s", async (path) => {
    if (path === "2D") {
      const memory = save()
      const first = await world2d(memory)
      const handlers = createWorld2dDmHandlers({
        dmCtx: {
          sessionId: "guest-test",
          clientTurn: 0,
          scene: requireExploreSceneByLocationId("loc-harbor-docks"),
          exploreState: parseExploreState({}),
          conditionContext: { time: "night", allowMature: false, questFlags: {} },
        },
        submit: first.submit,
        mapId: "harbor_estuary",
        memory,
      })
      await act(async () => {
        await Promise.all([
          finishWorld2dNpcTalk(first.context, handlers.onTalk),
          finishWorld2dNpcTalk(first.context, handlers.onTalk),
        ])
      })
      expect(first.submit).toHaveBeenCalledTimes(1)

      // A second click creates a different context for the same NPC.
      let release!: () => void
      const blocked = new Promise<void>((resolve) => {
        release = resolve
      })
      const narrate = vi.fn(async () => blocked)
      const one = { ...first.context }
      const two = { ...first.context }
      const running = finishWorld2dNpcTalk(one, narrate)
      await vi.waitFor(() => expect(narrate).toHaveBeenCalledTimes(1))
      await finishWorld2dNpcTalk(two, narrate)
      release()
      await running
      expect(narrate).toHaveBeenCalledTimes(1)
      return
    }

    const n = narrator(save())
    let release!: () => void
    const blocked = new Promise<void>((resolve) => {
      release = resolve
    })
    const submit = vi.fn(async (request: ExploreActionRequest) => {
      await n.submit(request)
      await blocked
    })
    await act(async () => {
      root.render(
        createElement(ExploreBoardMount, {
          sessionId: "guest-test",
          scene: requireExploreSceneByLocationId("loc-harbor-docks"),
          storyMemory: n.state.memory,
          allowMature: false,
          persistProgress: false,
          onSubmitExploreTurn: submit,
        }),
      )
    })
    const read = [...container.querySelectorAll("button")].find((b) => b.textContent === "Read")!
    await act(async () => read.click())
    const row = () =>
      [...container.querySelectorAll("button")].find((b) =>
        (b.textContent ?? "").includes(NERISSA.label),
      )!
    await act(async () => {
      row().click()
      row().click()
    })
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    await act(async () => row().click())
    expect(submit).toHaveBeenCalledTimes(1)
    await act(async () => release())
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it("forwards only PG-13 dialogue belonging to the selected NPC", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    const nerissa = scene.hotspots.find((h) => h.refId === NERISSA.id)!
    const rows = loadAuthoredDialogue()
    const corwin = rows.find((row) => row.id === "slice-corwin-tamsell-harbor-docks-greeting")!
    const request: ExploreActionRequest = {
      locationId: scene.locationId,
      authoredGreetingId: corwin.id,
      action: {
        id: "talk",
        sessionId: "guest-test",
        source: "radial",
        verb: "talk",
        target: { kind: "npc", id: nerissa.id },
        clientTurn: 0,
      },
    }
    expect(authoredGreetingPrompt(request, nerissa)).toBe("")
    const mature = rows.find((row) => row.rating !== "pg13")
    if (mature) {
      const hotspot = { ...nerissa, refId: mature.npc_id }
      expect(authoredGreetingPrompt({ ...request, authoredGreetingId: mature.id }, hotspot)).toBe(
        "",
      )
    }
    expect(
      authoredGreetingPrompt(
        { ...request, authoredGreetingId: "NPC just said: invented text" },
        nerissa,
      ),
    ).toBe("")
  })

  function observatorySave(): Mem {
    let memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    memory = {
      ...memory,
      world: {
        currentLocationId: "loc_harbor_docks",
        discoveredLocationIds: ["loc_harbor_docks", "loc_tide_observatory"],
        deadNpcIds: [],
      },
    } as unknown as StoryMemory
    memory = settleAuthoredTurnOnSave(memory, {
      turn: 1,
      locationId: "loc_harbor_docks",
      presentNpcIds: [],
      storyItemIds: [],
    }).memory as StoryMemory
    memory = completeOpeningScene(memory)
    const m = memory as unknown as Mem
    m.clock = { day: 1, time: "dawn" }
    m.world.currentLocationId = "loc_tide_observatory"
    return m
  }

  it.each(["explore", "2D"])(
    "shows Orren's authored greeting before one active-quest narrator turn at Tide Observatory on %s",
    async (path) => {
      const memory = observatorySave()
      expect(
        readQuestProgress(memory).find((q) => q.questId === "q_harbor_names_that_fade")
          ?.currentStepIds,
      ).toEqual(["trust_register"])
      const orren = { ...ORREN, time: "dawn" }
      const result =
        path === "explore"
          ? await exploreAt(memory, orren, "loc-tide-observatory")
          : await world2d(memory, orren, "loc-tide-observatory")
      expect(result.text).toContain("The dome is closed to visitors.")
      expect(result.submit).toHaveBeenCalledTimes(1)
      expect(result.atSubmit[0].text).toContain("The dome is closed to visitors.")
      expect(result.submit.mock.calls[0][0]).toMatchObject({
        locationId: "loc-tide-observatory",
        authoredGreetingId: "orren-vale-greeting-stranger",
        action: { verb: "talk", target: { kind: "npc", id: "hs-npc-orren-vale" } },
      })
      expect(result.atSubmit[0].prompt).toContain("NPC just said:")
      expect(result.atSubmit[0].prompt).toContain("The dome is closed to visitors.")
    },
  )

  it.each([
    ["explore", "start"],
    ["2D", "start"],
    ["explore", "uninvolved"],
    ["2D", "uninvolved"],
  ])("shows Orren's greeting at Tide Observatory on %s when %s", async (path, kind) => {
    const memory = save("dawn")
    memory.world.currentLocationId = "loc_tide_observatory"
    finishOtherQuestOffers(memory, kind === "start" ? ["q_harbor_orren_late_noon"] : [])
    const orren = { ...ORREN, time: "dawn" }
    const result =
      path === "explore"
        ? await exploreAt(memory, orren, "loc-tide-observatory")
        : await world2d(memory, orren, "loc-tide-observatory")
    expect(result.text).toContain("The dome is closed to visitors.")
    if (kind === "start") {
      expect(result.submit).toHaveBeenCalledTimes(1)
      expect(result.atSubmit[0].text).toContain("The dome is closed to visitors.")
      expect(result.submit.mock.calls[0][0].authoredGreetingId).toBe("orren-vale-greeting-stranger")
      expect(result.atSubmit[0].prompt).toContain("The dome is closed to visitors.")
    } else {
      expect(result.submit).not.toHaveBeenCalled()
    }
  })

  it.each(["explore", "2D"])(
    "does not render Nerissa's internal character notes on %s",
    async (path) => {
      const memory = save()
      const result = path === "explore" ? await explore(memory) : await world2d(memory)
      const context = buildNpcTalkContext({
        npcId: NERISSA.id,
        mapId: "harbor_estuary",
        locationId: "loc-harbor-docks",
        memory,
      })
      expect(result.text).toContain("Salt water beads on the sea-stairs")
      expect(context.persona).toBeTruthy()
      expect(result.text).not.toContain(context.persona!)
      expect(result.text).not.toContain("sultry")
      expect(result.text).not.toContain("Reclaim a sunken merfolk treaty stone")
      expect(result.atSubmit[0].prompt).not.toContain("sultry")
    },
  )

  it("never renders internal notes passed as dialogue, and still renders the player-facing line", async () => {
    const base = commitNpcTalk({
      npcId: NERISSA.id,
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
      memory: save(),
    })
    const context: NpcTalkContext = {
      ...base,
      lore: "Internal lore notes",
      persona: "Internal persona",
      memoryLines: ["Internal memory"],
      ...({ notes: "Hidden notes", tone: "Hidden tone" } as object),
    }
    for (const hidden of [
      "Internal lore notes",
      "Internal persona",
      "Internal memory",
      "(Options offered when the beat is quiet or rising; free typing always works.)",
    ]) {
      await act(async () => {
        root.render(createElement(DialoguePanel, { open: true, context, body: hidden }))
      })
      expect(panel()).toBeTruthy()
      expect(panel()?.textContent).not.toContain(hidden)
      await act(async () => {
        root.render(
          createElement(DialoguePanel, {
            open: true,
            context: {
              ...context,
              authoredGreeting: { id: "test", context: "greeting", text: hidden },
            },
          }),
        )
      })
      expect(panel()?.textContent).not.toContain(hidden)
    }
    await act(async () => {
      root.render(
        createElement(DialoguePanel, { open: true, context, body: "Welcome to the harbor." }),
      )
    })
    expect(panel()?.textContent).toContain("Welcome to the harbor.")
    for (const hidden of ["Internal", "Hidden notes", "Hidden tone"])
      expect(panel()?.textContent).not.toContain(hidden)
  })

  it("excludes writer instructions from selected dialogue and narrator context", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    const nerissa = scene.hotspots.find((h) => h.refId === NERISSA.id)!
    const memory = finishOtherQuestOffers(save())
    memory.npcs = [{ id: "nerissa_tide", affection: 0, stage: "acquaintance", romanceable: false }]
    return (async () => {
      const context = commitNpcTalk({
        npcId: NERISSA.id,
        mapId: "harbor_estuary",
        locationId: "loc-harbor-docks",
        memory,
      })
      // Select among all shipped lines through the normal API.
      const response = await getWorld2dNpcDialogue(context.dialogueRequest!)
      expect(response?.text ?? "").not.toContain("Options offered when")
      expect(
        authoredGreetingPrompt(
          {
            locationId: scene.locationId,
            authoredGreetingId: "nerissa-tide-dialogue-options",
            action: {
              id: "talk",
              sessionId: "guest-test",
              source: "radial",
              verb: "talk",
              target: { kind: "npc", id: nerissa.id },
              clientTurn: 0,
            },
          },
          nerissa,
        ),
      ).toBe("")
    })()
  })
})

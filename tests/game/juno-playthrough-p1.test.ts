// @vitest-environment jsdom
import * as React from "react"
import { readFileSync } from "node:fs"
import path from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { JournalPanel } from "@/components/hud/journal-panel"
import { QuestPath } from "@/components/game/quest-path"
import { TravelGuide } from "@/components/game/world-scene"
import { buildQuestJournalView, buildReaderJournal } from "@/lib/game/adventure-journal"
import { composerDraftBlocksTravel, travelBlockMessage } from "@/lib/game/composer-travel-guard"
import { toCanonical, toLegacy } from "@/lib/game/location-id"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import type { ChapterRecap } from "@/lib/game/chapter-recap"

vi.mock("next/navigation", () => ({
  usePathname: () => "/game/test-session",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/app/actions/bookmark-actions", () => ({
  toggleStoryBookmark: vi.fn(),
}))
vi.mock("@/app/actions/quest-track-actions", () => ({
  persistTrackedQuestAction: vi.fn(),
}))

const recap = {
  where: "Rivervale",
  when: "Dusk",
  who: [],
  stakes: "",
} as unknown as ChapterRecap

function rivervaleStart(): StoryMemory {
  return createEmptyStoryMemory({
    pronouns: "they/them",
    loveInterest: "anyone",
  })
}

function renderJournal(memory: StoryMemory) {
  return renderToStaticMarkup(
    React.createElement(JournalPanel, {
      memory,
      recap,
      journalTabRequest: "quests",
    }),
  )
}

beforeAll(() => {
  vi.stubGlobal("React", React)
})
afterAll(() => {
  vi.unstubAllGlobals()
})

describe("P1 travel block messages", () => {
  it("blocks travel only for a real non-empty draft", () => {
    expect(composerDraftBlocksTravel("", null)).toBe(false)
    expect(composerDraftBlocksTravel("   ", null)).toBe(false)
    expect(composerDraftBlocksTravel("I ask about the missing names.", null)).toBe(true)
  })

  it("gives a paused check its own message and does not blame a missing draft", () => {
    const paused = travelBlockMessage({
      draft: "",
      pendingRoll: true,
    })
    expect(paused).toMatch(/saved check|paused check/i)
    expect(paused).not.toMatch(/draft/i)

    const draft = travelBlockMessage({
      draft: "I follow the blue lights.",
      pendingRoll: false,
    })
    expect(draft).toMatch(/draft/i)

    expect(travelBlockMessage({ draft: "", pendingRoll: false })).toBeNull()
  })

  it("shows the paused-check message on the travel guide", () => {
    const html = renderToStaticMarkup(
      React.createElement(TravelGuide, {
        hero: "Lady Vesper",
        location: "Rivervale",
        travel: () => undefined,
        blocked: true,
        blockedMessage: "Finish the saved check before you travel.",
      }),
    )
    expect(html).toContain("Finish the saved check before you travel.")
    expect(html).not.toContain("clear your draft")
  })
})

describe("P1 journal empty state", () => {
  it("does not say no quests yet above the active Hollow Crown quest", () => {
    const memory = rivervaleStart()
    const html = renderJournal(memory)
    expect(html).toContain("Uncover the Hollow Crown")
    expect(html).not.toContain("No quests yet")
    const emptyAt = html.indexOf("No quests yet")
    const questAt = html.indexOf("Uncover the Hollow Crown")
    expect(emptyAt === -1 || emptyAt > questAt).toBe(true)
  })

  it("derives the QuestPath empty state from the same quest list as the cards", () => {
    const memory = rivervaleStart()
    const html = renderToStaticMarkup(
      React.createElement(QuestPath, {
        memory,
        quests: [],
      }),
    )
    expect(html).toContain("Uncover the Hollow Crown")
    expect(html).not.toContain("No quests yet")
  })

  it("keeps the seeded main quest on the card list when progress holds another quest", () => {
    const memory = rivervaleStart()
    const withProgress = {
      ...memory,
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "active",
          currentStepIds: ["sign_list"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
    } as StoryMemory
    const view = buildQuestJournalView(withProgress)
    const titles = [...view.main, ...view.world, ...view.completed].map((card) => card.title)
    expect(titles).toContain("Uncover the Hollow Crown")
    const html = renderJournal(withProgress)
    expect(html).toContain("Uncover the Hollow Crown")
    expect(html).not.toContain("No quests yet")
    expect(buildReaderJournal(withProgress).quests.map((quest) => quest.title)).toContain(
      "Uncover the Hollow Crown",
    )
  })
})

describe("P1 Hollow Crown objective progress", () => {
  it("advances Uncover the Hollow Crown once a settled turn records the lead and trust", () => {
    const memory = rivervaleStart()
    memory.scene = { ...memory.scene, where: "Rivervale" }
    memory.facts = ["Names are vanishing in Rivervale because the Hollow Crown is erasing them."]
    memory.npcs = memory.npcs.map((npc, index) =>
      index === 0 ? { ...npc, spokeRecently: true, affection: 3, trust: 3 } : npc,
    )

    const settled = settleAuthoredTurnOnSave(memory, {
      locationId: "loc_harbor_docks",
      turn: 2,
      presentNpcIds: memory.npcs[0] ? [memory.npcs[0].id] : [],
      storyItemIds: [],
    })

    const quest = settled.memory.quests.find((row) => row.id === "main_hollow_crown")
    expect(quest).toBeDefined()
    expect(quest?.objectives.filter((objective) => objective.done).length).toBeGreaterThan(0)
    expect(buildQuestJournalView(settled.memory).main.some((card) => card.questId === "main_hollow_crown" && card.doneCount > 0)).toBe(
      true,
    )
  })

  it("does not start the Harbor main quest just because Rivervale failed to resolve", () => {
    const memory = rivervaleStart()
    memory.scene = { ...memory.scene, where: "Rivervale" }
    const settled = settleAuthoredTurnOnSave(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: [],
      storyItemIds: [],
    })
    expect(settled.memory.quests.some((quest) => quest.id === "main_hollow_crown")).toBe(true)
    expect(settled.memory.quests.some((quest) => /Names That Fade/i.test(quest.title))).toBe(false)
  })
})

describe("location-id API stays stable", () => {
  it("keeps toCanonical and toLegacy return values", () => {
    expect(toCanonical("loc_lantern_lark")).toBe("loc-lantern-lark")
    expect(toLegacy("loc-lantern-lark")).toBe("loc_lantern_lark")
    expect(toCanonical("loc-lantern-lark")).toBe("loc-lantern-lark")
    expect(toLegacy("loc_lantern_lark")).toBe("loc_lantern_lark")
    expect(toCanonical(undefined)).toBeUndefined()
    expect(toLegacy("Rivervale")).toBeUndefined()
  })

  it("keeps the exported helper signatures", () => {
    const source = readFileSync(path.join(process.cwd(), "lib/game/location-id.ts"), "utf8")
    expect(source).toMatch(/export function toCanonical\(raw: string \| null \| undefined\): string \| undefined/)
    expect(source).toMatch(/export function toLegacy\(raw: string \| null \| undefined\): string \| undefined/)
  })
})

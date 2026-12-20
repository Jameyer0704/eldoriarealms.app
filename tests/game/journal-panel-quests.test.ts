// @vitest-environment jsdom
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { JournalPanel } from "@/components/hud/journal-panel"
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
  where: "Tide Observatory",
  when: "Dusk",
  who: [],
  stakes: "",
} as unknown as ChapterRecap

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

describe("journal quests", () => {
  it("shows the active Harbor quest and its next step", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    const html = renderJournal(memory)
    expect(html).toContain("The Names That Fade")
    expect(html).toContain("Sign the ferry list")
    expect(html).not.toContain("No quests yet")
  })

  it("does not say no quests yet when progress holds the active main quest", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    memory.quests = []
    const withProgress = {
      ...memory,
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "active",
          currentStepIds: ["sign_list"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 0,
        },
      ],
    } as StoryMemory
    const html = renderJournal(withProgress)
    expect(html).toContain("The Names That Fade")
    expect(html).toMatch(/Sign the ferry list/i)
    expect(html).not.toContain("No quests yet")
  })
})

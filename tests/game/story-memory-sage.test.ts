import { describe, expect, it } from "vitest"
import {
  applyHarborCampaignStart,
  createEmptyStoryMemory,
  parseStoryMemory,
  questPromptContext,
} from "@/lib/game/story-memory"
import { applyStarterScenario, starterScenarioById } from "@/lib/game/starter-scenarios"

describe("Harbor and Rivervale story seeds", () => {
  it("seeds a Harbor start with The Names That Fade and Harbor Docks", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    expect(memory.quests[0]).toMatchObject({
      id: "q_harbor_names_that_fade",
      title: "The Names That Fade",
      kind: "main",
      status: "active",
    })
    expect(memory.quests[0]?.objectives[0]?.text).toMatch(/ferry list/i)
    expect(memory.places).toEqual(["Harbor Docks"])
    expect(memory.scene.where).toBe("Harbor Docks")
    expect(memory.quests.some((quest) => quest.title === "Uncover the Hollow Crown")).toBe(false)
    expect(memory.places).not.toContain("Rivervale")
  })

  it("keeps a Rivervale start on the Hollow Crown quest and Rivervale", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    expect(memory.quests[0]).toMatchObject({
      id: "main_hollow_crown",
      title: "Uncover the Hollow Crown",
    })
    expect(memory.places).toEqual(["Rivervale"])
    expect(memory.scene.where).toBe("Rivervale")
  })

  it("keeps the Harbor quest and docks after the sunken-court scenario is applied", () => {
    const seeded = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    const scenario = starterScenarioById("sunken-court")!
    const opened = applyHarborCampaignStart(
      applyStarterScenario({ ...seeded, starterScenarioId: scenario.id }, scenario),
    )
    expect(opened.starterScenarioId).toBe("sunken-court")
    expect(opened.quests[0]?.id).toBe("q_harbor_names_that_fade")
    expect(opened.quests[0]?.title).toBe("The Names That Fade")
    expect(opened.places).toEqual(["Harbor Docks"])
    expect(opened.scene.where).toBe("Harbor Docks")
  })

  it("refills a Harbor save that has no quests with The Names That Fade", () => {
    const parsed = parseStoryMemory({
      version: 1,
      npcs: [],
      starterScenarioId: "sunken-court",
      player: { loveInterest: "anyone" },
    })
    expect(parsed?.quests[0]?.id).toBe("q_harbor_names_that_fade")
    expect(parsed?.places).toEqual(["Harbor Docks"])
    expect(parsed?.scene.where).toBe("Harbor Docks")
  })
})

describe("missing hero pronouns", () => {
  it("defaults missing pronouns to they/them", () => {
    const parsed = parseStoryMemory({
      version: 1,
      npcs: [],
      player: { loveInterest: "anyone" },
    })
    expect(parsed?.player.pronouns).toBe("they/them")
  })

  it("keeps pronouns the save already stored", () => {
    const parsed = parseStoryMemory({
      version: 1,
      npcs: [],
      player: { pronouns: "she/her", loveInterest: "anyone" },
    })
    expect(parsed?.player.pronouns).toBe("she/her")
  })
})

describe("questPromptContext export", () => {
  it("summarizes the active quest and the tracked quest for the DM prompt", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    const withTrack = {
      ...memory,
      trackedQuestId: "q_harbor_names_that_fade",
      questProgress: [
        {
          questId: "q_names_that_fade",
          status: "active",
          currentStepIds: ["sign_list"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
        {
          questId: "q_orren_star",
          status: "active",
          currentStepIds: ["orren_friend"],
          doneStepIds: [],
          branchChoices: {},
          updatedTurn: 1,
        },
      ],
    }
    const text = questPromptContext(withTrack)
    expect(text).toMatch(/Tracked/)
    expect(text).toMatch(/The Names That Fade/)
    expect(text).toMatch(/Orren|star|lens/i)
  })

  it("falls back to the seeded Harbor quest when quest progress is empty", () => {
    const memory = createEmptyStoryMemory({
      pronouns: "they/them",
      loveInterest: "anyone",
      start: "harbor",
    })
    expect(questPromptContext(memory)).toMatch(/The Names That Fade/)
  })
})

import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { createEmptyStoryMemory, type StoryMemory } from "@/lib/game/story-memory"

// Synthetic turns only: no narrator, browser, or database.
const QUEST = "q_harbor_names_that_fade"
const TAG = [{ questId: "q-harbor-names-that-fade", stepId: "trace-buyer" }]
type Mem = StoryMemory

function progress(m: Mem) {
  return readQuestProgress(m).find((p) => p.questId === QUEST)
}
const current = (m: Mem) => progress(m)?.currentStepIds ?? []
const done = (m: Mem) => progress(m)?.doneStepIds ?? []
const rewardKeys = (m: Mem) => (m as unknown as { grantedQuestRewardKeys?: string[] }).grantedQuestRewardKeys ?? []

function settle(m: Mem, input: Record<string, unknown>) {
  return settleAuthoredTurnOnSave(m, { turn: 1, presentNpcIds: [], storyItemIds: [], ...input } as never)
}
function turn(m: Mem, input: Record<string, unknown>): Mem {
  return settle(m, input).memory as Mem
}

/** Reach trace_buyer on the Ysra branch, standing at Maren Manor. */
function atTraceBuyer(): Mem {
  let m = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" })
  m = { ...m, world: { currentLocationId: "loc_harbor_docks", discoveredLocationIds: ["loc_harbor_docks"], deadNpcIds: [] } } as unknown as Mem
  m = completeOpeningScene(m)
  m = turn(m, {
    locationId: "loc_harbor_docks",
    lastChoiceText: "Give the register to Ysra and cast off",
    presentNpcIds: ["ysra_venn", "orren_vale"],
  })
  m = turn(m, { locationId: "loc_harbor_docks", storyItemIds: ["i_salt_glass_bead"] })
  m = turn(m, { locationId: "loc_salt_archive", dice: { skill: "Investigation", dc: 13, success: true } })
  expect(current(m)).toEqual(["trace_buyer"])
  return { ...m, world: { ...(m.world as object), currentLocationId: "loc_maren_manor" } } as Mem
}

const count = (xs: string[], x: string) => xs.filter((v) => v === x).length

describe("trace-buyer deterministic completion", () => {
  it("completes when the player addresses Cael at Maren Manor, with no narrator tag", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      lastChoiceText: "Show Lord Cael Maren the receipt and ask about the forged wax",
    })
    expect(done(m)).toContain("trace_buyer")
    expect(current(m)).toEqual(["vane_ambush"])
  })

  it("completes on a structured interaction with Cael, with no narrator tag", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren", "ysra_venn"],
      interactedNpcId: "cael-maren",
    })
    expect(current(m)).toEqual(["vane_ambush"])
  })

  it("still completes with the narrator tag only", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      questTags: TAG,
    })
    expect(current(m)).toEqual(["vane_ambush"])
  })

  it("completes once when the talk action and the tag fire together, and a repeat turn does not complete it again", () => {
    const first = settle(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      interactedNpcId: "cael_maren",
      lastChoiceText: "Confront Cael about the forged seal",
      questTags: TAG,
    })
    const m = first.memory as Mem
    expect(count(done(m), "trace_buyer")).toBe(1)
    expect(current(m)).toEqual(["vane_ambush"])

    const again = settle(m, {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      interactedNpcId: "cael_maren",
      lastChoiceText: "Confront Cael about the forged seal",
      questTags: TAG,
    })
    const m2 = again.memory as Mem
    expect(count(done(m2), "trace_buyer")).toBe(1)
    expect(current(m2)).toEqual(["vane_ambush"])
    expect(again.completions).toEqual([])
    expect(again.itemGrants).toEqual([])
    expect(rewardKeys(m2)).toEqual(rewardKeys(m))
  })

  it("does not complete when talking to a different NPC at Maren Manor", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["ysra_venn"],
      interactedNpcId: "ysra_venn",
      lastChoiceText: "Ask Ysra about the buyer",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("does not complete when the player interacts with someone else while Cael is present", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren", "ysra_venn"],
      interactedNpcId: "ysra_venn",
      lastChoiceText: "Ask Ysra whether Cael bought the names",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("does not complete when Cael is addressed away from Maren Manor", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_salt_market",
      presentNpcIds: ["cael_maren"],
      interactedNpcId: "cael_maren",
      lastChoiceText: "Ask Cael about the forged seal",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("does not complete on arrival or presence alone at Maren Manor", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: ["cael_maren"],
      lastChoiceText: "Walk up the manor steps",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("does not complete when Cael is addressed but not present", () => {
    const m = turn(atTraceBuyer(), {
      locationId: "loc_maren_manor",
      presentNpcIds: [],
      lastChoiceText: "Call for Lord Cael Maren",
    })
    expect(current(m)).toEqual(["trace_buyer"])
  })
})

describe("trace-buyer with a pronoun-only action", () => {
  const confront = {
    locationId: "loc_maren_manor",
    presentNpcIds: ["cael_maren", "ysra_venn"],
    lastChoiceText: "confront him",
  }

  it("confront him completes when Cael is selected, without a narrator tag", () => {
    const m = turn(atTraceBuyer(), { ...confront, interactedNpcId: "cael_maren" })
    expect(current(m)).toEqual(["vane_ambush"])
    expect(count(done(m), "trace_buyer")).toBe(1)
  })

  it("confront him does not complete when no NPC is selected", () => {
    const m = turn(atTraceBuyer(), confront)
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("confront him does not complete when a different NPC is selected", () => {
    const m = turn(atTraceBuyer(), { ...confront, interactedNpcId: "ysra_venn" })
    expect(current(m)).toEqual(["trace_buyer"])
  })

  it("confront him with Cael selected and a narrator tag completes only once", () => {
    let m = turn(atTraceBuyer(), { ...confront, interactedNpcId: "cael_maren", questTags: TAG })
    expect(current(m)).toEqual(["vane_ambush"])
    expect(count(done(m), "trace_buyer")).toBe(1)
    const keys = rewardKeys(m)
    m = turn(m, { ...confront, interactedNpcId: "cael_maren", questTags: TAG })
    expect(current(m)).toEqual(["vane_ambush"])
    expect(count(done(m), "trace_buyer")).toBe(1)
    expect(rewardKeys(m)).toEqual(keys)
  })
})

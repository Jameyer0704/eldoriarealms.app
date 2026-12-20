import { describe, expect, it } from "vitest"
import { readGrantedQuestRewardKeys, settleQuestTurnGrants } from "@/lib/game/quests/reward-grants"
import { resolveAuthoredTurn, type AuthoredTurn } from "@/lib/game/quests/resolve"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { readQuestFlags } from "@/lib/game/quests/progress"
import { gift, oldSave, practice, reload, withPack } from "./pack-fixture"

const prize = {
  ...practice,
  steps: [
    {
      ...practice.steps[0],
      on_complete: [{ type: "grant_item", item_id: "i-qa-chime" }],
      next: ["qa-decide"],
    },
    { ...practice.steps[2], next: { branch: "qa-tone", options: { bright: [], low: [] } } },
  ],
  rewards: { ...practice.rewards, sets_flags: ["qa_finished"] },
}
const practicePack = withPack(loadQuestPack, {
  items: [{ ...gift, kind: "consumable" }],
  quests: [prize],
})
const target = "freya_iron"
const initial: AuthoredTurn = {
  memory: oldSave(),
  locationId: "loc-qa-quay",
  turn: 1,
  presentNpcIds: ["ysra_venn", target],
  storyItemIds: [],
  flags: [],
  questTags: [],
  beatTags: [],
  rumourTags: [],
}
const tag = { questId: practice.id, stepId: "qa-talk" }
const talk = { ...initial, interactedNpcId: target, questTags: [tag] }
const selection = {
  questId: practice.id,
  stepId: "qa-decide",
  decisionId: "qa-tone",
  branch: "low",
}

describe("quest reward idempotency", () => {
  it("records grant keys on the save and suppresses duplicate payouts", () => {
    const firstTalk = resolveAuthoredTurn(talk, practicePack)
    const again = resolveAuthoredTurn(
      { ...talk, memory: reload(firstTalk.memory), inventory: firstTalk.inventory },
      practicePack,
    )
    const finish = {
      ...initial,
      turn: 2,
      memory: reload(again.memory),
      inventory: again.inventory,
      selection,
    }
    const first = resolveAuthoredTurn(finish, practicePack)
    expect(first.completions).toHaveLength(1)
    expect(readGrantedQuestRewardKeys(first.memory).has("q_qa_practice:1")).toBe(true)
    expect(readQuestFlags(first.memory)).toEqual(expect.arrayContaining(["qa_finished"]))

    const replay = resolveAuthoredTurn(
      { ...finish, memory: reload(first.memory), inventory: first.inventory },
      practicePack,
    )
    expect(replay.completions).toEqual([])
    expect(replay.itemGrants).toEqual([])
  })

  it("settleQuestTurnGrants filters rows already present in grantedQuestRewardKeys", () => {
    const memory = { grantedQuestRewardKeys: ["q_test:1", "q_test:1:i_coin"] }
    const settled = settleQuestTurnGrants(memory, {
      completions: [{ grantKey: "q_test:1" }, { grantKey: "q_test:2" }],
      itemAwards: [
        { grantKey: "q_test:1:i_coin", itemId: "i_coin" },
        { grantKey: "q_test:2:i_coin", itemId: "i_coin" },
      ],
    })
    expect(settled.completions.map((c) => c.grantKey)).toEqual(["q_test:2"])
    expect(settled.itemAwards.map((a) => a.grantKey)).toEqual(["q_test:2:i_coin"])
    expect(settled.grantedQuestRewardKeys).toEqual([
      "q_test:1",
      "q_test:1:i_coin",
      "q_test:2",
      "q_test:2:i_coin",
    ])
  })
})
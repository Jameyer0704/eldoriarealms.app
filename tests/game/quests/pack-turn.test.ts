import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { JournalQuests } from "@/components/journal/journal-quests"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { resolveAuthoredTurn, type AuthoredTurn } from "@/lib/game/quests/resolve"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { buildQuestJournalView } from "@/lib/game/adventure-journal"
import { parseCanonTags } from "@/lib/game/canon/parse-tags"
import { gift, invitation, oldSave, practice, reload, withPack } from "./pack-fixture"

const practicePack = withPack(loadQuestPack, { quests: [practice] })
const dates = withPack(loadQuestPack, { quests: [invitation], dialogue: [] })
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
const pick = {
  questId: "q-qa-date",
  stepId: "qa-date",
  decisionId: "qa-picnic",
  branch: "friendship",
  npcId: target,
}
const decide = (input: Partial<AuthoredTurn>) =>
  resolveAuthoredTurn({ ...initial, ...input }, dates)

describe("authored NPC decisions", () => {
  it("applies friendship only to the selected NPC, persists it, and preserves meters and legacy state", () => {
    const out = decide({ selection: pick })
    const memory = reload(out.memory)
    expect(memory.npcs[0].romanceDeclined).toBeFalsy()
    expect(memory.npcs[1]).toMatchObject({
      id: target,
      romanceDeclined: true,
      affection: 6,
      trust: 4,
      tension: 1,
    })
    expect(memory.quests.some((q) => q.id === "q_legacy")).toBe(true)
    expect(memory.facts).toContain("synthetic fact")
    expect(readQuestFlags(memory)).toContain("freya_romance_declined")
    expect(out.completions[0].rewards.bond).toEqual([])
    expect(decide({ memory, selection: pick, turn: 2 }).completions).toEqual([])
    expect(initial.memory.npcs[1].romanceDeclined).toBeFalsy()
  })

  it("understands an authored friendship caption with a valid matching canon tag", () => {
    const out = decide({
      lastChoiceText: "Friends only, please.",
      interactedNpcId: target,
      questTags: parseCanonTags("[QUEST: q-qa-date | qa-date]").quests,
    })
    expect(out.memory.npcs[1].romanceDeclined).toBe(true)
    expect(out.memory.npcs[0].romanceDeclined).toBeFalsy()
  })

  it("keeps pause separate from friendship and remembers its flag across reload", () => {
    const out = decide({ selection: { ...pick, branch: "not_yet" } })
    const memory = reload(out.memory)
    expect(memory.npcs[1].romanceDeclined).toBeFalsy()
    expect(memory.npcs[1]).toMatchObject({
      romancePaused: true,
      affection: 6,
      trust: 4,
      tension: 1,
    })
    expect(readQuestFlags(memory)).toEqual(["qa_pause"])
    expect(out.completions[0].rewards.bond).toEqual([])
  })

  it.each(["wrong target", "not present", "low stage", "declined", "paused", "wrong tag"])(
    "does not advance when %s",
    (reason) => {
      const memory = oldSave()
      if (reason === "low stage") memory.npcs[1].stage = "acquaintance"
      if (reason === "declined") memory.npcs[1].romanceDeclined = true
      if (reason === "paused") Object.assign(memory.npcs[1], { romancePaused: true })
      const result = decide({
        memory,
        selection:
          reason === "wrong tag"
            ? undefined
            : { ...pick, npcId: reason === "wrong target" ? "ysra_venn" : target },
        presentNpcIds: reason === "not present" ? ["ysra_venn"] : initial.presentNpcIds,
        questTags: [{ questId: pick.questId, stepId: "other" }],
        lastChoiceText: "Friends only, please.",
      })
      expect(result.completions).toHaveLength(0)
      expect(readQuestFlags(result.memory)).toEqual([])
      expect(result.memory.npcs[0].romanceDeclined).toBeFalsy()
      expect(result.memory.npcs[1].romanceDeclined).toBe(memory.npcs[1].romanceDeclined)
    },
  )
})

describe("authored visit, check, completion and reload", () => {
  it("discovers the right quest once, consumes the right tag, and grants a custom item once", () => {
    const run = (updates: Partial<AuthoredTurn>) =>
      resolveAuthoredTurn({ ...initial, ...updates }, practicePack)
    expect(readQuestProgress(run({ locationId: "loc-other" }).memory)).toHaveLength(0)
    const visit = run({})
    expect(visit.notes.map((n) => n.kind)).toEqual(["start"])
    const first = reload(visit.memory)
    const tag = parseCanonTags("[QUEST:q-qa-practice|qa-talk]").quests
    const wrong = run({ memory: first, turn: 2, questTags: tag, interactedNpcId: "ysra_venn" })
    expect(readQuestProgress(wrong.memory)[0].currentStepIds).toEqual(["qa_talk"])
    const talk = run({ memory: first, turn: 2, questTags: tag, interactedNpcId: target })
    expect(readQuestProgress(talk.memory)[0].currentStepIds).toEqual(["qa_listen"])
    const dice = { skill: "Insight", dc: 12, success: false }
    const early = run({ memory: talk.memory, turn: 3, timeOfDay: "morning", dice })
    expect(readQuestProgress(early.memory)[0].currentStepIds).toEqual(["qa_listen"])
    const check = run({ memory: early.memory, turn: 4, timeOfDay: "dusk", dice })
    expect(readQuestProgress(check.memory)[0]).toMatchObject({
      currentStepIds: ["qa_decide"],
      failHint: "The lamp blinks.",
    })
    const selection = {
      questId: practice.id,
      stepId: "qa-decide",
      decisionId: "qa-tone",
      branch: "bright",
    }
    const done = run({ memory: reload(check.memory), turn: 5, selection })
    expect(done.completions).toMatchObject([
      {
        questId: "q_qa_practice",
        completionCount: 1,
        rewards: {
          items: ["qa_test_chime"],
          xp: 95,
          gold: 20,
          bond: [{ npcId: target, kind: "helped_goal" }],
        },
      },
    ])
    expect(done.itemGrants).toMatchObject([{ id: "qa_test_chime", lore: "The guild made it." }])
    const saved = reload(done.memory)
    expect(readQuestFlags(saved)).toEqual(["qa_silver"])
    const again = run({ memory: saved, turn: 6, selection })
    expect(again.completions).toEqual([])
    expect(again.itemGrants).toEqual([])
    expect(again.notes).toEqual([])
    expect(buildQuestJournalView(saved).completed[0]).toMatchObject({
      questId: "q_qa_practice",
      doneCount: 3,
      totalSteps: 3,
    })
    expect(buildQuestJournalView(saved).completed[0].steps.map((s) => s.id)).not.toContain("qa_end")
  })

  it("shows a browser-safe active journal card from serialized memory without a global registry mutation", () => {
    const { memory } = resolveAuthoredTurn(initial, practicePack)
    const view = buildQuestJournalView(reload(memory))
    expect(view.world).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          questId: "q_qa_practice",
          currentJournalText: "Meet Freya.",
          kind: "world",
        }),
        expect.objectContaining({ questId: "q_legacy", title: "Older errand" }),
      ]),
    )
    expect(JSON.stringify(view)).not.toContain("qa-picnic")
    vi.stubGlobal("React", React)
    try {
      const html = renderToStaticMarkup(
        React.createElement(JournalQuests, { memory: reload(memory) }),
      )
      expect(html).toContain("Side quests")
      expect(html).toContain("Meet Freya.")
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("retries and item stacks", () => {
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
  const pack = withPack(loadQuestPack, {
    items: [{ ...gift, kind: "consumable" }],
    quests: [prize],
  })
  const tag = { questId: practice.id, stepId: "qa-talk" }
  const talk = { ...initial, interactedNpcId: target, questTags: [tag] }
  const selection = {
    questId: practice.id,
    stepId: "qa-decide",
    decisionId: "qa-tone",
    branch: "low",
  }

  it("issues one grant per quest run even if a step and the completion both name the same consumable", () => {
    const first = resolveAuthoredTurn(talk, pack)
    expect(first.inventory).toEqual([{ itemId: "qa_test_chime", quantity: 1 }])
    const again = resolveAuthoredTurn(
      { ...talk, memory: reload(first.memory), inventory: first.inventory },
      pack,
    )
    expect(again.itemGrants).toHaveLength(0)
    const finish = {
      ...initial,
      turn: 2,
      memory: reload(again.memory),
      inventory: again.inventory,
      selection,
    }
    const result = resolveAuthoredTurn(finish, pack)
    expect(result.itemGrants).toHaveLength(0)
    expect(result.completions).toHaveLength(1)
    expect(result.inventory).toEqual(first.inventory)
    expect(readQuestFlags(result.memory)).toEqual(["qa_copper", "qa_finished"])
    // A retried calculation from a pre-commit snapshot must produce the same key for the save transaction.
    const retry = resolveAuthoredTurn(finish, pack)
    expect(retry.completions[0].grantKey).toBe("q_qa_practice:1")
    expect(retry.completions[0].grantKey).toBe(result.completions[0].grantKey)
    const replay = resolveAuthoredTurn(
      { ...finish, memory: reload(result.memory), inventory: result.inventory },
      pack,
    )
    expect(replay.completions).toEqual([])
    expect(replay.inventory).toEqual(first.inventory)
  })

  it("keeps old boolean flags intact, including inactive flags, and never rewrites an unrelated value", () => {
    const memory = {
      ...oldSave(),
      questFlags: { knows_harbor: true, open_door: false, chapter: 2 },
    }
    const result = resolveAuthoredTurn({ ...talk, memory, selection }, pack)
    expect(result.memory).toMatchObject({
      questFlags: { knows_harbor: true, open_door: false, chapter: 2, qa_copper: true },
    })
    expect(readQuestFlags(reload(result.memory))).not.toContain("open_door")
    expect(result.inventory).toEqual([{ itemId: "qa_test_chime", quantity: 1 }])
  })
})

describe("eligibility across saves and scenes", () => {
  it("requires an explicit speaker with two people present, even with the right caption and tag", () => {
    const input = {
      questTags: [{ questId: pick.questId, stepId: pick.stepId }],
      lastChoiceText: "Friends only, please.",
    }
    expect(decide(input).completions).toEqual([])
    expect(decide({ ...input, interactedNpcId: "ysra_venn" }).completions).toEqual([])
    expect(decide({ ...input, interactedNpcId: target }).completions).toHaveLength(1)
  })
  it("blocks a stale choice when the start-stage or the higher milestone gate no longer holds", () => {
    const quest = {
      ...invitation,
      start_when: { ...invitation.start_when, stage: "spark" },
      steps: [{ ...invitation.steps[0], milestone: { stage: "confidant" } }],
    }
    const pack = withPack(loadQuestPack, { quests: [quest] })
    const open = resolveAuthoredTurn(initial, pack)
    expect(readQuestProgress(open.memory)[0].status).toBe("active")
    for (const stage of ["friend", "spark", "confidant"] as const) {
      const memory = reload(open.memory)
      memory.npcs[1].stage = stage
      const out = resolveAuthoredTurn(
        { ...initial, memory, selection: { ...pick, branch: "lean_in" } },
        pack,
      )
      expect(out.completions).toHaveLength(stage === "confidant" ? 1 : 0)
    }
  })
  it("keeps declined or paused companions blocked even when their NPC copy still has a high stage", () => {
    for (const boundary of [{ romanceDeclined: true }, { romancePaused: true }]) {
      const memory = oldSave()
      memory.companions = [{ ...memory.npcs[1], recruited: true, ...boundary }]
      const out = decide({ memory, selection: { ...pick, branch: "lean_in" } })
      expect(readQuestProgress(out.memory)).toEqual([])
      expect(out.memory.companions[0]).toMatchObject(boundary)
    }
  })
  it("uses the selected actor and an intentional handoff, not possession alone, for gift steps", () => {
    const quest = {
      ...practice,
      steps: [
        {
          ...practice.steps[0],
          next: [],
          complete_when: {
            type: "give_item",
            item_id: gift.id,
            npc_id: "freya-stonehelm",
          },
        },
      ],
    }
    const pack = withPack(loadQuestPack, { quests: [quest] })
    const input = { ...initial, storyItemIds: [gift.id] }
    expect(resolveAuthoredTurn(input, pack).completions).toEqual([])
    expect(
      resolveAuthoredTurn({ ...input, gift: { itemId: gift.id, npcId: "ysra_venn" } }, pack)
        .completions,
    ).toEqual([])
    expect(
      resolveAuthoredTurn({ ...input, gift: { itemId: gift.id, npcId: target } }, pack).completions,
    ).toHaveLength(1)
  })
  it("checks canonical world flags, current region and room without changing the world", () => {
    const quest = {
      ...practice,
      region: "rivervale",
      start_when: { type: "flag", flag: "qa_open" },
      steps: [
        {
          ...practice.steps[0],
          room_id: "qa-steps",
          next: [],
          complete_when: { type: "visit", location_id: "loc-qa-quay" },
        },
      ],
    }
    const pack = withPack(loadQuestPack, { quests: [quest], dialogue: [] })
    const memory = reload(oldSave())
    memory.world!.worldFlags.qa_open = true
    const before = structuredClone(memory.world)
    const input = { ...initial, memory }
    expect(readQuestProgress(resolveAuthoredTurn(input, pack).memory)).toEqual([])
    const run = (roomId: string) =>
      resolveAuthoredTurn({ ...input, roomId, regionId: "rivervale" }, pack)
    expect(readQuestProgress(run("other-room").memory)[0].status).toBe("active")
    expect(run("qa-steps").completions).toHaveLength(1)
    expect(memory.world).toEqual(before)
  })
  it("does not repay a completed legacy journal entry even when it only has a kebab-case ID", () => {
    const memory = oldSave()
    memory.quests.push({ ...memory.quests[0], id: invitation.id, status: "complete" })
    const result = decide({ memory, selection: { ...pick, branch: "lean_in" } })
    expect(result.completions).toEqual([])
    expect(
      result.memory.quests.filter((q) => q.id === "q_qa_date" || q.id === invitation.id),
    ).toHaveLength(1)
    expect(readQuestProgress(reload(result.memory))[0].status).toBe("complete")
  })
})

describe("one award per repeatable run", () => {
  it.each(["in_game_day", "daily_utc"])(
    "does not double count a reset or reissue on a same-day replay (%s)",
    (cadence) => {
      const daily = {
        ...practice,
        kind: "daily",
        repeatable: { cadence },
        steps: [
          {
            ...practice.steps[0],
            complete_when: { type: "visit", location_id: "loc-qa-quay" },
            next: [],
          },
        ],
      }
      const pack = withPack(loadQuestPack, {
        quests: [daily],
        items: [{ ...gift, kind: "consumable" }],
      })
      const memory = reload(oldSave())
      memory.world!.clock.day = 4
      const first = resolveAuthoredTurn({ ...initial, memory }, pack)
      expect(first.completions[0].grantKey).toBe("q_qa_practice:1")
      const replay = resolveAuthoredTurn(
        { ...initial, turn: 2, memory: reload(first.memory), inventory: first.inventory },
        pack,
      )
      expect(replay.completions).toEqual([])
      const tomorrow = reload(replay.memory)
      if (cadence === "in_game_day") tomorrow.world!.clock.day = 5
      else
        Object.assign(tomorrow, {
          questProgress: readQuestProgress(tomorrow).map((p) => ({
            ...p,
            lastCompletedUtcDay: "2000-01-01",
          })),
        })
      const next = resolveAuthoredTurn(
        { ...initial, turn: 3, memory: tomorrow, inventory: replay.inventory },
        pack,
      )
      expect(next.completions).toMatchObject([{ completionCount: 2, grantKey: "q_qa_practice:2" }])
      expect(next.inventory).toEqual([{ itemId: "qa_test_chime", quantity: 2 }])
      const again = resolveAuthoredTurn(
        { ...initial, turn: 4, memory: reload(next.memory), inventory: next.inventory },
        pack,
      )
      expect(again.completions).toHaveLength(0)
      expect(again.inventory).toEqual(next.inventory)
    },
  )
})

describe("choice-specific grants and gates", () => {
  const steps = [
    {
      ...practice.steps[2],
      npc_ids: ["freya-stonehelm"],
      next: { branch: "qa-tone", options: { bright: [], low: [] } },
      choices: [
        {
          branch: "bright",
          text: "Together",
          requires: "a beloved partner",
          sets_flags: ["qa_together"],
        },
        {
          branch: "low",
          text: "Quietly",
          check: { type: "check", skill: "Insight", dc: 12 },
          sets_flags: ["qa_quiet"],
          on_complete: [{ type: "grant_item", item_id: gift.id }],
          bond: [{ npc_id: "gran-hesk", kind: "kept_secret" }],
          reputation: { guild: 1 },
        },
      ],
    },
  ]
  const quest = {
    ...practice,
    start_step_id: "qa-decide",
    steps,
    rewards: { text: "Test result." },
  }
  const pack = withPack(loadQuestPack, { quests: [quest] })
  const selection = {
    questId: quest.id,
    stepId: "qa-decide",
    decisionId: "qa-tone",
    branch: "low",
    npcId: target,
  }
  it("requires the correct check and applies only the chosen option's grants", () => {
    const input = { ...initial, selection }
    const dice = { skill: "Insight", success: true, dc: 12 }
    expect(resolveAuthoredTurn(input, pack).completions).toEqual([])
    expect(
      resolveAuthoredTurn({ ...input, dice: { ...dice, skill: "Perception" } }, pack).completions,
    ).toEqual([])
    const out = resolveAuthoredTurn({ ...input, dice }, pack)
    expect(out.inventory).toEqual([{ itemId: "qa_test_chime", quantity: 1 }])
    expect(out.completions[0].rewards).toMatchObject({
      bond: [{ npcId: "gran_innkeep", kind: "kept_secret" }],
      factionRep: [{ factionId: "guild", delta: 1 }],
    })
    const replay = resolveAuthoredTurn(
      {
        ...input,
        dice,
        memory: reload(out.memory),
        inventory: out.inventory,
        selection: { ...selection, branch: "bright" },
      },
      pack,
    )
    expect(replay.itemGrants).toHaveLength(0)
    expect(readQuestFlags(replay.memory)).toEqual(["qa_quiet"])
  })
  it("checks the selected partner instead of borrowing another actor's stage", () => {
    const memory = oldSave()
    Object.assign(memory.npcs[0], { stage: "beloved", trust: 6, affection: 9 })
    const choose = () =>
      resolveAuthoredTurn(
        { ...initial, memory, selection: { ...selection, branch: "bright" } },
        pack,
      )
    expect(choose().completions).toEqual([])
    Object.assign(memory.npcs[1], { stage: "beloved", trust: 6, affection: 9 })
    const together = choose()
    expect(together.completions).toHaveLength(1)
    expect(together.inventory).toEqual([])
    expect(together.completions[0].rewards.bond).toEqual([])
    memory.npcs[1].romanceDeclined = true
    expect(choose().completions).toEqual([])
  })
})

it("offers actionable choices with stable IDs and no branch effects, then removes them after a decline", () => {
  const start = decide({})
  expect(start.choices.map((c) => c.branch)).toEqual(["lean_in", "not_yet", "friendship"])
  const offered = start.choices.find((c) => c.branch === "friendship")!
  expect(offered).toMatchObject({
    questId: "q_qa_date",
    stepId: "qa_date",
    decisionId: "qa_picnic",
    npcId: target,
    text: "Friends only, please.",
  })
  expect(offered).not.toHaveProperty("reward")
  expect(offered).not.toHaveProperty("flags")
  const answer = decide({ selection: offered, memory: reload(start.memory), turn: 2 })
  expect(answer.choices).toEqual([])
  expect(answer.memory.npcs[1].romanceDeclined).toBe(true)
})

it("stops pending romance steps in the same turn as a pause and on reload", () => {
  const quest = {
    ...invitation,
    steps: [
      {
        ...invitation.steps[0],
        next: {
          branch: "qa-picnic",
          options: { lean_in: [], not_yet: ["qa-walk"], friendship: [] },
        },
      },
      {
        id: "qa-walk",
        objective: "Take a walk.",
        journal_text: "Walk with Freya.",
        npc_ids: ["freya-stonehelm"],
        complete_when: { type: "visit", location_id: "loc-qa-quay" },
        next: [],
      },
    ],
  }
  const pack = withPack(loadQuestPack, { quests: [quest], dialogue: [] })
  const out = resolveAuthoredTurn({ ...initial, selection: { ...pick, branch: "not_yet" } }, pack)
  expect(out.completions).toHaveLength(0)
  expect(readQuestProgress(out.memory)[0].currentStepIds).toEqual(["qa_walk"])
  expect(
    resolveAuthoredTurn({ ...initial, turn: 2, memory: reload(out.memory) }, pack).completions,
  ).toHaveLength(0)
})

it("requires the relevant actor at a pending romance objective after a scene change", () => {
  const quest = {
    ...invitation,
    steps: [
      {
        ...invitation.steps[0],
        complete_when: { type: "visit", location_id: "loc-test-cove" },
        next: [],
        choices: undefined,
      },
    ],
  }
  const pack = withPack(loadQuestPack, { quests: [quest], dialogue: [] })
  const { memory } = resolveAuthoredTurn(initial, pack)
  const input = { ...initial, turn: 2, memory: reload(memory), locationId: "loc-test-cove" }
  expect(resolveAuthoredTurn({ ...input, presentNpcIds: ["ysra_venn"] }, pack).completions).toEqual(
    [],
  )
  expect(resolveAuthoredTurn(input, pack).completions).toHaveLength(1)
})

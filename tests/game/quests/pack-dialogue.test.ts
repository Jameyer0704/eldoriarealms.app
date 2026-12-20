import { describe, expect, it } from "vitest"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { resolveAuthoredTurn } from "@/lib/game/quests/resolve"
import { readQuestFlags } from "@/lib/game/quests/progress"
import { dialogue, line, oldSave, reload, withPack } from "./pack-fixture"

const npcId = "freya_iron"
const presentNpcIds = ["ysra_venn", npcId]
const base = {
  memory: oldSave(),
  npcId,
  presentNpcIds,
  context: "romance:spark",
  initiatedOrAccepted: true,
}
const offer = {
  ...line("qa-picnic", "romance:spark", { min_stage: "spark" }),
  lines: [
    {
      speaker: "npc",
      text: "Join me for a picnic?",
      choices: [
        { text: "I'd like that.", next_id: "qa-yes", sets_flags: ["qa_yes"] },
        { text: "Rain check?", next_id: "qa-later", sets_flags: ["qa_pause"] },
        {
          text: "Let's keep this friendly.",
          next_id: "qa-friends",
          sets_flags: ["qa_friends", "freya_romance_declined"],
          bond_delta: 0,
        },
      ],
    },
  ],
}
const replies = [
  line("qa-yes", "idle", { memory_flag: "qa_yes" }),
  line("qa-later", "idle", { memory_flag: "qa_pause" }),
  line("qa-friends", "idle", { memory_flag: "qa_friends" }),
]
const other = { ...line("qa-ysra", "idle"), npc_id: "ysra-venn" }
const pack = withPack(loadQuestPack, { dialogue: [...dialogue, offer, ...replies, other] })
const pick = (nextId: string) => ({ ...base, recordId: "qa-picnic", nextId })

describe("selection and visibility of authored dialogue", () => {
  it("selects only the requested NPC, only at the current step, before and after reload", () => {
    const query = { ...base, context: "quest:q-qa-practice" }
    expect(pack.dialogueFor(query)).toEqual([])
    const input = {
      memory: base.memory,
      turn: 1,
      locationId: "loc-qa-quay",
      presentNpcIds,
      storyItemIds: [],
      flags: [],
      questTags: [],
      beatTags: [],
      rumourTags: [],
    }
    const visit = resolveAuthoredTurn(input, pack)
    const current = { ...query, memory: reload(visit.memory) }
    expect(pack.dialogueFor(current).map((r) => r.id)).toEqual(["qa-hello"])
    expect(pack.dialogueFor({ ...current, npcId: "ysra_venn" })).toEqual([])
    expect(pack.dialogueFor({ ...current, presentNpcIds: ["ysra_venn"] })).toEqual([])
    const talk = resolveAuthoredTurn(
      {
        ...input,
        ...current,
        interactedNpcId: npcId,
        turn: 2,
        questTags: [{ questId: "q-qa-practice", stepId: "qa-talk" }],
      },
      pack,
    )
    expect(pack.dialogueFor({ ...query, memory: reload(talk.memory) })).toEqual([])
  })

  it("does not offer romance when consent, stage or availability is missing", () => {
    expect(pack.dialogueFor(base).map((r) => r.id)).toEqual(["qa-date", "qa-picnic"])
    expect(pack.dialogueFor({ ...base, initiatedOrAccepted: false })).toEqual([])
    for (const patch of [
      { stage: "friend" },
      { romanceDeclined: true },
      { romancePaused: true },
      { romanceable: false },
    ]) {
      const memory = oldSave()
      Object.assign(memory.npcs[1], patch)
      expect(pack.dialogueFor({ ...base, memory })).toEqual([])
      expect(pack.chooseDialogue({ ...pick("qa-yes"), memory })).toBeUndefined()
    }
  })

  it("requires separate trusted approval, Mature Mode, consent and stage for mature records", () => {
    const memory = oldSave()
    const approvedMatureIds = new Set(["qa-mature"])
    const query = {
      ...base,
      memory,
      context: "romance:confidant",
      matureMode: true,
      approvedMatureIds,
    }
    expect(pack.dialogueFor(query)).toEqual([])
    memory.npcs[1].stage = "confidant"
    expect(pack.dialogueFor({ ...query, matureMode: false })).toEqual([])
    expect(pack.dialogueFor({ ...query, approvedMatureIds: undefined })).toEqual([])
    expect(pack.dialogueFor({ ...query, initiatedOrAccepted: false })).toEqual([])
    expect(pack.dialogueFor(query).map((r) => r.id)).toEqual(["qa-mature"])
    expect(JSON.stringify(pack)).not.toContain("qa-mature")
  })

  it.each([
    ["qa-yes", "qa_yes", false, false],
    ["qa-later", "qa_pause", false, true],
    ["qa-friends", "qa_friends", true, false],
  ] as const)(
    "saves only the selected reply %s and cannot replay it or switch branches",
    (nextId, flag, decline, pause) => {
      const selected = pack.chooseDialogue(pick(nextId))!
      expect(selected.reply.id).toBe(nextId)
      const memory = reload(selected.memory)
      expect(readQuestFlags(memory)).toContain(flag)
      expect(memory.npcs[0].romanceDeclined).toBeFalsy()
      expect(Boolean(memory.npcs[1].romanceDeclined)).toBe(decline)
      expect(Boolean((memory.npcs[1] as { romancePaused?: boolean }).romancePaused)).toBe(pause)
      expect(memory.npcs[1]).toMatchObject({ affection: 6, trust: 4, tension: 1 })
      expect(pack.dialogueFor({ ...base, memory, context: "idle" }).map((d) => d.id)).toEqual([
        nextId,
      ])
      for (const reply of replies)
        expect(pack.chooseDialogue({ ...pick(reply.id), memory })).toBeUndefined()
      expect(pack.dialogueFor({ ...base, memory }).map((d) => d.id)).not.toContain("qa-picnic")
    },
  )

  it("ignores cross-NPC, invented, stale and unoffered links", () => {
    const choice = pick("qa-friends")
    expect(pack.chooseDialogue({ ...choice, npcId: "ysra_venn" })).toBeUndefined()
    expect(pack.chooseDialogue({ ...choice, presentNpcIds: ["ysra_venn"] })).toBeUndefined()
    expect(pack.chooseDialogue({ ...choice, nextId: "qa-ysra" })).toBeUndefined()
    expect(pack.chooseDialogue({ ...choice, nextId: "qa-no-such-record" })).toBeUndefined()
    expect(pack.chooseDialogue({ ...choice, recordId: "qa-date" })).toBeUndefined()
    expect(readQuestFlags(base.memory)).toEqual([])
  })

  it("honors time, region, location, gift and exact stage conditions", () => {
    const pack = withPack(loadQuestPack, {
      dialogue: [
        line("qa-gift", "gift", {
          stage: "spark",
          region: "harbor-estuary",
          time: "dusk",
          gift_taste: "loved",
          location_id: "loc-qa-quay",
        }),
      ],
    })
    const input = {
      ...base,
      context: "gift",
      regionId: "harbor_estuary",
      locationId: "loc_qa_quay",
      giftTaste: "loved",
    }
    expect(pack.dialogueFor(input).map((d) => d.id)).toEqual(["qa-gift"])
    for (const change of [
      { timeOfDay: "morning" },
      { locationId: "other" },
      { giftTaste: "disliked" },
      { regionId: "other" },
    ]) {
      expect(pack.dialogueFor({ ...input, ...change })).toEqual([])
    }
    const memory = oldSave()
    memory.npcs[1].stage = "beloved"
    expect(pack.dialogueFor({ ...input, memory })).toEqual([])
  })
})

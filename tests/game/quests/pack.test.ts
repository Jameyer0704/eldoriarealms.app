import { describe, expect, it } from "vitest"
import { loadAuthoredQuests } from "@/lib/content/authored"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { finalizeQuestCompletion } from "@/lib/game/quests/library-engine"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { resolveAuthoredTurn } from "@/lib/game/quests/resolve"
import { gift, invitation, line, oldSave, practice, reload, withPack } from "./pack-fixture"

describe("server quest pack", () => {
  it("projects the local quest packs and resolves every reward and romance target", () => {
    const pack = loadQuestPack()
    const authored = loadAuthoredQuests()
    expect(pack.defs.length).toBe(authored.filter((q) => q.rating === "pg13").length)
    for (const row of authored.filter((q) => q.rating === "pg13")) {
      const def = pack.defById(row.id)!
      expect(def?.id).toBe(row.repo_id)
      expect(pack.defById(def.id)).toBe(def)
      if (row.kind === "romance")
        expect(npcDefinitionById(def.romanceNpcId!)?.romanceable).toBe(true)
      for (const item of def.rewards.items ?? []) expect(pack.items.get(item)?.id).toBe(item)
    }
  })

  it("reads independent new files, translates snake case, and honors custom item aliases", () => {
    const pack = withPack(loadQuestPack)
    const quest = pack.defById(practice.id)
    expect(quest).toMatchObject({
      id: "q_qa_practice",
      kind: "world",
      regionId: "harbor_estuary",
      startStepId: "qa_talk",
      startWhen: { type: "visit", locationId: "loc_qa_quay" },
      rewards: { items: ["qa_test_chime"], bond: [{ npcId: "freya_iron", kind: "helped_goal" }] },
    })
    expect(quest?.steps[0]).toMatchObject({
      completeWhen: { type: "talk", npcId: "freya_iron" },
      next: ["qa_listen"],
    })
    expect(pack.items.get("qa_test_chime")?.lore).toBe("The guild made it.")
    expect(pack.defById(invitation.id)?.romanceNpcId).toBe("freya_iron")
  })

  it("reads a synthetic expansion of 15 custom grants without relying on the client index", () => {
    const items = Array.from({ length: 15 }, (_, i) => ({
      ...gift,
      id: "i-qa-prize-" + i,
      repo_id: "i_custom_" + i,
    }))
    const quests = items.map((row, i) => ({
      ...practice,
      id: "q-qa-prize-" + i,
      repo_id: "q_custom_" + i,
      rewards: { item_ids: [row.id], text: "A prize." },
    }))
    const pack = withPack(loadQuestPack, { items, quests, dialogue: [] })
    expect(pack.defs).toHaveLength(15)
    for (let i = 0; i < 15; i++) {
      const q = pack.defById("q-qa-prize-" + i)
      expect(q?.rewards.items).toEqual(["i_custom_" + i])
      expect(pack.items.get("i_custom_" + i)?.name).toBe("Test chime")
    }
  })

  it("rejects missing rewards and dangling step targets instead of silently dropping them", () => {
    expect(() => withPack(loadQuestPack, { items: [] })).toThrow(/i-qa-chime/)
    const broken = structuredClone(practice)
    broken.steps[0].next = ["missing-step"]
    expect(() => withPack(loadQuestPack, { quests: [broken] })).toThrow(/missing.step/)
  })
})

it("keeps branch-only items and bond recipients separate when a quest has more than one outcome", () => {
  const rewards = {
    ...practice.rewards,
    items_by_branch: { bright: ["i-qa-chime"], low: ["i-qa-coin"] },
    bond: [
      {
        npc_id: "freya-stonehelm",
        kind: "helped_goal",
        when_branch: { decision_id: "qa-tone", branch: "bright" },
      },
      {
        npc_id: "torin-skaldsson",
        kind: "shared_moment",
        when_branch: { decision_id: "qa-tone", branch: "low" },
      },
    ],
  }
  const pack = withPack(loadQuestPack, {
    items: [gift, { ...gift, id: "i-qa-coin", repo_id: "qa_coin" }],
    quests: [{ ...practice, rewards }],
  })
  const def = pack.defById(practice.id)!
  expect(def).toBeDefined()
  const result = finalizeQuestCompletion(
    def,
    {
      questId: def.id,
      status: "complete",
      currentStepIds: [],
      doneStepIds: ["qa_talk", "qa_listen", "qa_decide", "qa_end"],
      branchChoices: { qa_decide: "low" },
      updatedTurn: 4,
    },
    4,
  )
  expect(result.rewards?.items).toEqual(["qa_coin"])
  expect(result.rewards?.bond).toEqual([{ npcId: "torin_frost", kind: "shared_moment" }])
})

it("selects each of 25 synthetic speakers, resolves two independent quests each, and grants all 15 awards once", () => {
  const cast = [
    ["ysra-venn", "ysra_venn"],
    ["orren-vale", "orren_vale"],
    ["miri-lark", "miri_lark"],
    ["cael-maren", "cael_maren"],
    ["nerissa-tide", "nerissa_tide"],
    ["kael-thornmantle", "kael_rivervale"],
    ["isyra-vale", "isyra_veil"],
    ["tomas-briar", "tomas_briar"],
    ["seraphine-dumont", "sera_llerivalen"],
    ["voss-valen", "voss_valen"],
    ["calista-vane", "calista_vane"],
    ["lyra-moonwhisper", "lyra_silvergale"],
    ["zephyr-quill", "zephyr_quill"],
    ["corvus-ash", "corvus_ash"],
    ["brenna-kestrel", "brenna_kestrel"],
    ["theron-ashvein", "theron_frosthold"],
    ["freya-stonehelm", "freya_iron"],
    ["torin-skaldsson", "torin_frost"],
    ["daren-coalhand", "daren_ember"],
    ["sable-marr", "sable_marr"],
    ["ignis-ashborn", "ignis_khor"],
    ["malakai-dusk", "malakai_veil"],
    ["rowan-belladonna", "rowan_silk"],
    ["sylva-nightbloom", "sylva_thorn"],
    ["garrick-vance", "garrick_ash"],
  ]
  const items = cast
    .slice(0, 15)
    .map(([npc], i) => ({
      ...gift,
      id: "i-signal-" + i,
      repo_id: "signal_" + i,
      gift_npc_ids: [npc],
    }))
  const quests = cast.flatMap(([npc], i) =>
    ["first", "second"].map((part) => ({
      ...invitation,
      id: "q-qa-" + part + "-" + i,
      kind: "side",
      giver_npc_id: npc,
      romance_npc_id: undefined,
      start_when: { ...invitation.start_when, npc_id: npc },
      steps: [
        {
          ...invitation.steps[0],
          npc_ids: [npc],
          choices: invitation.steps[0].choices.map((c) => ({
            ...c,
            text: c.text + " " + i,
            sets_flags: ["qa_" + i + "_" + c.branch],
          })),
        },
      ],
      rewards: { text: "Signal", item_ids: i < 15 && part === "first" ? [items[i].id] : [] },
    })),
  )
  const dialogue = cast.flatMap(([npc], i) =>
    Array.from({ length: 20 }, (_, j) => ({
      ...line("qa-line-" + i + "-" + j, "idle"),
      npc_id: npc,
    })),
  )
  const pack = withPack(loadQuestPack, { items, quests, dialogue })
  expect(pack.defs).toHaveLength(50)
  const all = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const awards: string[] = []
  for (const [i, [npc, id]] of cast.entries()) {
    const memory = oldSave()
    const distractor = all.npcs.find((n) => n.id !== id && n.romanceable)!
    memory.npcs = [distractor, { ...all.npcs.find((n) => n.id === id)!, stage: "spark" }]
    const presentNpcIds = [distractor.id, id]
    const visible = pack.dialogueFor({ memory, npcId: id, presentNpcIds, context: "idle" })
    expect(visible).toHaveLength(20)
    expect(visible.every((d) => d.id.startsWith("qa-line-" + i + "-") && d.npcId === id)).toBe(true)
    for (const part of ["first", "second"]) {
      const questId = "q-qa-" + part + "-" + i
      expect(pack.defById(questId)?.romanceNpcId).toBe(id)
      const input = {
        memory,
        npcId: id,
        presentNpcIds,
        turn: 1,
        locationId: "loc-qa-quay",
        storyItemIds: [],
        flags: [],
        rumourTags: [],
        beatTags: [],
        interactedNpcId: npc,
        questTags: [{ questId, stepId: "qa-date" }],
        lastChoiceText: "Friends only, please. " + i,
      }
      const result = resolveAuthoredTurn(input, pack)
      expect(result.completions.map((r) => r.questId)).toEqual([questId.replaceAll("-", "_")])
      expect(result.memory.npcs[0].romanceDeclined).toBeFalsy()
      expect(result.memory.npcs[1].romanceDeclined).toBe(true)
      const replay = resolveAuthoredTurn(
        { ...input, turn: 2, memory: reload(result.memory), inventory: result.inventory },
        pack,
      )
      expect(replay.completions).toEqual([])
      expect(replay.itemGrants).toHaveLength(0)
      awards.push(...replay.inventory.map((r) => r.itemId))
    }
  }
  expect(awards).toEqual(items.map((item) => item.repo_id))
})

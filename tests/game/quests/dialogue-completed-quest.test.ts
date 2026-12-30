import { describe, expect, it } from "vitest"
import { createDialogueIndex } from "@/lib/game/quests/dialogue"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { dialogueRecordSchema } from "@/lib/content/authored"
import type { StoryMemory } from "@/lib/game/story-memory"
import { invitation, line, oldSave, practice, reload, withPack } from "./pack-fixture"

const npcId = "freya_iron"
const questId = practice.id

function memoryWith(
  status?: "available" | "active" | "complete" | "failed" | "expired",
  id = practice.repo_id,
): StoryMemory {
  return {
    ...oldSave(),
    ...(status
      ? {
          questProgress: [
            {
              questId: id,
              status,
              currentStepIds: [],
              doneStepIds: [],
              branchChoices: {},
              updatedTurn: 1,
            },
          ],
        }
      : {}),
  } as StoryMemory
}

function query(memory: StoryMemory, context: string) {
  return { memory, npcId, presentNpcIds: [npcId], context }
}

describe("dialogue hidden by a completed quest", () => {
  it.each(["greeting", "idle"])(
    "%s hook shows before completion and hides afterwards, including after reload",
    (context) => {
      const pack = withPack(loadQuestPack, {
        dialogue: [
          line("qa-hook", context, { hide_when_quest_complete: questId }),
          line("qa-ambient", context),
          line("qa-other", context, { hide_when_quest_complete: invitation.id }),
        ],
      })
      const ids = (memory: StoryMemory) =>
        pack.dialogueFor(query(memory, context)).map((d) => d.id)
      expect(ids(memoryWith())).toEqual(["qa-hook", "qa-ambient", "qa-other"])
      for (const status of ["available", "active", "failed", "expired"] as const)
        expect(ids(memoryWith(status))).toEqual(["qa-hook", "qa-ambient", "qa-other"])
      expect(ids(memoryWith("complete"))).toEqual(["qa-ambient", "qa-other"])
      expect(ids(memoryWith("complete", questId))).toEqual(["qa-ambient", "qa-other"])
      expect(ids(reload(memoryWith("complete")))).toEqual(["qa-ambient", "qa-other"])
      // A repeated quest becomes visible again when its progress resets.
      expect(ids(memoryWith("active"))).toContain("qa-hook")
      expect(pack.dialogueFor(query(memoryWith(), context))[0].lines[0].text).toBe("QA qa-hook")
    },
  )

  it("also hides a completed hook reached through a dialogue choice", () => {
    const source = {
      ...line("qa-source", "gift"),
      lines: [
        {
          speaker: "npc",
          text: "Any questions?",
          choices: [{ text: "Tell me more", next_id: "qa-hook" }],
        },
      ],
    }
    const pack = withPack(loadQuestPack, {
      dialogue: [source, line("qa-hook", "idle", { hide_when_quest_complete: questId })],
    })
    const pick = (memory: StoryMemory) =>
      pack.chooseDialogue({
        ...query(memory, "gift"),
        recordId: "qa-source",
        nextId: "qa-hook",
      })
    expect(pick(memoryWith())?.reply.id).toBe("qa-hook")
    expect(pick(memoryWith("complete"))).toBeUndefined()
  })

  it("keeps other conditions and reads completion from older journal-only saves", () => {
    const pack = withPack(loadQuestPack, {
      dialogue: [
        line("qa-hook", "idle", {
          hide_when_quest_complete: questId,
          location_id: "loc-qa-quay",
        }),
      ],
    })
    const legacy = oldSave()
    legacy.quests = [
      { id: questId, title: "Practice", kind: "side", status: "complete", objectives: [], reward: "" },
    ]
    expect(
      pack.dialogueFor({ ...query(oldSave(), "idle"), locationId: "loc-qa-quay" }),
    ).toHaveLength(1)
    expect(
      pack.dialogueFor({ ...query(oldSave(), "idle"), locationId: "loc-elsewhere" }),
    ).toEqual([])
    expect(pack.dialogueFor({ ...query(legacy, "idle"), locationId: "loc-qa-quay" })).toEqual([])
    const reset = { ...memoryWith("available"), quests: legacy.quests }
    expect(pack.dialogueFor({ ...query(reset, "idle"), locationId: "loc-qa-quay" })).toHaveLength(
      1,
    )
  })

  it.each([undefined, null, "", "   ", "q-unknown", "__proto__", "constructor"])(
    "safely ignores a missing or unknown quest id: %s",
    (id) => {
      const conditions = id === undefined ? {} : { hide_when_quest_complete: id }
      const record = line("qa-hook", "greeting", conditions)
      expect(dialogueRecordSchema.safeParse(record).success).toBe(true)
      const pack = withPack(loadQuestPack, { dialogue: [record] })
      for (const memory of [memoryWith(), memoryWith("complete"), memoryWith("complete", "q_unknown")])
        expect(pack.dialogueFor(query(memory, "greeting")).map((d) => d.id)).toEqual(["qa-hook"])
    },
  )

  it("ignores malformed conditions passed directly to the selector", () => {
    const record = dialogueRecordSchema.parse(
      line("qa-hook", "idle", { hide_when_quest_complete: questId }),
    )
    const malformed = {
      ...record,
      conditions: { hide_when_quest_complete: 42 },
    } as unknown as typeof record
    const pack = withPack(loadQuestPack)
    const index = createDialogueIndex([malformed], pack.defById)
    expect(index.dialogueFor(query(memoryWith("complete"), "idle"))).toHaveLength(1)
    const missingSaveData = { ...oldSave(), quests: undefined, questProgress: null }
    const normal = createDialogueIndex([record], pack.defById)
    expect(
      normal.dialogueFor(query(missingSaveData as unknown as StoryMemory, "idle")),
    ).toHaveLength(1)
  })
})

import "server-only"
import type { DialogueRecord } from "@/lib/content/authored"
import type { StoryMemory } from "@/lib/game/story-memory"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { applyAuthoredBoundary, npcRomanceStage, romanceBlocked } from "./bond-stage-stub"
import type { QuestCatalog } from "./library-engine"
import { mergeQuestFlags, readQuestFlags, readQuestProgress } from "./progress"
import { romanceStageAtLeast, type RomanceStage } from "./types"

export interface DialogueQuery {
  memory: StoryMemory
  npcId: string
  presentNpcIds: readonly string[]
  context: string
  locationId?: string
  regionId?: string
  timeOfDay?: string
  giftTaste?: string
  initiatedOrAccepted?: boolean
  matureMode?: boolean
  /** Only server-approved records that have passed all existing content gates for this turn. */
  approvedMatureIds?: ReadonlySet<string>
}

type DialogueMemory = StoryMemory & { dialogueChoices?: Record<string, string> }
type Choice = NonNullable<DialogueRecord["lines"][number]["choices"]>[number]
const normalize = (id: string) => id.replaceAll("-", "_")

function boundary(choice: Choice, flags: string[]) {
  if (choice.intent === "friendship" || flags.some((key) => key.endsWith("_romance_declined")))
    return "friendship"
  if (choice.intent === "not_yet" || flags.some((key) => /_(pause|not_yet)$/.test(key)))
    return "not_yet"
}

function visibleLine(row: DialogueRecord) {
  return {
    id: row.id,
    npcId: authoredNpcId(row.npc_id),
    context: row.context,
    lines: row.lines.map((line) => ({
      speaker: line.speaker,
      text: line.text,
      choices: line.choices?.map((c) => ({
        text: c.text,
        nextId: c.next_id,
        intent: typeof c.intent === "string" ? c.intent : undefined,
      })),
    })),
  }
}

function hiddenByCompletedQuest(
  row: DialogueRecord,
  memory: StoryMemory,
  defById: QuestCatalog["defById"],
): boolean {
  if (row.context !== "greeting" && row.context !== "idle") return false
  const id: unknown = row.conditions?.hide_when_quest_complete
  if (typeof id !== "string" || !id.trim()) return false
  const quest = defById(id.trim())
  if (!quest) return false
  const sameQuest = (candidate: unknown) =>
    typeof candidate === "string" &&
    (candidate === quest.id || defById(candidate)?.id === quest.id)
  const progress = readQuestProgress(memory).filter((p) => sameQuest(p.questId))
  if (progress.length) return progress.some((p) => p.status === "complete")
  // Older saves may record completion only in the journal.
  return (
    Array.isArray(memory.quests) &&
    memory.quests.some((q) => q?.status === "complete" && sameQuest(q.id))
  )
}

function matches(row: DialogueRecord, query: DialogueQuery, defById: QuestCatalog["defById"]) {
  const { memory, initiatedOrAccepted } = query
  const npcId = authoredNpcId(query.npcId)
  if (
    authoredNpcId(row.npc_id) !== npcId ||
    !query.presentNpcIds.some((key) => authoredNpcId(key) === npcId)
  )
    return false
  if (memory.world?.deadNpcIds.includes(npcId)) return false
  const actor =
    memory.npcs.find((n) => n.id === npcId) ?? memory.companions.find((n) => n.id === npcId)
  if (!actor) return false
  const conditions = row.conditions ?? {}
  const gated =
    row.rating === "mature" || conditions.mature_mode === true || !!conditions.explicit_text_gate
  if (gated && !(query.matureMode && query.approvedMatureIds?.has(row.id) && initiatedOrAccepted))
    return false
  if (conditions.player_initiated_or_accepted && !initiatedOrAccepted) return false
  const romantic = row.context.startsWith("romance:")
  if (romantic && !initiatedOrAccepted) return false
  if ((romantic || gated || conditions.romance_declined === false) && romanceBlocked(memory, npcId))
    return false
  if (conditions.romance_declined === true && !actor.romanceDeclined) return false
  const stage = npcRomanceStage(memory, npcId)
  if (conditions.stage && conditions.stage !== stage) return false
  const min =
    conditions.min_stage ?? (romantic && !conditions.stage ? row.context.slice(8) : undefined)
  if (min && !romanceStageAtLeast(stage, min as RomanceStage)) return false
  if (conditions.bond_min != null && actor.affection < conditions.bond_min) return false
  if (conditions.gift_taste && conditions.gift_taste !== query.giftTaste) return false
  if (conditions.time && conditions.time !== (query.timeOfDay ?? memory.scene.timeOfDay))
    return false
  if (
    typeof conditions.region === "string" &&
    normalize(conditions.region) !== normalize(query.regionId ?? "")
  )
    return false
  if (
    typeof conditions.location_id === "string" &&
    normalize(conditions.location_id) !==
      normalize(query.locationId ?? memory.world?.currentLocationId ?? "")
  )
    return false
  if (hiddenByCompletedQuest(row, memory, defById)) return false
  const flag = conditions.memory_flag
  if (
    typeof flag === "string" &&
    !readQuestFlags(memory).includes(flag) &&
    memory.world?.worldFlags[flag] !== true
  )
    return false
  if (row.context.startsWith("quest:")) {
    const quest = defById(row.context.slice(6))
    if (!quest || (quest.romanceNpcId && romanceBlocked(memory, quest.romanceNpcId))) return false
    const progress = readQuestProgress(memory).find((p) => p.questId === quest.id)
    if (progress?.status !== "active") return false
    if (
      conditions.quest_step &&
      !progress.currentStepIds.includes(normalize(conditions.quest_step))
    )
      return false
  } else if (conditions.quest_step) return false
  return true
}

/** Keep all raw dialogue (including gated variants) private to the server. */
export function createDialogueIndex(records: DialogueRecord[], defById: QuestCatalog["defById"]) {
  const rows = new Map(records.map((d) => [d.id, d]))
  const sources = new Map<string, string[]>()
  for (const row of records) {
    for (const line of row.lines)
      for (const choice of line.choices ?? []) {
        if (choice.next_id)
          sources.set(choice.next_id, [...(sources.get(choice.next_id) ?? []), row.id])
      }
  }
  function offered(row: DialogueRecord, query: DialogueQuery) {
    const saved = (query.memory as DialogueMemory).dialogueChoices
    if (saved && Object.hasOwn(saved, row.id)) return false
    const parents = sources.get(row.id)
    if (parents && !parents.some((id) => saved?.[id] === row.id)) return false
    if (row.context !== query.context) {
      if (!row.context.startsWith("quest:") || !query.context.startsWith("quest:")) return false
      if (defById(row.context.slice(6)) !== defById(query.context.slice(6))) return false
    }
    return matches(row, query, defById)
  }
  function dialogueFor(query: DialogueQuery) {
    return records.filter((row) => offered(row, query)).map(visibleLine)
  }
  function chooseDialogue(query: DialogueQuery & { recordId: string; nextId: string }) {
    const source = rows.get(query.recordId)
    const reply = rows.get(query.nextId)
    if (!source || !reply || !offered(source, query)) return
    const options = source.lines
      .flatMap((line) => line.choices ?? [])
      .filter((choice) => choice.next_id === reply.id)
    if (options.length !== 1) return
    const choice = options[0]
    const flags = Array.isArray(choice.sets_flags)
      ? choice.sets_flags.filter((key): key is string => typeof key === "string")
      : []
    const memory: DialogueMemory = query.memory
    const candidate = {
      ...memory,
      questFlags: mergeQuestFlags(memory, flags),
      dialogueChoices: { ...memory.dialogueChoices, [source.id]: reply.id },
    }
    if (!matches(reply, { ...query, memory: candidate }, defById)) return
    const branch = boundary(choice, flags)
    const next = branch
      ? applyAuthoredBoundary(candidate, authoredNpcId(source.npc_id), branch)
      : candidate
    return { memory: next, reply: visibleLine(reply) }
  }
  return { dialogueFor, chooseDialogue }
}

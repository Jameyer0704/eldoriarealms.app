import harborQuests from "@/content/eldoria/quests/batch-01-harbor.json"
import rivervaleQuests from "@/content/eldoria/quests/batch-02-rivervale.json"
import { normalizeNpcIdForSprite } from "@/lib/world2d/sprites-v1"
import { readQuestProgress } from "@/lib/game/quests/progress"

export type QuestMarkerKind = "available" | "in-progress" | "turn-in" | null

type QuestStepRow = {
  id: string
  npc_ids?: string[]
  complete_when?: { type?: string; npc_id?: string }
}

type QuestRow = {
  id: string
  giver_npc_id?: string
  start_step_id?: string
  steps?: QuestStepRow[]
}

const QUEST_ROWS: QuestRow[] = [...(harborQuests as QuestRow[]), ...(rivervaleQuests as QuestRow[])]

function stepNpcIds(step: QuestStepRow | undefined): string[] {
  if (!step) return []
  const ids = [...(step.npc_ids ?? [])]
  if (step.complete_when?.type === "talk" && step.complete_when.npc_id) {
    ids.push(step.complete_when.npc_id)
  }
  return ids.map(normalizeNpcIdForSprite)
}

function findStep(quest: QuestRow, stepId: string): QuestStepRow | undefined {
  return quest.steps?.find((s) => s.id === stepId)
}

function isTurnInForNpc(quest: QuestRow, stepIds: string[], npcId: string): boolean {
  const npc = normalizeNpcIdForSprite(npcId)
  for (const stepId of stepIds) {
    const step = findStep(quest, stepId)
    if (step?.complete_when?.type === "talk" && normalizeNpcIdForSprite(step.complete_when.npc_id ?? "") === npc) {
      return true
    }
  }
  return false
}

function isActiveStepNpc(quest: QuestRow, stepIds: string[], npcId: string): boolean {
  const npc = normalizeNpcIdForSprite(npcId)
  for (const stepId of stepIds) {
    if (stepNpcIds(findStep(quest, stepId)).includes(npc)) return true
  }
  return false
}

/** Quest UI pin above an npc hotspot (client-safe; uses persisted progress only). */
export function questMarkerKindForNpc(memory: unknown, npcId: string): QuestMarkerKind {
  const npc = normalizeNpcIdForSprite(npcId)
  const progress = readQuestProgress(memory)
  const activeByQuest = new Map(
    progress.filter((p) => p.status === "active").map((p) => [p.questId, p.currentStepIds] as const),
  )
  const terminal = new Set(
    progress.filter((p) => p.status === "complete" || p.status === "failed").map((p) => p.questId),
  )

  for (const quest of QUEST_ROWS) {
    const stepIds = activeByQuest.get(quest.id)
    if (stepIds?.length && isTurnInForNpc(quest, stepIds, npc)) return "turn-in"
  }

  for (const quest of QUEST_ROWS) {
    const stepIds = activeByQuest.get(quest.id)
    if (!stepIds?.length) continue
    if (isActiveStepNpc(quest, stepIds, npc)) return "in-progress"
    if (quest.giver_npc_id && normalizeNpcIdForSprite(quest.giver_npc_id) === npc) return "in-progress"
  }

  for (const quest of QUEST_ROWS) {
    if (terminal.has(quest.id) || activeByQuest.has(quest.id)) continue
    if (quest.giver_npc_id && normalizeNpcIdForSprite(quest.giver_npc_id) === npc) return "available"
  }

  return null
}

export function questMarkerFrame(kind: Exclude<QuestMarkerKind, null>): string {
  return `quest-marker-${kind}`
}
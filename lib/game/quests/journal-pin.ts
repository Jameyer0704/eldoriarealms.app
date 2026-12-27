import { questDefById } from "@/lib/game/quests/authored"
import { journalQuestDefinition } from "@/lib/game/quests/mirror"
import { readQuestProgress, readTrackedQuestId, setTrackedQuestId } from "@/lib/game/quests/progress"
import type { StoryMemoryQuest } from "@/lib/game/story-memory"

export interface JournalPinView {
  empty: boolean
  questId?: string
  title?: string
  summary?: string
  nextObjective?: string
  doneCount: number
  totalSteps: number
}

function asRecord(memory: unknown): Record<string, unknown> {
  if (memory && typeof memory === "object") return memory as Record<string, unknown>
  return {}
}

/** Prefer the journal pin, then the legacy library activeQuestId. */
export function readPinnedQuestId(memory: unknown): string | undefined {
  const tracked = readTrackedQuestId(memory)
  if (tracked) return tracked
  const active = asRecord(memory).activeQuestId
  return typeof active === "string" && active ? active : undefined
}

export function pinQuest(memory: unknown, questId: string): Record<string, unknown> {
  const next = setTrackedQuestId(memory, questId)
  return { ...next, activeQuestId: questId }
}

export function unpinQuest(memory: unknown): Record<string, unknown> {
  const next = setTrackedQuestId(memory, null)
  const { activeQuestId: _drop, ...rest } = next
  return rest
}

export function journalPinView(memory: unknown): JournalPinView {
  const questId = readPinnedQuestId(memory)
  if (!questId) return { empty: true, doneCount: 0, totalSteps: 0 }

  const progress = readQuestProgress(memory).find((row) => row.questId === questId)
  const mirrored = Array.isArray(asRecord(memory).quests)
    ? (asRecord(memory).quests as StoryMemoryQuest[]).find((q) => q.id === questId)
    : undefined
  const def = journalQuestDefinition(mirrored) ?? questDefById(questId)
  if (!def) {
    return { empty: false, questId, title: questId, doneCount: 0, totalSteps: 0 }
  }
  const currentId = progress?.currentStepIds[0]
  const current = def.steps.find((step) => step.id === currentId) ?? def.steps[0]
  const doneCount = progress?.doneStepIds.length ?? mirrored?.objectives.filter((o) => o.done).length ?? 0
  const totalSteps = def.steps.length || mirrored?.objectives.length || 0
  return {
    empty: false,
    questId,
    title: "title" in def ? def.title : questId,
    summary: "summary" in def ? def.summary : undefined,
    nextObjective: current && "journalText" in current ? current.journalText : current && "text" in current ? String((current as { text?: string }).text) : undefined,
    doneCount,
    totalSteps,
  }
}

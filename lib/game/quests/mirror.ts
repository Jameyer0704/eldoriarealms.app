import { AUTHORED_QUESTS, questDefById } from "@/lib/game/quests/authored"
import type { QuestDef, QuestProgress } from "@/lib/game/quests/types"
import type { StoryMemoryQuest } from "@/lib/game/story-memory"

function mirrorKind(kind: QuestDef["kind"]): "main" | "side" {
  return kind === "main" ? "main" : "side"
}

export function mirrorQuestsToStoryMemory(
  progressList: QuestProgress[],
): StoryMemoryQuest[] {
  const out: StoryMemoryQuest[] = []
  for (const p of progressList) {
    if (p.status === "available") continue
    const def = questDefById(p.questId)
    if (!def) continue
    const objectives = def.steps.map((step) => ({
      id: step.id,
      text: step.journalText.slice(0, 200),
      done: p.doneStepIds.includes(step.id),
    }))
    const status = p.status === "complete" ? "complete" : "active"
    out.push({
      id: def.id,
      title: def.title,
      kind: mirrorKind(def.kind),
      objectives,
      reward: def.rewards.text,
      status,
    })
  }
  // Preserve narrated / library quests not in authored pack when caller merges
  return out
}

export function mergeMirroredQuests(
  existing: StoryMemoryQuest[] | undefined,
  mirrored: StoryMemoryQuest[],
): StoryMemoryQuest[] {
  const authoredIds = new Set(AUTHORED_QUESTS.map((q) => q.id))
  const kept = (existing ?? []).filter((q) => !authoredIds.has(q.id))
  return [...kept, ...mirrored]
}
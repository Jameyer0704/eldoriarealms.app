import { questDefById } from "@/lib/game/quests/authored"
import type { QuestDef, QuestProgress, QuestStep } from "@/lib/game/quests/types"
import type { StoryMemoryQuest } from "@/lib/game/story-memory"

function mirrorKind(kind: QuestDef["kind"]): "main" | "side" {
  return kind === "main" ? "main" : "side"
}

// Keep just the public journal fields on the save. The browser never loads server packs.
interface MirroredQuest extends StoryMemoryQuest {
  questKind: QuestDef["kind"]
  summary: string
  romanceNpcId?: string
  objectives: (StoryMemoryQuest["objectives"][number] & { locationId?: string })[]
}

function visibleSteps(def: QuestDef, progress: QuestProgress): QuestStep[] {
  const visible = new Set(progress.doneStepIds)
  const pending = [...progress.currentStepIds]
  while (pending.length) {
    const id = pending.shift()!
    if (visible.has(id)) continue
    visible.add(id)
    const step = def.steps.find((s) => s.id === id)
    // Wait until the player chooses a branch before listing its objectives.
    if (step && Array.isArray(step.next)) pending.push(...step.next)
  }
  return def.steps.filter((s) => visible.has(s.id))
}

export function journalQuestDefinition(quest: StoryMemoryQuest | undefined) {
  const row = quest as MirroredQuest | undefined
  if (!row?.questKind || !Array.isArray(row.objectives)) return
  return {
    id: row.id,
    title: row.title,
    kind: row.questKind,
    summary: row.summary,
    romanceNpcId: row.romanceNpcId,
    steps: row.objectives.map((o) => ({ id: o.id, journalText: o.text, locationId: o.locationId })),
  }
}

export function mirrorQuestsToStoryMemory(
  progressList: QuestProgress[],
  lookup: typeof questDefById = questDefById,
): StoryMemoryQuest[] {
  const out: MirroredQuest[] = []
  for (const p of progressList) {
    const def = lookup(p.questId)
    if (!def) continue
    const objectives = visibleSteps(def, p).map((step) => ({
      id: step.id,
      text: step.journalText.slice(0, 200),
      done: p.doneStepIds.includes(step.id),
      locationId: step.locationId,
    }))
    const status = p.status === "complete" ? "complete" : "active"
    out.push({
      id: def.id,
      title: def.title,
      kind: mirrorKind(def.kind),
      questKind: def.kind,
      summary: def.summary,
      romanceNpcId: def.romanceNpcId,
      objectives,
      reward: def.rewards.text,
      status,
    })
  }
  // Preserve narrated / library quests not in authored pack when caller merges
  return out
}

const CANONICAL_QUEST_ID_ALIAS: Record<string, string> = {
  q_harbor_names_that_fade: "q_names_that_fade",
}

export function mergeMirroredQuests(
  existing: StoryMemoryQuest[] | undefined,
  mirrored: StoryMemoryQuest[],
): StoryMemoryQuest[] {
  const replaced = new Set(mirrored.map((q) => CANONICAL_QUEST_ID_ALIAS[q.id] ?? q.id))
  const kept = (existing ?? []).filter((q) => !replaced.has(CANONICAL_QUEST_ID_ALIAS[q.id] ?? q.id))
  return [...kept, ...mirrored]
}

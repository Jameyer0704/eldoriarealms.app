import { questDefById } from "@/lib/game/quests/authored"
import { rumourDefById } from "@/lib/game/rumours/authored"
import { readQuestProgress, readRumours, readTrackedQuestId } from "@/lib/game/quests/progress"
import type { QuestDef } from "@/lib/game/quests/types"

/** Content repo ids and hyphenated content ids resolve to the engine catalog. */
const QUEST_ID_ALIASES: Record<string, string> = {
  q_harbor_names_that_fade: "q_names_that_fade",
  "q-harbor-names-that-fade": "q_names_that_fade",
}

function catalogQuest(questId: string): QuestDef | undefined {
  return questDefById(questId) ?? questDefById(QUEST_ID_ALIASES[questId] ?? "")
}

function sameQuest(a: string, b: string): boolean {
  const left = QUEST_ID_ALIASES[a] ?? a
  const right = QUEST_ID_ALIASES[b] ?? b
  return left === right || a === b
}

function memoryQuestLine(memory: unknown, questId: string): string | undefined {
  if (!memory || typeof memory !== "object") return undefined
  const quests = (memory as { quests?: unknown }).quests
  if (!Array.isArray(quests)) return undefined
  for (const row of quests) {
    if (!row || typeof row !== "object") continue
    const quest = row as { id?: unknown; title?: unknown; status?: unknown; objectives?: unknown }
    if (typeof quest.id !== "string" || !sameQuest(quest.id, questId)) continue
    if (quest.status !== "active" && quest.status !== "complete") continue
    const title = typeof quest.title === "string" ? quest.title : quest.id
    const objectives = Array.isArray(quest.objectives) ? quest.objectives : []
    const open = objectives.find((objective) => {
      if (!objective || typeof objective !== "object") return false
      return (objective as { done?: unknown }).done !== true
    }) as { text?: unknown } | undefined
    const text = typeof open?.text === "string" ? open.text : title
    return `${title}: ${text}`
  }
  return undefined
}

function progressLine(questId: string, currentStepId: string | undefined, tracked: boolean): string | undefined {
  const def = catalogQuest(questId)
  if (!def) return undefined
  const step = def.steps.find((s) => s.id === currentStepId)
  const journal = step?.journalText ?? def.summary
  return `${tracked ? "Tracked — " : ""}${def.title}: ${journal}`
}

/** Active and tracked quest summary for the DM prompt. */
export function questPromptContext(memory: unknown, budgetChars = 300): string {
  const progress = readQuestProgress(memory)
  const trackedQuestId = readTrackedQuestId(memory)
  const lines: string[] = []
  const seen = new Set<string>()

  const remember = (questId: string) => {
    const key = QUEST_ID_ALIASES[questId] ?? questId
    if (seen.has(key) || seen.has(questId)) return false
    seen.add(key)
    seen.add(questId)
    return true
  }

  if (trackedQuestId && remember(trackedQuestId)) {
    const row = progress.find((p) => sameQuest(p.questId, trackedQuestId))
    const line =
      (row ? progressLine(row.questId, row.currentStepIds[0], true) : undefined) ??
      memoryQuestLine(memory, trackedQuestId) ??
      progressLine(trackedQuestId, undefined, true)
    if (line) lines.push(line.startsWith("Tracked") ? line : `Tracked — ${line}`)
  }

  for (const p of progress.filter((row) => row.status === "active")) {
    if (!remember(p.questId)) continue
    const line = progressLine(p.questId, p.currentStepIds[0], false) ?? memoryQuestLine(memory, p.questId)
    if (line) lines.push(line)
  }

  if (progress.length === 0 && memory && typeof memory === "object") {
    const quests = (memory as { quests?: unknown }).quests
    if (Array.isArray(quests)) {
      for (const row of quests) {
        if (!row || typeof row !== "object") continue
        const quest = row as { id?: unknown; status?: unknown }
        if (typeof quest.id !== "string" || quest.status !== "active") continue
        if (!remember(quest.id)) continue
        const line = memoryQuestLine(memory, quest.id)
        if (line) lines.push(trackedQuestId && sameQuest(quest.id, trackedQuestId) ? `Tracked — ${line}` : line)
      }
    }
  }

  const rumours = readRumours(memory).slice(-3)
  for (const r of rumours) {
    const def = rumourDefById(r.id)
    if (def) lines.push(`Rumour: ${def.text}`)
  }
  let block = lines.join(" · ")
  if (block.length > budgetChars) {
    block = `${block.slice(0, budgetChars - 1).trim()}…`
  }
  return block
}

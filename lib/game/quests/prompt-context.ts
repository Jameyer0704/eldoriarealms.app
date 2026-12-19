import { AUTHORED_QUESTS, questDefById } from "@/lib/game/quests/authored"
import { rumourDefById } from "@/lib/game/rumours/authored"
import { readQuestProgress, readRumours } from "@/lib/game/quests/progress"

export function questPromptContext(memory: unknown, budgetChars = 300): string {
  const progress = readQuestProgress(memory)
  const active = progress.filter((p) => p.status === "active")
  const lines: string[] = []
  for (const p of active) {
    const def = questDefById(p.questId)
    if (!def) continue
    const stepId = p.currentStepIds[0]
    const step = def.steps.find((s) => s.id === stepId)
    const journal = step?.journalText ?? def.summary
    lines.push(`${def.title}: ${journal}`)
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
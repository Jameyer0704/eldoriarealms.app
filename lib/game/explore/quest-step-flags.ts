/** Authored packs use dashed ids; the quest engine stores underscored ids. */
export function questStepFlagKeys(questId: string, stepId: string): string[] {
  const q = [questId, questId.replace(/_/g, "-"), questId.replace(/-/g, "_")]
  const s = [stepId, stepId.replace(/_/g, "-"), stepId.replace(/-/g, "_")]
  const keys = new Set<string>()
  for (const qi of q) {
    for (const si of s) keys.add(`${qi}:${si}`)
  }
  return [...keys]
}
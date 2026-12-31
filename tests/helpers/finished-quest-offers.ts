import { loadQuestPack } from "@/lib/game/quests/pack"

let ids: string[] | undefined
const normalize = (id: string) => {
  const normal = id.replaceAll("-", "_")
  return normal === "q_names_that_fade" ? "q_harbor_names_that_fade" : normal
}

/** For dialogue-only fixtures: other quests have already been completed. */
export function finishOtherQuestOffers<T>(memory: T, keep: string[] = []): T {
  ids ??= loadQuestPack().defs.map((def) => def.id)
  const m = memory as unknown as Record<string, any>
  const progress: any[] = Array.isArray(m.questProgress) ? [...m.questProgress] : []
  const recorded = new Set<string>([
    ...progress.map((row) => normalize(String(row.questId))),
    ...(Array.isArray(m.quests) ? m.quests.map((row: any) => normalize(String(row.id))) : []),
    ...keep.map(normalize),
  ])
  for (const id of ids) {
    if (recorded.has(normalize(id))) continue
    progress.push({
      questId: id,
      status: "complete",
      currentStepIds: [],
      doneStepIds: [],
      branchChoices: {},
      updatedTurn: 0,
    })
  }
  m.questProgress = progress
  return memory
}

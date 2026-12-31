import "server-only"
import type { QuestCatalog } from "@/lib/game/quests/library-engine"
import { questDefById } from "@/lib/game/quests/authored"
import type { QuestDef, StepCondition } from "@/lib/game/quests/types"
import { canonicalQuestId } from "@/lib/game/quests/quest-ids"
import { talkDialogueNpcId, talkList, talkRecord } from "./dialogue-request"

const normalize = (id: string) => id.replaceAll("-", "_")

/** Current active steps need the normal narrator turn to credit the selected NPC. */
export function activeQuestStepInvolvesNpc(
  npcId: string,
  memory: unknown,
  pack: Pick<QuestCatalog, "defById">,
): boolean {
  const wanted = talkDialogueNpcId(npcId)
  if (!wanted) return false
  const matches = (id: unknown) => typeof id === "string" && talkDialogueNpcId(id) === wanted

  function condition(cond: StepCondition | undefined): boolean {
    if (!cond) return false
    if (cond.type === "any") return cond.conditions.some(condition)
    return (
      (cond.type === "talk" || cond.type === "give_item" || cond.type === "bond") &&
      matches(cond.npcId)
    )
  }

  function definitions(id: string): QuestDef[] {
    const normal = normalize(id)
    const found = [
      pack.defById(id),
      pack.defById(normal),
      normal === "q_names_that_fade" ? pack.defById("q-harbor-names-that-fade") : undefined,
      questDefById(id),
      questDefById(normal),
      questDefById(canonicalQuestId(normal)),
    ].filter((def): def is QuestDef => Boolean(def))
    return found
  }

  function involves(questId: unknown, stepIds: unknown[]): boolean {
    if (typeof questId !== "string") return false
    const current = new Set(
      stepIds.filter((id): id is string => typeof id === "string").map(normalize),
    )
    return definitions(questId).some((def) =>
      def.steps.some(
        (step) =>
          current.has(normalize(step.id)) &&
          (condition(step.completeWhen) || (step.npcIds ?? []).some(matches)),
      ),
    )
  }

  const root = talkRecord(memory)
  const progress = talkList(root.questProgress).map(talkRecord)
  if (
    progress.some(
      (row) => row.status === "active" && involves(row.questId, talkList(row.currentStepIds)),
    )
  )
    return true

  // Older saves may have only the journal.
  const recorded = new Set(
    progress
      .map((row) => row.questId)
      .filter((id): id is string => typeof id === "string")
      .map((id) => canonicalQuestId(normalize(id))),
  )
  return talkList(root.quests)
    .map(talkRecord)
    .some((quest) => {
      if (quest.status !== "active" || typeof quest.id !== "string") return false
      if (recorded.has(canonicalQuestId(normalize(quest.id)))) return false
      const pending = talkList(quest.objectives)
        .map(talkRecord)
        .filter((objective) => objective.done !== true)
        .map((objective) => objective.id)
      return involves(quest.id, pending)
    })
}

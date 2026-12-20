import type { StoryMemory, StoryMemoryCompanion, StoryMemoryNpc } from "@/lib/game/story-memory"
import { npcRomanceStage } from "@/lib/game/quests/bond-stage-stub"
import { mergeQuestFlags } from "@/lib/game/quests/progress"
import { ROMANCE_STAGE_ORDER } from "@/lib/world/cast/types"

function stageAtLeast(stage: string, minimum: (typeof ROMANCE_STAGE_ORDER)[number]): boolean {
  const got = ROMANCE_STAGE_ORDER.indexOf(stage as (typeof ROMANCE_STAGE_ORDER)[number])
  const need = ROMANCE_STAGE_ORDER.indexOf(minimum)
  if (got < 0 || need < 0) return false
  return got >= need
}

function ysraRows(memory: StoryMemory): Array<StoryMemoryNpc | StoryMemoryCompanion> {
  const id = "ysra_venn"
  return [...(memory.npcs ?? []), ...(memory.companions ?? [])].filter((row) => row.id === id)
}

/** Persist relationship-gated reveal flags (Ysra's Cove and future authored unlocks). */
export function syncRelationshipRevealFlags<T extends StoryMemory>(memory: T): T {
  const rows = ysraRows(memory)
  if (!rows.length) return memory
  const unlocked = rows.some((row) => {
    if (row.romanceDeclined) return true
    const stage = row.stage ?? npcRomanceStage(memory, row.id)
    return stageAtLeast(stage, "friend")
  })
  if (!unlocked) return memory
  const questFlags = mergeQuestFlags(memory, ["ysra_cove_unlocked"])
  return { ...memory, questFlags } as T
}
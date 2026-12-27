import "server-only"

import { mergeQuestFlags, readQuestFlags } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import type { StoryMemory } from "@/lib/game/story-memory"

const OPENING_DONE = "opening_done"

function openingLocationId(memory: StoryMemory): string {
  const worldId = memory.world?.currentLocationId
  if (typeof worldId === "string" && worldId) return worldId
  return memory.scene?.where || "loc_harbor_docks"
}

/**
 * The opening scene is the ferry-list beat. Write opening_done on the save
 * itself so the first Harbor quest step can complete without a model tag.
 */
export function completeOpeningScene(memory: StoryMemory): StoryMemory {
  if (!memory.quests?.some((quest) => quest.id === "q_harbor_names_that_fade" || quest.id === "q_names_that_fade")) return memory
  const flags = readQuestFlags(memory)
  const withFlag: StoryMemory = flags.includes(OPENING_DONE)
    ? memory
    : ({
        ...memory,
        questFlags: mergeQuestFlags(memory, [OPENING_DONE]),
      } as StoryMemory)
  const settled = settleAuthoredTurnOnSave(withFlag, {
    locationId: openingLocationId(withFlag),
    turn: withFlag.facts?.length ?? 0,
    presentNpcIds: [],
    storyItemIds: withFlag.heldItemIds ?? [],
    flags: readQuestFlags(withFlag),
  })
  return settled.memory
}

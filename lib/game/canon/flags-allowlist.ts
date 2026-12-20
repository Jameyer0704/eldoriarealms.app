import type { StoryMemoryWithCanon } from "@/lib/game/canon/types"

const STATIC_FLAGS = new Set([
  "unlock_rivervale",
  "unlock_llerivalen",
  "unlock_silvergale",
  "unlock_frosthold",
  "unlock_emberforge",
  "unlock_silkwood",
  "unlock_ashbound_marches",
  "act1_harbor_complete",
  "register_owner",
  "resurrected",
])

export function buildFlagAllowlist(memory: StoryMemoryWithCanon): Set<string> {
  const keys = new Set(STATIC_FLAGS)
  for (const q of memory.quests) {
    keys.add(`quest_${q.id}_active`)
    keys.add(`quest_${q.id}_done`)
    for (const obj of q.objectives) {
      keys.add(`quest_${q.id}_${obj.id}`)
    }
  }
  for (const k of Object.keys(memory.world?.worldFlags ?? {})) {
    keys.add(k)
  }
  return keys
}
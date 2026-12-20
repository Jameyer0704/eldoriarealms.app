import { applyBondTagsToMemory } from "@/lib/game/bonds"
import type { ParsedBondTag } from "@/lib/game/bonds/types"
import { mergeQuestFlags } from "@/lib/game/quests/progress"
import type { QuestRewards } from "@/lib/game/quests/types"
import type { StoryMemory } from "@/lib/game/story-memory"
import { readWorldClock } from "@/lib/game/world-clock"
import { authoredNpcId } from "@/lib/world/cast/authored-id"

export interface QuestCompletionCredit {
  questId: string
  rewards: QuestRewards
}

function memoryNpcId(memory: StoryMemory, raw: string): string | undefined {
  const want = authoredNpcId(raw)
  const rows = [...(memory.npcs ?? []), ...(memory.companions ?? [])]
  return rows.find((row) => row.id === raw || authoredNpcId(row.id) === want)?.id
}

/** Apply completion rewards that live on the save, and total the player XP and gold. */
export function creditQuestCompletions(
  memory: StoryMemory,
  completions: readonly QuestCompletionCredit[],
): { memory: StoryMemory; xp: number; gold: number } {
  let next = memory
  let xp = 0
  let gold = 0
  const day = readWorldClock(next as unknown as Record<string, unknown>).day
  const turn = next.facts?.length ?? 0

  for (const completion of completions) {
    const rewards = completion.rewards
    xp += rewards.xp ?? 0
    gold += rewards.gold ?? 0

    const bonds: ParsedBondTag[] = []
    for (const bond of rewards.bond ?? []) {
      if (!bond.npcId || bond.npcId === "companion") continue
      const npcId = memoryNpcId(next, bond.npcId)
      if (!npcId) continue
      bonds.push({ npcId, kind: bond.kind })
    }
    if (bonds.length) {
      next = applyBondTagsToMemory(next, bonds, {
        day,
        turn,
        presentNpcIds: bonds.map((bond) => bond.npcId),
      })
    }

    if (rewards.factionRep?.length && next.world) {
      const factionTensions = { ...(next.world.factionTensions ?? {}) }
      for (const row of rewards.factionRep) {
        factionTensions[row.factionId] = (factionTensions[row.factionId] ?? 0) + row.delta
      }
      next = { ...next, world: { ...next.world, factionTensions } }
    }

    if (rewards.unlocks?.length) {
      next = {
        ...next,
        questFlags: mergeQuestFlags(next, rewards.unlocks),
      } as StoryMemory
    }
  }

  return { memory: next, xp, gold }
}

import { applyRomanceDecline } from "@/lib/game/bonds/romance-decline"
import { qualifiesConfession } from "@/lib/game/bonds/stage-gates"
import type { StoryMemory } from "@/lib/game/story-memory"
import type { RomanceStage } from "./types"

interface QuestBond {
  id: string
  stage?: RomanceStage
  romanceable?: boolean
  romanceDeclined?: boolean
  romancePaused?: boolean
  affection?: number
  trust?: number
  tension?: number
}

function bondsFor(memory: unknown, npcId: string): QuestBond[] {
  if (!memory || typeof memory !== "object") return []
  const { npcs, companions } = memory as Record<string, unknown>
  return [npcs, companions].flatMap((list) =>
    Array.isArray(list) ? list.filter((row): row is QuestBond => row?.id === npcId) : [],
  )
}

export function romanceBlocked(memory: unknown, npcId: string): boolean {
  const rows = bondsFor(memory, npcId)
  return (
    !rows.length ||
    rows.some((r) => r.romanceDeclined || r.romancePaused || r.romanceable === false)
  )
}

export function isBelovedPartner(memory: unknown, npcId: string): boolean {
  if (romanceBlocked(memory, npcId)) return false
  return bondsFor(memory, npcId).some(
    (row) =>
      row.stage === "beloved" &&
      qualifiesConfession({
        romanceable: row.romanceable === true,
        affection: row.affection ?? 0,
        trust: row.trust ?? 0,
        tension: row.tension ?? 0,
      }),
  )
}

export function npcRomanceStage(memory: unknown, npcId: string): RomanceStage {
  const rows = bondsFor(memory, npcId)
  const stage = rows.find((row) => row.stage)?.stage ?? "stranger"
  if (rows.some((row) => row.romanceDeclined) && ["spark", "confidant", "beloved"].includes(stage))
    return "friend"
  return stage
}

/** Only call for an accepted branch on the selected NPC's authored interaction. */
export function applyAuthoredBoundary(
  memory: StoryMemory,
  npcId: string,
  branch: string,
): StoryMemory {
  if (branch === "friendship") return applyRomanceDecline(memory, npcId)
  if (branch !== "not_yet") return memory
  const pause = <T extends { id: string }>(row: T) =>
    row.id === npcId ? { ...row, romancePaused: true } : row
  return { ...memory, npcs: memory.npcs.map(pause), companions: memory.companions.map(pause) }
}

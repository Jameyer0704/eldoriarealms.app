import type { RomanceStage } from "@/lib/game/quests/types"

function readStageFromList(
  list: unknown,
  npcId: string,
): RomanceStage | undefined {
  if (!Array.isArray(list)) return undefined
  for (const row of list) {
    if (!row || typeof row !== "object") continue
    const o = row as { id?: unknown; stage?: unknown }
    if (o.id !== npcId) continue
    if (typeof o.stage === "string") return o.stage as RomanceStage
  }
  return undefined
}

export function npcRomanceStage(memory: unknown, npcId: string): RomanceStage {
  if (!memory || typeof memory !== "object") return "stranger"
  const o = memory as Record<string, unknown>
  const fromNpc =
    readStageFromList(o.npcs, npcId) ??
    readStageFromList(o.companions, npcId)
  return fromNpc ?? "stranger"
}
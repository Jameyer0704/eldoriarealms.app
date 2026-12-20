import { rumourDefById } from "@/lib/game/rumours/authored"
import type { RumourHeard } from "@/lib/game/rumours/types"
import { readQuestFlags, writeQuestFlags } from "@/lib/game/quests/progress"
import { readRumours, writeRumours } from "@/lib/game/quests/progress"

export function hearRumour(
  memory: unknown,
  rumourId: string,
  turn: number,
): { memory: Record<string, unknown>; heard: boolean } {
  const def = rumourDefById(rumourId)
  if (!def) return { memory: memory as Record<string, unknown>, heard: false }
  const existing = readRumours(memory)
  if (existing.some((r) => r.id === rumourId)) {
    return { memory: memory as Record<string, unknown>, heard: false }
  }
  const entry: RumourHeard = { id: rumourId, heardTurn: turn, source: def.source }
  let next = writeRumours(memory, [...existing, entry])
  const flags = readQuestFlags(next)
  if (def.setsFlag && !flags.includes(def.setsFlag)) {
    next = writeQuestFlags(next, [...flags, def.setsFlag])
  }
  return { memory: next, heard: true }
}
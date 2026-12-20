import type { ExplorePersistedState } from "@/lib/game/explore/parse-state"

export function chestSaveKey(lootId: string, chestId?: string): string {
  return lootId || chestId || "chest"
}

export function isChestOpened(
  takenLoot: readonly string[] | undefined,
  lootId: string,
  chestId?: string,
): boolean {
  if (!takenLoot?.length) return false
  const keys = new Set(takenLoot)
  return keys.has(lootId) || (chestId ? keys.has(chestId) : false) || keys.has(chestSaveKey(lootId, chestId))
}

/** Record a once-chest in existing explore.takenLoot. No schema change. */
export function markChestOpened(
  state: Pick<ExplorePersistedState, "takenLoot">,
  lootId: string,
  chestId?: string,
): string[] {
  const key = chestSaveKey(lootId, chestId)
  if (state.takenLoot.includes(key)) return [...state.takenLoot]
  return [...state.takenLoot, key]
}

export function takenLootFromMemory(memory: unknown): string[] {
  if (!memory || typeof memory !== "object") return []
  const rec = memory as { explore?: unknown; takenLoot?: unknown }
  const explore = rec.explore && typeof rec.explore === "object" ? (rec.explore as { takenLoot?: unknown }) : rec
  if (!Array.isArray(explore.takenLoot)) return []
  return explore.takenLoot.filter((id): id is string => typeof id === "string")
}

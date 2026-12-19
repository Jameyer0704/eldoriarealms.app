const HARBOR_ALIASES: Record<string, string> = {
  "lantern quay": "loc_harbor_docks",
  "harbor docks": "loc_harbor_docks",
  "the lantern & lark": "loc_lantern_lark",
  "lantern & lark": "loc_lantern_lark",
  "moon garden": "loc_moon_garden",
  "tide observatory": "loc_tide_observatory",
  "salt archive": "loc_salt_archive",
  "salt market": "loc_salt_market",
  "maren manor": "loc_maren_manor",
  "moonpetal grove": "loc_moonpetal_grove",
  "the sunken court": "loc_sunken_court",
  "sunken court": "loc_sunken_court",
}

function normPlace(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLowerCase()
}

export function resolvePlaceAlias(where: string): string | undefined {
  const key = normPlace(where)
  return HARBOR_ALIASES[key]
}

export function readQuestLocationId(memory: unknown): string {
  if (!memory || typeof memory !== "object") return ""
  const o = memory as Record<string, unknown>
  const scene = o.scene
  if (scene && typeof scene === "object") {
    const where = (scene as { where?: unknown }).where
    if (typeof where === "string" && where.trim()) {
      const alias = resolvePlaceAlias(where)
      if (alias) return alias
    }
  }
  const clockLoc = o.questLocationId
  if (typeof clockLoc === "string" && clockLoc.startsWith("loc_")) return clockLoc
  return ""
}

export function memoryHasStoryItem(memory: unknown, itemId: string): boolean {
  if (!memory || typeof memory !== "object") return false
  const o = memory as Record<string, unknown>
  const held = o.heldItemIds
  if (Array.isArray(held) && held.includes(itemId)) return true
  const storyIds = o.storyItemIds
  if (Array.isArray(storyIds) && storyIds.includes(itemId)) return true
  return false
}

export function readQuestFlags(memory: unknown): string[] {
  if (!memory || typeof memory !== "object") return []
  const raw = (memory as Record<string, unknown>).questFlags
  if (!Array.isArray(raw)) return []
  return raw.filter((f): f is string => typeof f === "string")
}

export function readClockDay(memory: unknown): number {
  if (!memory || typeof memory !== "object") return 1
  const clock = (memory as Record<string, unknown>).clock
  if (clock && typeof clock === "object") {
    const day = (clock as { day?: unknown }).day
    if (typeof day === "number" && day >= 1) return Math.floor(day)
  }
  return 1
}

export function readStarterScenarioId(memory: unknown): string | undefined {
  if (!memory || typeof memory !== "object") return undefined
  const id = (memory as Record<string, unknown>).starterScenarioId
  return typeof id === "string" ? id : undefined
}
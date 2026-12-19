import {
  type LocationId,
  type ScheduledPresence,
  LOCATIONS,
  locationById,
  npcDisplayName,
  resolveLocationId,
} from "@/lib/game/locations"
import type { RomanceStage } from "@/lib/game/bonds-stub"
import type { TimeOfDay } from "@/lib/game/world-clock"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function readQuestFlags(memory: Record<string, unknown> | null | undefined): Record<string, boolean> {
  if (!memory || !isRecord(memory.questFlags)) return {}
  const out: Record<string, boolean> = {}
  for (const [key, value] of Object.entries(memory.questFlags)) {
    if (value) out[key] = true
  }
  return out
}

export function hasQuestFlag(memory: Record<string, unknown> | null | undefined, flag: string): boolean {
  return !!readQuestFlags(memory)[flag]
}

const STAGE_ORDER: RomanceStage[] = [
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
]

function stageMeets(current: RomanceStage, minimum: RomanceStage): boolean {
  return STAGE_ORDER.indexOf(current) >= STAGE_ORDER.indexOf(minimum)
}

export function filterScheduledPresence(
  entries: ScheduledPresence[] | undefined,
  flags: Record<string, boolean>,
  stages: Record<string, RomanceStage> | undefined,
): string[] {
  if (!entries?.length) return []
  const out: string[] = []
  for (const entry of entries) {
    if (entry.absentWhenFlag && flags[entry.absentWhenFlag]) continue
    if (entry.requiresMinStage) {
      const stage = stages?.[entry.npcId] ?? "stranger"
      if (!stageMeets(stage, entry.requiresMinStage)) continue
    }
    out.push(entry.npcId)
  }
  return out
}

export function presentNpcIds(
  locationId: LocationId,
  time: TimeOfDay,
  memory: Record<string, unknown> | null | undefined,
  bondStages?: Record<string, RomanceStage>,
): string[] {
  const loc = locationById(locationId)
  const flags = readQuestFlags(memory)
  return filterScheduledPresence(loc.presence[time], flags, bondStages)
}

export function formatPresenceLine(npcIds: string[]): string {
  if (!npcIds.length) return "No one you know is here."
  const names = npcIds.map(npcDisplayName).join(", ")
  return `Here now: ${names}`
}

/** Parse optional `[MOVE: npcId | locationId]` tags from narrator output (engine integration deferred). */
export function parseMoveTags(text: string): Array<{ npcId: string; locationId: LocationId }> {
  const moves: Array<{ npcId: string; locationId: LocationId }> = []
  const pattern = /\[MOVE:\s*([^\]|]+)\s*\|\s*([^\]]+)\]/gi
  for (const match of text.matchAll(pattern)) {
    const npcId = match[1]?.trim()
    const locRaw = match[2]?.trim()
    if (!npcId || !locRaw) continue
    const locationId = resolveLocationId(locRaw)
    if (locationId) moves.push({ npcId, locationId })
  }
  return moves
}

export function isExitRevealed(
  exit: { hidden?: boolean; revealFlag?: string },
  memory: Record<string, unknown> | null | undefined,
): boolean {
  if (!exit.hidden) return true
  if (!exit.revealFlag) return false
  return hasQuestFlag(memory, exit.revealFlag)
}

/** Graph reachability from Harbor Docks, counting hidden exits only when revealed. */
export function reachableLocationIds(
  start: LocationId,
  memory: Record<string, unknown> | null | undefined,
): Set<LocationId> {
  const seen = new Set<LocationId>()
  const queue: LocationId[] = [start]
  while (queue.length) {
    const id = queue.shift()!
    if (seen.has(id)) continue
    seen.add(id)
    const loc = locationById(id)
    for (const exit of loc.exits) {
      if (!isExitRevealed(exit, memory)) continue
      if (!seen.has(exit.to)) queue.push(exit.to)
    }
  }
  return seen
}

export function allLocationsReachableFromHarbor(
  memory: Record<string, unknown> | null | undefined,
): boolean {
  const reachable = reachableLocationIds("loc_harbor_docks", memory)
  return LOCATIONS.every((loc) => reachable.has(loc.id))
}
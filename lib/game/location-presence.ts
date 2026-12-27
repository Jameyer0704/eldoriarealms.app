import {
  atmosphereForLocation,
  type LocationId,
  type ScheduledPresence,
  LOCATIONS,
  locationById,
  npcDisplayName,
  resolveLocationId,
} from "@/lib/game/locations"
import type { RomanceStage } from "@/lib/game/bonds/types"
import { readWorldClock, timeLabel, type TimeOfDay } from "@/lib/game/world-clock"
import { visibleExits } from "@/lib/game/room-actions"
import type { StoryMemory } from "@/lib/game/story-memory"

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function readQuestFlags(memory: Record<string, unknown> | null | undefined): Record<string, boolean> {
  if (!memory) return {}
  const raw = memory.questFlags
  const out: Record<string, boolean> = {}
  if (Array.isArray(raw)) {
    for (const flag of raw) {
      if (typeof flag === "string" && flag) out[flag] = true
    }
    return out
  }
  if (!isRecord(raw)) return {}
  for (const [key, value] of Object.entries(raw)) {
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

export function readNpcLocationOverrides(
  memory: Record<string, unknown> | null | undefined,
): Record<string, LocationId> {
  if (!memory || !isRecord(memory.npcLocationOverrides)) return {}
  const out: Record<string, LocationId> = {}
  for (const [npcId, raw] of Object.entries(memory.npcLocationOverrides)) {
    const loc = resolveLocationId(typeof raw === "string" ? raw : undefined)
    if (loc) out[npcId] = loc
  }
  return out
}

function scheduledNpcIds(
  locationId: LocationId,
  time: TimeOfDay,
  memory: Record<string, unknown> | null | undefined,
  bondStages?: Record<string, RomanceStage>,
): string[] {
  const loc = locationById(locationId)
  const flags = readQuestFlags(memory)
  return filterScheduledPresence(loc.presence[time], flags, bondStages)
}

export function presentNpcIds(
  locationId: LocationId,
  time: TimeOfDay,
  memory: Record<string, unknown> | null | undefined,
  bondStages?: Record<string, RomanceStage>,
): string[] {
  const scheduled = new Set(scheduledNpcIds(locationId, time, memory, bondStages))
  const overrides = readNpcLocationOverrides(memory)
  for (const [npcId, at] of Object.entries(overrides)) {
    if (at === locationId) scheduled.add(npcId)
    else scheduled.delete(npcId)
  }
  return [...scheduled]
}

export function formatPresenceLine(npcIds: string[]): string {
  if (!npcIds.length) return "No one you know is here."
  const names = npcIds.map(npcDisplayName).join(", ")
  return `Here now: ${names}`
}

/** Parse optional `[MOVE: npcId | locationId]` tags from narrator output (engine integration deferred). */
export function stripMoveTags(text: string): string {
  return text.replace(/\[MOVE:\s*[^\]|]+\s*\|\s*[^\]]+\]/gi, "").trim()
}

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

export function applyMoveTagsToMemory(
  memory: StoryMemory,
  moves: Array<{ npcId: string; locationId: LocationId }>,
): StoryMemory {
  if (!moves.length) return memory
  const base = readNpcLocationOverrides(memory as unknown as Record<string, unknown>)
  const npcLocationOverrides = { ...base }
  for (const move of moves) {
    npcLocationOverrides[move.npcId] = move.locationId
  }
  return { ...memory, npcLocationOverrides } as StoryMemory
}

export function buildLocationPromptContext(
  locationId: LocationId,
  memory: Record<string, unknown> | null | undefined,
  bondStages?: Record<string, RomanceStage>,
  maxChars = 300,
): string {
  const loc = locationById(locationId)
  const clock = readWorldClock(memory)
  const atmosphere = atmosphereForLocation(loc, clock.time)
  const present = formatPresenceLine(presentNpcIds(locationId, clock.time, memory, bondStages))
  const exitLabels = visibleExits(loc, memory)
    .slice(0, 5)
    .map((e) => e.label)
    .join(", ")
  const block = `${loc.name} · ${timeLabel(clock.time)}. ${atmosphere} ${present}${
    exitLabels ? ` Ways out: ${exitLabels}.` : ""
  }`
  return block.length > maxChars ? `${block.slice(0, maxChars - 1)}…` : block
}
import harborQuests from "@/content/eldoria/quests/batch-01-harbor.json"
import rivervaleQuests from "@/content/eldoria/quests/batch-02-rivervale.json"
import { eldoriaLocationPlatePath, locationSlugForId } from "@/lib/art/eldoria-plates"
import { conditionsForLocation, evaluateCondition } from "@/lib/game/explore/conditions"
import type {
  MapDrawerLocation,
  MapDrawerLock,
  MapDrawerQuestMarker,
} from "@/lib/game/explore/map-drawer-types"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { sameLocationId } from "@/lib/game/location-id"
import { hasQuestFlag, isExitRevealed } from "@/lib/game/location-presence"
import {
  GRAPH_LOCATIONS,
  locationById,
  resolveLocationId,
  type Exit,
  type LocationId,
} from "@/lib/game/locations"
import { placeLabel } from "@/lib/game/place-label"
import { questDefById } from "@/lib/game/quests/authored"
import { canonicalQuestId } from "@/lib/game/quests/quest-ids"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { canonicalQuestLocationId } from "@/lib/game/quests/world-stub"

type QuestStepRow = {
  id: string
  title?: string
  location_id?: string
}

type QuestRow = {
  id: string
  repo_id?: string
  steps?: QuestStepRow[]
}

const CONTENT_QUESTS: QuestRow[] = [
  ...(harborQuests as QuestRow[]),
  ...(rivervaleQuests as QuestRow[]),
]

const QUEST_LOCATION_TO_GRAPH: Record<string, LocationId> = {
  loc_rv_lantern_bridge: "loc_lantern_bridge",
  loc_rv_tarnished_flagon: "loc_tarnished_flagon",
  loc_rv_cider_cellar: "loc_cider_cellar",
  loc_rv_quays: "loc_rivervale_quays",
  loc_rv_priory: "loc_rivervale_priory",
  loc_rv_hesk_orchard: "loc_hesk_orchard",
}

/** Chart order: Rivervale gate first, then the harbor walk, then hidden coves. */
export const MAP_DRAWER_PLACE_ORDER: readonly LocationId[] = [
  "loc_lantern_bridge",
  "loc_rivervale_priory",
  "loc_hesk_orchard",
  "loc_tarnished_flagon",
  "loc_rivervale_quays",
  "loc_cider_cellar",
  "loc_lantern_lark",
  "loc_moon_garden",
  "loc_salt_market",
  "loc_tide_observatory",
  "loc_nerissa_reef_shrine",
  "loc_harbor_docks",
  "loc_maren_manor",
  "loc_ysras_cove",
  "loc_salt_archive",
  "loc_moonpetal_grove",
  "loc_harbor_vaults",
]

export type MapDrawerModel = {
  locations: MapDrawerLocation[]
  currentLocationId: LocationId
  locks: MapDrawerLock[]
  questMarkers: MapDrawerQuestMarker[]
}

function asMemory(memory: unknown): Record<string, unknown> | null {
  if (memory && typeof memory === "object" && !Array.isArray(memory)) {
    return memory as Record<string, unknown>
  }
  return null
}

function graphId(raw: string | null | undefined): LocationId | undefined {
  if (!raw) return undefined
  const resolved = resolveLocationId(raw)
  if (resolved) return resolved
  const key = canonicalQuestLocationId(raw)
  return QUEST_LOCATION_TO_GRAPH[key]
}

function exitOpen(exit: Exit, memory: Record<string, unknown> | null): boolean {
  const ctx = conditionsForLocation(null, memory, false)
  return (
    isExitRevealed(exit, memory) ||
    Boolean(exit.alsoRevealWhen && evaluateCondition(exit.alsoRevealWhen, ctx))
  )
}

function exitLocked(exit: Exit, memory: Record<string, unknown> | null): boolean {
  return Boolean(exit.lockedUntil && !hasQuestFlag(memory, exit.lockedUntil))
}

function stepKey(id: string): string {
  return id.trim().toLowerCase().replaceAll("-", "_")
}

function questMatches(row: QuestRow, questId: string): boolean {
  const keys = new Set(
    [questId, canonicalQuestId(questId), row.id, row.repo_id ?? "", canonicalQuestId(row.id)]
      .filter(Boolean)
      .flatMap((id) => [id, id.replaceAll("-", "_"), id.replaceAll("_", "-")]),
  )
  return keys.has(questId) || keys.has(canonicalQuestId(questId))
}

export function mapDrawerPlaceName(locationId: string, locked: boolean): string {
  const id = graphId(locationId)
  if (id === "loc_lantern_bridge" && locked) return "Rivervale"
  if (!id) return locationId
  const name = placeLabel(locationById(id).name).replace(/^The\s+/i, "")
  return name
}

export function mapDrawerPlateSrc(locationId: string): string | null {
  const id = graphId(locationId)
  if (!id) return null
  const slug = locationSlugForId(id)
  const path = eldoriaLocationPlatePath(id, "night")
  // Unshipped rooms fall back to Harbor Docks art. Keep those pins distinct.
  if (path.includes(`/location-${slug}-`) || path.includes(`/${slug}-`) || path.includes(slug)) {
    return path
  }
  return null
}

/**
 * Places the player may see: current roads that are open, plus a locked
 * gateway (Rivervale) without the rooms beyond that gate.
 */
function walkMap(
  currentLocationId: string,
  memory: unknown,
): { open: Set<LocationId>; lockedGates: Map<LocationId, string> } {
  const mem = asMemory(memory)
  const current = graphId(currentLocationId) ?? "loc_harbor_docks"
  const open = new Set<LocationId>([current])
  const lockedGates = new Map<LocationId, string>()
  const queue: LocationId[] = [current]

  while (queue.length) {
    const id = queue.shift()!
    const loc = GRAPH_LOCATIONS.find((row) => row.id === id)
    if (!loc) continue
    for (const exit of loc.exits) {
      if (!exitOpen(exit, mem)) continue
      if (exitLocked(exit, mem)) {
        if (!open.has(exit.to) && exit.lockedUntil) {
          lockedGates.set(exit.to, lockedTravelMessage(exit.to, exit.lockedUntil))
        }
        continue
      }
      if (!open.has(exit.to)) {
        open.add(exit.to)
        queue.push(exit.to)
      }
    }
  }

  // The harbor road to Rivervale stays on the chart even before the gate opens.
  if (!open.has("loc_lantern_bridge") && !lockedGates.has("loc_lantern_bridge")) {
    const docks = GRAPH_LOCATIONS.find((row) => row.id === "loc_harbor_docks")
    const bridge = docks?.exits.find((exit) => exit.to === "loc_lantern_bridge")
    if (bridge?.lockedUntil && exitLocked(bridge, mem)) {
      lockedGates.set("loc_lantern_bridge", lockedTravelMessage("loc_lantern_bridge", bridge.lockedUntil))
    }
  }

  for (const id of open) lockedGates.delete(id)
  return { open, lockedGates }
}

export function visibleMapLocationIds(
  currentLocationId: string,
  memory: unknown,
): LocationId[] {
  const { open, lockedGates } = walkMap(currentLocationId, memory)
  const visible = new Set<LocationId>([...open, ...lockedGates.keys()])
  return MAP_DRAWER_PLACE_ORDER.filter((id) => visible.has(id))
}

export function mapLocksForMemory(
  currentLocationId: string,
  memory: unknown,
): MapDrawerLock[] {
  const { lockedGates } = walkMap(currentLocationId, memory)
  return [...lockedGates.entries()].map(([locationId, reason]) => ({ locationId, reason }))
}

function contentStepLocation(questId: string, stepId: string): { locationId?: string; title?: string } {
  const want = stepKey(stepId)
  for (const quest of CONTENT_QUESTS) {
    if (!questMatches(quest, questId)) continue
    const step = quest.steps?.find((row) => stepKey(row.id) === want)
    if (step) return { locationId: step.location_id, title: step.title }
  }
  return {}
}

function authoredStepLocation(questId: string, stepId: string): { locationId?: string; title?: string } {
  const def = questDefById(questId) ?? questDefById(canonicalQuestId(questId))
  const want = stepKey(stepId)
  const step = def?.steps.find((row) => stepKey(row.id) === want)
  if (!step) return {}
  return { locationId: step.locationId, title: step.title }
}

function mirroredStepLocation(
  memory: Record<string, unknown> | null,
  questId: string,
  stepId: string,
): { locationId?: string; title?: string } {
  const quests = memory?.quests
  if (!Array.isArray(quests)) return {}
  const wantQuest = canonicalQuestId(questId)
  const wantStep = stepKey(stepId)
  for (const row of quests) {
    if (!row || typeof row !== "object") continue
    const quest = row as { id?: string; objectives?: Array<{ id?: string; locationId?: string; text?: string }> }
    if (!quest.id || canonicalQuestId(quest.id) !== wantQuest) continue
    const objective = quest.objectives?.find((item) => item.id && stepKey(item.id) === wantStep)
    if (objective) return { locationId: objective.locationId, title: objective.text }
  }
  return {}
}

/** Markers for active quests' current steps. Done steps are omitted. */
export function questMarkersFromMemory(memory: unknown): MapDrawerQuestMarker[] {
  const mem = asMemory(memory)
  const markers: MapDrawerQuestMarker[] = []
  const seen = new Set<string>()

  for (const progress of readQuestProgress(mem)) {
    if (progress.status !== "active") continue
    for (const stepId of progress.currentStepIds) {
      const content = contentStepLocation(progress.questId, stepId)
      const authored = content.locationId ? content : authoredStepLocation(progress.questId, stepId)
      const mirrored = authored.locationId
        ? authored
        : mirroredStepLocation(mem, progress.questId, stepId)
      const locationId = graphId(mirrored.locationId)
      if (!locationId) continue
      const key = `${canonicalQuestId(progress.questId)}:${stepKey(stepId)}:${locationId}`
      if (seen.has(key)) continue
      seen.add(key)
      markers.push({
        locationId,
        questId: progress.questId,
        stepId,
        label: mirrored.title,
      })
    }
  }
  return markers
}

export function buildMapDrawerModel(
  memory: unknown,
  currentLocationId: string,
): MapDrawerModel {
  const current = graphId(currentLocationId) ?? "loc_harbor_docks"
  const locks = mapLocksForMemory(current, memory)
  const locked = new Set(locks.map((lock) => lock.locationId))
  const locations = visibleMapLocationIds(current, memory).map((id) => ({
    id,
    name: mapDrawerPlaceName(id, locked.has(id)),
  }))
  return {
    locations,
    currentLocationId: current,
    locks,
    questMarkers: questMarkersFromMemory(memory),
  }
}

export function sameMapLocation(a: string, b: string): boolean {
  return a === b || sameLocationId(a, b) || graphId(a) === graphId(b)
}

/** Undirected roads whose both ends are on the chart, including a locked gate. */
export function mapRoadsForLocations(locationIds: readonly string[]): Array<[string, string]> {
  const visible = new Map<LocationId, string>()
  for (const id of locationIds) {
    const graph = graphId(id)
    if (graph) visible.set(graph, id)
  }
  const roads: Array<[string, string]> = []
  const seen = new Set<string>()
  for (const [graph, raw] of visible) {
    const loc = GRAPH_LOCATIONS.find((row) => row.id === graph)
    if (!loc) continue
    for (const exit of loc.exits) {
      const other = visible.get(exit.to)
      if (!other) continue
      const key = [graph, exit.to].sort().join("|")
      if (seen.has(key)) continue
      seen.add(key)
      roads.push([raw, other])
    }
  }
  return roads
}

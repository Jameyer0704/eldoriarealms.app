import { talkDialogueNpcId } from "@/lib/world2d/npc/dialogue-request"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { lootLinesFromHotspot } from "@/lib/game/explore/loot"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { typedMapTravelDestination } from "@/lib/game/explore/map-travel-action"
import { harborDoorJourney } from "@/lib/game/harbor-door"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { requestedStop, stops } from "@/lib/game/world-view"
import type { StoryMemory } from "@/lib/game/story-memory"
import type { TurnIntent } from "@/lib/game/turn/types"

const NPC_TITLE_STOPWORDS = new Set([
  "lord", "lady", "captain", "bailiff", "sister", "brother", "master", "mistress",
  "elder", "gran", "old", "the", "of", "harbor", "warden", "keeper",
])

const TRAVEL_VERB =
  /^(?:(?:please|i|we|let['’]s|i want to|i would like to|i['’]d like to|take me|can we|i['’]ll)\s+)?(?:go|head|walk|make my way|run|travel|return|ride|sail|move|step|enter|visit)(?:\s+back)?(?:\s+to|\s+into|\s+towards?|\s+over to|\s+inside|\s+through)?\s+(?:the\s+|a\s+|an\s+)?(.+?)[.!?]*$/i

const PICKUP_VERB =
  /\b(?:pick(?:s|ed)?\s+up|take|takes|took|grab|grabs|grabbed|collect|collects|collected|loot|search(?:es|ed)?(?:\s+the)?\s+pilings)\b/i

function presentNpcIdsFromMemory(memory: StoryMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) {
      ids.push(byName.id)
      continue
    }
    const comp =
      memory.companions.find((c) => c.id === token) ??
      memory.companions.find((c) => c.name === token)
    if (comp) ids.push(comp.id)
  }
  return ids
}

/** Resolve the NPC from the player's structured explore action; never infer one from narration. */
export function interactedNpcFromExploreTurn(
  request: ExploreActionRequest | undefined,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  if (!request) return undefined
  const parsed = exploreActionRequestSchema.safeParse(request)
  if (!parsed.success) return undefined
  const { action } = parsed.data
  if ((action.verb !== "talk" && action.verb !== "flirt") || action.target?.kind !== "npc") return undefined
  const current = location ? resolveLocationId(location) : null
  if (!current || resolveLocationId(parsed.data.locationId) !== current) return undefined
  const raw = getExploreSceneByLocationId(parsed.data.locationId)
  if (!raw) return undefined
  const hotspot = sceneForRenderer(raw).hotspots.find(
    (h) => h.id === action.target!.id || h.refId === action.target!.id,
  )
  if (!hotspot || hotspot.type !== "npc") return undefined
  const npcId = talkDialogueNpcId(hotspot.refId ?? hotspot.id.replace(/^hs-npc-/, ""))
  if (!npcId || memory.world?.deadNpcIds?.some((id) => talkDialogueNpcId(id) === npcId)) return undefined
  return npcId
}

/**
 * Resolve an explicitly named present NPC from the player's own action text when no
 * structured Explore hotspot click was sent. Never infers from AI narration or pronouns.
 */
export function interactedNpcFromNamedPlayerAction(
  actionText: string | undefined,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  const text = actionText?.trim()
  if (!text || !location) return undefined
  const lower = text.toLowerCase()
  const candidates = new Map<string, Set<string>>()
  const addCandidate = (rawId: string | undefined, label: string | undefined) => {
    if (!rawId) return
    const id = talkDialogueNpcId(rawId)
    if (!id) return
    if (memory.world?.deadNpcIds?.some((dead) => talkDialogueNpcId(dead) === id)) return
    const names = candidates.get(id) ?? new Set<string>()
    if (label?.trim()) names.add(label.trim().toLowerCase())
    const fromId = id.replaceAll("_", " ").trim().toLowerCase()
    if (fromId) names.add(fromId)
    candidates.set(id, names)
  }

  const raw = getExploreSceneByLocationId(location)
  if (raw) {
    for (const h of sceneForRenderer(raw).hotspots) {
      if (h.type === "npc") {
        addCandidate(h.refId ?? h.id.replace(/^hs-npc-/, ""), h.label)
      }
    }
  }
  for (const npcId of presentNpcIdsFromMemory(memory)) {
    const npcRow = (memory.npcs ?? []).find((n) => talkDialogueNpcId(n.name) === talkDialogueNpcId(npcId))
    addCandidate(npcId, npcRow?.name)
  }

  const matchedIds = new Set<string>()
  for (const [id, names] of candidates) {
    for (const full of names) {
      const escaped = full.replace(/[.*+?^$()|[\]\\]/g, "\\$&")
      if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) {
        matchedIds.add(id)
        break
      }
      const tokens = full.split(/\s+/).filter((t) => t.length >= 4 && !NPC_TITLE_STOPWORDS.has(t))
      if (tokens.some((tok) => new RegExp(`\\b${tok.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))) {
        matchedIds.add(id)
        break
      }
    }
  }
  if (matchedIds.size !== 1) return undefined
  return [...matchedIds][0]
}

/**
 * A dice follow-up has no explore payload. Recover the NPC when the preceding
 * player action is the canonical talk sentence or explicitly names one present NPC.
 */
export function interactedNpcFromPreviousPlayerAction(
  message: string | undefined,
  characterName: string,
  memory: StoryMemory,
  location: string | null | undefined,
): string | undefined {
  const prefix = "**" + characterName + ":** "
  if (!message?.startsWith(prefix) || !location) return undefined
  const text = message.slice(prefix.length)
  const raw = getExploreSceneByLocationId(location)
  if (raw) {
    const matches = sceneForRenderer(raw).hotspots.filter(
      (h) => h.type === "npc" && (text === "I talk to " + h.label + "." || text === "I flirt with " + h.label + "."),
    )
    const ids = [...new Set(matches.map((h) => talkDialogueNpcId(h.refId ?? h.id.replace(/^hs-npc-/, ""))))]
    if (ids.length === 1 && ids[0] && !memory.world?.deadNpcIds?.some((id) => talkDialogueNpcId(id) === ids[0])) {
      return ids[0]
    }
  }
  return interactedNpcFromNamedPlayerAction(text, memory, location)
}

export function resolveInteractedNpcId(input: {
  action: string
  exploreTurn?: ExploreActionRequest
  memory: StoryMemory
  location: string | null | undefined
}): string | undefined {
  return (
    interactedNpcFromExploreTurn(input.exploreTurn, input.memory, input.location) ??
    interactedNpcFromNamedPlayerAction(input.action, input.memory, input.location)
  )
}

function labelForLocation(id: string): string {
  const resolved = resolveLocationId(id)
  if (!resolved) return id
  try {
    const record = locationById(resolved)
    return record.stop ?? record.name
  } catch {
    return id
  }
}

function locationIdFromStop(stop: ReturnType<typeof requestedStop>): string | undefined {
  if (!stop) return undefined
  if (stop === "tavern") return "loc_lantern_lark"
  if (stop === "garden") return "loc_moon_garden"
  if (stop === "quay") return "loc_harbor_docks"
  if (stop === "tower") return "loc_tide_observatory"
  if (stop === "ruins") return "loc_salt_archive"
  if (stop === "wilds") return resolveLocationId(stops.wilds) ?? undefined
  return undefined
}

/** Destination for typed travel, including map sentences and ordinary "I go to X" lines. */
export function resolveTypedTravelDestination(
  action: string,
  currentLocation: string,
): { id: string; label: string } | undefined {
  const mapped = typedMapTravelDestination(action)
  const door = harborDoorJourney(action, currentLocation)
  const stop = requestedStop(action)
  const verbMatch = action.trim().match(TRAVEL_VERB)
  const named = mapped ?? verbMatch?.[1]?.trim()
  const resolved =
    (named ? resolveLocationId(named) : undefined) ??
    locationIdFromStop(stop) ??
    (door ? resolveLocationId(door.to) : undefined)
  if (!resolved) return undefined
  const current = resolveLocationId(currentLocation)
  if (current && current === resolved) return undefined
  const record = locationById((resolveLocationId(resolved) ?? resolved) as import("@/lib/game/locations").LocationId)
  return { id: resolved, label: record.stop ?? record.name }
}

function sceneLocationKey(location: string): string {
  return resolveLocationId(location) ?? location
}

function pickupFromExplore(
  exploreTurn: ExploreActionRequest | undefined,
  location: string,
): { itemIds: string[]; hotspotId?: string } {
  if (!exploreTurn) return { itemIds: [] }
  const parsed = exploreActionRequestSchema.safeParse(exploreTurn)
  if (!parsed.success) return { itemIds: [] }
  if (parsed.data.action.verb !== "pick_up" && parsed.data.action.verb !== "open") return { itemIds: [] }
  const scene = getExploreSceneByLocationId(sceneLocationKey(parsed.data.locationId || location))
  if (!scene) return { itemIds: [] }
  const targetId = parsed.data.action.target?.id
  if (!targetId) return { itemIds: [] }
  const hotspot = sceneForRenderer(scene).hotspots.find((h) => h.id === targetId || h.refId === targetId)
  if (!hotspot) return { itemIds: [] }
  return {
    hotspotId: hotspot.id,
    itemIds: lootLinesFromHotspot(hotspot).map((line) => normalizeExploreItemId(line.itemId)),
  }
}

function pickupFromTypedAction(action: string, location: string): { itemIds: string[]; hotspotId?: string } {
  if (!PICKUP_VERB.test(action)) return { itemIds: [] }
  const scene = getExploreSceneByLocationId(sceneLocationKey(location))
  if (!scene) return { itemIds: [] }
  const lower = action.toLowerCase()
  const matches = sceneForRenderer(scene).hotspots.filter((hotspot) => {
    if (hotspot.type !== "loot" && hotspot.type !== "object" && hotspot.type !== "container") return false
    const label = hotspot.label.toLowerCase()
    return lower.includes(label) || (hotspot.refId ? lower.includes(hotspot.refId.replaceAll("-", " ").replaceAll("_", " ")) : false)
  })
  if (matches.length !== 1) {
    if (/\bsalt[- ]glass bead\b/i.test(action) || /\bpilings\b/i.test(action)) {
      const bead = sceneForRenderer(scene).hotspots.find((h) => h.id === "hs-salt-glass-bead" || h.refId === "i-salt-glass-bead")
      if (bead) {
        return {
          hotspotId: bead.id,
          itemIds: lootLinesFromHotspot(bead).map((line) => normalizeExploreItemId(line.itemId)),
        }
      }
    }
    return { itemIds: [] }
  }
  const hotspot = matches[0]!
  return {
    hotspotId: hotspot.id,
    itemIds: lootLinesFromHotspot(hotspot).map((line) => normalizeExploreItemId(line.itemId)),
  }
}

export function resolveTurnIntent(input: {
  action: string
  exploreTurn?: ExploreActionRequest
  memory: StoryMemory
  location: string
}): TurnIntent {
  const interactedNpcId = resolveInteractedNpcId(input)
  const explorePickup = pickupFromExplore(input.exploreTurn, input.location)
  const typedPickup = explorePickup.itemIds.length ? explorePickup : pickupFromTypedAction(input.action, input.location)
  const typedTravel = resolveTypedTravelDestination(input.action, input.location)
  const exploreTravel =
    input.exploreTurn?.action.verb === "travel" || input.exploreTurn?.action.verb === "go_through"
  const destinationId =
    (input.exploreTurn?.action.verb === "travel" && input.exploreTurn.action.target?.kind === "location"
      ? resolveLocationId(input.exploreTurn.action.target.id) ?? input.exploreTurn.action.target.id
      : undefined) ?? typedTravel?.id
  const destinationLabel = destinationId
    ? labelForLocation(destinationId)
    : typedTravel?.label

  let kind: TurnIntent["kind"] = "other"
  if (exploreTravel || destinationId) kind = "travel"
  else if (typedPickup.itemIds.length) kind = "pickup"
  else if (interactedNpcId || input.exploreTurn?.action.verb === "talk" || input.exploreTurn?.action.verb === "flirt") {
    kind = "talk"
  } else if (input.exploreTurn?.action.verb === "attack" || /\b(attack|fight|strike)\b/i.test(input.action)) {
    kind = "combat"
  } else if (/\b(quest|journal|objective)\b/i.test(input.action)) {
    kind = "quest"
  }

  return {
    kind,
    action: input.action,
    destinationId,
    destinationLabel,
    pickupItemIds: typedPickup.itemIds,
    pickupHotspotId: typedPickup.hotspotId,
    interactedNpcId,
    exploreTurn: input.exploreTurn,
  }
}

export { presentNpcIdsFromMemory }

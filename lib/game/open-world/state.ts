import type {
  FactionMembership,
  HomeTier,
  JobState,
  OpenWorldState,
  PlayerHome,
  ProceduralLocation,
  RelationshipModel,
} from "./types"

export function emptyOpenWorldState(): OpenWorldState {
  return {
    proceduralLocations: [],
    homes: [],
    factions: [],
    relationshipModel: "undecided",
    bondedPartnerIds: [],
    jobs: [],
    craftedItemsCount: 0,
  }
}

function asString(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined
}

function asNumber(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) ? v : undefined
}

function parseHomeTier(v: unknown): HomeTier | undefined {
  const s = asString(v)
  if (s === "room" || s === "cottage" || s === "townhouse" || s === "manor") return s
  return undefined
}

function parseRelModel(v: unknown): RelationshipModel {
  const s = asString(v)
  if (s === "exclusive" || s === "polyamorous") return s
  return "undecided"
}

function parsePloc(row: unknown): ProceduralLocation | null {
  if (!row || typeof row !== "object") return null
  const o = row as Record<string, unknown>
  const id = asString(o.id)
  const name = asString(o.name)
  const regionId = asString(o.regionId)
  const kind = asString(o.kind)
  const parentLocationId = asString(o.parentLocationId)
  if (!id || !name || !regionId || !kind || !parentLocationId) return null
  return {
    id,
    name,
    regionId,
    kind,
    parentLocationId,
    atmosphereDay: asString(o.atmosphereDay) ?? "",
    atmosphereNight: asString(o.atmosphereNight) ?? "",
    createdTurn: asNumber(o.createdTurn) ?? 0,
    visitedCount: asNumber(o.visitedCount) ?? 0,
  }
}

function parseHome(row: unknown): PlayerHome | null {
  if (!row || typeof row !== "object") return null
  const o = row as Record<string, unknown>
  const id = asString(o.id)
  const name = asString(o.name)
  const locationId = asString(o.locationId)
  const tier = parseHomeTier(o.tier)
  if (!id || !name || !locationId || !tier) return null
  const decor = Array.isArray(o.decor)
    ? o.decor.filter((d): d is string => typeof d === "string")
    : []
  const residentNpcIds = Array.isArray(o.residentNpcIds)
    ? o.residentNpcIds.filter((d): d is string => typeof d === "string")
    : []
  return {
    id,
    name,
    locationId,
    tier,
    decor,
    residentNpcIds,
    acquiredTurn: asNumber(o.acquiredTurn) ?? 0,
  }
}

function parseFaction(row: unknown): FactionMembership | null {
  if (!row || typeof row !== "object") return null
  const o = row as Record<string, unknown>
  const factionId = asString(o.factionId)
  const rank = asNumber(o.rank)
  if (!factionId || rank === undefined || rank < 0 || rank > 4) return null
  return {
    factionId,
    rank: rank as FactionMembership["rank"],
    joinedTurn: asNumber(o.joinedTurn) ?? 0,
    ...(asNumber(o.leftTurn) !== undefined ? { leftTurn: asNumber(o.leftTurn) } : {}),
  }
}

function parseJob(row: unknown): JobState | null {
  if (!row || typeof row !== "object") return null
  const o = row as Record<string, unknown>
  const id = asString(o.id)
  const title = asString(o.title)
  const locationId = asString(o.locationId)
  const payGp = asNumber(o.payGp)
  if (!id || !title || !locationId || payGp === undefined) return null
  return {
    id,
    title,
    locationId,
    payGp,
    lastWorkedDay: asNumber(o.lastWorkedDay) ?? -1,
  }
}

/** Read `story_memory.openWorld` without throwing. */
export function readOpenWorldState(raw: unknown): OpenWorldState {
  if (!raw || typeof raw !== "object") return emptyOpenWorldState()
  const o = raw as Record<string, unknown>
  const proceduralLocations = Array.isArray(o.proceduralLocations)
    ? o.proceduralLocations.map(parsePloc).filter((x): x is ProceduralLocation => Boolean(x))
    : []
  const homes = Array.isArray(o.homes)
    ? o.homes.map(parseHome).filter((x): x is PlayerHome => Boolean(x))
    : []
  const factions = Array.isArray(o.factions)
    ? o.factions.map(parseFaction).filter((x): x is FactionMembership => Boolean(x))
    : []
  const jobs = Array.isArray(o.jobs)
    ? o.jobs.map(parseJob).filter((x): x is JobState => Boolean(x))
    : []
  const bondedPartnerIds = Array.isArray(o.bondedPartnerIds)
    ? o.bondedPartnerIds.filter((id): id is string => typeof id === "string")
    : []
  return {
    proceduralLocations,
    homes,
    factions,
    relationshipModel: parseRelModel(o.relationshipModel),
    ...(asString(o.primaryPartnerId) ? { primaryPartnerId: asString(o.primaryPartnerId) } : {}),
    bondedPartnerIds,
    jobs,
    craftedItemsCount: asNumber(o.craftedItemsCount) ?? 0,
    ...(asNumber(o.lastCraftDay) !== undefined ? { lastCraftDay: asNumber(o.lastCraftDay) } : {}),
  }
}
import { normPointToSceneTile, sceneTileToRegionTile } from "@/lib/world2d/collision-grid"
import { LOCAL_ENCOUNTER_CONFIG } from "@/lib/world2d/encounters/config"
import { tiledObjectTile } from "@/lib/world2d/map-objects"
import { hashSeed, mulberry32 } from "@/lib/world2d/spawn/rng"
import type { SpawnMapJson, SpawnMapObject } from "@/lib/world2d/spawn"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { World2dSliceRegionId, WorldRegionChunk, WorldRegionTrigger } from "@/lib/world2d/types"

export type EncounterTrigger = {
  id: string
  enemyId: string
  tileX: number
  tileY: number
  regionId: string
}

function propValue(obj: SpawnMapObject, name: string): unknown {
  const props = obj.properties
  if (!props) return undefined
  if (Array.isArray(props)) return props.find((entry) => entry.name === name)?.value
  return props[name]
}

function objectKind(obj: SpawnMapObject): string {
  return String(obj.type || obj.class || "")
    .trim()
    .toLowerCase()
}

function objectTile(obj: SpawnMapObject, tilewidth: number): { tileX: number; tileY: number } {
  if (tilewidth === 64) return tiledObjectTile(obj.x, obj.y, tilewidth)
  return { tileX: Math.floor(obj.x / tilewidth), tileY: Math.floor(obj.y / tilewidth) }
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value
  if (typeof value === "number") return value !== 0
  if (typeof value === "string") {
    const lowered = value.trim().toLowerCase()
    return lowered === "true" || lowered === "1" || lowered === "yes"
  }
  return false
}

export function parseEncounterTriggersFromMap(
  map: SpawnMapJson,
  regionId: string,
): EncounterTrigger[] {
  const tilewidth = map.tilewidth ?? 64
  const objects = map.layers
    .filter((layer) => layer.type === "objectgroup" || layer.name === "objects" || layer.objects)
    .flatMap((layer) => layer.objects ?? [])
  const triggers: EncounterTrigger[] = []
  for (const obj of objects) {
    const kind = objectKind(obj)
    const flagged =
      kind === "encounter" ||
      kind === "enemy" ||
      kind === "thug" ||
      asBool(propValue(obj, "encounter")) ||
      asBool(propValue(obj, "encounterTrigger"))
    if (!flagged) continue
    const tile = objectTile(obj, tilewidth)
    const enemyId = String(propValue(obj, "enemyId") ?? propValue(obj, "enemy_id") ?? obj.name ?? "encounter")
    triggers.push({
      id: String(obj.name || enemyId),
      enemyId,
      tileX: tile.tileX,
      tileY: tile.tileY,
      regionId,
    })
  }
  return triggers
}

export function encounterTriggersFromRegionJson(
  regionId: string,
  triggers: readonly WorldRegionTrigger[],
): EncounterTrigger[] {
  return triggers.map((trigger) => ({
    id: trigger.id,
    enemyId: trigger.flag ?? trigger.questId ?? trigger.id,
    tileX: trigger.tileX,
    tileY: trigger.tileY,
    regionId,
  }))
}

export function encounterTriggersFromExploreScenes(
  regionId: World2dSliceRegionId,
  chunks: readonly WorldRegionChunk[],
  scenesByLocationId: Record<string, ExploreScene>,
): EncounterTrigger[] {
  const triggers: EncounterTrigger[] = []
  for (const chunk of chunks) {
    const scene =
      scenesByLocationId[chunk.locationId] ??
      scenesByLocationId[chunk.locationId.replaceAll("-", "_")] ??
      Object.values(scenesByLocationId).find((entry) => entry.locationId === chunk.locationId)
    for (const spawn of scene?.combat?.enemySpawns ?? []) {
      const { col, row } = normPointToSceneTile(spawn.at.x, spawn.at.y)
      const tile = sceneTileToRegionTile(col, row, chunk.chunkX, chunk.chunkY)
      triggers.push({
        id: `${chunk.locationId}:${spawn.enemyId}`,
        enemyId: spawn.enemyId,
        tileX: tile.tileX,
        tileY: tile.tileY,
        regionId,
      })
    }
  }
  return triggers
}

export function encounterTriggerTiles(
  triggers: readonly EncounterTrigger[],
): Array<{ tileX: number; tileY: number }> {
  return triggers.map((trigger) => ({ tileX: trigger.tileX, tileY: trigger.tileY }))
}

export function encounterAtTile(
  triggers: readonly EncounterTrigger[],
  tileX: number,
  tileY: number,
  radius: number = LOCAL_ENCOUNTER_CONFIG.triggerRadiusTiles,
): EncounterTrigger | null {
  let best: EncounterTrigger | null = null
  let bestD = radius
  for (const trigger of triggers) {
    const d = Math.max(Math.abs(trigger.tileX - tileX), Math.abs(trigger.tileY - tileY))
    if (d <= bestD) {
      bestD = d
      best = trigger
    }
  }
  return best
}

/** Encounter RNG is namespaced separately from player spawn seeds. */
export function encounterSeed(sessionId: string, encounterId: string): number {
  return hashSeed(`${LOCAL_ENCOUNTER_CONFIG.seedPrefix}${sessionId}:${encounterId}`)
}

export function rollLocalEncounter(sessionId: string, encounterId: string): number {
  return mulberry32(encounterSeed(sessionId, encounterId))()
}

import type { CollisionGrid } from "@/lib/world2d/types"
import type { TiledMapJson } from "@/lib/world2d/player/map-contract"
import type { ParsedMapObjects, WorldDoor, WorldSpawnPoint } from "@/lib/world2d/player/transitions"
import type { AmbientTimeOfDay } from "@/lib/world2d/ambient/overlays"

export const WORLD_REGION_IDS = ["rivervale", "whisperwood", "harbor_estuary", "saltcrypt"] as const
export type WorldRegionId = (typeof WORLD_REGION_IDS)[number]

export const SLICE_WORLD_REGION_IDS = ["rivervale", "whisperwood"] as const
export type SliceWorldRegionId = (typeof SLICE_WORLD_REGION_IDS)[number]

export type WorldRegionRecord = {
  id: WorldRegionId
  name: string
  mapUrl: string
  defaultSpawn: string
  connections: WorldRegionId[]
  slice: boolean
}

export type LoadedWorldRegionMap = {
  id: WorldRegionId
  mapUrl: string
  json: TiledMapJson
  collision: CollisionGrid
  objects: ParsedMapObjects
  spawns: WorldSpawnPoint[]
  doors: WorldDoor[]
}

export type WorldRegionTransitionPlan = {
  fromRegionId: string
  targetRegionId: WorldRegionId
  targetSpawn: string
  targetUrl: string
  locked: boolean
  label: string
  fadeMs: number
}

export type WorldTint = {
  color: number
  alpha: number
  timeOfDay: AmbientTimeOfDay
  hour: number
}

export type WorldRegionSaveState = {
  regionId: string
  tileX: number
  tileY: number
  hour: number
  seed: number
}

export type WorldEncounterRequest = {
  id: string
  regionId: string
  kind: "encounter" | "merchant" | "weather"
  seed: number
  tileX: number
  tileY: number
}

export type WorldRegionHooks = {
  items?: {
    requestPickup?: (itemId: string, regionId: string) => void
  }
  save?: {
    readRegionState?: () => WorldRegionSaveState | null
    writeRegionState?: (state: WorldRegionSaveState) => void
  }
  combat?: {
    requestEncounter?: (encounter: WorldEncounterRequest) => void
  }
}

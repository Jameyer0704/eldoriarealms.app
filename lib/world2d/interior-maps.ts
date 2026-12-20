/** Interior maps that hold signs, chests, and quest givers. */
export const WORLD2D_INTERIOR_MAP_IDS = ["lantern_lark", "tarnished_flagon"] as const

export type World2dInteriorMapId = (typeof WORLD2D_INTERIOR_MAP_IDS)[number]

const LOCATION_TO_INTERIOR: Record<string, World2dInteriorMapId> = {
  "loc-lantern-lark": "lantern_lark",
  loc_lantern_lark: "lantern_lark",
  "loc-tarnished-flagon": "tarnished_flagon",
  loc_tarnished_flagon: "tarnished_flagon",
}

const DOOR_TO_INTERIOR: Record<string, World2dInteriorMapId> = {
  "hs-exit-lantern-lark": "lantern_lark",
  "hs-door-lark": "lantern_lark",
  "hs-exit-tarnished-flagon": "tarnished_flagon",
}

function dashed(id: string): string {
  return id.trim().toLowerCase().replaceAll("_", "-")
}

export function isWorld2dInteriorMapId(value: string): value is World2dInteriorMapId {
  return (WORLD2D_INTERIOR_MAP_IDS as readonly string[]).includes(value)
}

export function interiorMapIdForLocation(locationId: string | null | undefined): World2dInteriorMapId | null {
  if (!locationId) return null
  return LOCATION_TO_INTERIOR[locationId] ?? LOCATION_TO_INTERIOR[dashed(locationId)] ?? null
}

export function interiorMapIdForDoor(input: {
  id?: string
  locationId?: string
  targetMap?: string
}): World2dInteriorMapId | null {
  if (input.targetMap && isWorld2dInteriorMapId(input.targetMap)) return input.targetMap
  if (input.locationId) {
    const fromLocation = interiorMapIdForLocation(input.locationId)
    if (fromLocation) return fromLocation
  }
  if (input.id) return DOOR_TO_INTERIOR[input.id] ?? DOOR_TO_INTERIOR[dashed(input.id)] ?? null
  return null
}

export function interiorMapUrl(mapId: World2dInteriorMapId): string {
  return `/world/maps/${mapId}.tmj`
}

export function overworldMapForInterior(mapId: World2dInteriorMapId): "harbor_estuary" | "rivervale" {
  return mapId === "lantern_lark" ? "harbor_estuary" : "rivervale"
}

import { tileCenterPx } from "@/lib/world2d/collision-grid"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { spawnFromSceneNorm } from "@/lib/world2d/map-builder"
import { questMarkerKindForNpc, type QuestMarkerKind } from "@/lib/world2d/quest-markers"
import { readQuestProgress } from "@/lib/game/quests/progress"

export const WORLD2D_ACTORS_CHANGED_EVENT = "eldoria-world2d-actors-changed"

export type ActorMarkerSpawn = {
  npcId: string
  hotspotId: string
  at: { x: number; y: number }
  facing?: "left" | "right"
}

export type ActorMarkerSnapshot = {
  npcId: string
  hotspotId: string
  tileX: number
  tileY: number
  x: number
  y: number
  facing: "left" | "right" | undefined
  pinKind: QuestMarkerKind
}

export type ActorMarkerPlan = {
  add: ActorMarkerSnapshot[]
  remove: string[]
  update: ActorMarkerSnapshot[]
  unchanged: ActorMarkerSnapshot[]
}

function sameMarker(a: ActorMarkerSnapshot, b: ActorMarkerSnapshot): boolean {
  return (
    a.npcId === b.npcId &&
    a.hotspotId === b.hotspotId &&
    a.tileX === b.tileX &&
    a.tileY === b.tileY &&
    a.x === b.x &&
    a.y === b.y &&
    a.facing === b.facing &&
    a.pinKind === b.pinKind
  )
}

/** Desired NPC actors and quest pins for the current visibility and quest memory. */
export function desiredActorMarkers(
  spawns: readonly ActorMarkerSpawn[],
  questMemory: unknown,
  chunkX: number,
  chunkY: number,
): ActorMarkerSnapshot[] {
  return spawns.map((spawn) => {
    const tile = spawnFromSceneNorm(spawn.at.x, spawn.at.y, chunkX, chunkY)
    const pos = tileCenterPx(tile.tileX, tile.tileY)
    return {
      npcId: spawn.npcId,
      hotspotId: canonicalHotspotId(spawn.hotspotId),
      tileX: tile.tileX,
      tileY: tile.tileY,
      x: pos.x,
      y: pos.y,
      facing: spawn.facing,
      pinKind: questMarkerKindForNpc(questMemory, spawn.npcId),
    }
  })
}

/**
 * Diff current scene actors against the desired set. Re-running with the same
 * inputs yields an empty add/remove/update plan.
 */
export function planActorMarkerSync(
  current: readonly ActorMarkerSnapshot[],
  desired: readonly ActorMarkerSnapshot[],
): ActorMarkerPlan {
  const currentById = new Map(current.map((row) => [row.npcId, row]))
  const desiredById = new Map(desired.map((row) => [row.npcId, row]))
  const add: ActorMarkerSnapshot[] = []
  const remove: string[] = []
  const update: ActorMarkerSnapshot[] = []
  const unchanged: ActorMarkerSnapshot[] = []

  for (const row of current) {
    if (!desiredById.has(row.npcId)) remove.push(row.npcId)
  }
  for (const row of desired) {
    const existing = currentById.get(row.npcId)
    if (!existing) add.push(row)
    else if (sameMarker(existing, row)) unchanged.push(row)
    else update.push(row)
  }

  return { add, remove, update, unchanged }
}

export function world2dActorMarkerKey(
  spawns: readonly ActorMarkerSpawn[],
  questMemory: unknown,
): string {
  return JSON.stringify({
    spawns: spawns.map((spawn) => [
      spawn.npcId,
      spawn.hotspotId,
      spawn.at.x,
      spawn.at.y,
      spawn.facing ?? null,
    ]),
    quests: readQuestProgress(questMemory),
  })
}

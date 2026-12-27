import type { WorldDoor } from "@/lib/world2d/player/transitions"
import {
  getWorldRegion,
  isWorldRegionId,
  normalizeWorldRegionId,
  regionsAreConnected,
  worldRegionMapUrl,
} from "@/lib/world2d/regions/registry"
import { loadWorldRegion, resolveRegionSpawn, type RegionMapFetcher } from "@/lib/world2d/regions/loader"
import type { LoadedWorldRegionMap, WorldRegionTransitionPlan } from "@/lib/world2d/regions/types"
import { instantFadeAdapter, type RegionFadeAdapter } from "@/lib/world2d/regions/fade"

export const WORLD_REGION_FADE_MS = 280

export function planWorldRegionTransition(
  door: Pick<WorldDoor, "targetMap" | "targetSpawn" | "locked" | "label">,
  fromRegionId: string,
): WorldRegionTransitionPlan | null {
  if (!door.targetMap || door.locked) return null
  const targetRegionId = normalizeWorldRegionId(door.targetMap)
  if (!isWorldRegionId(targetRegionId)) return null
  const targetUrl = worldRegionMapUrl(targetRegionId)
  if (!targetUrl) return null
  if (fromRegionId && isWorldRegionId(normalizeWorldRegionId(fromRegionId))) {
    if (!regionsAreConnected(fromRegionId, targetRegionId) && normalizeWorldRegionId(fromRegionId) !== targetRegionId) {
      return null
    }
  }
  return {
    fromRegionId: normalizeWorldRegionId(fromRegionId),
    targetRegionId,
    targetSpawn: door.targetSpawn || getWorldRegion(targetRegionId)?.defaultSpawn || "default",
    targetUrl,
    locked: false,
    label: door.label,
    fadeMs: WORLD_REGION_FADE_MS,
  }
}

export type StreamWorldRegionResult = {
  plan: WorldRegionTransitionPlan
  loaded: LoadedWorldRegionMap
  spawn: { tileX: number; tileY: number; id: string }
  reloadedPage: false
}

/**
 * Fade, load the destination map, and resolve a walkable spawn.
 * Does not reload the page. The host applies `loaded` onto the live scene.
 * Pass a fade adapter from `phaser-fade-adapter` when running under Phaser.
 */
export async function streamWorldRegion(
  plan: WorldRegionTransitionPlan,
  options?: { fetcher?: RegionMapFetcher; fade?: RegionFadeAdapter },
): Promise<StreamWorldRegionResult> {
  const fade = options?.fade ?? instantFadeAdapter
  await fade.fadeOut(plan.fadeMs)
  const loaded = await loadWorldRegion(plan.targetRegionId, options?.fetcher)
  const spawn = resolveRegionSpawn(loaded, { spawnKey: plan.targetSpawn })
  if (!loaded.collision.walkable[spawn.tileY]?.[spawn.tileX]) {
    throw new Error(`world_region_transition_wall:${plan.targetRegionId}:${spawn.tileX},${spawn.tileY}`)
  }
  await fade.fadeIn(plan.fadeMs)
  return { plan, loaded, spawn, reloadedPage: false }
}

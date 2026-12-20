import type { ExploreScene } from "@/lib/game/explore/schema"
import { findWorld2dHotspot, verbForWorld2dHotspot } from "@/lib/world2d/dm-handoff"
import { canonicalNpcId, toCanonical, toLegacy } from "@/lib/world2d/hotspot-ids"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"

export type ResolvedWorld2dHotspot = {
  scene: ExploreScene
  hotspotId: string
  verb: RadialActionVerb
}

export const INTERACT_MISS = {
  hotspot: "Nothing here answers that.",
  talk: "That person is not here to talk.",
  door: "That door does not open from here.",
  travel: "That path does not lead anywhere from here.",
} as const

function sceneList(
  hub: ExploreScene,
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
): ExploreScene[] {
  const out: ExploreScene[] = [hub]
  if (!pack) return out
  const values = pack instanceof Map ? [...pack.values()] : Object.values(pack)
  for (const scene of values) {
    if (scene.locationId !== hub.locationId) out.push(scene)
  }
  return out
}

/** Resolve a live hotspot id through the alias map, then the hub and region scenes. */
export function resolveWorld2dHotspot(
  hotspotId: string,
  hub: ExploreScene,
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
): ResolvedWorld2dHotspot | null {
  const canon = toCanonical(hotspotId)
  const legacy = toLegacy(hotspotId)
  for (const scene of sceneList(hub, pack)) {
    const hit =
      findWorld2dHotspot(scene, hotspotId) ??
      findWorld2dHotspot(scene, canon) ??
      findWorld2dHotspot(scene, legacy)
    if (!hit) continue
    return {
      scene,
      hotspotId: hit.id,
      verb: verbForWorld2dHotspot(scene, hit.id),
    }
  }
  return null
}

function sceneForLocation(
  locationId: string | undefined,
  hub: ExploreScene,
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
): ExploreScene | null {
  if (!locationId) return null
  const dashed = locationId.replaceAll("_", "-")
  if (hub.locationId === dashed || hub.locationId === locationId) return hub
  if (!pack) return null
  if (pack instanceof Map) {
    return pack.get(dashed) ?? pack.get(locationId) ?? [...pack.values()].find((s) => s.locationId === dashed) ?? null
  }
  return (
    pack[dashed] ??
    pack[locationId] ??
    pack[dashed.replaceAll("-", "_")] ??
    Object.values(pack).find((s) => s.locationId === dashed) ??
    null
  )
}

export function resolveWorld2dNpcTalk(
  npcId: string,
  hub: ExploreScene,
  pack?: Record<string, ExploreScene> | Map<string, ExploreScene>,
  explicitHotspotId?: string,
  preferredLocationId?: string,
): ResolvedWorld2dHotspot | null {
  const preferred = sceneForLocation(preferredLocationId, hub, pack)
  if (preferred && preferred.locationId !== hub.locationId) {
    const local =
      (explicitHotspotId ? resolveWorld2dHotspot(explicitHotspotId, preferred) : null) ??
      resolveWorld2dHotspot(toLegacy(canonicalNpcId(npcId)), preferred) ??
      resolveWorld2dHotspot(`hs-npc-${canonicalNpcId(npcId)}`, preferred)
    if (local) return { ...local, verb: "talk" }
  }
  if (explicitHotspotId) {
    const hit = resolveWorld2dHotspot(explicitHotspotId, hub, pack)
    if (hit) return { ...hit, verb: "talk" }
  }
  const npc = canonicalNpcId(npcId)
  return (
    resolveWorld2dHotspot(toLegacy(npc), hub, pack) ??
    resolveWorld2dHotspot(`hs-npc-${npc}`, hub, pack) ??
    resolveWorld2dHotspot(npc, hub, pack)
  )
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false
  const el = target as { tagName?: string; isContentEditable?: boolean; closest?: (sel: string) => unknown }
  const tag = (el.tagName ?? "").toUpperCase()
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true
  if (el.isContentEditable) return true
  if (typeof el.closest === "function" && el.closest("input, textarea, select, [contenteditable='true']")) {
    return true
  }
  return false
}

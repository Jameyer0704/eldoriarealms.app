import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import { makeHotspotPlayerAction } from "@/lib/game/explore/action-client"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import type { ExplorePersistedState } from "@/lib/game/explore/parse-state"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import type { WorldRegionWarp, WorldRegionJson } from "@/lib/world2d/types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"

export type World2dDmContext = {
  sessionId: string
  clientTurn: number
  scene: ExploreScene
  exploreState: ExplorePersistedState
  conditionContext?: ExploreActionRequest["conditionContext"]
}

function findHotspot(scene: ExploreScene, hotspotId: string) {
  const canon = canonicalHotspotId(hotspotId)
  return scene.hotspots.find((h) => canonicalHotspotId(h.id) === canon)
}

export function buildWorld2dHotspotRequest(
  ctx: World2dDmContext,
  verb: RadialActionVerb,
  hotspotId: string,
  actionId?: string,
): ExploreActionRequest {
  const hotspot = findHotspot(ctx.scene, hotspotId)
  const action = makeHotspotPlayerAction({
    actionId,
    sessionId: ctx.sessionId,
    source: "radial",
    verb,
    hotspotId: hotspot?.id ?? hotspotId,
    kind: hotspot ? hotspotTargetKind(hotspot) : "object",
    clientTurn: ctx.clientTurn,
  })
  return {
    action,
    locationId: ctx.scene.locationId,
    exploreState: {
      takenLoot: ctx.exploreState.takenLoot,
      pos: ctx.exploreState.pos,
      shops: ctx.exploreState.shops,
    },
    conditionContext: ctx.conditionContext,
  }
}

export function hintForHotspotAction(
  scene: ExploreScene,
  request: ExploreActionRequest,
  hotspotId: string,
): string {
  const hotspot = findHotspot(scene, hotspotId)
  return buildExploreCanonicalSentence(scene, request.action, hotspot)
}

const DM_VERBS = new Set<RadialActionVerb>(["inspect", "talk", "flirt", "cast"])

export function isWorld2dDmVerb(verb: RadialActionVerb): boolean {
  return DM_VERBS.has(verb)
}

export function buildWorld2dWarpRequest(
  ctx: World2dDmContext,
  warp: WorldRegionWarp,
  region: WorldRegionJson,
): { request: ExploreActionRequest; hint: string } {
  if (warp.exitHotspotId) {
    const req = buildWorld2dHotspotRequest(ctx, "go_through", warp.exitHotspotId)
    const hotspot = findHotspot(ctx.scene, warp.exitHotspotId)
    return {
      request: req,
      hint: buildExploreCanonicalSentence(ctx.scene, req.action, hotspot),
    }
  }
  const dest = warp.travelToLocationId ?? region.hubLocationId
  const action: ExploreActionRequest["action"] = {
    id: crypto.randomUUID(),
    sessionId: ctx.sessionId,
    source: "map",
    verb: "travel",
    target: { kind: "location", id: dest },
    clientTurn: ctx.clientTurn,
    ...(warp.turns === 0 ? {} : { choiceId: "walk" }),
  }
  const request: ExploreActionRequest = {
    action,
    locationId: ctx.scene.locationId,
    exploreState: {
      takenLoot: ctx.exploreState.takenLoot,
      pos: ctx.exploreState.pos,
      shops: ctx.exploreState.shops,
    },
    conditionContext: ctx.conditionContext,
  }
  return {
    request,
    hint: buildExploreCanonicalSentence(ctx.scene, action),
  }
}
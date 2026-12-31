import { makeHotspotPlayerAction } from "@/lib/game/explore/action-client"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import { conditionsForLocation } from "@/lib/game/explore/conditions"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import type { ExploreHotspot, ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"

export function hotspotTurnRequest(input: {
  sessionId: string
  scene: ExploreScene
  hotspot: ExploreHotspot
  memory: Record<string, unknown> | null | undefined
  allowMature: boolean
  clientTurn: number
  verb?: RadialActionVerb
}): { request: ExploreActionRequest; hint: string } {
  const verb = (input.verb ?? input.hotspot.defaultAction ?? "inspect") as RadialActionVerb
  const action = makeHotspotPlayerAction({
    sessionId: input.sessionId,
    source: "radial",
    verb,
    hotspotId: input.hotspot.id,
    kind: hotspotTargetKind(input.hotspot),
    clientTurn: input.clientTurn,
  })
  const exploreState = parseExploreState(input.memory?.explore)
  const ctx = conditionsForLocation(input.scene, input.memory, input.allowMature)
  return {
    request: {
      action,
      locationId: input.scene.locationId,
      exploreState: {
        takenLoot: exploreState.takenLoot,
        pos: exploreState.pos,
        shops: exploreState.shops,
      },
      conditionContext: {
        time: ctx.time,
        allowMature: ctx.allowMature,
        questFlags: ctx.questFlags,
      },
    },
    hint: buildExploreCanonicalSentence(input.scene, action, input.hotspot),
  }
}

export function talkTurnRequest(input: {
  sessionId: string
  scene: ExploreScene
  talk: StageTalkTarget
  memory: Record<string, unknown> | null | undefined
  allowMature: boolean
  clientTurn: number
  authoredGreetingId?: string
}): { request: ExploreActionRequest; hint: string } {
  const hotspot =
    input.scene.hotspots.find((row) => row.id === input.talk.hotspotId) ??
    syntheticTalkHotspot(input.talk)
  const built = hotspotTurnRequest({
    sessionId: input.sessionId,
    scene: input.scene,
    hotspot,
    memory: input.memory,
    allowMature: input.allowMature,
    clientTurn: input.clientTurn,
  })
  return {
    request: input.authoredGreetingId
      ? { ...built.request, authoredGreetingId: input.authoredGreetingId }
      : built.request,
    hint: `I talk to ${input.talk.name}.`,
  }
}

function syntheticTalkHotspot(talk: StageTalkTarget): ExploreHotspot {
  return {
    id: talk.hotspotId,
    type: "npc",
    label: talk.name.slice(0, 32),
    shape: { kind: "circle", x: 0.5, y: 0.62, r: 0.04 },
    standAt: { x: 0.5, y: 0.66 },
    refId: talk.npcId,
    defaultAction: "talk",
    actions: ["talk"],
  }
}

export function lockedHotspotReason(hotspot: ExploreHotspot | undefined): string | null {
  const reason = hotspot?.lockedWhen && "reason" in hotspot.lockedWhen ? hotspot.lockedWhen.reason : null
  return typeof reason === "string" && reason.trim() ? reason : hotspot?.lockedWhen ? "That path is closed for now." : null
}

export type { PlayerAction }

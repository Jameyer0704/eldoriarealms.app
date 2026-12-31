import { z } from "zod"

import type { ConditionContext } from "@/lib/game/explore/conditions"
import {
  conditionsForLocation,
  evaluateCondition,
  filterHotspotsForView,
  hotspotVisible,
} from "@/lib/game/explore/conditions"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { hotspotTargetKind, rejectNonWalkableHotspot } from "@/lib/game/explore/hotspot-target"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"
import { travelMapHotspot } from "@/lib/game/explore/map-travel-action"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import {
  actionSourceSchema,
  actionVerbSchema,
  type ExploreHotspot,
  type ExploreScene,
  type PlayerAction,
  radialActionSchema,
} from "@/lib/game/explore/schema"

export const playerActionSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  source: actionSourceSchema,
  verb: actionVerbSchema,
  target: z
    .object({
      kind: z.enum(["npc", "door", "object", "loot", "container", "shop", "enemy", "location", "cell"]),
      id: z.string(),
    })
    .optional(),
  itemId: z.string().optional(),
  spellId: z.string().optional(),
  choiceId: z.string().optional(),
  to: z.object({ x: z.number(), y: z.number() }).optional(),
  text: z.string().max(600).optional(),
  clientTurn: z.number().int().nonnegative(),
})

export const exploreActionRequestSchema = z.object({
  action: playerActionSchema,
  locationId: z.string().min(1),
  // Optional context must not prevent the underlying quest turn if it is malformed.
  authoredGreetingId: z.string().min(1).max(200).optional().catch(undefined),
  exploreState: z
    .object({
      takenLoot: z.array(z.string()).optional(),
      pos: z.record(z.object({ x: z.number(), y: z.number() })).optional(),
      shops: z.record(z.unknown()).optional(),
    })
    .optional(),
  economyState: z
    .object({
      goldGp: z.number().nonnegative().optional(),
      stacks: z.array(z.object({ itemId: z.string(), quantity: z.number().int().positive() })).optional(),
      gameDay: z.number().int().positive().optional(),
      wantedLevel: z.number().int().nonnegative().optional(),
      factionRep: z.number().optional(),
      confirmQuestSell: z.boolean().optional(),
      activeQuestItems: z.record(z.object({ questTitle: z.string() })).optional(),
    })
    .optional(),
  conditionContext: z
    .object({
      time: z.string().optional(),
      allowMature: z.boolean().optional(),
      questFlags: z.record(z.union([z.boolean(), z.string(), z.number()])).optional(),
    })
    .optional(),
})

export type ExploreActionValidation =
  | { ok: true; hotspot?: ExploreHotspot; scene: ExploreScene; ctx: ConditionContext }
  | { ok: false; reason: string }

function contextFromRequest(req: ExploreActionRequest): ConditionContext {
  const raw = req.conditionContext
  const stacks = req.economyState?.stacks ?? []
  return {
    time: (raw?.time as ConditionContext["time"]) ?? "afternoon",
    allowMature: raw?.allowMature ?? true,
    questFlags: raw?.questFlags ?? {},
    inventoryItemIds: new Set(stacks.map((s) => s.itemId)),
    bondStages: {},
  }
}

/** Merge saved session gates when the client omits condition context (stream / map travel). */
export function hydrateExploreActionRequest(
  req: ExploreActionRequest,
  scene: ExploreScene,
  memory: Record<string, unknown> | null | undefined,
  allowMature = true,
): ExploreActionRequest {
  const saved = conditionsForLocation(scene, memory, allowMature)
  const client = req.conditionContext
  const stacks = req.economyState?.stacks ?? []
  const inventoryItemIds = new Set([
    ...saved.inventoryItemIds,
    ...stacks.map((s) => s.itemId),
  ])
  return {
    ...req,
    conditionContext: {
      time: (client?.time as ConditionContext["time"]) ?? saved.time,
      allowMature: client?.allowMature ?? saved.allowMature ?? allowMature,
      questFlags: { ...saved.questFlags, ...(client?.questFlags ?? {}) },
    },
    economyState: req.economyState
      ? { ...req.economyState, stacks: req.economyState.stacks ?? [] }
      : undefined,
    exploreState: req.exploreState,
    action: req.action,
    locationId: req.locationId,
  }
}

function mergedContext(
  req: ExploreActionRequest,
  scene: ExploreScene,
  memory?: Record<string, unknown> | null,
  allowMature?: boolean,
): ConditionContext {
  if (!memory) return contextFromRequest(req)
  const hydrated = hydrateExploreActionRequest(req, scene, memory, allowMature ?? true)
  const saved = conditionsForLocation(scene, memory, hydrated.conditionContext?.allowMature ?? true)
  const client = hydrated.conditionContext
  const stacks = req.economyState?.stacks ?? []
  return {
    time: (client?.time as ConditionContext["time"]) ?? saved.time,
    allowMature: client?.allowMature ?? saved.allowMature,
    questFlags: { ...saved.questFlags, ...(client?.questFlags ?? {}) },
    questProgress: saved.questProgress,
    inventoryItemIds: new Set([...saved.inventoryItemIds, ...stacks.map((s) => s.itemId)]),
    bondStages: saved.bondStages,
  }
}

export function validateExplorePlayerAction(
  req: ExploreActionRequest,
  scene: ExploreScene,
  options?: { memory?: Record<string, unknown> | null; allowMature?: boolean },
): ExploreActionValidation {
  const reqForValidation = options?.memory
    ? hydrateExploreActionRequest(req, scene, options.memory, options.allowMature ?? true)
    : req
  const ctx = mergedContext(reqForValidation, scene, options?.memory, options?.allowMature)
  const action = reqForValidation.action

  if (action.verb === "move") {
    return { ok: false, reason: "Local movement does not use the explore action endpoint." }
  }

  if (
    action.verb === "travel" &&
    action.source === "map" &&
    action.target?.kind === "location"
  ) {
    const to = (resolveLocationId(action.target.id) ?? action.target.id) as LocationId
    const memory: Record<string, unknown> = {
      ...(options?.memory ?? {}),
      questFlags: ctx.questFlags,
      explore: reqForValidation.exploreState ? { ...reqForValidation.exploreState } : {},
    }
    const from = (resolveLocationId(reqForValidation.locationId) ?? reqForValidation.locationId) as LocationId
    const state = readExploreTravelWorldState(memory, from)
    const mode = action.choiceId === "fast" ? "fast" : "walk"
    const result = resolveTravel({ from, to, mode }, state, memory)
    if (!result.ok) return { ok: false, reason: result.refused }
    return {
      ok: true,
      hotspot: travelMapHotspot(to, scene.spawns.default),
      scene,
      ctx,
    }
  }

  if (!action.target) {
    return { ok: false, reason: "Pick something in the scene to act on." }
  }

  const visible = filterHotspotsForView(scene, ctx)
  const hotspot = visible.find((h) => h.id === action.target!.id || h.refId === action.target!.id)
  if (!hotspot) {
    return { ok: false, reason: "That is not here right now." }
  }

  if (!hotspotVisible(hotspot, ctx)) {
    return { ok: false, reason: "That is not here right now." }
  }

  const blocked = rejectNonWalkableHotspot(scene, hotspot)
  if (blocked) return { ok: false, reason: blocked }

  if (hotspot.lockedWhen && evaluateCondition(hotspot.lockedWhen, ctx)) {
    return { ok: false, reason: hotspot.lockedWhen.reason }
  }

  const radial = radialActionSchema.safeParse(action.verb)
  if (!radial.success && action.verb !== "travel" && action.verb !== "sell") {
    return { ok: false, reason: "That action is not available here." }
  }
  if (radial.success && !hotspot.actions.includes(radial.data)) {
    return { ok: false, reason: "That action is not available on this target." }
  }

  if (hotspot.once && req.exploreState?.takenLoot?.includes(hotspot.id)) {
    if (action.verb === "pick_up" || action.verb === "open") {
      return { ok: false, reason: "There is nothing left to take." }
    }
  }

  return { ok: true, hotspot, scene, ctx }
}

export function buildPlayerAction(input: {
  sessionId: string
  source: PlayerAction["source"]
  verb: PlayerAction["verb"]
  hotspot: ExploreHotspot
  clientTurn: number
  id?: string
}): PlayerAction {
  return {
    id: input.id ?? globalThis.crypto?.randomUUID?.() ?? `act-${Date.now()}`,
    sessionId: input.sessionId,
    source: input.source,
    verb: input.verb,
    target: { kind: hotspotTargetKind(input.hotspot), id: input.hotspot.id },
    itemId: input.hotspot.refId && input.verb === "pick_up" ? input.hotspot.refId : undefined,
    clientTurn: input.clientTurn,
  }
}
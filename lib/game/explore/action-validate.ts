import { z } from "zod"

import type { ConditionContext } from "@/lib/game/explore/conditions"
import { evaluateCondition, filterHotspotsForView, sceneConditions } from "@/lib/game/explore/conditions"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { hotspotTargetKind, rejectNonWalkableHotspot } from "@/lib/game/explore/hotspot-target"
import { LOCATIONS } from "@/lib/game/locations"
import { parseExploreState } from "@/lib/game/explore/parse-state"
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

export function validateExplorePlayerAction(
  req: ExploreActionRequest,
  scene: ExploreScene,
  savedMemory?: Record<string, unknown>,
  allowMature = false,
): ExploreActionValidation {
  const ctx = savedMemory ? sceneConditions(savedMemory, allowMature) : contextFromRequest(req)
  const action = req.action
  if (req.locationId !== scene.locationId) return { ok: false, reason: "You are not there." }

  if (action.verb === "move") {
    return { ok: false, reason: "Local movement does not use the explore action endpoint." }
  }

  if (action.verb === "travel") {
    const from = LOCATIONS.find(loc => loc.id.replaceAll("_", "-") === scene.locationId)?.id
    const to = LOCATIONS.find(loc => loc.id === action.target?.id)?.id
    if (!from || !to || from === to || action.target?.kind !== "location" ||
        (action.source !== "map" && action.source !== "typed")) {
      return { ok: false, reason: "That way is not open." }
    }
    const memory = savedMemory ?? {
      questFlags: ctx.questFlags,
      explore: req.exploreState ? { ...req.exploreState } : {},
    }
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

  const blocked = rejectNonWalkableHotspot(scene, hotspot)
  if (blocked) return { ok: false, reason: blocked }

  if (hotspot.lockedWhen && evaluateCondition(hotspot.lockedWhen, ctx)) {
    return { ok: false, reason: hotspot.lockedWhen.reason }
  }

  const radial = radialActionSchema.safeParse(action.verb)
  if (!radial.success && action.verb !== "sell") {
    return { ok: false, reason: "That action is not available here." }
  }
  if (radial.success && !hotspot.actions.includes(radial.data)) {
    return { ok: false, reason: "That action is not available on this target." }
  }
  if (action.verb === "go_through") {
    const exit = scene.exits.find(e => e.hotspotId === hotspot.id)
    if (!exit || (exit.hidden && exit.revealFlag && !ctx.questFlags[exit.revealFlag]) ||
        (exit.lockedUntil && !ctx.questFlags[exit.lockedUntil])) {
      return { ok: false, reason: "Not yet. Something still bars the way." }
    }
  }

  if (hotspot.once && (action.verb === "pick_up" || action.verb === "open")) {
    const taken = savedMemory ? parseExploreState(savedMemory.explore).takenLoot : req.exploreState?.takenLoot
    if (taken?.includes(hotspot.id)) return { ok: false, reason: "There is nothing left to take." }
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

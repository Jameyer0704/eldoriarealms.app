import type { TimeOfDay } from "@/lib/game/world-clock"
import type { ExploreCondition, ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"

export type ConditionContext = {
  time: TimeOfDay
  allowMature: boolean
  questFlags: Record<string, boolean | string | number>
  questProgress?: Record<string, string>
  inventoryItemIds: Set<string>
  bondStages: Record<string, string>
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** Quest flags may be stored as a map or a string array (legacy). */
export function questFlagsFromMemory(memory: unknown): Record<string, boolean | string | number> {
  if (!isRecord(memory)) return {}
  const raw = memory.questFlags
  if (Array.isArray(raw)) {
    const out: Record<string, true> = {}
    for (const flag of raw) if (typeof flag === "string" && flag) out[flag] = true
    return out
  }
  if (!isRecord(raw)) return {}
  const out: Record<string, boolean | string | number> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (v === false || v === null || v === undefined) continue
    if (typeof v === "boolean" || typeof v === "string" || typeof v === "number") out[k] = v
    else if (v) out[k] = true
  }
  return out
}

export function evaluateCondition(cond: ExploreCondition | undefined, ctx: ConditionContext): boolean {
  if (!cond) return true

  if (cond.not) {
    return !evaluateCondition(cond.not, ctx)
  }

  if (cond.flag !== undefined) {
    const got = ctx.questFlags[cond.flag]
    if (cond.flagValue === undefined) return Boolean(got)
    return got === cond.flagValue
  }

  if (cond.time?.length) {
    if (!cond.time.includes(ctx.time)) return false
  }

  if (cond.questStep) {
    const step = ctx.questProgress?.[cond.questStep.questId]
    if (step !== cond.questStep.stepId) return false
  }

  if (cond.hasItem) {
    if (!ctx.inventoryItemIds.has(cond.hasItem)) return false
  }

  if (cond.bondMin) {
    const stage = ctx.bondStages[cond.bondMin.npcId]
    if (!stage || stage < cond.bondMin.stage) return false
  }

  return true
}

export function hotspotVisible(hotspot: ExploreHotspot, ctx: ConditionContext): boolean {
  return evaluateCondition(hotspot.visibleWhen, ctx)
}

export function matureRatingBlocked(rating: "pg13" | "mature" | undefined, allowMature: boolean): boolean {
  return rating === "mature" && !allowMature
}

export function filterHotspotsForView(scene: ExploreScene, ctx: ConditionContext): ExploreHotspot[] {
  if (matureRatingBlocked(scene.rating, ctx.allowMature)) return []

  return scene.hotspots.filter((h) => {
    if (matureRatingBlocked(h.rating, ctx.allowMature)) return false
    return hotspotVisible(h, ctx)
  })
}
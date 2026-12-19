import { regionById } from "@/lib/world/regions/catalog"
import type { RegionGateContext, RegionId, RegionUnlock } from "@/lib/world/regions/types"

function flagSet(ctx: RegionGateContext): Set<string> {
  return ctx.questFlags instanceof Set
    ? ctx.questFlags
    : new Set(ctx.questFlags as readonly string[])
}

function reachedSet(ctx: RegionGateContext): Set<RegionId> {
  return ctx.reachedRegions instanceof Set
    ? ctx.reachedRegions
    : new Set(ctx.reachedRegions as readonly RegionId[])
}

export function evaluateRegionUnlock(unlock: RegionUnlock, ctx: RegionGateContext): boolean {
  switch (unlock.type) {
    case "always":
      return true
    case "quest_flag":
      return flagSet(ctx).has(unlock.flag)
    case "any_quest_flags":
      return unlock.flags.some((f) => flagSet(ctx).has(f))
    case "region_reached":
      return reachedSet(ctx).has(unlock.regionId)
    case "and":
      return unlock.all.every((u) => evaluateRegionUnlock(u, ctx))
    case "or":
      return unlock.any.some((u) => evaluateRegionUnlock(u, ctx))
    default:
      return false
  }
}

export function isRegionUnlocked(regionId: RegionId, ctx: RegionGateContext): boolean {
  const def = regionById(regionId)
  if (!def) return false
  return evaluateRegionUnlock(def.unlock, ctx)
}
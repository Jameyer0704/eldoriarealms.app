import {
  evaluateCondition,
  hotspotVisible,
  type ConditionContext,
} from "@/lib/game/explore/conditions"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import type { ExploreEngineEffect } from "@/lib/game/explore/effects"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"

export interface LootGrantLine {
  itemId: string
  qty: number
}

export function isHotspotLootTaken(hotspotId: string, takenLoot: readonly string[]): boolean {
  return takenLoot.includes(hotspotId)
}

export function lootLinesFromHotspot(hotspot: ExploreHotspot): LootGrantLine[] {
  const lines: LootGrantLine[] = []
  if (hotspot.loot?.length) {
    for (const row of hotspot.loot) {
      lines.push({
        itemId: normalizeExploreItemId(row.itemId),
        qty: row.qty,
      })
    }
  } else if (hotspot.type === "loot" && hotspot.refId) {
    lines.push({ itemId: normalizeExploreItemId(hotspot.refId), qty: 1 })
  }
  return lines
}

export function findHotspotInScene(scene: ExploreScene, hotspotId: string): ExploreHotspot | undefined {
  return scene.hotspots.find((h) => h.id === hotspotId)
}

export function resolveHotspotByTarget(
  scene: ExploreScene,
  targetKind: string | undefined,
  targetId: string,
): ExploreHotspot | undefined {
  const byId = findHotspotInScene(scene, targetId)
  if (byId) return byId
  return scene.hotspots.find((h) => h.refId === targetId && (!targetKind || h.type === targetKind))
}

export type LootRefusal = { reason: string; code: string }

export interface LootResolveInput {
  scene: ExploreScene
  hotspot: ExploreHotspot
  takenLoot: readonly string[]
  ctx: ConditionContext
}

export interface LootResolveResult {
  ok: true
  effects: ExploreEngineEffect[]
  takenLootHotspotId?: string
  narrationHint: string
}

export type LootResolveOutcome = LootResolveResult | { ok: false; refusal: LootRefusal }

function hotspotLocked(hotspot: ExploreHotspot, ctx: ConditionContext): LootRefusal | null {
  if (!hotspot.lockedWhen) return null
  const { reason, ...cond } = hotspot.lockedWhen
  if (evaluateCondition(cond, ctx)) {
    return { code: "locked", reason }
  }
  return null
}

export function resolveLootHotspot(input: LootResolveInput): LootResolveOutcome {
  const { hotspot, takenLoot, ctx } = input

  if (!hotspotVisible(hotspot, ctx)) {
    return { ok: false, refusal: { code: "hidden", reason: "You cannot reach that from here." } }
  }

  const locked = hotspotLocked(hotspot, ctx)
  if (locked) return { ok: false, refusal: locked }

  if (hotspot.once && isHotspotLootTaken(hotspot.id, takenLoot)) {
    return { ok: false, refusal: { code: "already_taken", reason: "There is nothing left to take." } }
  }

  const lines = lootLinesFromHotspot(hotspot)
  if (!lines.length) {
    return { ok: false, refusal: { code: "empty", reason: "There is nothing to take." } }
  }

  const effects: ExploreEngineEffect[] = lines.map((line) => ({
    type: "grant_item" as const,
    itemId: line.itemId,
    qty: line.qty,
  }))

  const label = hotspot.label
  const narrationHint =
    lines.length === 1
      ? `Added to your satchel.`
      : `You take ${lines.length} things from ${label}.`

  return {
    ok: true,
    effects,
    takenLootHotspotId: hotspot.once ? hotspot.id : undefined,
    narrationHint,
  }
}
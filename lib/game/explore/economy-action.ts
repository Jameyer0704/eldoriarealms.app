import type { ActionResult, EngineEffect, ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ConditionContext } from "@/lib/game/explore/conditions"
import {
  applyExploreEngineEffects,
  resolveExploreInventoryAction,
  type ExploreInventorySnapshot,
} from "@/lib/game/explore/inventory"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import { getExploreShopCatalog, shopCatalogById } from "@/lib/game/explore/shop-catalog"
import type { ExploreHotspot, ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import type { TimeOfDay } from "@/lib/game/world-clock"

const ECONOMY_VERBS = new Set<PlayerAction["verb"]>(["pick_up", "open", "buy", "sell"])

export function isExploreEconomyVerb(verb: PlayerAction["verb"]): boolean {
  return ECONOMY_VERBS.has(verb)
}

function defaultInventory(req: ExploreActionRequest): ExploreInventorySnapshot {
  const raw = req.economyState
  return {
    goldGp: raw?.goldGp ?? 40,
    stacks: raw?.stacks?.map((s) => ({ itemId: s.itemId, quantity: s.quantity })) ?? [],
  }
}

function exploreFromRequest(req: ExploreActionRequest): ExplorePersistedState {
  return parseExploreState({
    pos: req.exploreState?.pos ?? {},
    shops: req.exploreState?.shops ?? {},
    takenLoot: req.exploreState?.takenLoot ?? [],
    mode: "explore",
  })
}

function effectsWithLootMarkers(
  applied: ReturnType<typeof resolveExploreInventoryAction>["applied"],
  exploreBefore: ExplorePersistedState,
  exploreAfter: ExplorePersistedState,
  hotspotId: string,
  verb: PlayerAction["verb"],
): EngineEffect[] {
  const out: EngineEffect[] = []
  for (const effect of applied) {
    if (effect.type === "grant_item" || effect.type === "remove_item" || effect.type === "gold") {
      out.push(effect)
    }
  }
  if (verb === "pick_up" || verb === "open") {
    const wasTaken = exploreBefore.takenLoot.includes(hotspotId)
    const nowTaken = exploreAfter.takenLoot.includes(hotspotId)
    if (!wasTaken && nowTaken) {
      out.push({ type: "mark_loot_taken", hotspotId })
    }
  }
  return out
}

export type EconomyActionResult = ActionResult & {
  inventoryState?: ExploreInventorySnapshot
  exploreEconomyState?: {
    takenLoot: string[]
    shops: Record<string, unknown>
  }
}

export function resolveExploreEconomyAction(
  req: ExploreActionRequest,
  scene: ExploreScene,
  hotspot: ExploreHotspot,
  ctx: ConditionContext,
): EconomyActionResult {
  const exploreBefore = exploreFromRequest(req)
  const catalog = getExploreShopCatalog()
  const shopsById = shopCatalogById(catalog)

  const resolved = resolveExploreInventoryAction({
    scene,
    action: req.action,
    explore: exploreBefore,
    inventory: defaultInventory(req),
    condition: {
      ...ctx,
      inventoryItemIds: new Set(
        (req.economyState?.stacks ?? []).map((s) => s.itemId),
      ),
    },
    shopsById,
    time: (req.conditionContext?.time as TimeOfDay) ?? ctx.time,
    gameDay: req.economyState?.gameDay ?? 1,
    wantedLevel: req.economyState?.wantedLevel,
    factionRep: req.economyState?.factionRep,
    confirmQuestSell: req.economyState?.confirmQuestSell,
    activeQuestItems: req.economyState?.activeQuestItems,
  })

  if (resolved.refused) {
    return {
      actionId: req.action.id,
      applied: [],
      narrationHint: "",
      refused: { reason: resolved.refused.reason },
      inventoryState: defaultInventory(req),
      exploreEconomyState: {
        takenLoot: exploreBefore.takenLoot,
        shops: exploreBefore.shops as Record<string, unknown>,
      },
    }
  }

  if (resolved.needsConfirmation) {
    return {
      actionId: req.action.id,
      applied: [],
      narrationHint: "",
      refused: { reason: resolved.needsConfirmation.reason },
      inventoryState: defaultInventory(req),
      exploreEconomyState: {
        takenLoot: exploreBefore.takenLoot,
        shops: exploreBefore.shops as Record<string, unknown>,
      },
    }
  }

  const applied = effectsWithLootMarkers(
    resolved.applied,
    exploreBefore,
    resolved.explore,
    hotspot.id,
    req.action.verb,
  )

  return {
    actionId: req.action.id,
    applied,
    narrationHint: resolved.narrationHint,
    inventoryState: resolved.inventory,
    exploreEconomyState: {
      takenLoot: resolved.explore.takenLoot,
      shops: resolved.explore.shops as Record<string, unknown>,
    },
  }
}

/** Apply server inventory patches locally (e.g. dev mocks). */
export function mergeEconomyFromResult(
  current: ExploreInventorySnapshot,
  result: EconomyActionResult,
): ExploreInventorySnapshot {
  if (result.inventoryState) return result.inventoryState
  const invEffects = result.applied.filter(
    (e): e is Extract<typeof e, { type: "grant_item" | "remove_item" | "gold" }> =>
      e.type === "grant_item" || e.type === "remove_item" || e.type === "gold",
  )
  return applyExploreEngineEffects(current, invEffects)
}
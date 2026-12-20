import type { EngineEffect } from "@/lib/game/explore/action-types"

/** E5-core hook: shop/loot/inventory resolution lives here when that stream merges. */
export type ExploreEconomyContext = {
  locationId: string
  hotspotId: string
  itemId?: string
  shopId?: string
}

export interface ExploreEconomyResolver {
  resolvePickUp(ctx: ExploreEconomyContext & { itemId: string; qty: number }): EngineEffect[]
  resolveOpenContainer(ctx: ExploreEconomyContext & { loot: Array<{ itemId: string; qty: number }> }): EngineEffect[]
  resolveBuy(ctx: ExploreEconomyContext): { effects: EngineEffect[]; refused?: string }
}

export const exploreEconomyResolverStub: ExploreEconomyResolver = {
  resolvePickUp({ itemId, qty, hotspotId }) {
    return [
      { type: "grant_item", itemId, qty },
      { type: "mark_loot_taken", hotspotId },
    ]
  },
  resolveOpenContainer({ loot, hotspotId }) {
    const effects: EngineEffect[] = [{ type: "mark_loot_taken", hotspotId }]
    for (const row of loot) {
      effects.push({ type: "grant_item", itemId: row.itemId, qty: row.qty })
    }
    return effects
  },
  resolveBuy() {
    return {
      effects: [],
      refused: "The rope-seller waves you over. Buying opens from the shop counter in a later pass.",
    }
  },
}
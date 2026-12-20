import path from "node:path"

import { describe, expect, it } from "vitest"

import type { ConditionContext } from "@/lib/game/explore/conditions"
import { applyExploreEngineEffects, resolveExploreInventoryAction } from "@/lib/game/explore/inventory"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { loadShopCatalogFromFile, shopCatalogById } from "@/lib/game/explore/shop-catalog"

const scene = requireExploreSceneByLocationId("loc-harbor-docks")
const shopsById = shopCatalogById(
  loadShopCatalogFromFile(path.join(process.cwd(), "tests/fixtures/explore/shops.json")),
)

const condition = (): ConditionContext => ({
  time: "morning",
  allowMature: true,
  questFlags: {},
  inventoryItemIds: new Set(),
  bondStages: {},
})

describe("resolveExploreInventoryAction", () => {
  it("pick_up grants bead and records takenLoot", () => {
    const explore = parseExploreState({ pos: {}, shops: {}, takenLoot: [], mode: "explore" })
    const result = resolveExploreInventoryAction({
      scene,
      action: {
        id: "a1",
        sessionId: "s1",
        source: "tap",
        verb: "pick_up",
        target: { kind: "loot", id: "hs-salt-glass-bead" },
        clientTurn: 1,
      },
      explore,
      inventory: { goldGp: 10, stacks: [] },
      condition: condition(),
      shopsById,
      time: "morning",
      gameDay: 1,
    })
    expect(result.refused).toBeUndefined()
    expect(result.explore.takenLoot).toContain("hs-salt-glass-bead")
    expect(result.inventory.stacks).toContainEqual({ itemId: "i_salt_glass_bead", quantity: 1 })
  })

  it("buy updates gold, inventory, and shop stock", () => {
    const explore = parseExploreState({ pos: {}, shops: {}, takenLoot: [], mode: "explore" })
    const result = resolveExploreInventoryAction({
      scene,
      action: {
        id: "a2",
        sessionId: "s1",
        source: "radial",
        verb: "buy",
        target: { kind: "shop", id: "hs-rope-seller" },
        itemId: "i-ferry-rope-bracelet",
        clientTurn: 2,
      },
      explore,
      inventory: { goldGp: 40, stacks: [] },
      condition: condition(),
      shopsById,
      time: "morning",
      gameDay: 1,
    })
    expect(result.refused).toBeUndefined()
    expect(result.inventory.goldGp).toBe(28)
    expect(result.inventory.stacks[0]?.itemId).toBe("i_ferry_rope_bracelet")
    const shopRaw = result.explore.shops["shop-harbor-rope"] as { finiteStock: Record<string, number> }
    expect(shopRaw.finiteStock["i_harbor_lantern"]).toBe(3)
  })

  it("sell removes items when confirmed", () => {
    const explore = parseExploreState({ pos: {}, shops: {}, takenLoot: [], mode: "explore" })
    const withItem = applyExploreEngineEffects(
      { goldGp: 5, stacks: [] },
      [{ type: "grant_item", itemId: "i_ferry_rope_bracelet", qty: 1 }],
    )
    const blocked = resolveExploreInventoryAction({
      scene,
      action: {
        id: "a3",
        sessionId: "s1",
        source: "radial",
        verb: "sell",
        target: { kind: "shop", id: "hs-rope-seller" },
        itemId: "i-ferry-rope-bracelet",
        clientTurn: 3,
      },
      explore,
      inventory: withItem,
      condition: condition(),
      shopsById,
      time: "morning",
      gameDay: 1,
      activeQuestItems: { i_ferry_rope_bracelet: { questTitle: "Harbor names" } },
    })
    expect(blocked.needsConfirmation?.kind).toBe("quest_sell")

    const sold = resolveExploreInventoryAction({
      scene,
      action: {
        id: "a4",
        sessionId: "s1",
        source: "radial",
        verb: "sell",
        target: { kind: "shop", id: "hs-rope-seller" },
        itemId: "i-ferry-rope-bracelet",
        clientTurn: 4,
      },
      explore,
      inventory: withItem,
      condition: condition(),
      shopsById,
      time: "morning",
      gameDay: 1,
      confirmQuestSell: true,
    })
    expect(sold.inventory.stacks).toHaveLength(0)
    expect(sold.inventory.goldGp).toBeGreaterThan(5)
  })
})
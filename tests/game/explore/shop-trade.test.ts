import path from "node:path"

import { describe, expect, it } from "vitest"

import { loadShopCatalogFromFile, shopCatalogById } from "@/lib/game/explore/shop-catalog"
import { initialShopSessionState } from "@/lib/game/explore/shop-state"
import { attemptShopBuy, attemptShopSell } from "@/lib/game/explore/shop"
import { FACTION_DISCOUNT_REP } from "@/lib/game/explore/shop-pricing"

const catalog = loadShopCatalogFromFile(path.join(process.cwd(), "tests/fixtures/explore/shops.json"))
const shops = shopCatalogById(catalog)
const harborRope = shops.get("shop-harbor-rope")!

describe("explore shop buy/sell", () => {
  it("buys ferry-rope bracelet and decrements finite stock", () => {
    const state = initialShopSessionState(harborRope, 1)
    const buy = attemptShopBuy({
      shop: harborRope,
      shopState: state,
      catalogItemId: "i-ferry-rope-bracelet",
      goldGp: 50,
      time: "morning",
      gameDay: 1,
    })
    expect(buy.ok).toBe(true)
    if (!buy.ok) return
    expect(buy.effects).toContainEqual({ type: "grant_item", itemId: "i_ferry_rope_bracelet", qty: 1 })
    expect(buy.effects).toContainEqual({ type: "gold", delta: -12 })
    const lanternAvail = buy.shopState.finiteStock["i_harbor_lantern"]
    expect(lanternAvail).toBe(3)
  })

  it("refuses buy when gold is insufficient", () => {
    const state = initialShopSessionState(harborRope, 1)
    const buy = attemptShopBuy({
      shop: harborRope,
      shopState: state,
      catalogItemId: "i-harbor-lantern",
      goldGp: 1,
      time: "morning",
      gameDay: 1,
    })
    expect(buy.ok).toBe(false)
    if (buy.ok) return
    expect(buy.refusal.code).toBe("insufficient_gold")
  })

  it("applies faction discount at rep 3", () => {
    const state = initialShopSessionState(harborRope, 1)
    const full = attemptShopBuy({
      shop: harborRope,
      shopState: state,
      catalogItemId: "i-ferry-rope-bracelet",
      goldGp: 50,
      time: "morning",
      gameDay: 1,
      factionRep: 0,
    })
    const discounted = attemptShopBuy({
      shop: harborRope,
      shopState: state,
      catalogItemId: "i-ferry-rope-bracelet",
      goldGp: 50,
      time: "morning",
      gameDay: 1,
      factionRep: FACTION_DISCOUNT_REP,
    })
    expect(full.ok && discounted.ok).toBe(true)
    if (!full.ok || !discounted.ok) return
    const fullGold = full.effects.find((e) => e.type === "gold")?.delta ?? 0
    const discGold = discounted.effects.find((e) => e.type === "gold")?.delta ?? 0
    expect(discGold).toBeGreaterThan(fullGold)
  })

  it("refuses trade when wanted level is high", () => {
    const state = initialShopSessionState(harborRope, 1)
    const buy = attemptShopBuy({
      shop: harborRope,
      shopState: state,
      catalogItemId: "i-ferry-rope-bracelet",
      goldGp: 99,
      time: "morning",
      gameDay: 1,
      wantedLevel: 2,
    })
    expect(buy.ok).toBe(false)
  })

  it("refuses selling legendary gear", () => {
    const sell = attemptShopSell({
      shop: harborRope,
      catalogItemId: "i_harbor_lantern",
      inventoryQty: 0,
      time: "morning",
    })
    expect(sell.ok).toBe(false)
    if (sell.ok) return
    if ("refusal" in sell) expect(sell.refusal.code).toBe("not_carried")

    const unsell = attemptShopSell({
      shop: harborRope,
      catalogItemId: "i_ninth_bell_clapper",
      inventoryQty: 1,
      time: "morning",
    })
    expect(unsell.ok).toBe(false)
    if (unsell.ok) return
    if ("refusal" in unsell) expect(unsell.refusal.code).toBe("unsellable")
  })
})
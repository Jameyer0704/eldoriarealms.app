import { catalogItemById } from "@/lib/game/items/catalog"
import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { exploreBuyPriceGp, exploreSellPriceGp } from "@/lib/game/explore/shop-pricing"
import { parseShopSessionState, shopStockAvailable } from "@/lib/game/explore/shop-state"
import type { ShopDef } from "@/lib/game/explore/shop-types"
import type { InventoryStackRow } from "@/lib/game/items/types"

export type ShopStockRowView = {
  itemId: string
  contentItemId: string
  name: string
  buyPrice: number | null
  sellPrice: number | null
  stock: number | "unlimited" | "sold_out"
  carriedQty: number
}

export function shopStockRowsForUi(args: {
  shop: ShopDef
  shopRaw: unknown
  gameDay: number
  stacks: InventoryStackRow[]
  factionRep?: number
}): ShopStockRowView[] {
  const session = parseShopSessionState(args.shopRaw, args.shop, args.gameDay)
  const rows: ShopStockRowView[] = []

  for (const line of args.shop.stock) {
    const itemId = normalizeExploreItemId(line.itemId)
    const item = catalogItemById(itemId)
    if (!item) continue
    const avail = shopStockAvailable(session, args.shop, itemId)
    const stock =
      avail === null ? "sold_out" : avail === "unlimited" ? "unlimited" : avail <= 0 ? "sold_out" : avail
    const carried = args.stacks.find((s) => s.itemId === itemId)?.quantity ?? 0
    rows.push({
      itemId,
      contentItemId: line.itemId,
      name: item.name,
      buyPrice: exploreBuyPriceGp(itemId, args.shop, { factionRep: args.factionRep }),
      sellPrice: exploreSellPriceGp(itemId, args.shop),
      stock,
      carriedQty: carried,
    })
  }

  return rows
}
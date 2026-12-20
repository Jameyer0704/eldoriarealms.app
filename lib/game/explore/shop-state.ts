import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import type { ShopDef, ShopSessionState, ShopStockLine } from "@/lib/game/explore/shop-types"

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function catalogIdForLine(line: ShopStockLine): string {
  return normalizeExploreItemId(line.itemId)
}

export function initialShopSessionState(shop: ShopDef, gameDay: number): ShopSessionState {
  const finiteStock: Record<string, number> = {}
  for (const line of shop.stock) {
    if (line.qty !== "unlimited") {
      finiteStock[catalogIdForLine(line)] = line.qty
    }
  }
  return { finiteStock, restockedOnDay: gameDay }
}

export function parseShopSessionState(
  raw: unknown,
  shop: ShopDef,
  gameDay: number,
): ShopSessionState {
  if (!isRecord(raw)) return initialShopSessionState(shop, gameDay)

  const finiteStock: Record<string, number> = { ...initialShopSessionState(shop, gameDay).finiteStock }
  if (isRecord(raw.finiteStock)) {
    for (const [k, v] of Object.entries(raw.finiteStock)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        finiteStock[normalizeExploreItemId(k)] = Math.floor(v)
      }
    }
  }

  const restockedOnDay =
    typeof raw.restockedOnDay === "number" && Number.isFinite(raw.restockedOnDay)
      ? Math.floor(raw.restockedOnDay)
      : gameDay

  return { finiteStock, restockedOnDay }
}

export function serializeShopSessionState(state: ShopSessionState): Record<string, unknown> {
  return {
    finiteStock: { ...state.finiteStock },
    restockedOnDay: state.restockedOnDay,
  }
}

export function parseExploreShopStates(
  rawShops: Record<string, unknown>,
  catalogById: Map<string, ShopDef>,
  gameDay: number,
): Record<string, ShopSessionState> {
  const out: Record<string, ShopSessionState> = {}
  for (const [shopId, raw] of Object.entries(rawShops)) {
    const def = catalogById.get(shopId)
    if (!def) continue
    out[shopId] = parseShopSessionState(raw, def, gameDay)
  }
  return out
}

function stockLineForItem(shop: ShopDef, catalogItemId: string): ShopStockLine | undefined {
  return shop.stock.find((line) => catalogIdForLine(line) === catalogItemId)
}

/** Apply restock timers from ShopDef `restockDays` (explore-mode-spec §6.3). */
export function restockShopSessionState(
  state: ShopSessionState,
  shop: ShopDef,
  gameDay: number,
): ShopSessionState {
  const finiteStock = { ...state.finiteStock }
  let restockedOnDay = state.restockedOnDay
  let changed = false

  for (const line of shop.stock) {
    if (line.qty === "unlimited" || !line.restockDays) continue
    const id = catalogIdForLine(line)
    if (gameDay < state.restockedOnDay + line.restockDays) continue
    if (finiteStock[id] !== line.qty) {
      finiteStock[id] = line.qty
      changed = true
    }
    restockedOnDay = Math.max(restockedOnDay, gameDay)
  }

  if (!changed) return state
  return { finiteStock, restockedOnDay }
}

export function shopStockAvailable(
  state: ShopSessionState,
  shop: ShopDef,
  catalogItemId: string,
): number | "unlimited" | null {
  const line = stockLineForItem(shop, catalogItemId)
  if (!line) return null
  if (line.qty === "unlimited") return "unlimited"
  const remaining = state.finiteStock[catalogItemId]
  return remaining ?? line.qty
}

export function decrementShopStock(
  state: ShopSessionState,
  shop: ShopDef,
  catalogItemId: string,
  quantity: number,
): ShopSessionState | null {
  const avail = shopStockAvailable(state, shop, catalogItemId)
  if (avail === null) return null
  if (avail === "unlimited") return state
  if (avail < quantity) return null
  return {
    ...state,
    finiteStock: {
      ...state.finiteStock,
      [catalogItemId]: avail - quantity,
    },
  }
}
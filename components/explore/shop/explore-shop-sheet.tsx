"use client"

import { useMemo, useState } from "react"

import styles from "@/components/explore/shop/explore-shop.module.css"
import {
  getExploreShopCatalogClient,
  merchantForShopClient,
} from "@/lib/game/explore/shop-catalog-client"
import { shopStockRowsForUi } from "@/lib/game/explore/shop-lines"
import type { ShopDef } from "@/lib/game/explore/shop-types"
import type { InventoryStackRow } from "@/lib/game/items/types"
import { formatGoldLabel } from "@/lib/game/gold-label"

export type ExploreShopSheetProps = {
  shopId: string
  shop?: ShopDef
  shopStateRaw?: unknown
  goldGp: number
  stacks: InventoryStackRow[]
  gameDay?: number
  factionRep?: number
  mode?: "buy" | "sell"
  busy?: boolean
  onBuy: (contentItemId: string) => void
  onSell: (contentItemId: string) => void
  onClose: () => void
}

export function ExploreShopSheet({
  shopId,
  shop: shopProp,
  shopStateRaw,
  goldGp,
  stacks,
  gameDay = 1,
  factionRep,
  mode: initialMode = "buy",
  busy,
  onBuy,
  onSell,
  onClose,
}: ExploreShopSheetProps) {
  const [mode, setMode] = useState<"buy" | "sell">(initialMode)
  const catalog = getExploreShopCatalogClient()
  const shop = shopProp ?? catalog.shops.find((s) => s.id === shopId)
  const merchant = merchantForShopClient(shopId)
  const title = merchant ? `${merchant.name}'s wares` : "The shop"

  const rows = useMemo(() => {
    if (!shop) return []
    return shopStockRowsForUi({
      shop,
      shopRaw: shopStateRaw,
      gameDay,
      stacks,
      factionRep,
    })
  }, [factionRep, gameDay, shop, shopStateRaw, stacks])

  const sellableRows = rows.filter((r) => r.carriedQty > 0 && r.sellPrice !== null)

  return (
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={title}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.rowMeta}>{formatGoldLabel(goldGp)}</p>
        </div>
        <button type="button" className={styles.closeButton} aria-label="Close shop" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Buy or sell">
        <button
          type="button"
          role="tab"
          className={styles.tab}
          data-active={mode === "buy"}
          aria-selected={mode === "buy"}
          onClick={() => setMode("buy")}
        >
          Buy
        </button>
        <button
          type="button"
          role="tab"
          className={styles.tab}
          data-active={mode === "sell"}
          aria-selected={mode === "sell"}
          onClick={() => setMode("sell")}
        >
          Sell
        </button>
      </div>

      <div className={styles.body}>
        {!shop ? (
          <p className={styles.empty}>The shelves are bare. Come back after the next tide.</p>
        ) : mode === "buy" ? (
          rows.length === 0 ? (
            <p className={styles.empty}>Sold out for now</p>
          ) : (
            rows.map((row) => {
              const soldOut = row.stock === "sold_out"
              const price = row.buyPrice
              const cantAfford = price !== null && goldGp < price
              return (
                <div key={row.itemId} className={styles.row}>
                  <div>
                    <div className={styles.rowName}>{row.name}</div>
                    <div className={styles.rowMeta}>
                      {soldOut ? "Sold out for now" : row.stock === "unlimited" ? "In stock" : `×${row.stock}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.tradeButton}
                    disabled={busy || soldOut || price === null || cantAfford}
                    onClick={() => onBuy(row.contentItemId)}
                  >
                    {price === null ? "—" : cantAfford ? "Can't afford" : `Buy · ${price} gold`}
                  </button>
                </div>
              )
            })
          )
        ) : sellableRows.length === 0 ? (
          <div className={styles.empty}>
            <p>Nothing to sell</p>
            <p className={styles.rowMeta}>Your satchel holds nothing a merchant would buy.</p>
          </div>
        ) : (
          sellableRows.map((row) => (
            <div key={`sell-${row.itemId}`} className={styles.row}>
              <div>
                <div className={styles.rowName}>{row.name}</div>
                <div className={styles.rowMeta}>×{row.carriedQty}</div>
              </div>
              <button
                type="button"
                className={styles.tradeButton}
                disabled={busy || row.sellPrice === null}
                onClick={() => onSell(row.contentItemId)}
              >
                {row.sellPrice === null ? "Can't sell" : `Sell · ${row.sellPrice} gold`}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
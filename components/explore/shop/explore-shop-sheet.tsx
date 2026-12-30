"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { commandText } from "@/lib/game/action-commands"
import { CommandForm, navigateButtons } from "@/components/game/command-form"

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
  notice?: string
  onBuy: (contentItemId: string, source: "typed" | "radial") => void
  onSell: (contentItemId: string, source: "typed" | "radial") => void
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
  notice,
  onBuy,
  onSell,
  onClose,
}: ExploreShopSheetProps) {
  const [mode, setMode] = useState<"buy" | "sell">(initialMode)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const sheet = dialog.current!
    sheet.showModal()
    sheet.querySelector("button")?.focus()
    return () => sheet.close?.()
  }, [])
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

  const shown = mode === "buy" ? rows : sellableRows
  type Row = (typeof shown)[number]
  function available(row: Row) {
    if (busy) return false
    return mode === "buy"
      ? row.stock !== "sold_out" && row.buyPrice !== null && goldGp >= row.buyPrice
      : row.sellPrice !== null && row.carriedQty > 0
  }

  function trade(row: Row, source: "typed" | "radial") {
    if (!available(row)) return "This trade is unavailable."
    const action = mode === "buy" ? onBuy : onSell
    action(row.contentItemId, source)
    return true
  }

  function run(text: string) {
    const command = commandText(text)
    if (command === "close" || command === "close shop") {
      onClose()
      return true
    }
    if (command === "buy" || command === "sell") {
      setMode(command)
      return true
    }
    // Only an explicit verb and a unique item on the open merchant list can act.
    const matches = shown.filter(row => command === mode + " " + commandText(row.name))
    return matches.length === 1 ? trade(matches[0]!, "typed") : false
  }

  return (
    <dialog ref={dialog} className={styles.sheet} aria-label={title}
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.rowMeta}>{formatGoldLabel(goldGp)}</p>
        </div>
        <button type="button" className={styles.closeButton} aria-label="Close shop" onClick={onClose}>
          ✕
        </button>
      </header>

      <div className={styles.tabs} role="group" aria-label="Buy or sell" onKeyDown={event => navigateButtons(event)}>
        <button
          type="button"
          className={styles.tab}
          data-active={mode === "buy"}
          aria-pressed={mode === "buy"}
          onClick={() => setMode("buy")}
        >
          Buy
        </button>
        <button
          type="button"
          className={styles.tab}
          data-active={mode === "sell"}
          aria-pressed={mode === "sell"}
          onClick={() => setMode("sell")}
        >
          Sell
        </button>
      </div>

      <div className={styles.body} aria-busy={busy} onKeyDown={event => navigateButtons(event)}>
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
                    disabled={!available(row)}
                    aria-label={`Buy ${row.name}, ${price ?? "—"} gold`}
                    onClick={() => trade(row, "radial")}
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
                disabled={!available(row)}
                aria-label={`Sell ${row.name}, ${row.sellPrice} gold`}
                onClick={() => trade(row, "radial")}
              >
                {row.sellPrice === null ? "Can't sell" : `Sell · ${row.sellPrice} gold`}
              </button>
            </div>
          ))
        )}
      </div>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      <CommandForm label="Merchant command" run={run}
        hint={`Type Buy or Sell to switch lists, “${mode}” and an item name to trade, or Close.`} />
    </dialog>
  )
}
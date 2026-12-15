"use client"

import { useId, useRef, useState } from "react"
import { useCourtProgress } from "@/components/game/court-progress"
import { bagEffect } from "@/lib/game/bag-effect"
import { keepsakeHint } from "@/lib/game/keepsake-hint"
import { DropItemButton } from "./drop-item-button"
import type { InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Package, Sword, Shield, Sparkles, FlaskRound, ChevronDown, Coins } from "lucide-react"
import { cn } from "@/lib/utils"
import styles from "./reader-ledger.module.css"

interface InventoryPanelProps {
  items: InventoryItem[]
  gold?: number
  className?: string
  /** Item row ids that should play the arrive motion once */
  arriveItemIds?: readonly string[]
  onToggleEquip?: (itemId: string, equipped: boolean) => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
}

const ITEM_TYPE_ICONS: Record<string, typeof Sword> = {
  weapon: Sword,
  armor: Shield,
  potion: FlaskRound,
  misc: Sparkles,
}

function countItems(items: InventoryItem[]) {
  return items.reduce((total, item) => total + (item.quantity ?? 1), 0)
}

export function InventoryPanel({
  items,
  gold = 0,
  className,
  arriveItemIds,
  onToggleEquip,
  onUseItem,
  onDropItem,
}: InventoryPanelProps) {
  const keepsake = keepsakeHint(useCourtProgress())
  const arriveSet = new Set(arriveItemIds ?? [])
  const [query, setQuery] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const filter = query.trim().toLowerCase()
  const visible = filter
    ? items.filter((item) => item.item_name.toLowerCase().includes(filter))
    : items
  const count = countItems(visible)
  const groups = [
    { title: "Equipped", rows: visible.filter((item) => item.is_equipped) },
    { title: "Backpack", rows: visible.filter((item) => !item.is_equipped) },
  ]

  return (
    <section aria-label="Inventory" className={cn(styles.ledger, className)}>
      <div className={styles.heading}>
        <h3>Inventory</h3>
        <span className={styles.gold}>
          <Coins aria-hidden size={17} /> {gold} gold
        </span>
      </div>
      {keepsake && (
        <section aria-label="Tideglass keepsake" className={styles.keepsake}>
          <h4 aria-live="polite" aria-atomic="true">
            {keepsake.title}
          </h4>
          <strong>{keepsake.location}</strong>
          <p>{keepsake.effect}</p>
          {keepsake.guidance && <p>{keepsake.guidance}</p>}
        </section>
      )}
      {(items.length >= 6 || query) && (
        <div className={styles.lookup}>
          <input
            ref={search}
            type="search"
            aria-label="Find an item"
            placeholder="Find an item"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                search.current?.focus()
              }}
            >
              Clear
            </button>
          )}
        </div>
      )}
      <div
        role="status"
        aria-atomic="true"
        className={filter && visible.length === 0 ? styles.empty : "sr-only"}
      >
        {filter && visible.length === 0
          ? "No matching items. Try a shorter name."
          : `${count} ${filter ? "matching" : "total"} ${count === 1 ? "item" : "items"}`}
      </div>
      {!items.length && !keepsake && !filter && (
        <div className={styles.empty}>
          <Package aria-hidden size={24} />
          <strong>No items yet</strong>
          <p>Gear and supplies you find on your travels will appear here.</p>
        </div>
      )}
      {groups.map(
        ({ title, rows }) =>
          rows.length > 0 && (
            <div key={title} className={styles.group}>
              <h4 className={styles.kicker}>
                {title} · {countItems(rows)}
              </h4>
              {rows.map((item) => (
                <InventoryItemRow
                  key={item.id}
                  item={item}
                  arrive={arriveSet.has(item.id)}
                  onToggleEquip={onToggleEquip}
                  onUseItem={onUseItem}
                  onDropItem={onDropItem}
                />
              ))}
            </div>
          ),
      )}
    </section>
  )
}

function InventoryItemRow({
  item,
  arrive,
  onToggleEquip,
  onUseItem,
  onDropItem,
}: Pick<InventoryPanelProps, "onToggleEquip" | "onUseItem" | "onDropItem"> & {
  item: InventoryItem
  arrive: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [using, setUsing] = useState(false)
  const id = useId()
  const effect = bagEffect(item)
  const Icon = ITEM_TYPE_ICONS[item.item_type?.toLowerCase()] || Package
  const hasRichDetail =
    item.description ||
    item.damage_type ||
    item.value_gp > 0 ||
    item.weight_lb > 0 ||
    item.rarity ||
    item.slot
  const name = (
    <>
      <Icon size={18} aria-hidden />
      <span id={id}>{item.item_name}</span>
      {item.quantity > 1 && !effect?.formula && <b>×{item.quantity}</b>}
    </>
  )

  return (
    <article
      aria-labelledby={id}
      className={cn(
        styles.item,
        "min-h-11",
        arrive && "library-arrive",
        item.rarity === "legendary" && "motion-rarity-legendary",
        item.rarity === "epic" && "motion-rarity-epic",
        item.rarity === "rare" && "motion-rarity-rare",
      )}
    >
      {hasRichDetail ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={styles.itemName}
          aria-expanded={expanded}
          aria-controls={id + "-details"}
          aria-label={`${expanded ? "Collapse" : "Expand"} item details for ${item.item_name}`}
        >
          {name}
          <ChevronDown size={18} aria-hidden />
        </button>
      ) : (
        <div className={styles.itemName}>{name}</div>
      )}
      {(item.damage || item.armor_bonus > 0) && (
        <div className={styles.facts}>
          {item.damage && (
            <span>
              {item.damage} {item.damage_type}
            </span>
          )}
          {item.armor_bonus > 0 && (
            <span>
              {item.armor_bonus >= 10 ? `AC ${item.armor_bonus}` : `+${item.armor_bonus} AC`}
            </span>
          )}
        </div>
      )}
      {effect && (
        <p className={styles.effect} id={id + "-effect"}>
          {effect.formula && (
            <strong className={styles.gold}>
              {item.quantity} {item.quantity === 1 ? "use" : "uses"} left
            </strong>
          )}
          {effect.detail}{" "}
          <span>
            {effect.formula ? "Kept at full health." : "Describe its use in your next action."}
          </span>
        </p>
      )}
      {hasRichDetail && (
        <div id={id + "-details"} hidden={!expanded} className={styles.details}>
          {item.description && <p>{item.description}</p>}
          <div className={styles.facts}>
            {item.rarity && <span>{item.rarity.replaceAll("_", " ")}</span>}
            {item.slot && <span>Slot · {item.slot}</span>}
            {item.value_gp > 0 && <span>{item.value_gp} gp</span>}
            {item.weight_lb > 0 && <span>{item.weight_lb} lb</span>}
          </div>
        </div>
      )}
      <div className={styles.actions}>
        {onToggleEquip && (item.item_type === "weapon" || item.item_type === "armor") && (
          <Button
            type="button"
            variant={item.is_equipped ? "outline" : "default"}
            size="sm"
            aria-describedby={id}
            onClick={() => onToggleEquip(item.id, !item.is_equipped)}
          >
            {item.is_equipped ? "Unequip" : "Equip"}
          </Button>
        )}
        {onUseItem && effect?.formula && (
          <Button
            type="button"
            size="sm"
            disabled={using}
            aria-describedby={id + " " + id + "-effect"}
            aria-busy={using}
            onClick={async () => {
              setUsing(true)
              try {
                await onUseItem(item.id)
              } finally {
                setUsing(false)
              }
            }}
          >
            {using ? "Using…" : "Use"}
          </Button>
        )}
        {onDropItem && !using && <DropItemButton item={item} onDrop={onDropItem} />}
      </div>
    </article>
  )
}

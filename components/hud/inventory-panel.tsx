"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useId, useRef, useState } from "react"
import { useCourtProgress, useTideSave } from "@/components/game/court-progress"
import { WorldItem } from "@/components/game/world-props"
import { bagEffect } from "@/lib/game/bag-effect"
import { dateMemory } from "@/lib/game/harbor-date"
import { keepsakeHint } from "@/lib/game/keepsake-hint"
import { isTideComplete, tideView } from "@/lib/game/tideglass"
import { DropItemButton } from "./drop-item-button"
import { SatchelPanel } from "@/components/satchel"
import type { LocationId } from "@/lib/game/locations"
import type { RomanceStage } from "@/lib/game/bonds/types"
import {
  hasAnyStoryItems,
  readStoryItemId,
  rowsWithStoryItems,
} from "@/lib/game/story-item-inventory"
import type { InventoryItem } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatGoldLabel } from "@/lib/game/gold-label"
import styles from "./reader-ledger.module.css"
import art from "./inventory-items.module.css"

interface InventoryPanelProps {
  items: InventoryItem[]
  gold?: number
  className?: string
  /** Item row ids that should play the arrive motion once */
  arriveItemIds?: readonly string[]
  onToggleEquip?: (itemId: string, equipped: boolean) => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
  satchelProps?: {
    locationId: LocationId
    memory?: Record<string, unknown> | null
    bondStages?: Record<string, RomanceStage>
    disabled?: boolean
    onUse: (storyItemId: string) => Promise<void>
    onGive: (storyItemId: string, npcId: string) => Promise<void>
  }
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
  satchelProps,
}: InventoryPanelProps) {
  const keepsake = keepsakeHint(useCourtProgress())
  const save = useTideSave()
  const arriveSet = new Set(arriveItemIds ?? [])
  const [query, setQuery] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const filter = query.trim().toLowerCase()
  const matches = (name: string) => name.toLowerCase().includes(filter)
  const storyItems = rowsWithStoryItems(items)
  const libraryItems = items.filter((item) => !readStoryItemId(item))
  const visible = filter ? libraryItems.filter((item) => matches(item.item_name)) : libraryItems
  const showSatchel = hasAnyStoryItems(items)
  // These are saved story outcomes, separate from usable and droppable stacks.
  const crossing = keepsake && matches(keepsake.title) ? keepsake : undefined
  const promise = save?.outing?.date ? dateMemory(tideView(save).ally.name, save.outing.date) : ""
  const canVisit = save && !isTideComplete(save)
  const souvenirs = [
    {
      name: "Starling charm",
      earned: save?.outing?.trial?.foe === 0,
      origin: "The Lantern & Lark",
      memory: canVisit
        ? "You beat the Undertow in Miri’s lantern duel. At the bar you can follow the glass bird to Moon Garden."
        : "You beat the Undertow in Miri’s lantern duel. A glass bird folded its wings in your palm.",
    },
    {
      name: "Pear blossom",
      earned: save?.outing?.danced,
      origin: "Moon Garden",
      memory:
        "You kept your promise of a second dance beneath the pear trees. " +
        (promise ||
          (canVisit
            ? "Return to Moon Garden to choose what happens next."
            : "The blossom holds the memory of that dance.")),
    },
  ].filter(({ earned }) => earned)
  const memories = souvenirs.filter(({ name }) => matches(name))
  const count = countItems(visible) + memories.length + (crossing ? 1 : 0)
  const groups = [
    { title: "Equipped", rows: visible.filter((item) => item.is_equipped) },
    { title: "Backpack", rows: visible.filter((item) => !item.is_equipped) },
  ]

  return (
    <section aria-label={showSatchel ? "Satchel" : "Inventory"} className={cn(styles.ledger, className)}>
      {showSatchel && (
        <SatchelPanel
          items={storyItems}
          locationId={satchelProps?.locationId}
          memory={satchelProps?.memory}
          bondStages={satchelProps?.bondStages}
          disabled={satchelProps?.disabled}
          onUse={satchelProps?.onUse}
          onGive={satchelProps?.onGive}
        />
      )}
      <div className={styles.heading}>
        <h3>{showSatchel ? "Gear" : "Inventory"}</h3>
        <span className={styles.gold}>
          <WorldItem name="Gold coin" size={24} /> {formatGoldLabel(gold)}
        </span>
      </div>
      {(items.length + souvenirs.length + (keepsake ? 1 : 0) >= 6 || query) && (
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
        className={filter && count === 0 ? styles.empty : "sr-only"}
      >
        {filter && count === 0
          ? "No matching items. Try a shorter name."
          : `${count} ${filter ? "matching" : "total"} ${count === 1 ? "item" : "items"}`}
      </div>
      {crossing && (
        <section aria-label="Tideglass keepsake" className={cn(styles.keepsake, art.crossing)}>
          <h4 aria-live="polite" aria-atomic="true">
            <WorldItem name={crossing.title} size={42} />
            {crossing.title}
          </h4>
          <strong>{placeLabel(crossing.location)}</strong>
          <p>{crossing.effect}</p>
          {crossing.guidance && <p>{crossing.guidance}</p>}
        </section>
      )}
      {memories.length > 0 && (
        <section aria-label="Harbor keepsakes" className={styles.group}>
          <h4 className={styles.kicker}>Harbor keepsakes · {memories.length}</h4>
          {memories.map(({ name, origin, memory }) => (
            <details key={name} className={art.memory}>
              <summary>
                <WorldItem name={name} size={40} />
                <span>
                  <strong>{name}</strong>
                  <small>{origin}</small>
                </span>
                <ChevronDown size={18} aria-hidden />
              </summary>
              <p>{memory}</p>
            </details>
          ))}
        </section>
      )}
      {!items.length && !keepsake && !souvenirs.length && !filter && (
        <div className={styles.empty}>
          <WorldItem name="Backpack" size={56} />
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
  const hasRichDetail =
    item.description ||
    item.damage_type ||
    item.value_gp > 0 ||
    item.weight_lb > 0 ||
    item.rarity ||
    item.slot
  const name = (
    <>
      <WorldItem name={item.item_name} size={40} />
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
          className={cn(styles.itemName, art.label)}
          aria-expanded={expanded}
          aria-controls={id + "-details"}
          aria-label={`${expanded ? "Collapse" : "Expand"} item details for ${item.item_name}`}
        >
          {name}
          <ChevronDown size={18} aria-hidden />
        </button>
      ) : (
        <div className={cn(styles.itemName, art.label)}>{name}</div>
      )}
      {(item.damage || item.armor_bonus > 0 || item.is_equipped) && (
        <div className={styles.facts}>
          {item.is_equipped && <span>Equipped</span>}
          {item.damage && (
            <span>
              {item.damage} {item.damage_type} damage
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
        <p className={cn(styles.effect, art.effect)} id={id + "-effect"}>
          {effect.formula && (
            <strong className={styles.gold} aria-live="polite" aria-atomic="true">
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
        <div id={id + "-details"} hidden={!expanded} className={cn(styles.details, art.inspection)}>
          {item.description && <p>{item.description}</p>}
          <div className={styles.facts}>
            {item.item_type && <span>{item.item_type.replaceAll("_", " ")}</span>}
            {item.rarity && <span>{item.rarity.replaceAll("_", " ")}</span>}
            {item.slot && <span>Slot · {item.slot}</span>}
            {item.value_gp > 0 && <span>Value · {formatGoldLabel(item.value_gp)}</span>}
            {item.weight_lb > 0 && <span>Weight · {item.weight_lb} lb</span>}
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

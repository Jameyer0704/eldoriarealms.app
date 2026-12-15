"use client"

import { useCourtProgress } from "@/components/game/court-progress"
import { bagEffect } from "@/lib/game/bag-effect"
import { keepsakeHint } from "@/lib/game/keepsake-hint"
import { DropItemButton } from "./drop-item-button"
import { useState } from "react"
import type { InventoryItem } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package, Sword, Shield, Sparkles, FlaskRound, ChevronDown, ChevronRight, Weight, Coins } from "lucide-react"
import { cn } from "@/lib/utils"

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

const ITEM_TYPE_COLORS: Record<string, string> = {
  weapon: "text-destructive",
  armor: "text-chart-5",
  potion: "text-accent",
  misc: "text-chart-3",
}

const RARITY_COLORS: Record<string, string> = {
  common: "border-border text-muted-foreground",
  uncommon: "border-green-500/50 text-green-500",
  rare: "border-blue-500/50 text-blue-500",
  very_rare: "border-purple-500/50 text-purple-500",
  legendary: "border-amber-500/50 text-amber-500",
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
  const equippedItems = items.filter(item => item.is_equipped)
  const unequippedItems = items.filter(item => !item.is_equipped)

  return (
    <Card className={cn("bg-card border-border", className)}>
      <CardHeader className="pb-2 pt-3 px-3">
        <CardTitle className="text-sm text-foreground flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-accent" />
            Inventory
          </div>
          <Badge variant="secondary" className="text-xs bg-primary/20 text-primary">
            {gold}g
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="px-3 pb-3">
        {keepsake && (
          <section aria-label="Tideglass keepsake" className="mb-3 space-y-1 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm leading-relaxed">
            <h3 className="font-semibold text-primary" aria-live="polite" aria-atomic="true">
              {keepsake.title}
            </h3>
            <p className="font-medium">{keepsake.location}</p>
            <p>{keepsake.effect}</p>
            {keepsake.guidance && (
              <p className="border-t border-primary/25 pt-2">{keepsake.guidance}</p>
            )}
          </section>
        )}
        {items.length === 0 ? keepsake ? null : (
          <div className="text-center py-6">
            <Package className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-xs text-muted-foreground">No items yet</p>
            <p className="text-xs text-muted-foreground/70">
              Items you find will appear here
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[min(48dvh,26rem)] [&_[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-3">
              {/* Equipped Items */}
              {equippedItems.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
                    Equipped
                  </div>
                  <div className="space-y-1">
                    {equippedItems.map((item) => (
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
                </div>
              )}

              {/* Unequipped Items */}
              {unequippedItems.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
                    Backpack
                  </div>
                  <div className="space-y-1">
                    {unequippedItems.map((item) => (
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
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}

function InventoryItemRow({
  item,
  arrive = false,
  onToggleEquip,
  onUseItem,
  onDropItem,
}: {
  item: InventoryItem
  arrive?: boolean
  onToggleEquip?: (itemId: string, equipped: boolean) => void
  onUseItem?: (itemId: string) => void
  onDropItem?: (itemId: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [using, setUsing] = useState(false)
  const effect = bagEffect(item)
  const Icon = ITEM_TYPE_ICONS[item.item_type.toLowerCase()] || Package
  const iconColor = ITEM_TYPE_COLORS[item.item_type.toLowerCase()] || "text-muted-foreground"
  const rarityClass = item.rarity ? (RARITY_COLORS[item.rarity] ?? RARITY_COLORS.common) : null

  // Check whether there's any rich detail worth showing
  const hasRichDetail =
    item.description ||
    item.damage_type ||
    (item.value_gp > 0) ||
    (item.weight_lb > 0) ||
    item.rarity ||
    item.slot

  return (
    <div className={cn(
      "rounded-md text-xs min-h-11",
      "bg-muted/30 hover:bg-muted/50",
      arrive && "library-arrive",
      item.is_equipped && "border border-primary/30 bg-primary/5",
    item.rarity === "legendary" && "motion-rarity-legendary",
    item.rarity === "epic" && "motion-rarity-epic",
    item.rarity === "rare" && "motion-rarity-rare",
    )}>
      {/* Main row */}
      <div className="space-y-1 p-3 min-h-11">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Icon className={cn("w-3.5 h-3.5 shrink-0", iconColor)} />
          <div className="min-w-0 flex-1">
            <div className="text-base font-medium text-foreground break-words">
              {item.item_name}
              {item.is_equipped && (
                <span className="ml-1.5 text-xs text-primary">(E)</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {item.damage && (
            <Badge variant="outline" className="text-xs border-destructive/50 text-destructive">
              {item.damage}{item.damage_type ? ` ${item.damage_type}` : ""}
            </Badge>
          )}
          {item.armor_bonus > 0 && (
            <Badge variant="outline" className="text-xs border-chart-5/50 text-chart-5">
              {item.armor_bonus >= 10 ? `AC ${item.armor_bonus}` : `+${item.armor_bonus} AC`}
            </Badge>
          )}
          {item.quantity > 1 && (
            <Badge variant="secondary" className="text-xs">
              x{item.quantity}
            </Badge>
          )}
          {/* Expand toggle — only if there's detail to show */}
          {hasRichDetail && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="min-h-11 min-w-11 flex items-center justify-center rounded text-muted-foreground hover:text-foreground transition-colors"
              aria-expanded={expanded}
              aria-label={`${expanded ? "Collapse" : "Expand"} item details for ${item.item_name}`}
            >
              {expanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
          )}
          {onToggleEquip && (item.item_type === "weapon" || item.item_type === "armor") && (
            <Button
              variant={item.is_equipped ? "default" : "outline"}
              size="sm"
              className={cn(
                "min-h-11 px-2 text-xs leading-none",
                item.is_equipped
                  ? "bg-primary/80 hover:bg-primary text-primary-foreground"
                  : "border-border hover:border-primary/50",
              )}
              onClick={() => onToggleEquip(item.id, !item.is_equipped)}
            >
              {item.is_equipped ? "Unequip" : "Equip"}
            </Button>
          )}
          {onUseItem && effect?.formula && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={using}
              className="min-h-11 px-2 text-sm"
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
        {effect && (
          <p className="text-sm leading-relaxed text-foreground">
            {effect.detail}{" "}
            <span className="text-muted-foreground">
              {effect.formula ? "Kept at full health." : "Describe its use in your next action."}
            </span>
          </p>
        )}
      </div>

      {/* Expandable detail section */}
      {expanded && hasRichDetail && (
        <div className="px-3 pb-2.5 space-y-2 border-t border-border/50">
          {/* Description */}
          {item.description && (
            <p className="text-xs text-muted-foreground leading-relaxed pt-2">
              {item.description}
            </p>
          )}

          {/* Stats chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {rarityClass && item.rarity && (
              <Badge variant="outline" className={cn("text-xs px-1.5", rarityClass)}>
                {item.rarity.replace("_", " ")}
              </Badge>
            )}
            {item.slot && (
              <Badge variant="outline" className="text-xs px-1.5">
                Slot: {item.slot}
              </Badge>
            )}
            {item.value_gp > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                <Coins className="size-2.5" />{item.value_gp} gp
              </span>
            )}
            {item.weight_lb > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                <Weight className="size-2.5" />{item.weight_lb} lb
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

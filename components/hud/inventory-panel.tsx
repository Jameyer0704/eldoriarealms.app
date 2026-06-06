"use client"

import type { InventoryItem } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package, Sword, Shield, Sparkles, FlaskRound } from "lucide-react"
import { cn } from "@/lib/utils"

interface InventoryPanelProps {
  items: InventoryItem[]
  gold?: number
  className?: string
  onToggleEquip?: (itemId: string, equipped: boolean) => void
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

export function InventoryPanel({ items, gold = 0, className, onToggleEquip }: InventoryPanelProps) {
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
        {items.length === 0 ? (
          <div className="text-center py-6">
            <Package className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-xs text-muted-foreground">No items yet</p>
            <p className="text-[10px] text-muted-foreground/70">
              Items you find will appear here
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[200px]">
            <div className="space-y-3">
              {/* Equipped Items */}
              {equippedItems.length > 0 && (
                <div>
                  <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
                    Equipped
                  </div>
                  <div className="space-y-1">
                    {equippedItems.map((item) => (
                      <InventoryItemRow
                        key={item.id}
                        item={item}
                        onToggleEquip={onToggleEquip}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Unequipped Items */}
              {unequippedItems.length > 0 && (
                <div>
                  <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
                    Backpack
                  </div>
                  <div className="space-y-1">
                    {unequippedItems.map((item) => (
                      <InventoryItemRow
                        key={item.id}
                        item={item}
                        onToggleEquip={onToggleEquip}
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
  onToggleEquip,
}: {
  item: InventoryItem
  onToggleEquip?: (itemId: string, equipped: boolean) => void
}) {
  const Icon = ITEM_TYPE_ICONS[item.item_type.toLowerCase()] || Package
  const iconColor = ITEM_TYPE_COLORS[item.item_type.toLowerCase()] || "text-muted-foreground"

  return (
    <div className={cn(
      "flex items-center justify-between p-2 rounded-md text-xs transition-colors",
      "bg-muted/30 hover:bg-muted/50",
      item.is_equipped && "border border-primary/30 bg-primary/5"
    )}>
      <div className="flex items-center gap-2 min-w-0">
        <Icon className={cn("w-3.5 h-3.5 shrink-0", iconColor)} />
        <div className="min-w-0">
          <div className="font-medium text-foreground truncate">
            {item.item_name}
            {item.is_equipped && (
              <span className="ml-1.5 text-[10px] text-primary">(E)</span>
            )}
          </div>
          {item.description && (
            <div className="text-[10px] text-muted-foreground line-clamp-1">
              {item.description}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0 ml-2">
        {item.damage && (
          <Badge variant="outline" className="text-[10px] border-destructive/50 text-destructive">
            {item.damage}
          </Badge>
        )}
        {item.armor_bonus > 0 && (
          <Badge variant="outline" className="text-[10px] border-chart-5/50 text-chart-5">
            +{item.armor_bonus} AC
          </Badge>
        )}
        {item.quantity > 1 && (
          <Badge variant="secondary" className="text-[10px]">
            x{item.quantity}
          </Badge>
        )}
        {onToggleEquip && (
          <Button
            variant={item.is_equipped ? "default" : "outline"}
            size="sm"
            className={cn(
              "h-5 px-1.5 text-[10px] leading-none",
              item.is_equipped
                ? "bg-primary/80 hover:bg-primary text-primary-foreground"
                : "border-border hover:border-primary/50",
            )}
            onClick={() => onToggleEquip(item.id, !item.is_equipped)}
          >
            {item.is_equipped ? "Unequip" : "Equip"}
          </Button>
        )}
      </div>
    </div>
  )
}

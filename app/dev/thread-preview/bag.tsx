"use client"

import { useState } from "react"
import { InventoryPanel } from "@/components/hud/inventory-panel"
import type { InventoryItem } from "@/lib/types"

const fruit: InventoryItem = {
  id: "fruit",
  player_id: "fixture-player",
  item_name: "Moon Garden pear preserves",
  item_type: "consumable",
  description: "A little sweetness from the winter harvest.",
  quantity: 3,
  damage: null,
  armor_bonus: 0,
  is_equipped: false,
  value_gp: 2,
  weight_lb: 1,
  slot: null,
  rarity: "uncommon",
  damage_type: null,
  properties: null,
  created_at: "2026-12-14T00:00:00Z",
}

// Local component state only. No inventory actions or accounts.
export function BagFixture({ potions = false }: { potions?: boolean }) {
  const [used, setUsed] = useState(false)
  const extras = [
    {
      ...fruit,
      id: "amber",
      quantity: 1,
      item_type: "supply",
      item_name: "Potion of Climbing",
      description: "Amber.",
    },
    {
      ...fruit,
      id: "rose",
      quantity: 1,
      item_type: "supply",
      item_name: "Potion of Greater Healing",
      description: "Crimson.",
    },
  ].filter((row) => !used || row.id !== "rose")
  const [count, setCount] = useState(fruit.quantity)
  return (
    <InventoryPanel
      items={potions ? extras : count > 0 ? [{ ...fruit, quantity: count }] : []}
      onUseItem={potions ? () => setUsed(true) : () => setCount((n) => n - 1)}
      onDropItem={potions ? undefined : () => setCount(0)}
    />
  )
}

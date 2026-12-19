import { storyItemById, type StoryItem } from "@/lib/content/story-items"
import { npcDisplayName } from "@/lib/game/locations"
import type { InventoryItem } from "@/lib/types"

const USED_UP_LINE = (name: string) => `${name} is used up.`

export function readStoryItemId(row: InventoryItem): string | undefined {
  const raw = row.properties?.storyItemId
  return typeof raw === "string" && raw.length > 0 ? raw : undefined
}

export function storyItemFromRow(row: InventoryItem): StoryItem | undefined {
  const id = readStoryItemId(row)
  return id ? storyItemById(id) : undefined
}

export function inventoryHasStoryItem(
  inventory: readonly InventoryItem[] | undefined,
  itemId: string,
): boolean {
  if (!inventory?.length) return false
  return inventory.some((row) => readStoryItemId(row) === itemId && (row.quantity ?? 1) > 0)
}

export function rowsWithStoryItems(inventory: readonly InventoryItem[]): InventoryItem[] {
  return inventory.filter((row) => readStoryItemId(row))
}

export function hasAnyStoryItems(inventory: readonly InventoryItem[]): boolean {
  return rowsWithStoryItems(inventory).length > 0
}

export interface GrantStoryItemInput {
  storyItemId: string
  itemName?: string
  quantity?: number
}

/** Shape for future engine grant seam (game-engine-actions.ts). */
export function buildStoryInventoryProperties(storyItemId: string): Record<string, unknown> {
  return { storyItemId }
}

export function grantStoryItemRow(
  playerId: string,
  input: GrantStoryItemInput,
  existing?: InventoryItem,
): InventoryItem {
  const item = storyItemById(input.storyItemId)
  const name = input.itemName ?? item?.name ?? input.storyItemId
  const quantity = input.quantity ?? 1
  if (existing) {
    return {
      ...existing,
      quantity: existing.quantity + quantity,
      properties: { ...existing.properties, storyItemId: input.storyItemId },
    }
  }
  return {
    id: `story-${input.storyItemId}`,
    player_id: playerId,
    item_name: name,
    item_type: "gear",
    description: item?.story ?? "",
    quantity,
    damage: null,
    armor_bonus: 0,
    is_equipped: false,
    value_gp: 0,
    weight_lb: 0,
    slot: null,
    rarity: null,
    damage_type: null,
    properties: buildStoryInventoryProperties(input.storyItemId),
    created_at: new Date().toISOString(),
  }
}

export interface StoryItemUseResult {
  row: InventoryItem | null
  usedUpMessage?: string
  applied: boolean
}

export function applyStoryItemUse(row: InventoryItem): StoryItemUseResult {
  const story = storyItemFromRow(row)
  if (!story?.use) return { row, applied: false }
  if (!story.use.consumes) return { row, applied: true }
  const nextQty = Math.max(0, (row.quantity ?? 1) - 1)
  if (nextQty === 0) {
    return {
      row: null,
      applied: true,
      usedUpMessage: USED_UP_LINE(story.name),
    }
  }
  return {
    row: { ...row, quantity: nextQty },
    applied: true,
  }
}

export function keepsakeFromLine(story: StoryItem): string | undefined {
  if (!story.keepsakeFrom) return undefined
  return `From ${npcDisplayName(story.keepsakeFrom)}`
}

export function questBadgeLine(story: StoryItem, questTitle?: string): string | undefined {
  if (!story.questIds?.length || story.kind !== "relic") return undefined
  const title = questTitle ?? "The Names That Fade"
  return `Needed for ${title}`
}
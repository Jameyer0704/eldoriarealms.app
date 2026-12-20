/** Items catalog framework (items-catalog.md §1). */

export type ItemRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "boss_drop"

export type EquipSlot = "weapon" | "armor" | "accessory" | "cloak" | "focus"

export type StoryItemKind = "gift" | "keepsake" | "gear" | "consumable" | "relic"

export type DiceBonusScope =
  | "all_checks"
  | "attack"
  | "spell"
  | "ac"
  | "persuasion"
  | "stealth"
  | "investigation"
  | "perception"
  | "insight"
  | "intimidation"
  | "athletics"
  | "survival"
  | "deception"

export interface DiceBonus {
  scope: DiceBonusScope
  bonus: number
  condition?: string
}

/** Content tags for gifts, Moonpetal keepsakes, and romance hooks. */
export type CatalogContentTag =
  | "gift_item"
  | "moonpetal"
  | "pear_blossom"
  | "tide_vow"
  | "harbor_starter"
  | "boss_drop"
  | "legendary"
  | "unsellable"

export interface ConsumableEffect {
  kind: "heal" | "buff_attack" | "buff_check"
  /** Dice expression e.g. "2d6+2" or flat bonus turns. */
  expression?: string
  flatBonus?: number
  durationTurns?: number
  checkScope?: DiceBonusScope
}

export interface CatalogItem {
  id: string
  name: string
  kind: StoryItemKind
  regionId: string
  rarity: ItemRarity
  valueGp: number | null
  giftable: boolean
  slot?: EquipSlot
  diceBonuses?: DiceBonus[]
  passiveEffect?: string
  contentTags: CatalogContentTag[]
  giftNpcIds?: string[]
  stackLimit?: number
  weightLb: number
  consumable?: ConsumableEffect
  keepsakeFrom?: string
  questIds?: string[]
}

export interface EquippedLoadout {
  weapon?: string
  armor?: string
  accessory?: string
  cloak?: string
  focus?: string
}

export type CheckKind =
  | "attack"
  | "spell"
  | "ac"
  | "skill"
  | "generic"

export interface CheckBonusContext {
  skill?: DiceBonusScope
  timeOfDay?: "dawn" | "morning" | "afternoon" | "dusk" | "night"
  bondedPartnerPresent?: boolean
  regionId?: string
}

export interface InventoryStackRow {
  itemId: string
  quantity: number
}
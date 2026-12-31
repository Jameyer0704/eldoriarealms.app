import type { InventoryStackRow } from "@/lib/game/items/types"
import type { PlayerAction } from "@/lib/game/explore/schema"

export type ExploreTargetKind = NonNullable<PlayerAction["target"]>["kind"]

export type CrimeRecord = {
  id: string
  kind: "theft" | "assault" | "trespass" | "break_in"
  locationId: string
  victimNpcId?: string
  witnessNpcIds: string[]
  itemId?: string
  caught: boolean
  turn: number
  day: number
}

export type EngineEffect =
  | { type: "move_avatar"; x: number; y: number }
  | { type: "grant_item"; itemId: string; qty: number }
  | { type: "remove_item"; itemId: string; qty: number }
  | { type: "gold"; delta: number }
  | { type: "unlock_exit"; exitKey: string }
  | { type: "reveal_exit"; exitKey: string }
  | { type: "travel"; locationId: string }
  | { type: "flag"; key: string; value: boolean | string | number }
  | { type: "bond"; npcId: string; kind: string }
  | { type: "crime"; crime: CrimeRecord }
  | { type: "start_combat"; encounterId: string }
  | { type: "advance_time"; buckets: number }
  | { type: "mark_loot_taken"; hotspotId: string }

export type ActionResult = {
  actionId: string
  applied: EngineEffect[]
  narrationHint: string
  refused?: { reason: string }
  rollPending?: { check: string; dc: number }
  inventoryState?: { goldGp: number; stacks: InventoryStackRow[] }
  exploreEconomyState?: {
    takenLoot: string[]
    shops: Record<string, unknown>
  }
}

export type ExploreActionRequest = {
  action: PlayerAction
  locationId: string
  /**
   * Id of the PG-13 greeting already shown to the player before a quest-start talk.
   * The server resolves this id against authored dialogue and adds the line to the
   * existing volatile EXPLORE narrator context. Client-supplied dialogue text is never used.
   */
  authoredGreetingId?: string
  exploreState?: {
    takenLoot?: string[]
    pos?: Record<string, { x: number; y: number }>
    shops?: Record<string, unknown>
  }
  economyState?: {
    goldGp?: number
    stacks?: InventoryStackRow[]
    gameDay?: number
    wantedLevel?: number
    factionRep?: number
    confirmQuestSell?: boolean
    activeQuestItems?: Record<string, { questTitle: string }>
  }
  conditionContext?: {
    time?: string
    allowMature?: boolean
    questFlags?: Record<string, boolean | string | number>
  }
}
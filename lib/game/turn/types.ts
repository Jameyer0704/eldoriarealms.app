import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { StoryMemory } from "@/lib/game/story-memory"

export type TurnIntentKind = "travel" | "pickup" | "talk" | "combat" | "quest" | "other"

export interface TurnIntent {
  kind: TurnIntentKind
  action: string
  destinationId?: string
  destinationLabel?: string
  pickupItemIds: string[]
  pickupHotspotId?: string
  interactedNpcId?: string
  exploreTurn?: ExploreActionRequest
}

export interface InventoryDelta {
  gained: string[]
  lost: string[]
}

export interface AuthoritativeTurnFacts {
  locationId: string
  locationLabel: string
  timeOfDay: string
  weather: string
  lighting: string
  inventory: InventoryDelta
  questStep?: string
  questObjective?: string
  interactedNpcId?: string
  presentNpcIds: string[]
}

export interface TurnStateDelta {
  intent: TurnIntent
  facts: AuthoritativeTurnFacts
  memory: Record<string, unknown>
  locationLabel: string
  refused?: string
}

export interface TurnMemorySlice {
  memory: StoryMemory
  raw: Record<string, unknown>
}

import type { DiceRoll } from "@/lib/types"
import { d20BannerModel, shouldClearD20BannerForLogEvent } from "@/lib/game/dice-summary"

export function isStoryAdvancingEventType(eventType: string): boolean {
  return shouldClearD20BannerForLogEvent(eventType)
}

/** Pin the composer roll card through the roll result until the player acts again. */
export function pinEligibleD20Roll(
  events: readonly { event_type: string; dice_data?: DiceRoll | null }[],
): DiceRoll | null {
  let lastRoll: DiceRoll | null = null
  let lastRollIndex = -1
  for (let i = 0; i < events.length; i += 1) {
    const row = events[i]
    if (!row) continue
    if (row.event_type === "dice_roll" && row.dice_data && d20BannerModel(row.dice_data)) {
      lastRoll = row.dice_data
      lastRollIndex = i
    }
  }
  if (!lastRoll || lastRollIndex < 0) return null
  const playerActedAfter = events
    .slice(lastRollIndex + 1)
    .some((row) => row.event_type === "player_action")
  return playerActedAfter ? null : lastRoll
}
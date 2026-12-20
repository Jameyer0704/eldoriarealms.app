import type { DiceRoll } from "@/lib/types"
import { d20BannerModel, shouldClearD20BannerForLogEvent } from "@/lib/game/dice-summary"

export function isStoryAdvancingEventType(eventType: string): boolean {
  return shouldClearD20BannerForLogEvent(eventType)
}

/** Pin the composer roll card only while the latest log tail is still this d20 check. */
export function pinEligibleD20Roll(
  events: readonly { event_type: string; dice_data?: DiceRoll | null }[],
): DiceRoll | null {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const row = events[i]
    if (!row) continue
    if (isStoryAdvancingEventType(row.event_type)) return null
    if (row.event_type === "dice_roll" && row.dice_data && d20BannerModel(row.dice_data)) {
      return row.dice_data
    }
  }
  return null
}
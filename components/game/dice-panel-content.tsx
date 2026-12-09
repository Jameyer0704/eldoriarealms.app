"use client"

import { DiceRoller } from "@/components/dice-roller"
import { AnimatedPendingRoll } from "@/components/game/animated-pending-roll"
import type { DiceRoll } from "@/lib/types"

export interface DicePanelContentProps {
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  sessionId: string
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  /** Resolves with the authoritative pending-roll result (SSE), then DM continues in the background. */
  onAutoRoll?: () => Promise<DiceRoll>
  onPendingRollFinished?: () => void
}

/**
 * Dice panel body — shows the active "roll required" prompt (with the
 * server-authoritative auto-roll button) above the flavor DiceRoller. Used by
 * both the desktop right panel and the mobile tool sheet.
 */
export function DicePanelContent({
  pendingDiceRoll,
  sessionId,
  onRoll,
  onAutoRoll,
  onPendingRollFinished,
}: DicePanelContentProps) {
  return (
    <div className="flex-1 overflow-auto overscroll-contain game-story-scroll">
      {pendingDiceRoll && onAutoRoll && (
        <AnimatedPendingRoll
          pending={pendingDiceRoll}
          onRoll={onAutoRoll}
          onFinished={onPendingRollFinished}
        />
      )}
      <div className="p-3">
        <DiceRoller sessionId={sessionId} onRoll={onRoll} />
      </div>
    </div>
  )
}

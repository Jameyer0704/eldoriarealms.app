"use client"

import { useMemo } from "react"
import { DiceRoller } from "@/components/dice-roller"
import { AnimatedPendingRoll } from "@/components/game/animated-pending-roll"
import { computeCampaignDiceStats } from "@/lib/game/dice-stats"
import type { DiceRoll } from "@/lib/types"

export interface DicePanelContentProps {
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  sessionId: string
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  /** Resolves with the authoritative pending-roll result (SSE), then DM continues in the background. */
  onAutoRoll?: () => Promise<DiceRoll>
  onPendingRollFinished?: () => void
  diceMessages?: unknown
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
  diceMessages = [],
}: DicePanelContentProps) {
  const stats = useMemo(() => computeCampaignDiceStats(diceMessages), [diceMessages])

  return (
    <div className="flex-1 overflow-auto overscroll-contain game-story-scroll">
      {pendingDiceRoll && onAutoRoll && (
        <AnimatedPendingRoll
          pending={pendingDiceRoll}
          onRoll={onAutoRoll}
          onFinished={onPendingRollFinished}
        />
      )}
      <section className="min-w-0 max-w-full overflow-x-hidden px-3 pt-3" aria-label="Campaign Dice Luck">
        <h2 className="text-sm font-medium break-words">Campaign Dice Luck</h2>
        <dl className="mt-2 grid grid-cols-3 gap-2 min-w-0">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Rolls</dt>
            <dd className="text-sm tabular-nums">{stats.totalRolls}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Average</dt>
            <dd className="text-sm tabular-nums">{stats.averageD20 ?? "—"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Nat 20</dt>
            <dd className="text-sm tabular-nums">{stats.nat20s}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Nat 1</dt>
            <dd className="text-sm tabular-nums">{stats.nat1s}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Best</dt>
            <dd className="text-sm tabular-nums">{stats.highest ?? "—"}</dd>
          </div>
        </dl>
        {stats.totalRolls === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground break-words">No d20 rolls yet.</p>
        ) : (
          <ul className="mt-2 max-h-40 min-w-0 overflow-y-auto overflow-x-hidden space-y-1">
            {stats.recent.map((roll, index) => (
              <li key={`${index}-${roll.natural}-${roll.label}`} className="text-sm break-words min-w-0">
                {roll.natural} · {roll.label}
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="p-3">
        {pendingDiceRoll ? (
          <p className="text-sm font-medium text-muted-foreground mb-2">Free roll (doesn&apos;t count)</p>
        ) : (
          <p className="text-sm text-muted-foreground mb-2">
            Practice rolls only. Story checks appear above the scene.
          </p>
        )}
        <DiceRoller sessionId={sessionId} onRoll={onRoll} />
      </div>
    </div>
  )
}

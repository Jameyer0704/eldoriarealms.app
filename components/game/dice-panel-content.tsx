"use client"

import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { DiceRoller } from "@/components/dice-roller"

export interface DicePanelContentProps {
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  sessionId: string
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  onAutoRoll?: () => Promise<void>
}

/**
 * Dice panel body — shows the active "roll required" prompt (with the
 * server-authoritative auto-roll button) above the flavor DiceRoller. Used by
 * both the desktop right panel and the mobile tool sheet.
 */
export function DicePanelContent({ pendingDiceRoll, sessionId, onRoll, onAutoRoll }: DicePanelContentProps) {
  return (
    <div className="flex-1 overflow-auto">
      {pendingDiceRoll && (
        <div className="p-3 bg-destructive/10 border-b border-destructive/30">
          <div className="text-destructive font-bold text-sm mb-1 flex items-center gap-2">
            <AlertCircle className="size-4" />
            Roll Required!
          </div>
          <div className="text-foreground text-xs space-y-1">
            <div>
              <span className="text-muted-foreground">Roll:</span>{" "}
              <span className="font-mono">{pendingDiceRoll.dice}</span>
              {pendingDiceRoll.modifier !== 0 && (
                <span className="text-primary">
                  {pendingDiceRoll.modifier > 0 ? "+" : ""}
                  {pendingDiceRoll.modifier}
                </span>
              )}
            </div>
            <div>
              <span className="text-muted-foreground">For:</span> {pendingDiceRoll.purpose}
            </div>
            {pendingDiceRoll.dc && (
              <div>
                <span className="text-muted-foreground">DC:</span> {pendingDiceRoll.dc}
              </div>
            )}
          </div>
          {onAutoRoll && (
            <Button
              size="sm"
              variant="destructive"
              className="mt-2 w-full text-xs"
              onClick={onAutoRoll}
            >
              🎲 Auto-Roll &amp; Continue
            </Button>
          )}
        </div>
      )}
      <div className="p-3">
        <DiceRoller sessionId={sessionId} onRoll={onRoll} />
      </div>
    </div>
  )
}

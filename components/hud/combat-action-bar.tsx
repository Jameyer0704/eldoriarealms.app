"use client"

import { navigateButtons } from "@/components/game/command-form"
import { Button } from "@/components/ui/button"

export const STORY_COMBAT_ACTIONS = [
  { label: "Attack", action: "I attack the nearest enemy with my weapon!" },
  { label: "Defend", action: "I take a defensive stance to reduce incoming damage" },
  { label: "Dodge", action: "I use my action to dodge, making attack rolls against me have disadvantage" },
  { label: "Flee", action: "I disengage and attempt to flee from combat!" },
] as const

export function CombatActionBar({
  onAction,
  disabled,
}: {
  onAction: (action: string) => void
  disabled?: boolean
}) {
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Combat actions" onKeyDown={event => navigateButtons(event)}>
      {STORY_COMBAT_ACTIONS.map((a) => (
        <Button
          key={a.label}
          type="button"
          variant="outline"
          className="min-h-11 border-slate-400 bg-slate-900 text-sm text-amber-100"
          disabled={disabled}
          onClick={() => onAction(a.action)}
        >
          {a.label}
        </Button>
      ))}
    </div>
  )
}
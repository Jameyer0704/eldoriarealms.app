"use client"

import { Button } from "@/components/ui/button"

const ACTIONS = [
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
    <div className="grid grid-cols-2 gap-2">
      {ACTIONS.map((a) => (
        <Button
          key={a.label}
          type="button"
          variant="outline"
          className="min-h-11 text-sm"
          disabled={disabled}
          onClick={() => onAction(a.action)}
        >
          {a.label}
        </Button>
      ))}
    </div>
  )
}
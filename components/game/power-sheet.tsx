"use client"

import { lookupPower } from "@/lib/content/powers"
import type { StoryMemory } from "@/lib/game/story-memory"
import { Button } from "@/components/ui/button"
import { ReplyControls } from "./command-form"

export function PowerSheet({
  memory,
  onComposeUse,
}: {
  memory: StoryMemory | null
  onComposeUse?: (prompt: string) => void
}) {
  const held = new Set(memory?.heldItemIds ?? [])
  const ids = memory?.knownPowerIds ?? []
  if (ids.length === 0) {
    return <p className="text-sm text-muted-foreground break-words">No known powers yet.</p>
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">Powers</h3>
      <ReplyControls label="Power command" active={!!onComposeUse}>
        {ids.map((id) => {
          const power = lookupPower(id)
          if (!power) return null
          const canUse =
            power.cost === "a short rest" ||
            power.cost === "a long rest" ||
            power.cost === "an open promise" ||
            (power.cost.startsWith("spend ") && held.has(power.cost.replace(/^spend /, "")))
          return (
            <div key={id} className="min-h-11 border border-border rounded-md px-3 py-2 space-y-1">
              <div className="text-base font-medium text-foreground break-words">{power.name}</div>
              <p className="text-sm text-muted-foreground break-words">Cost: {power.cost}</p>
              <p className="text-sm text-foreground break-words">{power.consequence}</p>
              {onComposeUse ? (
                <Button
                  type="button"
                  data-reply=""
                  variant="outline"
                  className="min-h-11 h-auto w-full whitespace-normal"
                  disabled={!canUse}
                  onClick={() => onComposeUse(`I use ${power.name}`)}
                >
                  Use {power.name}
                </Button>
              ) : null}
            </div>
          )
        })}
      </ReplyControls>
    </div>
  )
}

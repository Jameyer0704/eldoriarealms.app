"use client"

import { useCallback, useState } from "react"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { PaintedDie } from "@/components/game/painted-die"
import { cn } from "@/lib/utils"
import type { DiceRoll } from "@/lib/types"
import { formatDiceBreakdown } from "@/lib/game/dice-summary"

function dieSides(expression: string): number {
  const m = expression.match(/d(\d+)/i)
  return m ? Number.parseInt(m[1], 10) : 20
}

function isNat20(roll: DiceRoll): boolean {
  return roll.dice.toLowerCase().includes("d20") && roll.results[0] === 20
}

function isNat1(roll: DiceRoll): boolean {
  return roll.dice.toLowerCase().includes("d20") && roll.results[0] === 1
}

export interface AnimatedPendingRollProps {
  pending: { dice: string; modifier: number; purpose: string; dc?: number }
  onRoll: () => Promise<DiceRoll>
  onFinished?: () => void
}

/**
 * Pending-roll CTA: tumbling die animation, lands on server result, auto-dismiss.
 */
export function AnimatedPendingRoll({ pending, onRoll, onFinished }: AnimatedPendingRollProps) {
  const [phase, setPhase] = useState<"idle" | "rolling" | "revealed">("idle")
  const [face, setFace] = useState<number | null>(null)
  const [result, setResult] = useState<DiceRoll | null>(null)
  const [busy, setBusy] = useState(false)
  const sides = dieSides(pending.dice)

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const runRoll = useCallback(async () => {
    if (busy || phase !== "idle") return
    setBusy(true)
    setPhase("rolling")
    setResult(null)

    const durationMs = reducedMotion ? 120 : 800 + Math.floor(Math.random() * 400)
    const started = performance.now()
    let tickTimer: ReturnType<typeof setInterval> | null = null

    if (!reducedMotion) {
      tickTimer = setInterval(() => {
        const n = (Math.floor(Math.random() * sides) + 1) as number
        setFace(n)
      }, 70)
    }

    try {
      const roll = await onRoll()
      const elapsed = performance.now() - started
      const wait = Math.max(0, durationMs - elapsed)
      if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      if (tickTimer) clearInterval(tickTimer)
      setFace(roll.results[0] ?? roll.total)
      setResult(roll)
      setPhase("revealed")
      window.setTimeout(() => onFinished?.(), 1000)
    } catch {
      if (tickTimer) clearInterval(tickTimer)
      setPhase("idle")
      setFace(null)
      setBusy(false)
    }
  }, [busy, onFinished, onRoll, phase, reducedMotion, sides])

  const showCrit = result && isNat20(result)
  const showFumble = result && isNat1(result)

  return (
    <div className="p-3 bg-destructive/10 border-b border-destructive/30">
      <div className="text-destructive font-bold text-sm mb-1 flex items-center gap-2">
        <AlertCircle className="size-4 shrink-0" />
        Roll Required!
      </div>
      <div className="text-foreground text-xs space-y-1 mb-3">
        <div>
          <span className="text-muted-foreground">Roll:</span>{" "}
          <span className="font-mono">{pending.dice}</span>
          {pending.modifier !== 0 && (
            <span className="text-primary">
              {pending.modifier > 0 ? "+" : ""}
              {pending.modifier}
            </span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground">For:</span> {pending.purpose}
        </div>
        {pending.dc != null && (
          <div>
            <span className="text-muted-foreground">DC:</span> {pending.dc}
          </div>
        )}
      </div>

      {phase === "revealed" && result ? (
        <div className="flex flex-col items-center gap-2 py-2">
          <div
            className={cn(
              "dice-reveal-cube dice-reveal-pop",
              showCrit && "dice-reveal-crit",
              showFumble && "dice-reveal-fumble",
            )}
            aria-live="polite"
          >
            <span className="relative inline-grid place-items-center">
              <span className="opacity-70"><PaintedDie sides={sides} size={48} /></span>
              <span className="absolute inset-0 grid place-items-center text-xl font-bold tabular-nums text-white [text-shadow:0_1px_4px_#140f1b]">{face}</span>
            </span>
            {pending.modifier !== 0 && (
              <span className="text-sm text-white/80">
                → {result.total}
                {result.success === true && " ✓"}
                {result.success === false && " ✗"}
              </span>
            )}
          </div>
          {showCrit && <p className="text-sm font-semibold text-amber-300">Natural 20!</p>}
          {showFumble && <p className="text-sm font-semibold text-red-300">Natural 1</p>}
          <p className="text-sm text-center text-muted-foreground">{formatDiceBreakdown(result)}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          {(phase === "rolling" || face != null) && (
            <div
              className={cn(
                "dice-reveal-cube",
                phase === "rolling" && !reducedMotion && "dice-tumble",
              )}
              aria-hidden={phase === "idle"}
            >
              <span className="relative inline-grid place-items-center">
                <span className="opacity-70"><PaintedDie sides={sides} size={48} /></span>
                <span className="absolute inset-0 grid place-items-center text-xl font-bold tabular-nums text-white [text-shadow:0_1px_4px_#140f1b]">{face ?? "…"}</span>
              </span>
            </div>
          )}
          <Button
            type="button"
            size="lg"
            variant="destructive"
            className="w-full min-h-11 text-sm touch-manipulation"
            disabled={phase !== "idle" || busy}
            onClick={() => void runRoll()}
          >
            <PaintedDie sides={sides} size={19} />
            {phase === "rolling" ? "Rolling…" : "Roll & Continue"}
          </Button>
        </div>
      )}
    </div>
  )
}
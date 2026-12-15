"use client"

import { useState, useCallback } from "react"
import { cn } from "@/lib/utils"
import { performRoll } from "@/app/actions/dice-actions"
import { DICE_CONFIG, formatRollResult, type DiceRollResult } from "@/lib/game/dice"
import { Loader2 } from "lucide-react"

interface DiceRollerProps {
  sessionId?: string
  onRoll?: (result: DiceRollResult) => void
  className?: string
  showHistory?: boolean
  compact?: boolean
}

const DICE_TYPES = Object.entries(DICE_CONFIG).filter(([key]) => key !== "d100") as Array<
  [keyof typeof DICE_CONFIG, (typeof DICE_CONFIG)[keyof typeof DICE_CONFIG]]
>

export function DiceRoller({ 
  sessionId, 
  onRoll, 
  className,
  showHistory = true,
  compact = false,
}: DiceRollerProps) {
  const [rolling, setRolling] = useState<string | null>(null)
  const [lastRoll, setLastRoll] = useState<DiceRollResult | null>(null)
  const [rollHistory, setRollHistory] = useState<DiceRollResult[]>([])
  const [animatedNumber, setAnimatedNumber] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const rollDice = useCallback(async (diceName: string, sides: number) => {
    if (rolling !== null) return
    setRolling(diceName)
    setLastRoll(null)
    setError(null)

    // Read the preference at activation so changing it between rolls takes effect.
    let interval: number | undefined
    if (window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches) {
      let count = 0
      interval = window.setInterval(() => {
        const array = new Uint32Array(1)
        window.crypto.getRandomValues(array)
        setAnimatedNumber((array[0] % sides) + 1)
        if (++count >= 9) window.clearInterval(interval)
      }, 50)
    }

    try {
      let result: DiceRollResult

      if (sessionId) {
        // Server-side roll with audit trail (auth via cookie)
        result = await performRoll(sessionId, {
          expression: diceName,
          rollType: "generic",
        })
      } else {
        // Client-side roll for preview/standalone mode
        const { roll } = await import("@/lib/game/dice")
        result = roll({ expression: diceName, rollType: "generic" })
      }

      setLastRoll(result)
      setRollHistory(prev => [result, ...prev.slice(0, 9)])
      onRoll?.(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Roll failed")
    } finally {
      window.clearInterval(interval)
      setAnimatedNumber(null)
      setRolling(null)
    }
  }, [sessionId, onRoll, rolling])

  const getDiceColor = (diceName: string): string => {
    const config = DICE_CONFIG[diceName as keyof typeof DICE_CONFIG]
    return config?.color || "from-gray-500 to-gray-700"
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="text-xs font-medium text-muted-foreground text-center mb-2">
        Choose a die to roll
      </div>
      <div className="sr-only" role="status" aria-atomic="true">
        {rolling
          ? `Rolling ${rolling}…`
          : lastRoll
            ? `${lastRoll.expression} rolled ${lastRoll.total}.${lastRoll.criticalHit ? " Critical hit!" : lastRoll.criticalFail ? " Critical fail." : ""}`
            : ""}
      </div>
      
      <div className={cn("grid gap-2", compact ? "grid-cols-6" : "grid-cols-3")}>
        {DICE_TYPES.map(([diceName, config]) => (
          <button
            key={diceName}
            onClick={() => rollDice(diceName, config.sides)}
            type="button"
            aria-label={`Roll ${diceName}`}
            aria-disabled={rolling !== null}
            className={cn(
              "relative rounded-lg text-white font-bold motion-safe:transition-all min-h-11 min-w-11",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              "bg-gradient-to-br shadow-lg border border-white/10",
              config.color,
              "motion-safe:hover:scale-105 hover:shadow-xl hover:brightness-110",
              "motion-safe:active:scale-95",
              rolling === diceName && "motion-safe:animate-bounce motion-safe:scale-110",
              "aria-disabled:opacity-50 aria-disabled:cursor-not-allowed",
              "flex flex-col items-center justify-center gap-1",
              compact ? "aspect-square p-1" : "aspect-square p-2",
            )}
          >
            <span className={cn("opacity-30", compact ? "text-lg" : "text-2xl")}>
              {config.icon}
            </span>
            <span className={cn("font-bold", compact ? "text-[10px]" : "text-xs")}>
              {diceName}
            </span>
            {rolling === diceName && animatedNumber && (
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-2xl font-bold bg-black/50 rounded-lg">
                {animatedNumber}
              </span>
            )}
            {rolling === diceName && !animatedNumber && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                <Loader2 aria-hidden="true" className="w-5 h-5 motion-safe:animate-spin" />
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Error display */}
      {error && (
        <div role="alert" className="text-center p-2 rounded-lg bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* Last Roll Result */}
      {lastRoll && (
        <div
          className={cn(
            "text-center p-4 rounded-lg motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in motion-safe:duration-300",
            "bg-gradient-to-br border border-white/10",
            getDiceColor(lastRoll.expression),
          )}
        >
          <div className="text-xs text-white/70 mb-1">
            {lastRoll.expression} result
          </div>
          <div className="text-4xl font-bold text-white drop-shadow-lg">
            {lastRoll.total}
          </div>
          <div className="text-xs text-white/60 mt-1">
            [{lastRoll.dice.map(d => d.value).join(", ")}]
            {lastRoll.modifier !== 0 && (
              <span> {lastRoll.modifier > 0 ? "+" : ""}{lastRoll.modifier}</span>
            )}
          </div>
          {lastRoll.criticalHit && (
            <div className="text-sm font-bold text-yellow-300 motion-safe:animate-pulse mt-2">
              CRITICAL HIT!
            </div>
          )}
          {lastRoll.criticalFail && (
            <div className="text-sm font-bold text-red-300 mt-2">
              Critical Fail
            </div>
          )}
        </div>
      )}

      {/* Roll History */}
      {showHistory && rollHistory.length > 0 && (
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Recent Rolls</div>
          <div className="flex gap-1 flex-wrap">
            {rollHistory.slice(0, 5).map((roll) => (
              <span 
                key={roll.rollId} 
                className={cn(
                  "text-xs px-2 py-1 rounded",
                  "bg-muted text-muted-foreground",
                  roll.criticalHit && "bg-yellow-500/20 text-yellow-400",
                  roll.criticalFail && "bg-red-500/20 text-red-400",
                )}
              >
                {roll.expression}: {roll.total}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Visual dice display component for showing rolls in chat
export function DiceDisplay({ 
  result,
  size = "md",
}: { 
  result: DiceRollResult
  size?: "sm" | "md" | "lg"
}) {
  const diceConfig = DICE_CONFIG[result.expression as keyof typeof DICE_CONFIG] || DICE_CONFIG.d20

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={cn(
          "flex items-center justify-center rounded text-white font-bold",
          "bg-gradient-to-br shadow-md",
          diceConfig.color,
          sizeClasses[size],
        )}
      >
        {result.total}
      </div>
      <span className="text-xs text-muted-foreground">
        {formatRollResult(result)}
      </span>
    </div>
  )
}

// Inline dice result for chat messages
export function InlineDiceResult({ result }: { result: DiceRollResult }) {
  const diceConfig = DICE_CONFIG[result.expression as keyof typeof DICE_CONFIG]
  
  return (
    <span 
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium",
        result.criticalHit && "bg-yellow-500/20 text-yellow-400",
        result.criticalFail && "bg-red-500/20 text-red-400",
        !result.criticalHit && !result.criticalFail && "bg-muted text-muted-foreground",
      )}
    >
      <span className="opacity-60">{diceConfig?.icon || "🎲"}</span>
      <span>{result.expression}:</span>
      <span className="font-bold">{result.total}</span>
      {result.criticalHit && <span className="ml-1">CRIT!</span>}
    </span>
  )
}

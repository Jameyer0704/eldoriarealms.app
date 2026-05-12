"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"

interface DiceRollerProps {
  onRoll?: (dice: string, results: number[], total: number) => void
  className?: string
}

const DICE_TYPES = [
  { name: "d4", sides: 4, color: "from-emerald-500 to-emerald-700", icon: "▲" },
  { name: "d6", sides: 6, color: "from-blue-500 to-blue-700", icon: "⬡" },
  { name: "d8", sides: 8, color: "from-purple-500 to-purple-700", icon: "◆" },
  { name: "d10", sides: 10, color: "from-amber-500 to-amber-700", icon: "◇" },
  { name: "d12", sides: 12, color: "from-rose-500 to-rose-700", icon: "⬢" },
  { name: "d20", sides: 20, color: "from-red-500 to-red-700", icon: "⬟" },
]

export function DiceRoller({ onRoll, className }: DiceRollerProps) {
  const [rolling, setRolling] = useState<string | null>(null)
  const [lastRoll, setLastRoll] = useState<{ dice: string; result: number; color: string } | null>(null)
  const [rollHistory, setRollHistory] = useState<{ dice: string; result: number }[]>([])
  const [animatedNumber, setAnimatedNumber] = useState<number | null>(null)

  const rollDice = (diceName: string, sides: number, color: string) => {
    setRolling(diceName)
    setLastRoll(null)

    let count = 0
    const interval = setInterval(() => {
      setAnimatedNumber(Math.floor(Math.random() * sides) + 1)
      count++
      // Faster animation - 8 iterations instead of 10
      if (count > 8) {
        clearInterval(interval)
        const finalResult = Math.floor(Math.random() * sides) + 1
        setAnimatedNumber(null)
        setRolling(null)
        setLastRoll({ dice: diceName, result: finalResult, color })
        setRollHistory((prev) => [{ dice: diceName, result: finalResult }, ...prev.slice(0, 4)])

        console.log("[v0] Dice roll complete, calling onRoll callback")
        onRoll?.(diceName, [finalResult], finalResult)
      }
    }, 40) // Faster interval - 40ms instead of 50ms
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="text-xs font-medium text-stone-400 text-center mb-2">Click to Roll</div>
      <div className="grid grid-cols-3 gap-2">
        {DICE_TYPES.map((dice) => (
          <button
            key={dice.name}
            onClick={() => rollDice(dice.name, dice.sides, dice.color)}
            disabled={rolling !== null}
            className={cn(
              "relative aspect-square rounded-lg text-white font-bold transition-all",
              "bg-gradient-to-br shadow-lg border border-white/10",
              dice.color,
              "hover:scale-105 hover:shadow-xl hover:brightness-110",
              "active:scale-95",
              rolling === dice.name && "animate-bounce scale-110",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              "flex flex-col items-center justify-center gap-1",
            )}
          >
            <span className="text-2xl opacity-30">{dice.icon}</span>
            <span className="text-xs font-bold">{dice.name}</span>
            {rolling === dice.name && animatedNumber && (
              <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold bg-black/50 rounded-lg">
                {animatedNumber}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Last Roll Result */}
      {lastRoll && (
        <div
          className={cn(
            "text-center p-4 rounded-lg animate-in fade-in zoom-in duration-300",
            "bg-gradient-to-br border border-white/10",
            lastRoll.color,
          )}
        >
          <div className="text-xs text-white/70 mb-1">{lastRoll.dice} result</div>
          <div className="text-4xl font-bold text-white drop-shadow-lg">{lastRoll.result}</div>
          {lastRoll.dice === "d20" && lastRoll.result === 20 && (
            <div className="text-sm font-bold text-yellow-300 animate-pulse mt-1">⚔️ CRITICAL HIT! ⚔️</div>
          )}
          {lastRoll.dice === "d20" && lastRoll.result === 1 && (
            <div className="text-sm font-bold text-red-300 mt-1">💀 Critical Fail! 💀</div>
          )}
        </div>
      )}

      {/* Roll History */}
      {rollHistory.length > 0 && (
        <div className="space-y-1">
          <div className="text-xs text-stone-500">Recent Rolls</div>
          <div className="flex gap-1 flex-wrap">
            {rollHistory.map((roll, i) => (
              <span key={i} className="text-xs px-2 py-1 rounded bg-stone-800 text-stone-300">
                {roll.dice}: {roll.result}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Visual dice display component for showing rolls in chat
export function DiceDisplay({ dice, result, isRolling }: { dice: string; result?: number; isRolling?: boolean }) {
  const diceConfig = DICE_TYPES.find((d) => d.name === dice) || DICE_TYPES[5]

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center w-10 h-10 rounded text-white font-bold text-sm",
        "bg-gradient-to-br shadow-md",
        diceConfig.color,
        isRolling && "animate-spin",
      )}
    >
      {isRolling ? "?" : result || dice}
    </div>
  )
}

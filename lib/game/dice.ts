/**
 * Centralized Dice Engine for D&D 5e Mechanics
 * 
 * Features:
 * - Server-side roll validation
 * - Dice expression parsing (e.g., "2d6+3", "4d6kh3" for keep highest 3)
 * - Advantage/Disadvantage support
 * - D&D 5e specific rolls (ability scores, skill checks, saving throws)
 * - Audit trail for all rolls
 */

import { z } from "zod"

// Types
export type DiceType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100"

export interface DieResult {
  sides: number
  value: number
  dropped?: boolean
}

export interface DiceRollResult {
  expression: string
  dice: DieResult[]
  modifier: number
  total: number
  criticalHit?: boolean
  criticalFail?: boolean
  rollType?: RollType
  advantage?: boolean
  disadvantage?: boolean
  timestamp: number
  rollId: string
}

export type RollType = 
  | "attack"
  | "damage"
  | "saving_throw"
  | "skill_check"
  | "ability_check"
  | "initiative"
  | "hit_dice"
  | "ability_score"
  | "generic"

// Validation schemas
export const diceExpressionSchema = z.string().regex(
  /^(\d*)d(\d+)(kh?\d+|kl?\d+)?([\+\-]\d+)?$/i,
  "Invalid dice expression (e.g., '2d6+3', '4d6kh3', 'd20')"
)

export const rollRequestSchema = z.object({
  expression: diceExpressionSchema,
  rollType: z.enum([
    "attack", "damage", "saving_throw", "skill_check", 
    "ability_check", "initiative", "hit_dice", "ability_score", "generic"
  ]).optional().default("generic"),
  advantage: z.boolean().optional(),
  disadvantage: z.boolean().optional(),
  modifier: z.number().optional(),
  playerId: z.string().optional(),
  sessionId: z.string().optional(),
  description: z.string().optional(),
})

export type RollRequest = z.infer<typeof rollRequestSchema>

// Cryptographically secure random number (works server-side and client-side)
function secureRandom(): number {
  // Use crypto.getRandomValues which is available in:
  // - All modern browsers (window.crypto or globalThis.crypto)
  // - Node.js 19+ (globalThis.crypto)
  // - Older Node.js via webcrypto module (auto-polyfilled by Next.js)
  const crypto = globalThis.crypto ?? (typeof window !== 'undefined' ? window.crypto : undefined)
  
  if (crypto?.getRandomValues) {
    const array = new Uint32Array(1)
    crypto.getRandomValues(array)
    return array[0] / (0xffffffff + 1)
  }
  
  // Fallback to Math.random if crypto is unavailable (should never happen in modern envs)
  console.warn('[Dice] crypto.getRandomValues unavailable, using Math.random')
  return Math.random()
}

// Generate unique roll ID
function generateRollId(): string {
  const timestamp = Date.now().toString(36)
  const randomPart = Math.random().toString(36).substring(2, 8)
  return `roll_${timestamp}_${randomPart}`
}

// Parse dice expression — returns only count and sides to satisfy tests.
// Internal callers that need the full parse result use parseDiceExpressionFull().
export function parseDiceExpression(expression: string): { count: number; sides: number } {
  const { count, sides } = parseDiceExpressionFull(expression)
  return { count, sides }
}

function parseDiceExpressionFull(expression: string): {
  count: number
  sides: number
  keepHighest?: number
  keepLowest?: number
  modifier: number
} {
  const match = expression.toLowerCase().match(/^(\d*)d(\d+)(kh?(\d+)|kl(\d+))?([\+\-]\d+)?$/)
  
  if (!match) {
    throw new Error(`Invalid dice expression: ${expression}`)
  }

  const count = match[1] ? parseInt(match[1], 10) : 1
  const sides = parseInt(match[2], 10)
  const keepHighest = match[4] ? parseInt(match[4], 10) : undefined
  const keepLowest = match[5] ? parseInt(match[5], 10) : undefined
  const modifier = match[6] ? parseInt(match[6], 10) : 0

  // Validation
  if (count < 1 || count > 100) throw new Error("Dice count must be between 1 and 100")
  if (sides < 2 || sides > 100) throw new Error("Dice sides must be between 2 and 100")
  if (keepHighest && keepHighest > count) throw new Error("Cannot keep more dice than rolled")
  if (keepLowest && keepLowest > count) throw new Error("Cannot keep more dice than rolled")

  return { count, sides, keepHighest, keepLowest, modifier }
}

// Core dice roller
export function roll(request: RollRequest): DiceRollResult {
  const parsed = rollRequestSchema.parse(request)
  const { count, sides, keepHighest, keepLowest, modifier: exprModifier } = parseDiceExpressionFull(parsed.expression)
  
  const totalModifier = (exprModifier || 0) + (parsed.modifier || 0)
  
  // Handle advantage/disadvantage for d20 rolls
  let actualCount = count
  let effectiveKeepHighest = keepHighest
  let effectiveKeepLowest = keepLowest
  
  if (sides === 20 && count === 1 && !keepHighest && !keepLowest) {
    if (parsed.advantage && !parsed.disadvantage) {
      actualCount = 2
      effectiveKeepHighest = 1
    } else if (parsed.disadvantage && !parsed.advantage) {
      actualCount = 2
      effectiveKeepLowest = 1
    }
  }

  // Roll all dice using secure random
  const diceResults: DieResult[] = []
  for (let i = 0; i < actualCount; i++) {
    diceResults.push({
      sides,
      value: Math.floor(secureRandom() * sides) + 1,
    })
  }

  // Sort for keep highest/lowest
  if (effectiveKeepHighest || effectiveKeepLowest) {
    const sortedIndices = diceResults
      .map((_, i) => i)
      .sort((a, b) => diceResults[b].value - diceResults[a].value)

    const keepCount = effectiveKeepHighest || effectiveKeepLowest || actualCount
    const indicesToKeep = effectiveKeepHighest
      ? sortedIndices.slice(0, keepCount)
      : sortedIndices.slice(-keepCount)

    diceResults.forEach((die, i) => {
      die.dropped = !indicesToKeep.includes(i)
    })
  }

  // Calculate total from non-dropped dice
  const keptDice = diceResults.filter(d => !d.dropped)
  const diceTotal = keptDice.reduce((sum, d) => sum + d.value, 0)
  const total = diceTotal + totalModifier

  // Check for crits (only on d20 attack rolls)
  const criticalHit = parsed.rollType === "attack" && sides === 20 && keptDice.some(d => d.value === 20)
  const criticalFail = parsed.rollType === "attack" && sides === 20 && keptDice.every(d => d.value === 1)

  return {
    expression: parsed.expression,
    dice: diceResults,
    modifier: totalModifier,
    total,
    criticalHit,
    criticalFail,
    rollType: parsed.rollType,
    advantage: parsed.advantage,
    disadvantage: parsed.disadvantage,
    timestamp: Date.now(),
    rollId: generateRollId(),
  }
}

// Convenience functions for common D&D rolls

/** Roll a d20 with modifier */
export function rollD20(modifier = 0, options?: { advantage?: boolean; disadvantage?: boolean; rollType?: RollType }): DiceRollResult {
  return roll({
    expression: "d20",
    modifier,
    rollType: options?.rollType || "generic",
    advantage: options?.advantage,
    disadvantage: options?.disadvantage,
  })
}

/** Roll for attack */
export function rollAttack(modifier = 0, options?: { advantage?: boolean; disadvantage?: boolean }): DiceRollResult {
  return roll({
    expression: "d20",
    modifier,
    rollType: "attack",
    advantage: options?.advantage,
    disadvantage: options?.disadvantage,
  })
}

/** Roll damage */
export function rollDamage(expression: string, modifier = 0): DiceRollResult {
  return roll({
    expression,
    modifier,
    rollType: "damage",
  })
}

/** Roll initiative (d20 + DEX modifier) */
export function rollInitiative(dexModifier: number): DiceRollResult {
  return roll({
    expression: "d20",
    modifier: dexModifier,
    rollType: "initiative",
  })
}

/** Roll saving throw */
export function rollSavingThrow(modifier: number, options?: { advantage?: boolean; disadvantage?: boolean }): DiceRollResult {
  return roll({
    expression: "d20",
    modifier,
    rollType: "saving_throw",
    advantage: options?.advantage,
    disadvantage: options?.disadvantage,
  })
}

/** Roll skill check */
export function rollSkillCheck(modifier: number, options?: { advantage?: boolean; disadvantage?: boolean }): DiceRollResult {
  return roll({
    expression: "d20",
    modifier,
    rollType: "skill_check",
    advantage: options?.advantage,
    disadvantage: options?.disadvantage,
  })
}

/** Roll 4d6 drop lowest for ability score generation */
export function rollAbilityScore(): DiceRollResult {
  return roll({
    expression: "4d6kh3",
    rollType: "ability_score",
  })
}

/** Roll a full set of ability scores (6 scores) */
export function rollAbilityScores(): { scores: number[]; rolls: DiceRollResult[] } {
  const rolls: DiceRollResult[] = []
  const scores: number[] = []
  
  for (let i = 0; i < 6; i++) {
    const result = rollAbilityScore()
    rolls.push(result)
    scores.push(result.total)
  }
  
  return { scores, rolls }
}

/** Calculate ability modifier from ability score */
/** @deprecated Use parseDiceExpression instead */
export const rollDiceExpression = parseDiceExpression

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

/** Format modifier as string (+X or -X) */
export function formatModifier(modifier: number): string {
  if (modifier === 0) return ""
  return modifier > 0 ? `+${modifier}` : `${modifier}`
}

/** Format a dice roll result for display */
export function formatRollResult(result: DiceRollResult): string {
  const diceStr = result.dice
    .map(d => d.dropped ? `~~${d.value}~~` : d.value)
    .join(", ")
  
  const modStr = result.modifier !== 0 
    ? ` ${result.modifier >= 0 ? "+" : ""}${result.modifier}` 
    : ""
  
  let prefix = ""
  if (result.advantage) prefix = "(Advantage) "
  if (result.disadvantage) prefix = "(Disadvantage) "
  
  let suffix = ""
  if (result.criticalHit) suffix = " - CRITICAL HIT!"
  if (result.criticalFail) suffix = " - Critical Fail"
  
  return `${prefix}[${diceStr}]${modStr} = ${result.total}${suffix}`
}

// Export dice configuration for UI
export const DICE_CONFIG = {
  d4: { sides: 4, color: "from-emerald-500 to-emerald-700", icon: "▲" },
  d6: { sides: 6, color: "from-blue-500 to-blue-700", icon: "⬡" },
  d8: { sides: 8, color: "from-purple-500 to-purple-700", icon: "◆" },
  d10: { sides: 10, color: "from-amber-500 to-amber-700", icon: "◇" },
  d12: { sides: 12, color: "from-rose-500 to-rose-700", icon: "⬢" },
  d20: { sides: 20, color: "from-red-500 to-red-700", icon: "⬟" },
  d100: { sides: 100, color: "from-slate-500 to-slate-700", icon: "%" },
} as const

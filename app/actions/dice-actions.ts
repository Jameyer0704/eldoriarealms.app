"use server"

import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and } from "drizzle-orm"
import { roll, rollAttack, rollDamage, rollInitiative, rollSavingThrow, rollSkillCheck, rollAbilityScores, type RollRequest, type DiceRollResult, rollRequestSchema } from "@/lib/game/dice"

// Helper to get player by current auth
async function getMyPlayerInSession(sessionId: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, sessionId),
      eq(players.user_id, userId)
    ))
  if (!player) throw new Error("You are not in this game session")
  return player
}

/**
 * Server-side dice rolling
 */
export async function performRoll(
  sessionId: string,
  request: RollRequest
): Promise<DiceRollResult> {
  await getMyPlayerInSession(sessionId)
  const validatedRequest = rollRequestSchema.parse(request)
  return roll(validatedRequest)
}

/**
 * Roll attack
 */
export async function performAttackRoll(
  sessionId: string,
  modifier: number,
  options?: { advantage?: boolean; disadvantage?: boolean; description?: string }
): Promise<DiceRollResult> {
  await getMyPlayerInSession(sessionId)
  return rollAttack(modifier, options)
}

/**
 * Roll damage
 */
export async function performDamageRoll(
  sessionId: string,
  expression: string,
  modifier: number = 0
): Promise<DiceRollResult> {
  await getMyPlayerInSession(sessionId)
  return rollDamage(expression, modifier)
}

/**
 * Roll initiative
 */
export async function performInitiativeRoll(
  sessionId: string,
  dexModifier: number
): Promise<DiceRollResult> {
  await getMyPlayerInSession(sessionId)
  return rollInitiative(dexModifier)
}

/**
 * Roll saving throw
 */
export async function performSavingThrowRoll(
  sessionId: string,
  modifier: number,
  abilityType: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  await getMyPlayerInSession(sessionId)
  const result = rollSavingThrow(modifier, options)
  const success = dc !== undefined ? result.total >= dc : undefined
  return { ...result, success }
}

/**
 * Roll skill check
 */
export async function performSkillCheckRoll(
  sessionId: string,
  modifier: number,
  skillName: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  await getMyPlayerInSession(sessionId)
  const result = rollSkillCheck(modifier, options)
  const success = dc !== undefined ? result.total >= dc : undefined
  return { ...result, success }
}

/**
 * Roll ability scores
 */
export async function performAbilityScoreRolls(): Promise<{ scores: number[]; rolls: DiceRollResult[] }> {
  return rollAbilityScores()
}

/**
 * Get recent rolls
 */
export async function getRecentRolls(_sessionId: string, _limit: number = 20) {
  await getUserId()
  return []
}

"use server"

import { db } from "@/lib/db/index"
import { players, gameEvents } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { eq, and, desc, sql as sqlOp } from "drizzle-orm"
import { roll, rollAttack, rollDamage, rollInitiative, rollSavingThrow, rollSkillCheck, rollAbilityScores, type RollRequest, type DiceRollResult, rollRequestSchema } from "@/lib/game/dice"

// Helper to get player by current auth
async function getMyPlayerInSession(sessionId: string) {
  const userId = await getUserId()
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.sessionId, sessionId),
      eq(players.user_id, userId)
    ))
  if (!player) throw new Error("You are not in this game session")
  return player
}

/**
 * Server-side dice rolling with audit trail
 */
export async function performRoll(
  sessionId: string,
  request: RollRequest
): Promise<DiceRollResult> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  
  // Validate and perform the roll
  const validatedRequest = rollRequestSchema.parse(request)
  const result = roll(validatedRequest)
  
  // Store roll in game_events for audit trail
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: result.expression,
      results: result.dice.map(d => d.value),
      modifier: result.modifier,
      total: result.total,
      purpose: validatedRequest.description,
      success: result.criticalHit ? true : result.criticalFail ? false : undefined,
    },
    message: `Rolled ${result.expression}: ${result.total}`,
  })
  
  return result
}

/**
 * Roll attack with audit trail
 */
export async function performAttackRoll(
  sessionId: string,
  modifier: number,
  options?: { advantage?: boolean; disadvantage?: boolean; description?: string }
): Promise<DiceRollResult> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  const result = rollAttack(modifier, options)
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: result.expression,
      results: result.dice.map(d => d.value),
      modifier: result.modifier,
      total: result.total,
      purpose: options?.description || "Attack Roll",
    },
    message: `Attack roll: ${result.total}${options?.description ? ` (${options.description})` : ""}`,
  })
  
  return result
}

/**
 * Roll damage with audit trail
 */
export async function performDamageRoll(
  sessionId: string,
  expression: string,
  modifier: number = 0,
  description?: string
): Promise<DiceRollResult> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  const result = rollDamage(expression, modifier)
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: expression,
      results: result.dice.map(d => d.value),
      modifier: modifier,
      total: result.total,
      purpose: description || "Damage",
    },
    message: `Damage roll ${expression}: ${result.total}${description ? ` (${description})` : ""}`,
  })
  
  return result
}

/**
 * Roll initiative with audit trail
 */
export async function performInitiativeRoll(
  sessionId: string,
  dexModifier: number
): Promise<DiceRollResult> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  const result = rollInitiative(dexModifier)
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: "d20",
      results: result.dice.map(d => d.value),
      modifier: result.modifier,
      total: result.total,
      purpose: "Initiative",
    },
    message: `Initiative roll: ${result.total}`,
  })
  
  return result
}

/**
 * Roll saving throw with audit trail
 */
export async function performSavingThrowRoll(
  sessionId: string,
  modifier: number,
  abilityType: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  const result = rollSavingThrow(modifier, options)
  
  const success = dc !== undefined ? result.total >= dc : undefined
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: "d20",
      results: result.dice.map(d => d.value),
      modifier: modifier,
      total: result.total,
      purpose: `${abilityType} Saving Throw`,
      dc: dc,
      success: success,
    },
    message: `${abilityType} saving throw: ${result.total}${dc ? ` (DC ${dc}: ${success ? "SUCCESS" : "FAIL"})` : ""}`,
  })
  
  return { ...result, success }
}

/**
 * Roll skill check with audit trail
 */
export async function performSkillCheckRoll(
  sessionId: string,
  modifier: number,
  skillName: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  const userId = await getUserId()
  const player = await getMyPlayerInSession(sessionId)
  const result = rollSkillCheck(modifier, options)
  
  const success = dc !== undefined ? result.total >= dc : undefined
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    playerId: player.id,
    eventType: "dice_roll",
    diceData: {
      dice: "d20",
      results: result.dice.map(d => d.value),
      modifier: modifier,
      total: result.total,
      purpose: `${skillName} Check`,
      dc: dc,
      success: success,
    },
    message: `${skillName} check: ${result.total}${dc ? ` (DC ${dc}: ${success ? "SUCCESS" : "FAIL"})` : ""}`,
  })
  
  return { ...result, success }
}

/**
 * Roll ability scores for character creation (no session required)
 */
export async function performAbilityScoreRolls(): Promise<{ scores: number[]; rolls: DiceRollResult[] }> {
  return rollAbilityScores()
}

/**
 * Get recent dice rolls for a session
 */
export async function getRecentRolls(
  sessionId: string,
  limit: number = 20
) {
  await getUserId() // Verify auth
  
  const events = await db.select({
    playerId: gameEvents.playerId,
    playerName: players.characterName,
    diceData: gameEvents.diceData,
    createdAt: gameEvents.createdAt,
  })
  .from(gameEvents)
  .leftJoin(players, eq(gameEvents.player_id, players.id))
  .where(and(
    eq(gameEvents.session_id, sessionId),
    eq(gameEvents.event_type, "dice_roll")
  ))
  .orderBy(desc(gameEvents.createdAt))
  .limit(limit)
  
  return events.map(e => ({
    playerId: e.playerId,
    playerName: e.playerName,
    eventData: e.diceData as DiceRollResult & { description?: string },
    createdAt: e.createdAt,
  }))
}

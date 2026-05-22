"use server"

import { sql } from "@/lib/db"
import { roll, rollAttack, rollDamage, rollInitiative, rollSavingThrow, rollSkillCheck, rollAbilityScores, type RollRequest, type DiceRollResult, rollRequestSchema } from "@/lib/game/dice"
import { requireSessionPlayer } from "@/lib/player-access"

/**
 * Server-side dice rolling with audit trail
 */
export async function performRoll(
  sessionId: string,
  playerToken: string,
  request: RollRequest
): Promise<DiceRollResult> {
  // Validate player has access to this session
  const player = await requireSessionPlayer(sessionId, playerToken)
  
  // Validate and perform the roll
  const validatedRequest = rollRequestSchema.parse(request)
  const result = roll(validatedRequest)
  
  // Store roll in game_events for audit trail
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'dice_roll',
      ${JSON.stringify({
        rollId: result.rollId,
        expression: result.expression,
        dice: result.dice,
        modifier: result.modifier,
        total: result.total,
        rollType: result.rollType,
        criticalHit: result.criticalHit,
        criticalFail: result.criticalFail,
        advantage: result.advantage,
        disadvantage: result.disadvantage,
        description: validatedRequest.description,
      })}
    )
  `
  
  return result
}

/**
 * Roll attack with audit trail
 */
export async function performAttackRoll(
  sessionId: string,
  playerToken: string,
  modifier: number,
  options?: { advantage?: boolean; disadvantage?: boolean; description?: string }
): Promise<DiceRollResult> {
  const player = await requireSessionPlayer(sessionId, playerToken)
  const result = rollAttack(modifier, options)
  
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'attack_roll',
      ${JSON.stringify({
        ...result,
        description: options?.description,
      })}
    )
  `
  
  return result
}

/**
 * Roll damage with audit trail
 */
export async function performDamageRoll(
  sessionId: string,
  playerToken: string,
  expression: string,
  modifier: number = 0,
  description?: string
): Promise<DiceRollResult> {
  const player = await requireSessionPlayer(sessionId, playerToken)
  const result = rollDamage(expression, modifier)
  
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'damage_roll',
      ${JSON.stringify({
        ...result,
        description,
      })}
    )
  `
  
  return result
}

/**
 * Roll initiative with audit trail
 */
export async function performInitiativeRoll(
  sessionId: string,
  playerToken: string,
  dexModifier: number
): Promise<DiceRollResult> {
  const player = await requireSessionPlayer(sessionId, playerToken)
  const result = rollInitiative(dexModifier)
  
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'initiative_roll',
      ${JSON.stringify(result)}
    )
  `
  
  // Update player's current initiative
  await sql`
    UPDATE players 
    SET initiative = ${result.total}
    WHERE id = ${player.id}
  `
  
  return result
}

/**
 * Roll saving throw with audit trail
 */
export async function performSavingThrowRoll(
  sessionId: string,
  playerToken: string,
  modifier: number,
  abilityType: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  const player = await requireSessionPlayer(sessionId, playerToken)
  const result = rollSavingThrow(modifier, options)
  
  const success = dc !== undefined ? result.total >= dc : undefined
  
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'saving_throw',
      ${JSON.stringify({
        ...result,
        abilityType,
        dc,
        success,
      })}
    )
  `
  
  return { ...result, success }
}

/**
 * Roll skill check with audit trail
 */
export async function performSkillCheckRoll(
  sessionId: string,
  playerToken: string,
  modifier: number,
  skillName: string,
  dc?: number,
  options?: { advantage?: boolean; disadvantage?: boolean }
): Promise<DiceRollResult & { success?: boolean }> {
  const player = await requireSessionPlayer(sessionId, playerToken)
  const result = rollSkillCheck(modifier, options)
  
  const success = dc !== undefined ? result.total >= dc : undefined
  
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, event_data)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'skill_check',
      ${JSON.stringify({
        ...result,
        skillName,
        dc,
        success,
      })}
    )
  `
  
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
): Promise<Array<{ 
  playerId: string
  playerName: string
  eventData: DiceRollResult & { description?: string }
  createdAt: Date
}>> {
  const events = await sql`
    SELECT 
      ge.player_id,
      p.player_name,
      ge.event_data,
      ge.created_at
    FROM game_events ge
    JOIN players p ON ge.player_id = p.id
    WHERE ge.session_id = ${sessionId}
      AND ge.event_type IN ('dice_roll', 'attack_roll', 'damage_roll', 'initiative_roll', 'saving_throw', 'skill_check')
    ORDER BY ge.created_at DESC
    LIMIT ${limit}
  `
  
  return events.map(e => ({
    playerId: e.player_id,
    playerName: e.player_name,
    eventData: typeof e.event_data === 'string' ? JSON.parse(e.event_data) : e.event_data,
    createdAt: e.created_at,
  }))
}

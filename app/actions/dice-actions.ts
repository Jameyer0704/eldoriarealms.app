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
  // Format data to match the DiceRoll type expected by the UI
  await sql`
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'dice_roll',
      ${JSON.stringify({
        dice: result.expression, // e.g., "d20", "2d6" 
        results: result.dice.map(d => d.value), // Array of numbers
        modifier: result.modifier,
        total: result.total,
        purpose: validatedRequest.description,
        success: result.criticalHit ? true : result.criticalFail ? false : undefined,
      })},
      ${`Rolled ${result.expression}: ${result.total}`}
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
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'attack_roll',
      ${JSON.stringify({
        dice: result.expression,
        results: result.dice.map(d => d.value),
        modifier: result.modifier,
        total: result.total,
        purpose: options?.description || 'Attack Roll',
      })},
      ${`Attack roll: ${result.total}${options?.description ? ` (${options.description})` : ''}`}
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
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'damage_roll',
      ${JSON.stringify({
        dice: expression,
        results: result.dice.map(d => d.value),
        modifier: modifier,
        total: result.total,
        purpose: description || 'Damage',
      })},
      ${`Damage roll ${expression}: ${result.total}${description ? ` (${description})` : ''}`}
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
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'initiative_roll',
      ${JSON.stringify({
        dice: 'd20',
        results: result.dice.map(d => d.value),
        modifier: result.modifier,
        total: result.total,
        purpose: 'Initiative',
      })},
      ${`Initiative roll: ${result.total}`}
    )
  `
  
  // Update player's current initiative - but the column might not exist
  // await sql`
  //   UPDATE players 
  //   SET initiative = ${result.total}
  //   WHERE id = ${player.id}
  // `
  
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
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'saving_throw',
      ${JSON.stringify({
        dice: 'd20',
        results: result.dice.map(d => d.value),
        modifier: modifier,
        total: result.total,
        purpose: `${abilityType} Saving Throw`,
        dc: dc,
        success: success,
      })},
      ${`${abilityType} saving throw: ${result.total}${dc ? ` (DC ${dc}: ${success ? 'SUCCESS' : 'FAIL'})` : ''}`}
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
    INSERT INTO game_events (session_id, player_id, event_type, dice_data, message)
    VALUES (
      ${sessionId}, 
      ${player.id}, 
      'skill_check',
      ${JSON.stringify({
        dice: 'd20',
        results: result.dice.map(d => d.value),
        modifier: modifier,
        total: result.total,
        purpose: `${skillName} Check`,
        dc: dc,
        success: success,
      })},
      ${`${skillName} check: ${result.total}${dc ? ` (DC ${dc}: ${success ? 'SUCCESS' : 'FAIL'})` : ''}`}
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
      ge.dice_data,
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
    eventData: typeof e.dice_data === 'string' ? JSON.parse(e.dice_data) : e.dice_data,
    createdAt: e.created_at,
  }))
}

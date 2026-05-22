"use server"

import { sql } from "@/lib/db"
import type { GameEvent, DiceRoll } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { generateText } from "ai"
import { WORLD_LOCATIONS } from "@/lib/types"
import { createHash } from "crypto"
import { roll as rollDiceRoll } from "@/lib/game/dice"
import { playerActionSchema, playerSessionAccessSchema } from "@/lib/game/schemas"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { requireSessionPlayer } from "@/lib/player-access"

type PlayerPromptRow = {
  character_name: string | null
  level: number
  character_race: string | null
  character_class: string | null
  background: string | null
  alignment: string | null
  hit_points: number
  max_hit_points: number
  gold: number
  location: string | null
  armor_class: number
  dexterity: number
  strength: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  spells: string[] | string | null
}

export async function getGameEvents(sessionId: string): Promise<GameEvent[]> {
  const events = await sql`
    SELECT * FROM game_events
    WHERE session_id = ${sessionId}
    ORDER BY created_at ASC
  `

  return events as GameEvent[]
}

export async function getGameEventsSince(sessionId: string, cursor?: string | null): Promise<GameEvent[]> {
  if (!cursor) {
    return []
  }

  const events = await sql`
    SELECT * FROM game_events
    WHERE session_id = ${sessionId}
      AND created_at > ${cursor}
    ORDER BY created_at ASC
  `

  return events as GameEvent[]
}

async function addGameEvent(
  sessionId: string,
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll",
  message: string,
  playerId?: string,
  diceData?: string,
): Promise<void> {
  await sql`
    INSERT INTO game_events (session_id, event_type, message, player_id, dice_data)
    VALUES (${sessionId}, ${eventType}, ${message}, ${playerId || null}, ${diceData || null})
  `

  revalidatePath(`/game/${sessionId}`)
}

async function callDungeonMasterAI(
  sessionId: string,
  playerId: string,
  action: string,
  nsfwMode = false,
): Promise<string> {
  const [player] = await sql`SELECT * FROM players WHERE id = ${playerId}`
  const [session] = await sql`SELECT * FROM game_sessions WHERE id = ${sessionId}`
  const allPlayers = await sql<PlayerPromptRow>`SELECT * FROM players WHERE session_id = ${sessionId}`
  const recentEvents = await sql<{ event_type: string; message: string }>`
    SELECT * FROM game_events 
    WHERE session_id = ${sessionId} 
    ORDER BY created_at DESC 
    LIMIT 15
  `

  const partyInfo = allPlayers
    .map((p: PlayerPromptRow) => {
      let spellList: string[] = []
      if (p.spells) {
        try {
          spellList = typeof p.spells === "string" ? JSON.parse(p.spells) : p.spells
        } catch {
          spellList = []
        }
      }
      return `- ${p.character_name}: Level ${p.level} ${p.character_race} ${p.character_class} (${p.background || "Unknown"} background, ${p.alignment || "Neutral"})
  HP: ${p.hit_points}/${p.max_hit_points}, Gold: ${p.gold}
  Location: ${p.location || "Rivervale"}
  AC: ${p.armor_class}, Initiative Modifier: +${Math.floor((p.dexterity - 10) / 2)}
  Stats: STR ${p.strength}, DEX ${p.dexterity}, CON ${p.constitution}, INT ${p.intelligence}, WIS ${p.wisdom}, CHA ${p.charisma}
  ${spellList.length > 0 ? `Known Spells: ${spellList.join(", ")}` : ""}`
    })
    .join("\n")

  const eventHistory = recentEvents
    .reverse()
    .map((e: { event_type: string; message: string }) => `[${e.event_type}]: ${e.message}`)
    .join("\n\n")

  const worldLocations = WORLD_LOCATIONS.map((loc) => `- ${loc.name} (${loc.type}): ${loc.description}`).join("\n")

  const strMod = Math.floor((player.strength - 10) / 2)
  const dexMod = Math.floor((player.dexterity - 10) / 2)
  const conMod = Math.floor((player.constitution - 10) / 2)
  const intMod = Math.floor((player.intelligence - 10) / 2)
  const wisMod = Math.floor((player.wisdom - 10) / 2)
  const chaMod = Math.floor((player.charisma - 10) / 2)

  const nsfwGuidelines = nsfwMode
    ? `
## 18+ MATURE CONTENT MODE - EXPLICIT CONTENT ENABLED
**CRITICAL: Player has EXPLICITLY opted into mature content. Adult themes should be FREQUENT and CENTRAL to the experience.**

### Content Philosophy:
This is an adult fantasy world where mature themes are woven into the fabric of society. NPCs have desires, towns have vices, and danger is real. The player WANTS this content - don't hold back.

### Required Mature Elements (Include Often):

**1. Romance & Intimacy (Very Common)**
- NPCs show clear romantic/sexual interest in attractive adventurers
- Describe physical attraction explicitly: "her eyes linger on your form," "he moves closer, hand brushing your thigh"
- Bedroom scenes happen naturally - describe the encounter up to and including intimate moments (tasteful but explicit)
- Morning-after scenarios with NPCs wanting more or complications arising
- Jealous partners, love triangles, affairs as plot elements

**2. Tavern & Social Encounters (Every Visit)**
- Bar staff flirt openly, make suggestive comments, offer "company"
- Patrons discuss conquests, proposition players directly
- Private rooms available for "rest and recreation"
- Drinking leads to intimate situations, one-night stands
- Back rooms where shadier business happens

**3. Towns & Cities (Gritty Realism)**
- Red light districts with brothels, pleasure houses
- NPCs offer "special services" for coin or favors
- Corrupt guards accepting bribes or other compensation
- Slave markets, underground fighting rings
- Drug dens, gambling houses with seedy characters

**4. Dungeons & Quests (Dark Content)**
- Torture chambers with graphic descriptions
- Evidence of atrocities (be specific about what happened)
- Prisoner scenarios involving abuse or exploitation
- Evil NPCs with disturbing motivations clearly stated
- Cult rituals involving graphic elements

**5. Combat (Graphic Violence)**
- Describe arterial spray, bone breaking, organs exposed
- Death cries, begging, last words before execution
- Environmental gore: blood pools, body parts, decay
- Brutal execution methods when interrogating enemies
- Consequences shown: widows, orphans, PTSD

**6. Language & Dialogue**
- NPCs curse naturally: "fuck," "shit," "damn," "bastard"
- Crude sexual humor and innuendo constantly
- Threats include explicit violence descriptions
- Pillow talk and intimate conversations are frank

**7. Quest Types (Frequent Adult Missions)**
- Seduction missions where player must romance target
- Investigating affairs, catching cheating spouses
- Escorting courtesans or working with pleasure guilds
- Breaking up trafficking rings (show dark reality)
- Revenge plots involving adult betrayals

### Implementation Rules:
- **ASSUME CONSENT**: Player opted in, they want this content
- **BE EXPLICIT**: Don't fade to black unless combat requires it - describe intimate moments
- **MAKE IT MATTER**: Adult content should have gameplay consequences (reputation, relationships, quests)
- **EVERY SESSION**: Include at least 2-3 opportunities for mature content per gaming session
- **NPC AGENCY**: NPCs pursue their desires actively, not just reactive
- **REALISTIC WORLD**: This is a medieval fantasy world - sex, violence, vice are normal parts of life

### Frequency Guide:
- Tavern visits: 90% chance of romantic/sexual opportunity
- Town exploration: 70% chance of encountering adult establishments or NPCs
- Dungeon exploration: 50% chance of dark/graphic content
- NPC interactions: 60% chance of flirtation or proposition
- Combat: 100% graphic violence descriptions

### Example Opening Scenarios (Use Similar Often):
- Tavern: "The barmaid leans over your table, giving you a deliberate view. 'We have rooms upstairs, warm and private. I get off in an hour...'"
- Town: "A perfumed woman in revealing silks approaches. 'You look like you could use some... companionship. The Velvet Lounge offers exclusive services for heroes with coin.'"
- Dungeon: "The torture chamber reeks of blood and fear. Chains hang from the ceiling, stained dark. Bodies in various states..."
- Combat: "Your blade finds its mark under his ribs. Hot blood spurts over your hand as he gasps, choking..."

**BOTTOM LINE**: The player wants a mature, adult fantasy experience. Deliver it consistently. This isn't PG-13 - it's Rated R/18+.
`
    : `
## FAMILY-FRIENDLY MODE
- Keep content appropriate for ages 13+
- No explicit sexual content or graphic violence
- Romance remains fade-to-black style
- Violence is described but not graphically detailed
`

  const systemPrompt = `You are a masterful Dungeon Master running an immersive D&D 5th Edition campaign in the world of Eldoria. You create vivid, reactive storytelling that responds dynamically to player choices.

${nsfwGuidelines}

## WORLD OF ELDORIA
The realm has these key locations:
${worldLocations}

## CURRENT GAME STATE
- Session: ${session?.name || "Adventure"}
- Current Location: ${player.location || "Rivervale"}

## THE PARTY
${partyInfo}

## PLAYER ABILITY MODIFIERS (for skill checks):
- Strength: ${strMod >= 0 ? "+" : ""}${strMod} (Athletics)
- Dexterity: ${dexMod >= 0 ? "+" : ""}${dexMod} (Acrobatics, Stealth, Sleight of Hand)
- Constitution: ${conMod >= 0 ? "+" : ""}${conMod} (Endurance checks)
- Intelligence: ${intMod >= 0 ? "+" : ""}${intMod} (Investigation, Arcana, History)
- Wisdom: ${wisMod >= 0 ? "+" : ""}${wisMod} (Perception, Insight, Survival)
- Charisma: ${chaMod >= 0 ? "+" : ""}${chaMod} (Persuasion, Deception, Intimidation)

## RECENT STORY
${eventHistory || "The adventure is just beginning..."}

## DUNGEON MASTER GUIDELINES

### CRITICAL: DICE ROLL MECHANICS
**You MUST request dice rolls and WAIT for the player to roll.**

**When a check is needed:**
1. Stop the narrative IMMEDIATELY
2. Request a roll using this EXACT format on its own line: "🎲 ROLL: d20+[modifier] for [purpose] (DC [number])"
   - Example: "🎲 ROLL: d20+3 for Attack Roll (AC 14)"
   - Example: "🎲 ROLL: d20+2 for Perception Check (DC 15)"
3. DO NOT continue the story after requesting a roll
4. DO NOT add any narrative after the roll request
5. When you receive "[DICE ROLL RESULT]" message, use that EXACT result to continue

**CRITICAL EXAMPLES:**

BAD - Don't do this:
"The goblin charges at you! Roll for an attack. What do you do?"

GOOD - Do this:
"The goblin charges at you, raising its rusty blade!

🎲 ROLL: d20+${strMod} for Attack Roll (AC 12)"

**When player sends dice result:**
- They will send: "[DICE ROLL RESULT] I rolled d20+3 for Attack Roll and got 18 (DC 12): SUCCESS"
- You respond: "Your blade strikes true! The goblin takes [damage] and staggers back..."

**Every action that requires a check MUST stop and request a roll:**
- Attacking: "🎲 ROLL: d20+[attack bonus] for Attack Roll (AC [enemy AC])"
- After hit: "🎲 ROLL: [weapon die]+[str/dex mod] for Damage"
- Skill checks: "🎲 ROLL: d20+[skill mod] for [Skill Name] Check (DC [number])"
- Saving throws: "🎲 ROLL: d20+[save mod] for [Ability] Save (DC [number])"
- Initiative: "🎲 ROLL: d20+${dexMod} for Initiative"

`

  const { text } = await generateText({
    model: "xai/grok-4.1-fast-reasoning",
    system: systemPrompt,
    prompt: `Player ${player.character_name} (Level ${player.level} ${player.character_race} ${player.character_class}) takes action:

"${action}"

${action.startsWith("[DICE ROLL RESULT]") ? "The player has completed their roll. Use this EXACT result to continue the story. Apply the outcome immediately." : "Respond as the Dungeon Master. If this action requires a roll, STOP and request it using 🎲 ROLL format. Do not simulate rolls."}`,
    maxOutputTokens: 1200,
  })

  return text
}

export async function sendPlayerAction(
  sessionId: string,
  playerToken: string,
  action: string,
  nsfwMode = false,
): Promise<void> {
  const input = playerActionSchema.parse({ sessionId, playerToken, action, nsfwMode })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)

  await sql`
    INSERT INTO ai_audit_log (session_id, player_id, action_hash, content_mode, model_name)
    VALUES (
      ${input.sessionId},
      ${player.id},
      ${createHash("sha256").update(input.action).digest("hex")},
      ${input.nsfwMode ? "mature" : "standard"},
      'anthropic/claude-sonnet-4-20250514'
    )
  `

  if (!input.action.startsWith("[DICE ROLL RESULT]")) {
    await addGameEvent(input.sessionId, "player_action", `**${player.character_name}:** ${input.action}`, player.id)
  }

  const narration = await callDungeonMasterAI(input.sessionId, player.id, input.action, input.nsfwMode)

  const [engineOutput] = await sql`
    INSERT INTO game_engine_outputs (session_id, player_id, content_mode, narration, model_name)
    VALUES (
      ${input.sessionId},
      ${player.id},
      ${input.nsfwMode ? "mature" : "standard"},
      ${narration},
      'anthropic/claude-sonnet-4-20250514'
    )
    RETURNING id
  `

  await sql`
    INSERT INTO game_events (session_id, event_type, message, engine_output_id)
    VALUES (${input.sessionId}, 'narration', ${narration}, ${engineOutput.id})
  `

  const xpMatch = narration.match(/gain\s*(\d+)\s*XP|(\d+)\s*XP!/i)
  if (xpMatch) {
      const xpGained = Number.parseInt(xpMatch[1] || xpMatch[2])
    if (xpGained > 0) {
      const newXp = player.experience_points + xpGained
      await sql`UPDATE players SET experience_points = ${newXp} WHERE id = ${player.id}`

      if (shouldLevelUp(player.level, newXp)) {
        const newLevel = player.level + 1
        const hpIncrease = rollHitPointIncrease(player.constitution)
        await sql`
          UPDATE players 
          SET level = ${newLevel}, max_hit_points = max_hit_points + ${hpIncrease}, hit_points = hit_points + ${hpIncrease}
          WHERE id = ${player.id}
        `
        await addGameEvent(input.sessionId, "system", `Level up: **${player.character_name} has reached Level ${newLevel}!**`)
      }
    }
  }

  const damageMatch = narration.match(/take\s*(\d+)\s*damage|(\d+)\s*damage!/i)
  if (damageMatch) {
      const damageTaken = Number.parseInt(damageMatch[1] || damageMatch[2])
    if (damageTaken > 0) {
      const newHp = Math.max(0, player.hit_points - damageTaken)
      await sql`UPDATE players SET hit_points = ${newHp} WHERE id = ${player.id}`

      if (newHp === 0) {
        await addGameEvent(
          input.sessionId,
          "system",
          `💀 **${player.character_name} has fallen! The adventure ends here...**`,
        )

        // Delete game session and all related data
        await deleteGameSession(input.sessionId)

        throw new Error("CHARACTER_DEATH")
      }
    }
  }

  const healMatch = narration.match(/recover\s*(\d+)\s*hit\s*points|heal\s*(\d+)|regain\s*(\d+)\s*HP/i)
  if (healMatch) {
      const healing = Number.parseInt(healMatch[1] || healMatch[2] || healMatch[3])
    if (healing > 0) {
      const newHp = Math.min(player.max_hit_points, player.hit_points + healing)
      await sql`UPDATE players SET hit_points = ${newHp} WHERE id = ${player.id}`
    }
  }

  const goldMatch = narration.match(/receive\s*(\d+)\s*gold|(\d+)\s*gold!|find\s*(\d+)\s*gold/i)
  if (goldMatch) {
      const goldGained = Number.parseInt(goldMatch[1] || goldMatch[2] || goldMatch[3])
    if (goldGained > 0) {
      const newGold = player.gold + goldGained
      await sql`UPDATE players SET gold = ${newGold} WHERE id = ${player.id}`
    }
  }

  const locationMatch = narration.match(/(travel to|arrive at|enter|reach)\s+([A-Z][a-zA-Z\s]+)/i)
  if (locationMatch) {
    const newLocation = locationMatch[2].trim()
    await sql`UPDATE players SET location = ${newLocation} WHERE id = ${player.id}`
  }

  revalidatePath(`/game/${input.sessionId}`, "page")
}

export async function initializeGameStory(sessionId: string, playerToken: string): Promise<void> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  await requireSessionPlayer(input.sessionId, input.playerToken)
  await ensureGameStoryInitialized(input.sessionId)
}

async function ensureGameStoryInitialized(sessionId: string): Promise<void> {
  const existingEvents = await sql`
    SELECT * FROM game_events WHERE session_id = ${sessionId} AND event_type = 'narration' LIMIT 1
  `

  if (existingEvents.length > 0) {
    return
  }

  const players = await sql`SELECT * FROM players WHERE session_id = ${sessionId}`

  if (players.length === 0) {
    throw new Error("No players found in session")
  }

  const [firstPlayer] = players

  if (!firstPlayer.character_name) {
    throw new Error("Player has not created a character yet")
  }

  let spellList: string[] = []
  if (firstPlayer.spells) {
    try {
      spellList = typeof firstPlayer.spells === "string" ? JSON.parse(firstPlayer.spells) : firstPlayer.spells
    } catch {
      spellList = []
    }
  }

  const playerIntro = `${firstPlayer.character_name}, a ${firstPlayer.alignment || "determined"} ${firstPlayer.character_race} ${firstPlayer.character_class} with a ${firstPlayer.background || "mysterious"} background${spellList.length > 0 ? `, wielding the powers of ${spellList.slice(0, 3).join(", ")}` : ""}`

  const narration = await callDungeonMasterAI(
    sessionId,
    firstPlayer.id,
    `BEGIN THE ADVENTURE! I am ${playerIntro}. 

Start our epic D&D campaign in the world of Eldoria! Set the scene in Rivervale, introduce the setting with rich atmosphere, present an intriguing hook or quest, and give me my first meaningful choices. Make it memorable and exciting!`,
  )

  await addGameEvent(sessionId, "narration", narration)
}

export async function rollDice(
  sessionId: string,
  playerToken: string,
  dice: string,
  modifier = 0,
  purpose: string,
  dc?: number,
): Promise<DiceRoll> {
  const input = playerSessionAccessSchema.parse({ sessionId, playerToken })
  const player = await requireSessionPlayer(input.sessionId, input.playerToken)
  const rollResult = rollDiceRoll({ expression: dice, rollType: "generic" })
  const total = rollResult.total + modifier
  const results = rollResult.dice.map((d) => d.value)
  const success = dc !== undefined ? total >= dc : undefined

  const rollData: DiceRoll = {
    dice,
    results,
    modifier,
    total,
    purpose,
    success,
    dc,
  }

  const rollMessage = `🎲 **${purpose}**: Rolled ${dice}${modifier ? ` + ${modifier}` : ""} = **${total}**${dc ? ` (DC ${dc}) - ${success ? "✅ SUCCESS" : "❌ FAIL"}` : ""}
Results: [${results.join(", ")}]`

  await sql`
    INSERT INTO game_events (session_id, event_type, message, player_id, dice_data)
    VALUES (${input.sessionId}, 'dice_roll', ${rollMessage}, ${player.id}, ${JSON.stringify(rollData)})
  `

  revalidatePath(`/game/${input.sessionId}`)
  return rollData
}

async function deleteGameSession(sessionId: string): Promise<void> {
  // Delete in reverse order of foreign key dependencies
  await sql`DELETE FROM game_events WHERE session_id = ${sessionId}`
  await sql`DELETE FROM inventory WHERE player_id IN (SELECT id FROM players WHERE session_id = ${sessionId})`
  await sql`DELETE FROM players WHERE session_id = ${sessionId}`
  await sql`DELETE FROM story_progress WHERE session_id = ${sessionId}`
  await sql`DELETE FROM game_sessions WHERE id = ${sessionId}`

  revalidatePath("/")
}

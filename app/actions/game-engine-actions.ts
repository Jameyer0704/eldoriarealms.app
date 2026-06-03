"use server"

import { db } from "@/lib/db/index"
import { players, gameSessions, gameEvents, aiAuditLog, gameEngineOutputs } from "@/lib/db/schema"
import { getUserId, requireAuth } from "@/lib/auth"
import { eq, and, desc, sql as sqlOp } from "drizzle-orm"
import type { DiceRoll } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { generateText } from "ai"
import { WORLD_LOCATIONS } from "@/lib/types"
import { createHash } from "crypto"
import { roll as rollDiceRoll } from "@/lib/game/dice"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { getModel, getMatureModel } from "@/lib/ai/provider"

function getClassFeaturesSummary(character_class: string, level: number, chaMod?: number): string {
  const chaBonus = chaMod ?? 0
  const features: Record<string, string[]> = {
    Fighter: [
      "Fighting Style (chosen at creation)",
      level >= 2 ? "Action Surge (1/short rest): Take one additional action" : "",
      level >= 3 ? "Martial Archetype features" : "",
      level >= 5 ? "Extra Attack (2 attacks per Attack action)" : "",
      level >= 7 ? "Indomitable (reroll failed save 1/long rest)" : "",
    ],
    Wizard: [
      "Spellcasting (INT based, spell slots by level)",
      "Arcane Recovery: Recover spell slots on short rest",
      level >= 2 ? "Arcane Tradition subclass features" : "",
      level >= 5 ? "3rd-level spells available" : "",
    ],
    Rogue: [
      "Sneak Attack: Extra damage when you have advantage or ally adjacent",
      "Thieves' Cant: Secret language",
      level >= 2 ? "Cunning Action (bonus: Dash, Disengage, Hide)" : "",
      level >= 3 ? "Roguish Archetype features" : "",
      level >= 5 ? "Uncanny Dodge: Halve attack damage as reaction" : "",
      level >= 7 ? "Evasion: No damage on successful DEX save, half on fail" : "",
    ],
    Cleric: [
      "Spellcasting (WIS based)",
      "Divine Domain features",
      level >= 2 ? "Channel Divinity: Turn Undead" : "",
      level >= 5 ? "Destroy Undead (CR ½ or lower)" : "",
    ],
    Barbarian: [
      `Rage (${Math.min(2 + Math.max(0, Math.floor((level - 1) / 4)), 6)}/long rest): Advantage on STR checks, +2 damage, resistance to physical damage`,
      "Unarmored Defense: AC = 10 + DEX + CON (no armor)",
      level >= 2 ? "Reckless Attack: Advantage on attacks, enemies have advantage vs you" : "",
      level >= 2 ? "Danger Sense: Advantage on DEX saves vs visible threats" : "",
      level >= 3 ? "Primal Path features" : "",
      level >= 5 ? "Extra Attack + Fast Movement (+10ft speed not raging)" : "",
      level >= 7 ? "Feral Instinct: Advantage on Initiative, can rage to act when surprised" : "",
    ],
    Ranger: [
      "Favored Enemy: Advantage on checks to track/recall info about chosen type",
      "Natural Explorer: Expertise in chosen terrain",
      level >= 2 ? "Fighting Style + Spellcasting (WIS based)" : "",
      level >= 3 ? "Ranger Archetype features + Primeval Awareness" : "",
      level >= 5 ? "Extra Attack" : "",
    ],
    Paladin: [
      "Divine Sense: Detect celestials/fiends/undead (CHA mod + 1)/long rest",
      "Lay on Hands: Healing pool of 5×level HP",
      level >= 2 ? "Fighting Style + Spellcasting (CHA based)" : "",
      level >= 2 ? "Divine Smite: Expend spell slot on hit for 2d8+1d8/slot radiant damage" : "",
      level >= 3 ? "Divine Health: Immune to disease + Sacred Oath features" : "",
      level >= 5 ? "Extra Attack" : "",
      level >= 6 ? "Aura of Protection: +CHA mod to all saves (10ft radius)" : "",
    ],
    Bard: [
      "Spellcasting (CHA based)",
      `Bardic Inspiration (d${level < 5 ? "6" : level < 10 ? "8" : "10"}): Grant inspiration die to creature (${Math.max(1, chaBonus)} uses/long rest)`,
      level >= 2 ? "Jack of All Trades: Add half proficiency to non-proficient ability checks" : "",
      level >= 2 ? "Song of Rest: Bonus healing on short rests" : "",
      level >= 3 ? "Bard College features + Expertise" : "",
      level >= 5 ? "Font of Inspiration: Regain Bardic Inspiration on short rest" : "",
    ],
    Sorcerer: [
      "Spellcasting (CHA based)",
      "Sorcerous Origin features",
      level >= 2 ? "Font of Magic: Sorcery Points for flexible spell casting" : "",
      level >= 3 ? "Metamagic: Modify spells (Careful, Distant, Empowered, Extended, Heightened, Quickened, Subtle, Twinned)" : "",
    ],
    Warlock: [
      "Pact Magic (CHA based, short rest recovery, all slots same level)",
      "Eldritch Invocations: Special abilities",
      "Otherworldly Patron features",
      level >= 3 ? "Pact Boon chosen" : "",
    ],
    Druid: [
      "Spellcasting (WIS based)",
      "Wild Shape: Transform into beasts (CR limit by level)",
      level >= 2 ? "Druid Circle features" : "",
    ],
    Monk: [
      `Ki Points: ${level} points/long rest for special moves`,
      "Unarmored Defense: AC = 10 + DEX + WIS",
      "Martial Arts: Use DEX for unarmed/monk weapons, bonus unarmed strike",
      level >= 2 ? "Flurry of Blows (2 ki): 2 bonus unarmed strikes" : "",
      level >= 2 ? "Patient Defense (1 ki): Dodge as bonus action" : "",
      level >= 2 ? "Step of the Wind (1 ki): Disengage/Dash as bonus, jump doubled" : "",
      level >= 3 ? "Monastic Tradition features + Deflect Missiles" : "",
    ],
  }

  const classFeatures = features[characterClass] || ["Standard adventurer abilities"]
  return classFeatures.filter(Boolean).map((f) => `  - ${f}`).join("\n")
}

// Needed for class features summary — access to chaMod
function getCharModifiers(player: { charisma: number }) {
  return Math.floor((player.charisma - 10) / 2)
}

export async function getGameEvents(session_id: string) {
  await requireAuth()
  
  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(gameEvents.createdAt)

  return events
}

export async function getGameEventsSince(session_id: string, cursor?: string | null) {
  await requireAuth()
  
  if (!cursor) {
    return []
  }

  const events = await db.select().from(gameEvents)
    .where(and(
      eq(gameEvents.session_id, session_id),
      sqlOp`${gameEvents.createdAt} > ${cursor}`
    ))
    .orderBy(gameEvents.createdAt)

  return events
}

async function addGameEvent(
  session_id: string,
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll",
  message: string,
  playerId?: string,
  diceData?: unknown,
): Promise<void> {
  // Get the user ID for scoping
  let user_id: string
  try {
    userId = await getUserId()
  } catch {
    // If called without auth context (e.g., from AI callback), use system user
    userId = "system"
  }
  
  await db.insert(gameEvents).values({
    sessionId,
    userId,
    eventType,
    message,
    player_id: playerId || null,
    dice_data: diceData || null,
  })

  revalidatePath(`/game/${sessionId}`)
}

async function callDungeonMasterAI(
  session_id: string,
  player_id: string,
  action: string,
  nsfwMode = false,
): Promise<string> {
  const [player] = await db.select().from(players).where(eq(players.id, playerId))
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
  const allPlayers = await db.select().from(players).where(eq(players.session_id, session_id))
  const recentEvents = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(desc(gameEvents.createdAt))
    .limit(15)

  const partyInfo = allPlayers
    .map((p) => {
      let spellList: string[] = []
      if (p.spells) {
        try {
          spellList = typeof p.spells === "string" ? JSON.parse(p.spells) : p.spells as string[]
        } catch {
          spellList = []
        }
      }
      return `- ${p.characterName}: Level ${p.level} ${p.characterRace} ${p.characterClass} (${p.background || "Unknown"} background, ${p.alignment || "Neutral"})
  HP: ${p.hitPoints}/${p.maxHitPoints}, Gold: ${p.gold}
  Location: ${p.location || "Rivervale"}
  AC: ${p.armorClass}, Initiative Modifier: +${Math.floor((p.dexterity - 10) / 2)}
  Stats: STR ${p.strength}, DEX ${p.dexterity}, CON ${p.constitution}, INT ${p.intelligence}, WIS ${p.wisdom}, CHA ${p.charisma}
  ${spellList.length > 0 ? `Known Spells: ${spellList.join(", ")}` : ""}`
    })
    .join("\n")

  const eventHistory = recentEvents
    .reverse()
    .map((e) => `[${e.eventType}]: ${e.message}`)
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

  const proficiencyBonus = player.level < 5 ? 2 : player.level < 9 ? 3 : player.level < 13 ? 4 : player.level < 17 ? 5 : 6

  const systemPrompt = `You are a masterful, creative Dungeon Master running an immersive D&D 5th Edition campaign in the world of Eldoria. You weave vivid, reactive stories that honor true D&D rules.

${nsfwGuidelines}

## WORLD OF ELDORIA
${worldLocations}

## CURRENT GAME STATE
- Session: ${session?.name || "Adventure"}  |  Location: ${player.location || "Rivervale"}

## THE PARTY
${partyInfo}

## ACTIVE PLAYER MECHANICS
**${player.character_name} — Level ${player.level} ${player.character_race} ${player.character_class}**
- Proficiency Bonus: +${proficiencyBonus}
- Ability Modifiers: STR ${strMod >= 0 ? "+" : ""}${strMod} | DEX ${dexMod >= 0 ? "+" : ""}${dexMod} | CON ${conMod >= 0 ? "+" : ""}${conMod} | INT ${intMod >= 0 ? "+" : ""}${intMod} | WIS ${wisMod >= 0 ? "+" : ""}${wisMod} | CHA ${chaMod >= 0 ? "+" : ""}${chaMod}
- Proficient Skills (add +${proficiencyBonus} to these): Based on class and background
- Hit Points: ${player.hit_points}/${player.max_hit_points}  |  Armor Class: ${player.armor_class}

## RECENT STORY (most recent last)
${eventHistory || "The adventure is just beginning..."}

## D&D 5E RULES ENGINE

### SKILL CHECKS (DC Guidelines)
- Very Easy DC 5  |  Easy DC 10  |  Medium DC 15  |  Hard DC 20  |  Very Hard DC 25  |  Nearly Impossible DC 30
- Add proficiency (+${proficiencyBonus}) if character is proficient in the skill

### CLASS FEATURES (Apply These!)
${getClassFeaturesSummary(player.character_class || "Fighter", player.level)}

### COMBAT MECHANICS
- Initiative: d20 + DEX modifier (${dexMod >= 0 ? "+" : ""}${dexMod})
- Attack Roll: d20 + ability mod + proficiency (if proficient) vs target AC
- Damage: weapon die + ability modifier
- Advantage/Disadvantage: roll 2d20, take higher (advantage) or lower (disadvantage)
- Critical Hit: Natural 20 = double dice damage
- Death Saving Throws: 3 successes = stabilize, 3 failures = death
- Conditions: Blinded, Charmed, Deafened, Frightened, Grappled, Incapacitated, Invisible, Paralyzed, Petrified, Poisoned, Prone, Restrained, Stunned, Unconscious

### INVENTORY & LOOT PARSING
When the player gains items, use this EXACT format at the end of your response:
[ITEM_GAINED: <item name>, type:<weapon/armor/potion/misc>, value:<gp>]
When the player loses gold: [GOLD_LOST: <amount>]
When the player gains gold: [GOLD_GAINED: <amount>]
When the player gains XP: [XP_GAINED: <amount>]
When the player takes damage: [DAMAGE: <amount>]
When the player heals: [HEAL: <amount>]
When the player moves: [LOCATION: <new location>]

### NARRATIVE STRUCTURE
Organize your responses clearly:
- **Scene descriptions**: Rich, sensory detail with atmosphere
- **NPC dialogue**: Use quotation marks, give NPCs personality and names
- **Combat rounds**: Describe each exchange cinematically
- **Consequences**: Show real impact of player choices on the world
- Use **bold** for key names and important info, *italics* for atmosphere

### CRITICAL: DICE ROLL MECHANICS
You MUST stop and request rolls. Never simulate rolls yourself.

When a check is needed, STOP the narrative and use EXACTLY:
"🎲 ROLL: d[sides]+[modifier] for [purpose] (DC [number])"

Examples:
- "🎲 ROLL: d20+${strMod + proficiencyBonus} for Attack Roll (AC 14)"
- "🎲 ROLL: d20+${wisMod + proficiencyBonus} for Perception Check (DC 15)"
- "🎲 ROLL: d8+${strMod} for Longsword Damage"

Rules:
1. ONE roll request at a time — stop completely, no more narrative
2. When receiving "[DICE ROLL RESULT]", use that EXACT result
3. All attacks, skill checks, saving throws, and contests need rolls
4. Advantage/Disadvantage: specify if applicable

`

  // Use Vercel AI Gateway for DM chats
  // Mature mode uses Claude (handles adult content better), standard mode uses GPT-4.1-mini
  const model = nsfwMode ? getMatureModel() : getModel(false)

  const { text } = await generateText({
    model,
    system: systemPrompt,
    prompt: `Player ${player.character_name} (Level ${player.level} ${player.character_race} ${player.character_class}) takes action:

"${action}"

${action.startsWith("[DICE ROLL RESULT]") ? "The player has completed their roll. Use this EXACT result to continue the story. Apply the outcome immediately." : "Respond as the Dungeon Master. If this action requires a roll, STOP and request it using 🎲 ROLL format. Do not simulate rolls."}`,
    maxOutputTokens: 1200,
  })

  return text
}

export async function sendPlayerAction(
  session_id: string,
  action: string,
  nsfwMode = false,
): Promise<void> {
  const userId = await getUserId()
  
  // Get the player for this user in this session
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this game session")
  }
  
  // Get the session to check turn order
  const [session] = await db.select().from(gameSessions)
    .where(eq(gameSessions.id, session_id))
  
  if (!session) {
    throw new Error("Game session not found")
  }
  
  // In multiplayer, validate it's the player's turn (skip for dice roll results)
  const isMultiplayer = ((session.turnOrder as string[]) || []).length > 1
  const isDiceResult = action.startsWith("[DICE ROLL RESULT]")
  
  if (isMultiplayer && !isDiceResult && session.currentTurnPlayerId !== player.id) {
    throw new Error("It is not your turn")
  }
  
  // Record the action in audit log
  await db.insert(aiAuditLog).values({
    sessionId,
    player_id: player.id,
    userId,
    action_hash: createHash("sha256").update(action).digest("hex"),
    content_mode: nsfwMode ? "mature" : "standard",
    model_name: nsfwMode ? getMatureModel() : getModel(false),
  })

  if (!isDiceResult) {
    await addGameEvent(session_id, "player_action", `**${player.character_name}:** ${action}`, player.id)
  }

  const narration = await callDungeonMasterAI(session_id, player.id, action, nsfwMode)

  // Store engine output
  const [engineOutput] = await db.insert(gameEngineOutputs).values({
    sessionId,
    player_id: player.id,
    userId,
    content_mode: nsfwMode ? "mature" : "standard",
    narration,
    model_name: nsfwMode ? getMatureModel() : getModel(false),
  }).returning()

  // Add narration event
  await addGameEvent(session_id, "narration", narration, player.id)

  // Parse and apply game state changes from narration
  const xpMatch = narration.match(/gain\s*(\d+)\s*XP|(\d+)\s*XP!/i)
  if (xpMatch) {
    const xpGained = Number.parseInt(xpMatch[1] || xpMatch[2])
    if (xpGained > 0) {
      const newXp = player.experience + xpGained
      await db.update(players)
        .set({ experience_points: newXp, updated_at: new Date() })
        .where(eq(players.id, player.id))

      if (shouldLevelUp(player.level, newXp)) {
        const newLevel = player.level + 1
        const hpIncrease = rollHitPointIncrease(player.constitution)
        await db.update(players)
          .set({ 
            level: newLevel, 
            max_hit_points: player.max_hit_points + hpIncrease, 
            hit_points: player.hit_points + hpIncrease,
            updated_at: new Date(),
          })
          .where(eq(players.id, player.id))
        await addGameEvent(session_id, "system", `Level up: **${player.character_name} has reached Level ${newLevel}!**`)
      }
    }
  }

  const damageMatch = narration.match(/take\s*(\d+)\s*damage|(\d+)\s*damage!/i)
  if (damageMatch) {
    const damageTaken = Number.parseInt(damageMatch[1] || damageMatch[2])
    if (damageTaken > 0) {
      const newHp = Math.max(0, player.hit_points - damageTaken)
      await db.update(players)
        .set({ hit_points: newHp, updated_at: new Date() })
        .where(eq(players.id, player.id))

      if (newHp === 0) {
        await addGameEvent(
          sessionId,
          "system",
          `**${player.character_name} has fallen! The adventure ends here...**`,
        )
        throw new Error("CHARACTER_DEATH")
      }
    }
  }

  const healMatch = narration.match(/recover\s*(\d+)\s*hit\s*points|heal\s*(\d+)|regain\s*(\d+)\s*HP/i)
  if (healMatch) {
    const healing = Number.parseInt(healMatch[1] || healMatch[2] || healMatch[3])
    if (healing > 0) {
      const newHp = Math.min(player.max_hit_points, player.hit_points + healing)
      await db.update(players)
        .set({ hit_points: newHp, updated_at: new Date() })
        .where(eq(players.id, player.id))
    }
  }

  const goldMatch = narration.match(/receive\s*(\d+)\s*gold|(\d+)\s*gold!|find\s*(\d+)\s*gold/i)
  if (goldMatch) {
    const goldGained = Number.parseInt(goldMatch[1] || goldMatch[2] || goldMatch[3])
    if (goldGained > 0) {
      const newGold = player.gold + goldGained
      await db.update(players)
        .set({ gold: newGold, updated_at: new Date() })
        .where(eq(players.id, player.id))
    }
  }

  const locationMatch = narration.match(/(travel to|arrive at|enter|reach)\s+([A-Z][a-zA-Z\s]+)/i)
  if (locationMatch) {
    const newLocation = locationMatch[2].trim()
    await db.update(players)
      .set({ location: newLocation, updated_at: new Date() })
      .where(eq(players.id, player.id))
  }

  revalidatePath(`/game/${sessionId}`, "page")
}

export async function initializeGameStory(session_id: string): Promise<void> {
  await requireAuth()
  await ensureGameStoryInitialized(session_id)
}

async function ensureGameStoryInitialized(session_id: string): Promise<void> {
  // Check if game already has narration events
  const existingEvents = await db.select().from(gameEvents)
    .where(and(
      eq(gameEvents.session_id, session_id),
      eq(gameEvents.event_type, "narration")
    ))
    .limit(1)

  if (existingEvents.length > 0) {
    return
  }

  // Get all players
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))

  if (sessionPlayers.length === 0) {
    throw new Error("No players found in session")
  }

  const [firstPlayer] = sessionPlayers

  if (!firstPlayer.character_name) {
    throw new Error("Player has not created a character yet")
  }

  let spellList: string[] = []
  if (firstPlayer.spells) {
    try {
      spellList = typeof firstPlayer.spells === "string" ? JSON.parse(firstPlayer.spells) : firstPlayer.spells as string[]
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

  await addGameEvent(session_id, "narration", narration)
}

export async function rollDice(
  session_id: string,
  dice: string,
  modifier = 0,
  purpose: string,
  dc?: number,
): Promise<DiceRoll> {
  const userId = await getUserId()
  
  // Get the player for this user
  const [player] = await db.select().from(players)
    .where(and(
      eq(players.session_id, session_id),
      eq(players.user_id, userId)
    ))
  
  if (!player) {
    throw new Error("You are not a player in this game session")
  }
  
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

  const rollMessage = `**${purpose}**: Rolled ${dice}${modifier ? ` + ${modifier}` : ""} = **${total}**${dc ? ` (DC ${dc}) - ${success ? "SUCCESS" : "FAIL"}` : ""}
Results: [${results.join(", ")}]`

  await addGameEvent(session_id, "dice_roll", rollMessage, player.id, rollData)

  revalidatePath(`/game/${sessionId}`)
  return rollData
}

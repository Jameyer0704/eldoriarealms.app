"use server"

import { db } from "@/lib/db/index"
import { players, gameSessions, gameEvents, aiAuditLog, gameEngineOutputs, inventory } from "@/lib/db/schema"
import { getUserId, requireAuth } from "@/lib/auth"
import { eq, and, desc, sql as sqlOp } from "drizzle-orm"
import type { DiceRoll } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { generateText } from "ai"
import { WORLD_LOCATIONS } from "@/lib/types"
import { createHash, randomUUID } from "crypto"
import { roll as rollDiceRoll } from "@/lib/game/dice"
import { rollHitPointIncrease, shouldLevelUp } from "@/lib/game/progression"
import { getModel, getMatureModel } from "@/lib/ai/provider"
import { parseDMResponse } from "@/lib/game/response-parser"
import { logger } from "@/lib/logger"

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

  const classFeatures = features[character_class] || ["Standard adventurer abilities"]
  return classFeatures.filter(Boolean).map((f) => `  - ${f}`).join("\n")
}

export async function getGameEvents(session_id: string) {
  await requireAuth()
  
  const events = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(gameEvents.created_at)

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
      sqlOp`${gameEvents.created_at} > ${cursor}`
    ))
    .orderBy(gameEvents.created_at)

  return events
}

async function addGameEvent(
  session_id: string,
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll",
  message: string,
  playerId?: string,
  diceData?: unknown,
): Promise<void> {
  await db.insert(gameEvents).values({
    id: randomUUID(),
    session_id,
    event_type,
    message,
    player_id: playerId || null,
    dice_data: diceData || null,
  })

  revalidatePath(`/game/${session_id}`)
}

async function callDungeonMasterAI(
  session_id: string,
  player_id: string,
  action: string,
  nsfwMode = false,
): Promise<string> {
  const [player] = await db.select().from(players).where(eq(players.id, player_id))
  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, session_id))
  const allPlayers = await db.select().from(players).where(eq(players.session_id, session_id))
  const recentEvents = await db.select().from(gameEvents)
    .where(eq(gameEvents.session_id, session_id))
    .orderBy(desc(gameEvents.created_at))
    .limit(15)

  const partyInfo = allPlayers
    .map((p) => {
      let spellList: string[] = []
      if (p.spells) {
        try {
          spellList = typeof p.spells === "string" ? JSON.parse(p.spells) : p.spells as string[]
        } catch (err) {
          logger.warn("spell_list_parse_failed", { playerId: p.id, err: String(err) })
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
    .map((e) => `[${e.event_type}]: ${e.message}`)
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

### NARRATIVE STRUCTURE
- **Scene descriptions**: Rich, sensory detail with atmosphere
- **NPC dialogue**: Quotation marks, distinct personality, named NPCs
- **Combat rounds**: Cinematic, blow-by-blow
- Use **bold** for key names, *italics* for atmosphere

### MECHANICAL TAGS — MANDATORY
For EVERY mechanical change, append the matching tag at the end of your response. Use ONLY the formats shown — no natural-language substitutes:
- XP awarded: [XP_GAINED: <n>]
- Player takes damage: [DAMAGE: <n>]
- Player heals: [HEAL: <n>]
- Player gains gold: [GOLD_GAINED: <n>]
- Player spends gold: [GOLD_LOST: <n>]
- Player gains an item: [ITEM_GAINED: <name>, type:<weapon|armor|potion|misc>, value:<gp>]
- Player moves to a new location: [LOCATION: <location name>]

Do NOT describe these changes in prose AND emit a tag — emit the tag only. Tags are stripped before the player sees them.

### DICE ROLLS — MANDATORY FORMAT
When an action requires a check, STOP the narrative immediately and emit EXACTLY one line:
🎲 ROLL: d[sides]+[modifier] for [purpose] (DC [number])

Examples:
- 🎲 ROLL: d20+${strMod + proficiencyBonus} for Attack Roll (DC 14)
- 🎲 ROLL: d20+${wisMod + proficiencyBonus} for Perception Check (DC 15)
- 🎲 ROLL: d8+${strMod} for Longsword Damage

Rules:
1. ONE roll request per response — emit the line then STOP. No further narrative.
2. When you receive "[DICE ROLL RESULT]", apply that exact number and continue.
3. Never simulate or assume a roll result yourself.
4. State advantage/disadvantage explicitly when applicable.

`

  // Use Vercel AI Gateway for DM chats
  // Mature mode uses Claude (handles adult content better), standard mode uses GPT-4.1-mini
  const model = nsfwMode ? getMatureModel() : getModel(false)

  try {
    const { text } = await generateText({
      model,
      system: systemPrompt,
      prompt: `Player ${player.character_name} (Level ${player.level} ${player.character_race} ${player.character_class}) takes action:

"${action}"

${action.startsWith("[DICE ROLL RESULT]") ? "The player has completed their roll. Use this EXACT result to continue the story. Apply the outcome immediately." : "Respond as the Dungeon Master. If this action requires a roll, STOP and request it using 🎲 ROLL format. Do not simulate rolls."}`,
      maxOutputTokens: 1200,
      abortSignal: AbortSignal.timeout(30000),
    })

    return text
  } catch (err) {
    logger.error("dm_unavailable", { sessionId: session_id, err: String(err) })
    throw new Error("DM_UNAVAILABLE")
  }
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
  
  const isDiceResult = action.startsWith("[DICE ROLL RESULT]")
  
  // Record the action in audit log
  await db.insert(aiAuditLog).values({
    session_id,
    player_id: player.id,
    action_hash: createHash("sha256").update(action).digest("hex"),
    content_mode: nsfwMode ? "mature" : "standard",
    model_name: nsfwMode ? getMatureModel() : getModel(false),
  })

  if (!isDiceResult) {
    await addGameEvent(session_id, "player_action", `**${player.character_name}:** ${action}`, player.id)
  }

  let rawNarration: string
  try {
    rawNarration = await callDungeonMasterAI(session_id, player.id, action, nsfwMode)
  } catch (err) {
    // AI is unavailable — record a system message so the player sees feedback,
    // preserve the player_action event already written, then signal retry.
    logger.error("send_player_action_dm_unavailable", {
      sessionId: session_id,
      playerId: player.id,
      err: String(err),
    })
    await addGameEvent(
      session_id,
      "system",
      "⚠️ The Dungeon Master is momentarily unavailable. Please try your action again.",
    )
    revalidatePath(`/game/${session_id}`, "page")
    throw new Error("DM_UNAVAILABLE")
  }

  // Parse structured tags before persisting anything
  const parsed = parseDMResponse(rawNarration)

  // Store raw engine output (before tag stripping, for audit)
  await db.insert(gameEngineOutputs).values({
    session_id,
    player_id: player.id,
    content_mode: nsfwMode ? "mature" : "standard",
    narration: rawNarration,
    model_name: nsfwMode ? getMatureModel() : getModel(false),
  })

  // Add narration event with tags stripped so players never see [..] tokens
  await addGameEvent(session_id, "narration", parsed.narration, player.id)

  // ── Apply parsed state changes ──────────────────────────────────────────

  // XP & leveling (unchanged logic, new source)
  if (parsed.xpGained > 0) {
    const newXp = player.experience_points + parsed.xpGained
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

  // Damage (preserves CHARACTER_DEATH behavior)
  if (parsed.damageTaken > 0) {
    const newHp = Math.max(0, player.hit_points - parsed.damageTaken)
    await db.update(players)
      .set({ hit_points: newHp, updated_at: new Date() })
      .where(eq(players.id, player.id))

    if (newHp === 0) {
      await addGameEvent(
        session_id,
        "system",
        `**${player.character_name} has fallen! The adventure ends here...**`,
      )
      throw new Error("CHARACTER_DEATH")
    }
  }

  // Healing
  if (parsed.healed > 0) {
    const newHp = Math.min(player.max_hit_points, player.hit_points + parsed.healed)
    await db.update(players)
      .set({ hit_points: newHp, updated_at: new Date() })
      .where(eq(players.id, player.id))
  }

  // Gold (net: gained minus lost)
  const netGold = parsed.goldGained - parsed.goldLost
  if (netGold !== 0) {
    const newGold = Math.max(0, player.gold + netGold)
    await db.update(players)
      .set({ gold: newGold, updated_at: new Date() })
      .where(eq(players.id, player.id))
  }

  // Location
  if (parsed.newLocation) {
    await db.update(players)
      .set({ location: parsed.newLocation, updated_at: new Date() })
      .where(eq(players.id, player.id))
  }

  // Phase-5: persist items gained from DM tags to the inventory table
  if (parsed.itemsGained.length > 0) {
    const itemRows = parsed.itemsGained.map((item) => {
      const normalizedType = item.type.toLowerCase().trim()
      return {
        player_id: player.id,
        item_name: item.name,
        item_type: normalizedType,
        description: null as string | null,
        quantity: 1,
        damage: normalizedType === "weapon" ? "1d6" : (null as string | null),
        armor_bonus: normalizedType === "armor" ? 1 : 0,
        is_equipped: false,
      }
    })

    await db.insert(inventory).values(itemRows)

    const itemNames = parsed.itemsGained.map((i) => i.name).join(", ")
    await addGameEvent(session_id, "system", `🎒 Obtained: ${itemNames}`, player.id)
  }

  revalidatePath(`/game/${session_id}`, "page")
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
    } catch (err) {
      logger.warn("story_init_spell_list_parse_failed", { playerId: firstPlayer.id, err: String(err) })
      spellList = []
    }
  }

  const playerIntro = `${firstPlayer.character_name}, a ${firstPlayer.alignment || "determined"} ${firstPlayer.character_race} ${firstPlayer.character_class} with a ${firstPlayer.background || "mysterious"} background${spellList.length > 0 ? `, wielding the powers of ${spellList.slice(0, 3).join(", ")}` : ""}`

  const FALLBACK_OPENING = `*The world of Eldoria stretches before you, ancient and full of peril.*

You find yourself in **Rivervale**, a weathered town at the crossroads of the realm. Torches flicker along cobblestone streets as townsfolk hurry indoors before nightfall. The sign above the nearest inn — the Tarnished Flagon — swings in a cold wind.

${firstPlayer.character_name}, your journey begins here. A cloaked figure at the bar catches your eye and quickly looks away. The innkeeper slides a mug toward you without being asked. Something is afoot in Eldoria, and it seems to start right here in Rivervale.

*What do you do?*`

  let narration: string
  try {
    narration = await callDungeonMasterAI(
      session_id,
      firstPlayer.id,
      `BEGIN THE ADVENTURE! I am ${playerIntro}.

Start our epic D&D campaign in the world of Eldoria! Set the scene in Rivervale, introduce the setting with rich atmosphere, present an intriguing hook or quest, and give me my first meaningful choices. Make it memorable and exciting!`,
    )
  } catch (err) {
    // AI unavailable at startup — use a static opening so the game is never empty
    logger.error("story_init_dm_unavailable", {
      sessionId: session_id,
      playerId: firstPlayer.id,
      err: String(err),
    })
    narration = FALLBACK_OPENING
  }

  // Strip any mechanical tags from the opening narration before display
  const parsed = parseDMResponse(narration)
  await addGameEvent(session_id, "narration", parsed.narration)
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

  revalidatePath(`/game/${session_id}`)
  return rollData
}

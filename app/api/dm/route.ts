import { generateText } from "ai"
import { anthropic } from "@ai-sdk/anthropic"
import { sql } from "@/lib/db"

export const maxDuration = 60

export async function POST(req: Request) {
  const { sessionId, playerId, action } = await req.json()

  // Get player info
  const [player] = await sql`SELECT * FROM players WHERE id = ${playerId}`
  if (!player) {
    return Response.json({ error: "Player not found" }, { status: 404 })
  }

  // Get game context
  const [session] = await sql`SELECT * FROM game_sessions WHERE id = ${sessionId}`
  const [storyProgress] = await sql`SELECT * FROM story_progress WHERE session_id = ${sessionId}`

  const recentEvents = await sql`
    SELECT * FROM game_events 
    WHERE session_id = ${sessionId}
    ORDER BY created_at DESC
    LIMIT 15
  `

  const players = await sql`SELECT * FROM players WHERE session_id = ${sessionId}`

  const partyInfo = players
    .map(
      (p: {
        character_name: string
        level: number
        character_class: string
        character_race: string
        hit_points: number
        max_hit_points: number
        strength: number
        dexterity: number
        constitution: number
        intelligence: number
        wisdom: number
        charisma: number
      }) =>
        `${p.character_name} (Level ${p.level} ${p.character_race} ${p.character_class}, HP: ${p.hit_points}/${p.max_hit_points}, STR:${p.strength} DEX:${p.dexterity} CON:${p.constitution} INT:${p.intelligence} WIS:${p.wisdom} CHA:${p.charisma})`,
    )
    .join("\n")

  const gameHistory = recentEvents
    .reverse()
    .map((e: { event_type: string; message: string }) => `[${e.event_type.toUpperCase()}] ${e.message}`)
    .join("\n\n")

  const systemPrompt = `You are an expert Dungeon Master running a D&D 5th Edition campaign. You create immersive, dynamic storytelling experiences with meaningful player choices.

YOUR RESPONSIBILITIES:
1. Create vivid, atmospheric narration with sensory details (sights, sounds, smells)
2. React dynamically to player choices - their actions have real consequences
3. Present 2-4 clear, meaningful action choices at the end of each response
4. Run combat encounters with proper D&D mechanics (d20 rolls, attack vs AC, damage)
5. Award XP for defeating enemies (50-500 based on difficulty) and completing objectives
6. Track and describe the world state, NPCs, and ongoing storylines
7. Create tension, mystery, and epic moments befitting a fantasy adventure
8. Progress the story toward increasingly challenging encounters, building to a final boss

COMBAT RULES:
- Attack rolls: d20 + ability modifier vs target AC
- Damage: weapon die + ability modifier  
- Critical hits on natural 20 (double damage dice)
- Track enemy HP and describe their condition
- Award XP immediately after combat victory
- Format: [Roll: d20+X = Y vs AC Z - Hit/Miss!]

WORLD BUILDING:
- NPCs have personalities, motivations, and remember past interactions
- Locations have unique atmospheres and secrets to discover
- Quests interconnect and player choices affect the world
- Build toward epic confrontations (dragon, lich, demon lord, etc.)

RESPONSE FORMAT:
Write immersive narration (2-4 paragraphs), then end with numbered options:

**What do you do?**
1. [Action option]
2. [Action option]  
3. [Action option]
4. [Action option]

When awarding XP, write: "You gain X XP!"
When the player takes damage, write: "You take X damage!"
When giving gold, write: "You receive X gold!"
When the player heals, write: "You recover X hit points!"`

  const userPrompt = `CURRENT GAME STATE:
================
Party Members:
${partyInfo}

Current Location: ${player.location || "The Village of Thornhaven"}
Current Chapter: ${storyProgress?.chapter || 1} - ${storyProgress?.current_objective || "Begin your adventure"}

ADVENTURE LOG (Recent Events):
${gameHistory || "The adventure is just beginning..."}

================
PLAYER ACTION:
${player.character_name} says: "${action}"

Respond as the Dungeon Master. Create an engaging narrative response to this action and present 2-4 options for what they can do next.`

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-20250514"),
    system: systemPrompt,
    prompt: userPrompt,
    maxTokens: 1500,
    temperature: 0.8,
  })

  return Response.json({ narration: text })
}

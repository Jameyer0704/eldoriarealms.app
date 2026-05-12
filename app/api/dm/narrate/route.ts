import { generateText } from "ai"
import { anthropic } from "@ai-sdk/anthropic"
import { sql } from "@/lib/db"

export const maxDuration = 60

export async function POST(req: Request) {
  console.log("[v0] DM Narrate API called")

  try {
    const { sessionId, playerAction, playerId } = await req.json()

    console.log("[v0] DM Request:", { sessionId, playerAction, playerId })

    // Get essential game data
    const [session] = await sql`SELECT * FROM game_sessions WHERE id = ${sessionId}`
    const [player] = await sql`SELECT * FROM players WHERE id = ${playerId}`
    const [storyProgress] = await sql`SELECT * FROM story_progress WHERE session_id = ${sessionId}`

    if (!session || !player) {
      console.log("[v0] Missing session or player")
      return Response.json({ success: false, error: "Missing game data" }, { status: 400 })
    }

    console.log("[v0] Player data:", { name: player.character_name, level: player.level, location: player.location })

    // Get recent events
    const recentEvents = await sql`
      SELECT * FROM game_events 
      WHERE session_id = ${sessionId}
      ORDER BY created_at DESC
      LIMIT 10
    `

    // Get all players
    const players = await sql`SELECT * FROM players WHERE session_id = ${sessionId}`

    const partyInfo = players
      .map(
        (p: {
          character_name: string
          level: number
          character_class: string
          hit_points: number
          max_hit_points: number
        }) => `${p.character_name} (Level ${p.level} ${p.character_class}, HP: ${p.hit_points}/${p.max_hit_points})`,
      )
      .join(", ")

    const gameHistory = recentEvents
      .reverse()
      .map((e: { event_type: string; message: string }) => `[${e.event_type}] ${e.message}`)
      .join("\n")

    console.log("[v0] Calling Claude AI model...")

    const { text } = await generateText({
      model: anthropic("claude-sonnet-4-20250514"),
      system: `You are an expert, creative Dungeon Master for a D&D 5e campaign. Your job is to create an immersive, dynamic storytelling experience.

RULES:
1. Always narrate vividly with sensory details
2. Present 2-4 clear action choices at the end of each response
3. Track combat with dice rolls (d20 for attacks, damage dice vary)
4. Award XP for combat and achievements (50-500 based on challenge)
5. Give treasure and items for victories
6. React dynamically to player choices
7. Progress the story naturally toward epic confrontations
8. Scale encounters to party level

COMBAT FORMAT:
When combat occurs, narrate it dramatically and include:
- Attack rolls (d20 + modifier vs AC)
- Damage dealt/received
- Victory/defeat outcomes
- XP and loot rewards

RESPONSE FORMAT:
Your response should be immersive narration followed by options. Example:
"The goblin snarls and lunges at you with its rusty blade! [Attack roll: 12 vs your AC 14 - Miss!] You sidestep the clumsy attack and see an opening. What do you do?

**Your options:**
1. Strike back with your weapon
2. Try to disarm the goblin
3. Attempt to flee deeper into the cave
4. Call out for a parley"

Always end with numbered options for the player to choose from.`,
      prompt: `GAME STATE:
Party: ${partyInfo}
Current Location: ${player.location || "Starting Village"}
Chapter: ${storyProgress?.chapter || 1}

Recent Events:
${gameHistory || "The adventure is just beginning..."}

PLAYER ACTION:
${player.character_name} says/does: "${playerAction}"

Respond as the Dungeon Master. Create an engaging narrative response to this action, include any combat resolution with dice rolls if applicable, and provide 2-4 clear options for what the player can do next.`,
    })

    console.log("[v0] Claude response received, length:", text.length)

    // Log the narration to game events
    await sql`
      INSERT INTO game_events (session_id, event_type, message)
      VALUES (${sessionId}, 'narration', ${text})
    `

    console.log("[v0] Narration logged to database")

    // Check for XP awards mentioned in the text
    const xpMatch = text.match(/(\d+)\s*XP|XP[:\s]*(\d+)/i)
    if (xpMatch) {
      const xpGained = Number.parseInt(xpMatch[1] || xpMatch[2])
      if (xpGained > 0) {
        const newXp = player.experience_points + xpGained
        await sql`UPDATE players SET experience_points = ${newXp} WHERE id = ${playerId}`
        console.log("[v0] Updated XP:", newXp)

        // Check for level up
        const xpForNextLevel = player.level * 1000
        if (newXp >= xpForNextLevel && player.level < 20) {
          const newLevel = player.level + 1
          const hpIncrease = Math.floor(Math.random() * 10) + 1 + Math.floor((player.constitution - 10) / 2)
          await sql`
            UPDATE players 
            SET level = ${newLevel}, max_hit_points = max_hit_points + ${hpIncrease}, hit_points = hit_points + ${hpIncrease}
            WHERE id = ${playerId}
          `
          await sql`
            INSERT INTO game_events (session_id, event_type, message)
            VALUES (${sessionId}, 'system', ${`🎉 ${player.character_name} has reached Level ${newLevel}!`})
          `
          console.log("[v0] Player leveled up to:", newLevel)
        }
      }
    }

    // Check for damage to player mentioned in the text
    const damageMatch = text.match(/take[s]?\s*(\d+)\s*damage|(\d+)\s*damage\s*to\s*you/i)
    if (damageMatch) {
      const damageTaken = Number.parseInt(damageMatch[1] || damageMatch[2])
      if (damageTaken > 0) {
        const newHp = Math.max(0, player.hit_points - damageTaken)
        await sql`UPDATE players SET hit_points = ${newHp} WHERE id = ${playerId}`
        console.log("[v0] Updated HP after damage:", newHp)
      }
    }

    // Check for gold rewards
    const goldMatch = text.match(/(\d+)\s*gold|gold[:\s]*(\d+)/i)
    if (goldMatch) {
      const goldGained = Number.parseInt(goldMatch[1] || goldMatch[2])
      if (goldGained > 0) {
        const newGold = player.gold + goldGained
        await sql`UPDATE players SET gold = ${newGold} WHERE id = ${playerId}`
        console.log("[v0] Updated gold:", newGold)
      }
    }

    await sql`
      UPDATE game_sessions
      SET updated_at = CURRENT_TIMESTAMP
      WHERE id = ${sessionId}
    `

    console.log("[v0] DM Narrate API complete")
    return Response.json({ success: true })
  } catch (error) {
    console.error("[v0] DM Narrate API error:", error)
    return Response.json({ success: false, error: String(error) }, { status: 500 })
  }
}

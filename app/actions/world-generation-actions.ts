"use server"

import { sql } from "@/lib/db"
import { generateText } from "ai"
import { revalidatePath } from "next/cache"

export async function generateGameWorld(sessionId: string) {
  console.log("[v0] Generating game world for session:", sessionId)

  try {
    // Check if world already exists
    const [existingWorld] = await sql`
      SELECT * FROM world_state WHERE session_id = ${sessionId}
    `

    if (existingWorld) {
      console.log("[v0] World already generated")
      return { success: true, message: "World already exists" }
    }

    // Generate campaign world using AI
    const { text } = await generateText({
      model: "openai/gpt-4o-mini",
      prompt: `You are a creative D&D Dungeon Master. Generate a complete campaign world for a party starting at level 1 and progressing to level 20.

Create a JSON response with the following structure:
{
  "campaignTitle": "Epic campaign name",
  "campaignTheme": "Brief theme description (e.g., 'Dark fantasy with undead threat')",
  "mainVillain": "Name of the BBEG (Big Bad Evil Guy)",
  "villainGoal": "What the villain is trying to accomplish",
  "worldHistory": "Brief history of the world (2-3 sentences)",
  "currentThreat": "The immediate threat facing the starting area",
  "locations": [
    {
      "name": "Location name",
      "type": "village|dungeon|forest|castle|mountain|city|ruins",
      "description": "Vivid 2-3 sentence description",
      "levelRange": "1-3",
      "connectedTo": ["Other Location Names"],
      "npcs": ["NPC names present"],
      "availableQuests": ["Quest titles"]
    }
  ],
  "npcs": [
    {
      "name": "NPC name",
      "role": "shopkeeper|quest_giver|guard|villain|ally",
      "location": "Location name",
      "personality": "Brief personality description",
      "isHostile": false
    }
  ],
  "quests": [
    {
      "title": "Quest title",
      "description": "Engaging quest description",
      "questGiver": "NPC name",
      "objectives": ["Clear objective 1", "Clear objective 2"],
      "rewards": "XP, gold, and items description",
      "location": "Where quest starts",
      "levelRequirement": 1
    }
  ],
  "factions": ["Faction names that exist in world"],
  "startingLocation": "The village/town where players begin"
}

Make it epic, engaging, and suitable for a 1-20 level campaign. Include 8-12 diverse locations, 10-15 interesting NPCs, and 8-10 quests of varying difficulty.`,
    })

    console.log("[v0] World generation response received")

    // Parse the AI response
    const worldData = JSON.parse(text)

    // Store world state
    await sql`
      INSERT INTO world_state (
        session_id, campaign_title, campaign_theme, main_villain, villain_goal,
        world_history, current_threat, available_factions
      ) VALUES (
        ${sessionId}, ${worldData.campaignTitle}, ${worldData.campaignTheme},
        ${worldData.mainVillain}, ${worldData.villainGoal}, ${worldData.worldHistory},
        ${worldData.currentThreat}, ${worldData.factions}
      )
    `

    // Store locations
    for (const location of worldData.locations) {
      await sql`
        INSERT INTO world_locations (
          session_id, name, type, description, level_range, connected_to, npcs, available_quests,
          discovered
        ) VALUES (
          ${sessionId}, ${location.name}, ${location.type}, ${location.description},
          ${location.levelRange}, ${location.connectedTo}, ${location.npcs},
          ${location.availableQuests}, ${location.name === worldData.startingLocation}
        )
      `
    }

    // Store NPCs
    for (const npc of worldData.npcs) {
      await sql`
        INSERT INTO npcs (session_id, name, role, location, personality, is_hostile)
        VALUES (
          ${sessionId}, ${npc.name}, ${npc.role}, ${npc.location}, ${npc.personality}, ${npc.isHostile}
        )
      `
    }

    // Store quests
    for (const quest of worldData.quests) {
      await sql`
        INSERT INTO quests (
          session_id, title, description, quest_giver, objectives, rewards, location, level_requirement
        ) VALUES (
          ${sessionId}, ${quest.title}, ${quest.description}, ${quest.questGiver},
          ${quest.objectives}, ${quest.rewards}, ${quest.location}, ${quest.levelRequirement}
        )
      `
    }

    // Update story progress with world context
    await sql`
      UPDATE story_progress
      SET 
        story_context = ${`${worldData.campaignTitle}: ${worldData.currentThreat}`},
        location = ${worldData.startingLocation}
      WHERE session_id = ${sessionId}
    `

    // Update players starting location
    await sql`
      UPDATE players
      SET location = ${worldData.startingLocation}
      WHERE session_id = ${sessionId}
    `

    // Add welcome narration
    const welcomeMessage = `Welcome to ${worldData.campaignTitle}!

${worldData.worldHistory}

You find yourselves in ${worldData.startingLocation}. ${worldData.currentThreat}

The world is vast and full of adventure. What would you like to do?`

    await sql`
      INSERT INTO game_events (session_id, event_type, message)
      VALUES (${sessionId}, 'narration', ${welcomeMessage})
    `

    console.log("[v0] World generation complete")
    revalidatePath(`/game/${sessionId}`, "page")

    return { success: true, world: worldData }
  } catch (error) {
    console.error("[v0] World generation error:", error)
    return { success: false, error: String(error) }
  }
}

export async function getWorldState(sessionId: string) {
  const [worldState] = await sql`
    SELECT * FROM world_state WHERE session_id = ${sessionId}
  `
  return worldState
}

export async function getAvailableLocations(sessionId: string) {
  const locations = await sql`
    SELECT * FROM world_locations WHERE session_id = ${sessionId} AND discovered = TRUE
  `
  return locations
}

export async function getLocationDetails(sessionId: string, locationName: string) {
  const [location] = await sql`
    SELECT * FROM world_locations WHERE session_id = ${sessionId} AND name = ${locationName}
  `
  return location
}

export async function discoverLocation(sessionId: string, locationName: string) {
  await sql`
    UPDATE world_locations
    SET discovered = TRUE
    WHERE session_id = ${sessionId} AND name = ${locationName}
  `
  revalidatePath(`/game/${sessionId}`, "page")
}

export async function getActiveQuests(sessionId: string) {
  const quests = await sql`
    SELECT * FROM quests 
    WHERE session_id = ${sessionId} AND (status = 'available' OR status = 'active')
    ORDER BY level_requirement ASC
  `
  return quests
}

export async function updateQuestStatus(questId: string, status: string) {
  await sql`
    UPDATE quests
    SET status = ${status}
    WHERE id = ${questId}
  `
}

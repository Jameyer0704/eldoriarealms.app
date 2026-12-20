"use server"

import { db } from "@/lib/db/index"
import { gameEvents } from "@/lib/db/schema"
import { requireAccountUser } from "@/lib/auth"
import { assertSessionAccess } from "@/lib/auth/assert-session-access"
import { revalidatePath } from "next/cache"

// World generation is now handled inline by the AI DM during gameplay
// These are stub implementations for the world exploration features

export async function generateGameWorld(session_id: string) {
  console.log("[v0] Game world is generated dynamically by the AI DM")
  // Ensure the anonymous user record exists
  await requireAccountUser()
  await assertSessionAccess(session_id)

  // Add welcome narration
  const welcomeMessage = `Welcome to Eldoria!

You find yourself at the edge of a small frontier village, where rumors of dark forces gathering in the north have the locals on edge.

The village elder has called for adventurers to investigate. What would you like to do?`

  await db.insert(gameEvents).values({
    session_id,
    event_type: "narration",
    message: welcomeMessage,
  })

  revalidatePath(`/game/${session_id}`)
  return { success: true, message: "World initialized dynamically" }
}

export async function getWorldState(_session_id: string) {
  // World state is managed dynamically by the AI
  return {
    campaign_title: "Shadows of Eldoria",
    campaign_theme: "Dark fantasy adventure",
    current_threat: "Dark forces gather in the north",
  }
}

export async function getAvailableLocations(_session_id: string) {
  // Locations are discovered dynamically through gameplay
  return [
    { name: "Starting Village", type: "village", discovered: true },
  ]
}

export async function getLocationDetails(_session_id: string, locationName: string) {
  return {
    name: locationName,
    type: "location",
    description: "A place in the world of Eldoria.",
    discovered: true,
  }
}

export async function discoverLocation(session_id: string, locationName: string) {
  console.log(`[v0] Location discovered: ${locationName}`)
  revalidatePath(`/game/${session_id}`)
}

export async function getActiveQuests(_session_id: string) {
  // Quests are generated dynamically by the AI DM
  return []
}

export async function updateQuestStatus(questId: string, status: string) {
  console.log(`[v0] Quest ${questId} status: ${status}`)
}

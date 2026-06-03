"use server"

import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import type { Player, CharacterClass, CharacterRace, CharacterBackground, CharacterAlignment } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { eq, and } from "drizzle-orm"
import { armorClass, startingHitPoints } from "@/lib/game/progression"

interface CreateCharacterData {
  session_id: string
  character_name: string
  character_class: CharacterClass
  character_race: CharacterRace
  background?: CharacterBackground
  alignment?: CharacterAlignment
  spells?: string[]
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export async function createCharacter(data: CreateCharacterData): Promise<Player> {
  const userId = await getUserId()
  
  // Find the player record
  const [existingPlayer] = await db.select().from(players)
    .where(and(
      eq(players.session_id, data.session_id),
      eq(players.user_id, userId)
    ))
  
  if (!existingPlayer) {
    throw new Error("Player not found in this session")
  }

  // Calculate derived stats
  const maxHp = startingHitPoints(data.constitution)
  const calculatedArmorClass = armorClass(data.dexterity)

  // Update the player with character data
  const [updatedPlayer] = await db.update(players)
    .set({
      character_name: data.character_name,
      character_class: data.character_class,
      character_race: data.character_race,
      background: data.background || "Folk Hero",
      alignment: data.alignment || "Neutral Good",
      strength: data.strength,
      dexterity: data.dexterity,
      constitution: data.constitution,
      intelligence: data.intelligence,
      wisdom: data.wisdom,
      charisma: data.charisma,
      hit_points: maxHp,
      max_hit_points: maxHp,
      armor_class: calculatedArmorClass,
      spells: data.spells || [],
      updated_at: new Date(),
    })
    .where(eq(players.id, existingPlayer.id))
    .returning()

  revalidatePath(`/game/${data.session_id}`)
  
  return updatedPlayer as Player
}

// Get all players in a session
export async function getSessionPlayers(session_id: string): Promise<Player[]> {
  await getUserId() // Ensure user is authenticated
  
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
    .orderBy(players.created_at)
  
  return sessionPlayers as Player[]
}

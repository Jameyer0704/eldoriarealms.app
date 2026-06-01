"use server"

import { db } from "@/lib/db/index"
import { players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import type { Player, CharacterClass, CharacterRace, CharacterBackground, CharacterAlignment } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { eq, and } from "drizzle-orm"
import { armorClass, startingHitPoints } from "@/lib/game/progression"

interface CreateCharacterData {
  sessionId: string
  characterName: string
  characterClass: CharacterClass
  characterRace: CharacterRace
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
      eq(players.sessionId, data.sessionId),
      eq(players.userId, userId)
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
      characterName: data.characterName,
      characterClass: data.characterClass,
      characterRace: data.characterRace,
      background: data.background || "Folk Hero",
      alignment: data.alignment || "Neutral Good",
      strength: data.strength,
      dexterity: data.dexterity,
      constitution: data.constitution,
      intelligence: data.intelligence,
      wisdom: data.wisdom,
      charisma: data.charisma,
      hitPoints: maxHp,
      maxHitPoints: maxHp,
      armorClass: calculatedArmorClass,
      spells: data.spells || [],
      updatedAt: new Date(),
    })
    .where(eq(players.id, existingPlayer.id))
    .returning()

  revalidatePath(`/game/${data.sessionId}`)
  
  // Map to expected Player format
  return {
    ...updatedPlayer,
    player_name: updatedPlayer.characterName,
    character_name: updatedPlayer.characterName,
    character_class: updatedPlayer.characterClass,
    character_race: updatedPlayer.characterRace,
    hit_points: updatedPlayer.hitPoints,
    max_hit_points: updatedPlayer.maxHitPoints,
    armor_class: updatedPlayer.armorClass,
    experience_points: updatedPlayer.experience,
    is_ready: true,
    player_token: updatedPlayer.id,
  } as unknown as Player
}

// Get all players in a session
export async function getSessionPlayers(sessionId: string): Promise<Player[]> {
  await getUserId() // Ensure user is authenticated
  
  const sessionPlayers = await db.select().from(players)
    .where(eq(players.sessionId, sessionId))
    .orderBy(players.createdAt)
  
  return sessionPlayers.map(p => ({
    ...p,
    player_name: p.characterName,
    character_name: p.characterName,
    character_class: p.characterClass,
    character_race: p.characterRace,
    hit_points: p.hitPoints,
    max_hit_points: p.maxHitPoints,
    armor_class: p.armorClass,
    experience_points: p.experience,
    is_ready: true,
    player_token: p.id,
  })) as unknown as Player[]
}

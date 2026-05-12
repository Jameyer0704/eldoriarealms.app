"use server"

import { sql } from "@/lib/db"
import type { Player, CharacterClass, CharacterRace, CharacterBackground, CharacterAlignment } from "@/lib/types"
import { revalidatePath } from "next/cache"

interface CreateCharacterData {
  playerId: string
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
  const {
    playerId,
    characterName,
    characterClass,
    characterRace,
    background,
    alignment,
    spells,
    strength,
    dexterity,
    constitution,
    intelligence,
    wisdom,
    charisma,
  } = data

  // Calculate derived stats
  const constitutionModifier = Math.floor((constitution - 10) / 2)
  const maxHp = 10 + constitutionModifier
  const dexterityModifier = Math.floor((dexterity - 10) / 2)
  const armorClass = 10 + dexterityModifier

  const [sessionData] = await sql`
    SELECT gs.max_players 
    FROM game_sessions gs
    JOIN players p ON p.session_id = gs.id
    WHERE p.id = ${playerId}
  `
  const isSinglePlayer = sessionData?.max_players === 1

  const [player] = await sql`
    UPDATE players
    SET 
      character_name = ${characterName},
      character_class = ${characterClass},
      character_race = ${characterRace},
      background = ${background || null},
      alignment = ${alignment || null},
      spells = ${spells ? JSON.stringify(spells) : null},
      strength = ${strength},
      dexterity = ${dexterity},
      constitution = ${constitution},
      intelligence = ${intelligence},
      wisdom = ${wisdom},
      charisma = ${charisma},
      max_hit_points = ${maxHp},
      hit_points = ${maxHp},
      armor_class = ${armorClass},
      gold = 15,
      is_ready = ${isSinglePlayer}
    WHERE id = ${playerId}
    RETURNING *
  `

  // Give starting equipment based on class
  await giveStartingEquipment(playerId, characterClass)

  const [session] = await sql`SELECT session_id FROM players WHERE id = ${playerId}`

  revalidatePath(`/game/${session.session_id}`, "page")
  revalidatePath("/", "page")

  return player as Player
}

async function giveStartingEquipment(playerId: string, characterClass: CharacterClass): Promise<void> {
  const equipment: Record<
    string,
    Array<{ name: string; type: string; description: string; damage?: string; armor_bonus?: number }>
  > = {
    Fighter: [
      { name: "Longsword", type: "weapon", description: "A versatile blade", damage: "1d8" },
      { name: "Chain Mail", type: "armor", description: "Heavy metal armor", armor_bonus: 6 },
      { name: "Shield", type: "armor", description: "Wooden shield", armor_bonus: 2 },
    ],
    Wizard: [
      { name: "Quarterstaff", type: "weapon", description: "A magical staff", damage: "1d6" },
      { name: "Robes", type: "armor", description: "Simple cloth robes", armor_bonus: 0 },
      { name: "Spellbook", type: "item", description: "Contains your arcane spells" },
      { name: "Arcane Focus", type: "item", description: "Crystal orb for casting" },
    ],
    Rogue: [
      { name: "Rapier", type: "weapon", description: "A precise thrusting blade", damage: "1d8" },
      { name: "Shortbow", type: "weapon", description: "A ranged weapon", damage: "1d6" },
      { name: "Leather Armor", type: "armor", description: "Light leather armor", armor_bonus: 2 },
      { name: "Thieves' Tools", type: "item", description: "For picking locks and disabling traps" },
    ],
    Cleric: [
      { name: "Mace", type: "weapon", description: "A holy mace", damage: "1d6" },
      { name: "Scale Mail", type: "armor", description: "Medium armor", armor_bonus: 4 },
      { name: "Shield", type: "armor", description: "Blessed shield", armor_bonus: 2 },
      { name: "Holy Symbol", type: "item", description: "Symbol of your faith" },
    ],
    Ranger: [
      { name: "Longbow", type: "weapon", description: "A deadly ranged weapon", damage: "1d8" },
      { name: "Two Shortswords", type: "weapon", description: "Dual blades", damage: "1d6" },
      { name: "Leather Armor", type: "armor", description: "Light leather armor", armor_bonus: 2 },
      { name: "Explorer's Pack", type: "item", description: "Survival gear" },
    ],
    Paladin: [
      { name: "Longsword", type: "weapon", description: "A holy blade", damage: "1d8" },
      { name: "Chain Mail", type: "armor", description: "Heavy metal armor", armor_bonus: 6 },
      { name: "Shield", type: "armor", description: "Sacred shield", armor_bonus: 2 },
      { name: "Holy Symbol", type: "item", description: "Symbol of your oath" },
    ],
    Barbarian: [
      { name: "Greataxe", type: "weapon", description: "A massive two-handed axe", damage: "1d12" },
      { name: "Handaxes (2)", type: "weapon", description: "Throwing axes", damage: "1d6" },
      { name: "Explorer's Pack", type: "item", description: "Survival gear" },
    ],
    Bard: [
      { name: "Rapier", type: "weapon", description: "An elegant blade", damage: "1d8" },
      { name: "Leather Armor", type: "armor", description: "Light leather armor", armor_bonus: 2 },
      { name: "Lute", type: "item", description: "Musical instrument for spellcasting" },
      { name: "Diplomat's Pack", type: "item", description: "Supplies for social situations" },
    ],
    Druid: [
      { name: "Scimitar", type: "weapon", description: "A curved blade", damage: "1d6" },
      { name: "Wooden Shield", type: "armor", description: "Natural shield", armor_bonus: 2 },
      { name: "Leather Armor", type: "armor", description: "Hide armor", armor_bonus: 2 },
      { name: "Druidic Focus", type: "item", description: "Sprig of mistletoe" },
    ],
    Monk: [
      { name: "Shortsword", type: "weapon", description: "A simple blade", damage: "1d6" },
      { name: "Darts (10)", type: "weapon", description: "Thrown weapons", damage: "1d4" },
      { name: "Dungeoneer's Pack", type: "item", description: "Adventuring supplies" },
    ],
    Sorcerer: [
      { name: "Light Crossbow", type: "weapon", description: "A ranged weapon", damage: "1d8" },
      { name: "Daggers (2)", type: "weapon", description: "Simple backup weapons", damage: "1d4" },
      { name: "Arcane Focus", type: "item", description: "Crystal for channeling magic" },
      { name: "Dungeoneer's Pack", type: "item", description: "Adventuring supplies" },
    ],
    Warlock: [
      { name: "Light Crossbow", type: "weapon", description: "A ranged weapon", damage: "1d8" },
      { name: "Leather Armor", type: "armor", description: "Light armor", armor_bonus: 2 },
      { name: "Arcane Focus", type: "item", description: "Pact token from your patron" },
      { name: "Scholar's Pack", type: "item", description: "Books and supplies" },
    ],
  }

  const items = equipment[characterClass] || equipment["Fighter"]

  for (const item of items) {
    await sql`
      INSERT INTO inventory (player_id, item_name, item_type, description, damage, armor_bonus, is_equipped)
      VALUES (${playerId}, ${item.name}, ${item.type}, ${item.description}, ${item.damage || null}, ${item.armor_bonus || 0}, ${item.type === "weapon" || item.type === "armor"})
    `
  }
}

export async function getPlayer(playerId: string): Promise<Player | null> {
  const [player] = await sql`
    SELECT * FROM players WHERE id = ${playerId}
  `

  if (player && player.spells && typeof player.spells === "string") {
    try {
      player.spells = JSON.parse(player.spells)
    } catch {
      player.spells = []
    }
  }

  return player as Player | null
}

export async function getSessionPlayers(sessionId: string): Promise<Player[]> {
  const players = await sql`
    SELECT * FROM players
    WHERE session_id = ${sessionId}
    ORDER BY created_at ASC
  `

  return players.map((p: Player) => {
    if (p.spells && typeof p.spells === "string") {
      try {
        p.spells = JSON.parse(p.spells as unknown as string)
      } catch {
        p.spells = []
      }
    }
    return p
  }) as Player[]
}

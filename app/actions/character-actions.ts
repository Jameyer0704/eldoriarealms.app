"use server"

import { db } from "@/lib/db/index"
import { players, inventory, gameSessions, user } from "@/lib/db/schema"
import { isGuestEmail } from "@/lib/auth/guest-session"
import { arrivals, firstPort } from "@/lib/game/arrival"
import { readTide } from "@/lib/game/tideglass"
import { requireSignedInAccount, requireAccountUser } from "@/lib/auth"
import type { Player, CharacterClass, CharacterRace, CharacterBackground, CharacterAlignment } from "@/lib/types"
import { revalidatePath } from "next/cache"
import { eq, and } from "drizzle-orm"
import {
  startingHitPoints,
  startingArmorClass,
  abilityScoresWithBonuses,
  spellSlotsForLevel1,
  abilityModifier,
} from "@/lib/game/progression"
import {
  CANONICAL_CLASSES,
  CANONICAL_BACKGROUNDS,
  getStartingLoadout,
  lookupCanonicalItem,
} from "@/lib/game/content"
import type { CanonicalArmor } from "@/lib/game/content"
import { type CharacterMeta, encodeCharacterMeta } from "@/lib/game/character-meta"
import { parseAppearance } from "@/lib/game/appearance"
import { getStoryBackground, getStoryHeart } from "@/lib/game/story-picks"
import { heroNameDecision, kitItems, parseHeroSelection } from "@/lib/content/hero"
import { parseCreateCharacterActionInput } from "@/lib/game/schemas"

interface CreateCharacterData {
  session_id: string
  character_name: string
  character_meta?: CharacterMeta
  character_class: CharacterClass
  character_race: CharacterRace
  background?: CharacterBackground
  alignment?: CharacterAlignment | string
  spells?: string[]
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export async function createCharacter(data: CreateCharacterData): Promise<Player> {
  const { id: userId } = await requireSignedInAccount()

  const nameDecision = heroNameDecision(data.character_name)
  if (nameDecision.blocked || !nameDecision.name) {
    throw new Error("That name can't be used.")
  }
  data = { ...data, character_name: nameDecision.name }

  parseCreateCharacterActionInput(data)

  const player = await db.transaction(tx => createHeroInSeat(tx, userId, data))
  revalidatePath(`/game/${data.session_id}`)
  return player
}

// Keep starting items and hero stats in the same transaction. A retry after
// a lost acknowledgement returns the winning seat without issuing more kit.
async function createHeroInSeat(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  userId: string,
  data: CreateCharacterData,
): Promise<Player> {
  const [existingPlayer] = await tx.select().from(players)
    .where(and(
      eq(players.session_id, data.session_id),
      eq(players.user_id, userId)
    )).for("update")

  if (!existingPlayer) {
    throw new Error("Player not found in this session")
  }
  if (existingPlayer.character_name) return existingPlayer as Player

  // ------------------------------------------------------------------
  // 1. Racial ASI — apply BEFORE computing modifiers / HP / AC
  // ------------------------------------------------------------------
  const classKey = data.character_class.toLowerCase()
  const appearanceLineage = data.character_meta?.appearance?.lineage
  const [campaign] = await tx.select({ memory: gameSessions.story_memory, seats: gameSessions.max_players, owner: gameSessions.owner_user_id })
    .from(gameSessions).where(eq(gameSessions.id, data.session_id))
  const [ownerRow] = campaign?.owner
    ? await tx.select({ email: user.email }).from(user).where(eq(user.id, campaign.owner))
    : []
  const guestOwner = isGuestEmail(ownerRow?.email)
  const campaignStartRegion =
    campaign?.memory && typeof campaign.memory === "object"
      ? (campaign.memory as Record<string, unknown>).startRegion
      : undefined
  const tide =
    campaign?.seats === 1 &&
    campaign.memory?.starterScenarioId === "sunken-court" &&
    campaignStartRegion !== "rivervale"
      ? readTide(campaign.memory.tideglass)
      : undefined
  // Guests always begin at Harbor Docks. Class/lineage arrival ports (high-elf
  // sorcerer -> Tide Observatory) must not relocate a new guest.
  const origin = !guestOwner && tide && !tide.moves.length && !tide.outing && !campaign.memory?.lastTurn
    ? arrivals[firstPort(classKey, appearanceLineage ?? "")] : undefined
  const resolvedRace = data.character_race
  const raceKey = resolvedRace.toLowerCase().replace(/[\s-]/g, "_")
  const metaBg = data.character_meta?.storyBackground
    ? getStoryBackground(data.character_meta.storyBackground).dbBackground
    : data.background
  const metaHeart = data.character_meta?.storyHeart
    ? getStoryHeart(data.character_meta.storyHeart).label
    : data.alignment
  const backgroundKey = (metaBg ?? "Folk Hero").toLowerCase().replace(/[\s-]/g, "_")

  const finalScores = abilityScoresWithBonuses(
    {
      strength: data.strength,
      dexterity: data.dexterity,
      constitution: data.constitution,
      intelligence: data.intelligence,
      wisdom: data.wisdom,
      charisma: data.charisma,
    },
    raceKey,
    classKey,
  )

  // ------------------------------------------------------------------
  // 2. Hit points — use class hit die
  // ------------------------------------------------------------------
  const classDef = CANONICAL_CLASSES[classKey]
  const hitDie = classDef?.hitDie ?? 8
  const maxHp = startingHitPoints(finalScores.constitution, hitDie)

  // ------------------------------------------------------------------
  // 3. Starting equipment + gold
  // ------------------------------------------------------------------
  const loadout = getStartingLoadout(classKey)

  // Derive equippedArmor and hasShield from loaded items for AC calculation
  let equippedBodyArmor: { armorBonus: number; maxDexBonus?: number; category: string } | undefined
  let hasShield = false

  const inventoryRows = loadout.items.map((item) => {
    // Enrich via canonical lookup
    const canonical = lookupCanonicalItem(item.item_name)

    let value_gp = 0
    let weight_lb = 0
    let rarity: string | null = null
    let damage_type: string | null = null
    let properties: Record<string, unknown> | null = null
    let slot: string | null = null

    if (canonical) {
      value_gp = Math.round(canonical.valueGP)
      weight_lb = Math.round(canonical.weight)
      rarity = canonical.rarity

      if (canonical.item_type === "weapon") {
        damage_type = canonical.damageType
        properties = { properties: canonical.properties }
        if (item.is_equipped) slot = "mainhand"
      } else if (canonical.item_type === "armor") {
        const armor = canonical as CanonicalArmor
        if (armor.armorCategory === "shield") {
          if (item.is_equipped) {
            slot = "offhand"
            hasShield = true
          }
        } else {
          if (item.is_equipped) {
            slot = "body"
            equippedBodyArmor = {
              armorBonus: armor.armorBonus,
              maxDexBonus: armor.maxDexBonus,
              category: armor.armorCategory,
            }
          }
          if (armor.stealthDisadvantage) {
            properties = { stealthDisadvantage: true }
          }
        }
      }
    }

    return {
      player_id: existingPlayer.id,
      item_name: item.item_name,
      item_type: item.item_type,
      description: item.description,
      quantity: item.quantity,
      damage: item.damage ?? null,
      armor_bonus: item.armor_bonus,
      is_equipped: item.is_equipped,
      value_gp,
      weight_lb,
      slot,
      rarity,
      damage_type,
      properties: properties as Record<string, unknown> | undefined,
    }
  })

  const hero = parseHeroSelection(data.character_meta?.hero)
  if (hero) {
    const have = new Set(inventoryRows.map((row) => row.item_name.toLowerCase()))
    for (const item of kitItems(hero.kitId)) {
      if (have.has(item.name.toLowerCase())) continue
      have.add(item.name.toLowerCase())
      inventoryRows.push({
        player_id: existingPlayer.id,
        item_name: item.name,
        item_type: item.item_type,
        description: item.description,
        quantity: 1,
        damage: item.item_type === "weapon" ? item.damage : null,
        armor_bonus: item.item_type === "armor" ? item.armorBonus : 0,
        is_equipped: false,
        value_gp: Math.round(item.valueGP),
        weight_lb: Math.round(item.weight),
        slot: null,
        rarity: item.rarity,
        damage_type: item.item_type === "weapon" ? item.damageType : null,
        properties: undefined,
      })
    }
  }

  // Insert all inventory rows (skip if empty)
  if (inventoryRows.length > 0) {
    await tx.insert(inventory).values(inventoryRows)
  }

  // ------------------------------------------------------------------
  // 4. Armor class — use equipped armor from loadout
  // ------------------------------------------------------------------
  const dexMod = abilityModifier(finalScores.dexterity)
  const conMod = abilityModifier(finalScores.constitution)
  const wisMod = abilityModifier(finalScores.wisdom)

  const calculatedArmorClass = startingArmorClass({
    dexMod,
    conMod,
    wisMod,
    charClass: classKey,
    equippedArmor: equippedBodyArmor,
    hasShield,
  })

  // ------------------------------------------------------------------
  // 5. Proficiencies
  // ------------------------------------------------------------------
  const classSavingThrows: string[] = classDef?.savingThrows ?? []

  // Randomly pick skillChoiceCount skills from skillChoicePool
  const skillPool: string[] = classDef?.skillChoicePool ?? []
  const skillChoiceCount: number = classDef?.skillChoiceCount ?? 2
  const shuffled = [...skillPool].sort(() => Math.random() - 0.5)
  const classSkills = shuffled.slice(0, skillChoiceCount)

  // Background skill proficiencies
  const bgDef = CANONICAL_BACKGROUNDS[backgroundKey]
  const bgSkills: string[] = bgDef?.skillProficiencies ?? []

  // Union — avoid duplicates
  const proficientSkills = Array.from(new Set([...classSkills, ...bgSkills]))

  // ------------------------------------------------------------------
  // 6. Spell slots
  // ------------------------------------------------------------------
  const spellSlots = spellSlotsForLevel1(classKey)

  // ------------------------------------------------------------------
  // 7. Update player row
  // ------------------------------------------------------------------
  const [updatedPlayer] = await tx.update(players)
    .set({
      character_name: data.character_name,
      ...(origin ? { location: origin.location } : {}),
      character_class: data.character_class,
      character_race: resolvedRace,
      background: metaBg ?? data.background ?? "Folk Hero",
      alignment: metaHeart ?? data.alignment ?? "Balanced",
      // Post-ASI ability scores
      strength:     finalScores.strength,
      dexterity:    finalScores.dexterity,
      constitution: finalScores.constitution,
      intelligence: finalScores.intelligence,
      wisdom:       finalScores.wisdom,
      charisma:     finalScores.charisma,
      // Derived stats
      hit_points:     maxHp,
      max_hit_points: maxHp,
      armor_class:    calculatedArmorClass,
      gold:           loadout.gold,
      // Proficiencies
      proficient_saves:  classSavingThrows,
      proficient_skills: proficientSkills,
      // Spell slots
      spell_slots:     spellSlots,
      spell_slots_max: spellSlots,
      // Spells from the UI
      spells: data.spells ?? [],
      conditions: data.character_meta
        ? encodeCharacterMeta(existingPlayer.conditions ?? [], data.character_meta)
        : existingPlayer.conditions ?? [],
      updated_at: new Date(),
    })
    .where(eq(players.id, existingPlayer.id))
    .returning()

  if (!updatedPlayer) throw new Error("Hero could not be saved")
  return updatedPlayer as Player
}

// Get all players in a session
export async function getSessionPlayers(session_id: string): Promise<Player[]> {
  const { id: userId } = await requireSignedInAccount()

  const sessionPlayers = await db.select().from(players)
    .where(eq(players.session_id, session_id))
    .orderBy(players.created_at)

  // Access control: the caller must be a participant in — or the owner of — this
  // session. Otherwise anyone who guesses a session id could enumerate its players.
  const isParticipant = sessionPlayers.some((p) => p.user_id === userId)
  if (!isParticipant) {
    const [owned] = await db.select({ id: gameSessions.id }).from(gameSessions)
      .where(and(eq(gameSessions.id, session_id), eq(gameSessions.owner_user_id, userId)))
    if (!owned) {
      throw new Error("You don't have access to this game session")
    }
  }

  return sessionPlayers as Player[]
}

export interface UpdateCharacterAppearanceInput {
  session_id: string
  meta: CharacterMeta
}

export async function updateCharacterAppearance(
  input: UpdateCharacterAppearanceInput,
): Promise<{ ok: true } | { ok: false; code: "NOT_FOUND" | "INVALID_META" }> {
  const { id: userId } = await requireAccountUser()
  const [existingPlayer] = await db
    .select()
    .from(players)
    .where(and(eq(players.session_id, input.session_id), eq(players.user_id, userId)))
  if (!existingPlayer) return { ok: false, code: "NOT_FOUND" }

  const { meta } = input
  if (!meta.pronouns || !meta.hair || !meta.eyes || !meta.style) {
    return { ok: false, code: "INVALID_META" }
  }

  const appearance = meta.appearance ? parseAppearance(meta.appearance) : undefined
  const nextMeta: CharacterMeta = { ...meta }
  if (appearance) nextMeta.appearance = appearance
  else delete nextMeta.appearance

  const patch: Record<string, unknown> = {
    conditions: encodeCharacterMeta(existingPlayer.conditions ?? [], nextMeta),
    updated_at: new Date(),
  }
  await db.update(players).set(patch).where(eq(players.id, existingPlayer.id))
  revalidatePath(`/game/${input.session_id}`)
  return { ok: true }
}

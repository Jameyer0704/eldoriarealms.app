import { z } from "zod"
import {
  CHARACTER_ALIGNMENTS,
  CHARACTER_BACKGROUNDS,
  CHARACTER_CLASSES,
  CHARACTER_RACES,
} from "@/lib/types"

const abilityScoreSchema = z.number().int().min(3).max(20)
export const playerTokenSchema = z.string().trim().min(32).max(256)

export const createGameSessionSchema = z.object({
  sessionName: z.string().trim().min(1).max(80),
  isSinglePlayer: z.boolean().default(false),
})

export const joinGameSessionSchema = z.object({
  sessionId: z.string().uuid(),
  playerName: z.string().trim().min(1).max(80),
  inviteToken: z.string().trim().min(16).max(256).optional(),
})

export const createCharacterSchema = z.object({
  playerToken: playerTokenSchema,
  characterName: z.string().trim().min(1).max(80),
  characterClass: z.enum(CHARACTER_CLASSES),
  characterRace: z.enum(CHARACTER_RACES),
  background: z.enum(CHARACTER_BACKGROUNDS).optional(),
  alignment: z.enum(CHARACTER_ALIGNMENTS).optional(),
  spells: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  strength: abilityScoreSchema,
  dexterity: abilityScoreSchema,
  constitution: abilityScoreSchema,
  intelligence: abilityScoreSchema,
  wisdom: abilityScoreSchema,
  charisma: abilityScoreSchema,
})

export const playerActionSchema = z.object({
  sessionId: z.string().uuid(),
  playerToken: playerTokenSchema,
  action: z.string().trim().min(1).max(2000),
  nsfwMode: z.boolean().default(false),
})

export const playerSessionAccessSchema = z.object({
  sessionId: z.string().uuid(),
  playerToken: playerTokenSchema,
})

export const readyStateSchema = playerSessionAccessSchema.extend({
  isReady: z.boolean(),
})

import { z } from "zod"

export const contentModeSchema = z.enum(["standard", "mature"])

export const gameMechanicSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("xp"),
    playerId: z.string().uuid(),
    amount: z.number().int().min(1).max(10000),
  }),
  z.object({
    type: z.literal("damage"),
    playerId: z.string().uuid(),
    amount: z.number().int().min(1).max(1000),
  }),
  z.object({
    type: z.literal("healing"),
    playerId: z.string().uuid(),
    amount: z.number().int().min(1).max(1000),
  }),
  z.object({
    type: z.literal("gold"),
    playerId: z.string().uuid(),
    amount: z.number().int().min(-100000).max(100000),
  }),
  z.object({
    type: z.literal("location"),
    playerId: z.string().uuid(),
    location: z.string().min(1).max(255),
  }),
])

export const diceRequestSchema = z.object({
  dice: z.string().regex(/^\d*d\d+$/i),
  modifier: z.number().int().min(-100).max(100).default(0),
  purpose: z.string().min(1).max(120),
  dc: z.number().int().min(1).max(60).optional(),
})

export const gameEngineResultSchema = z.object({
  narration: z.string().min(1).max(8000),
  choices: z.array(z.string().min(1).max(240)).max(6).default([]),
  diceRequest: diceRequestSchema.optional(),
  mechanics: z.array(gameMechanicSchema).default([]),
  safetyFlags: z.array(z.string().min(1).max(80)).default([]),
})

export type ContentMode = z.infer<typeof contentModeSchema>
export type GameMechanic = z.infer<typeof gameMechanicSchema>
export type DiceRequest = z.infer<typeof diceRequestSchema>
export type GameEngineResult = z.infer<typeof gameEngineResultSchema>


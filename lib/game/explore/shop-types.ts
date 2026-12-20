import { z } from "zod"
import { timeOfDaySchema } from "@/lib/game/explore/schema"

export const shopStockLineSchema = z.object({
  itemId: z.string().min(1),
  qty: z.union([z.literal("unlimited"), z.number().int().positive()]),
  restockDays: z.number().int().positive().optional(),
})

export const shopDefSchema = z.object({
  id: z.string().min(1),
  locationId: z.string().min(1),
  merchantNpcId: z.string().nullable(),
  stock: z.array(shopStockLineSchema).min(1),
  buyMultiplier: z.number().positive(),
  sellMultiplier: z.number().positive(),
  openTimes: z.array(timeOfDaySchema).min(1),
})

export const shopCatalogFileSchema = z.object({
  schema: z.literal(1),
  shops: z.array(shopDefSchema),
})

export type ShopStockLine = z.infer<typeof shopStockLineSchema>
export type ShopDef = z.infer<typeof shopDefSchema>
export type ShopCatalogFile = z.infer<typeof shopCatalogFileSchema>

/** Persisted under `story_memory.explore.shops[shopId]`. */
export interface ShopSessionState {
  finiteStock: Record<string, number>
  restockedOnDay: number
}
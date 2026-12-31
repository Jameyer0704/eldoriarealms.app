import { z } from "zod"
import type { LevelDef } from "@/lib/world3d/types"

const vec3 = z.tuple([z.number(), z.number(), z.number()])

export const levelDefSchema = z.object({
  locationId: z.string().min(1),
  name: z.string().min(1),
  ground: z.object({
    modelId: z.string().optional(),
    size: z.tuple([z.number().positive(), z.number().positive()]),
    material: z.string().optional(),
  }),
  props: z.array(
    z.object({
      modelId: z.string().min(1),
      position: vec3,
      rotationY: z.number().optional(),
      scale: z.number().positive().optional(),
    }),
  ),
  spawn: vec3,
  exits: z.array(
    z.object({
      id: z.string().min(1),
      toLocationId: z.string().min(1),
      label: z.string().min(1),
      position: vec3,
      radius: z.number().positive(),
    }),
  ),
  hotspots: z.array(
    z.object({
      id: z.string().min(1),
      kind: z.enum(["npc", "item", "examine", "door"]),
      refId: z.string().min(1),
      label: z.string().min(1),
      position: vec3,
      radius: z.number().positive(),
    }),
  ),
  ambient: z.object({
    defaultTime: z.enum(["dawn", "day", "dusk", "night"]),
    defaultWeather: z.enum(["clear", "fog", "rain", "storm"]),
    palette: z.string().optional(),
  }),
  bounds: z.object({
    min: vec3,
    max: vec3,
  }),
})

export function parseLevelDef(input: unknown): LevelDef {
  return levelDefSchema.parse(input) as LevelDef
}

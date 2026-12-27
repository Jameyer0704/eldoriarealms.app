import type { WalkDirection } from "@/lib/world2d/constants"
import type { SpriteSheetGrid } from "@/lib/world2d/models/characters/sheet-grid"

export const CHARACTER_LAYER_ORDER = [
  "hair-back",
  "body",
  "outfit",
  "accessory",
  "hair-front",
] as const

export type CharacterLayerSlot = (typeof CHARACTER_LAYER_ORDER)[number]

export type CharacterAnimName = "idle" | "walk" | "attack" | "hurt" | "death"

export type CharacterBodyBase = "feminine" | "masculine" | "androgynous"

export type CharacterLayerRef = {
  slot: CharacterLayerSlot
  id: string
}

export type CharacterAnimSheet = SpriteSheetGrid & {
  framesPerDirection: number
  frameRate: number
  repeat: number
}

export type CharacterModel = {
  id: string
  aliases: readonly string[]
  name: string
  age: number
  adult: true
  romanceable: boolean
  role: "player" | "npc"
  body: {
    base: CharacterBodyBase
    skinTone: string
  }
  hair: {
    style: string
    color: string
  }
  outfitLayers: readonly CharacterLayerRef[]
  accessories: readonly CharacterLayerRef[]
  frame: {
    width: number
    height: number
    originX: number
    originY: number
    scale: number
    feetY: number
  }
  sheets: Record<CharacterAnimName, CharacterAnimSheet>
  slice: boolean
}

export type CharacterCombatHook = "attack" | "hurt" | "death"

export type CharacterSpawnPose = {
  facing?: WalkDirection
}

/** Engine-agnostic creature model contracts. No renderer imports. */

export const CREATURE_DIRECTIONS = ["down", "left", "right", "up"] as const
export type CreatureDirection = (typeof CREATURE_DIRECTIONS)[number]

export const CREATURE_ANIMS = ["idle", "move", "attack", "hurt", "death"] as const
export type CreatureAnimName = (typeof CREATURE_ANIMS)[number]

export type CreatureAnimDef = {
  key: string
  frames: number[]
  frameRate: number
  repeat: number
}

export type CreatureModel = {
  id: string
  displayName: string
  sheetUrl: string
  textureKey: string
  frameWidth: number
  frameHeight: number
  columns: number
  origin: { x: number; y: number }
  displayScale: number
  footprint: { width: number; height: number }
  anims: Record<CreatureAnimName, Record<CreatureDirection, CreatureAnimDef>>
}

export type HitFlashSample = {
  tint: number
  alpha: number
  done: boolean
}

export type KnockbackSample = {
  dx: number
  dy: number
  done: boolean
}

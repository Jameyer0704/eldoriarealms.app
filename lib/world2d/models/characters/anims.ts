import { WALK_DIRECTIONS, type WalkDirection } from "@/lib/world2d/constants"
import type {
  CharacterAnimName,
  CharacterAnimSheet,
  CharacterModel,
} from "@/lib/world2d/models/characters/types"

export const WORLD2D_FRAME_WIDTH = 64
export const WORLD2D_FRAME_HEIGHT = 96
export const WORLD2D_SPRITE_SCALE = 0.5
export const WORLD2D_SPRITE_ORIGIN = { x: 0.5, y: 1 } as const
export const WORLD2D_FEET_Y = 93

export const WORLD2D_WALK_FRAMES = 8
export const WORLD2D_IDLE_FRAMES = 4
export const WORLD2D_ATTACK_FRAMES = 4
export const WORLD2D_HURT_FRAMES = 2
export const WORLD2D_DEATH_FRAMES = 4

export const WORLD2D_SHEET_LAYOUT: Record<
  CharacterAnimName,
  { framesPerDirection: number; frameRate: number; repeat: number }
> = {
  idle: { framesPerDirection: WORLD2D_IDLE_FRAMES, frameRate: 4, repeat: -1 },
  walk: { framesPerDirection: WORLD2D_WALK_FRAMES, frameRate: 10, repeat: -1 },
  attack: { framesPerDirection: WORLD2D_ATTACK_FRAMES, frameRate: 12, repeat: 0 },
  hurt: { framesPerDirection: WORLD2D_HURT_FRAMES, frameRate: 8, repeat: 0 },
  death: { framesPerDirection: WORLD2D_DEATH_FRAMES, frameRate: 6, repeat: 0 },
}


export function world2dSheetGrid(
  characterId: string,
  anim: CharacterAnimName,
): CharacterAnimSheet {
  const layout = WORLD2D_SHEET_LAYOUT[anim]
  // Kael v3e: costume darkened ~20% toward his own deep tones; originals stay on disk.
  const sheet = characterId === "kael-thornmantle" ? `${anim}-v3e` : anim
  return {
    src: `/game/sprites/characters/${characterId}/${sheet}.png`,
    cols: layout.framesPerDirection,
    rows: WALK_DIRECTIONS.length,
    frameW: WORLD2D_FRAME_WIDTH,
    frameH: WORLD2D_FRAME_HEIGHT,
    framesPerDirection: layout.framesPerDirection,
    frameRate: layout.frameRate,
    repeat: layout.repeat,
  }
}

export function directionRow(facing: WalkDirection): number {
  const row = WALK_DIRECTIONS.indexOf(facing)
  return row < 0 ? 0 : row
}

export function framesForDirection(
  sheet: CharacterAnimSheet,
  facing: WalkDirection,
): number[] {
  // One-row idle sheets store one pose per direction across columns.
  if (sheet.rows === 1) {
    return [directionRow(facing)]
  }
  const start = directionRow(facing) * sheet.cols
  return Array.from({ length: sheet.framesPerDirection }, (_, index) => start + index)
}

export function characterAnimKey(
  characterId: string,
  anim: CharacterAnimName,
  facing: WalkDirection,
): string {
  return `${characterId}-${anim}-${facing}`
}

export function characterTextureKey(characterId: string, anim: CharacterAnimName): string {
  return `${characterId}-${anim}`
}

type AnimManagerLike = {
  exists: (key: string) => boolean
  create: (config: {
    key: string
    frames: Array<{ key: string; frame: number }>
    frameRate: number
    repeat: number
  }) => unknown
}

export function createCharacterAnimations(anims: AnimManagerLike, model: CharacterModel): void {
  for (const anim of Object.keys(model.sheets) as CharacterAnimName[]) {
    const sheet = model.sheets[anim]
    const texture = characterTextureKey(model.id, anim)
    for (const facing of WALK_DIRECTIONS) {
      const key = characterAnimKey(model.id, anim, facing)
      if (anims.exists(key)) continue
      anims.create({
        key,
        frames: framesForDirection(sheet, facing).map((frame) => ({ key: texture, frame })),
        frameRate: sheet.frameRate,
        repeat: sheet.repeat,
      })
    }
  }
}

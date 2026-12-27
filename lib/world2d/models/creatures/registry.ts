import {
  CREATURE_ANIMS,
  CREATURE_DIRECTIONS,
  type CreatureAnimDef,
  type CreatureAnimName,
  type CreatureDirection,
  type CreatureModel,
} from "./types"

export const CREATURE_FRAME_PX = 96
export const CREATURE_SHEET_COLUMNS = 4
export const CREATURE_FRAMES_PER_ANIM = 4
export const CREATURE_DISPLAY_SCALE = 0.5
export const CREATURE_ORIGIN = { x: 0.5, y: 1 } as const

const FRAME_RATES: Record<CreatureAnimName, number> = {
  idle: 4,
  move: 8,
  attack: 10,
  hurt: 10,
  death: 8,
}

const REPEATS: Record<CreatureAnimName, number> = {
  idle: -1,
  move: -1,
  attack: 0,
  hurt: 0,
  death: 0,
}

export function creatureAnimKey(id: string, anim: CreatureAnimName, facing: CreatureDirection): string {
  return `creature-${id}-${anim}-${facing}`
}

export function creatureFrameIndex(
  facing: CreatureDirection,
  anim: CreatureAnimName,
  frame: number,
): number {
  const dir = CREATURE_DIRECTIONS.indexOf(facing)
  const animIndex = CREATURE_ANIMS.indexOf(anim)
  const row = dir * CREATURE_ANIMS.length + animIndex
  return row * CREATURE_SHEET_COLUMNS + frame
}

function buildAnims(id: string): CreatureModel["anims"] {
  const anims = {} as CreatureModel["anims"]
  for (const anim of CREATURE_ANIMS) {
    const byDir = {} as Record<CreatureDirection, CreatureAnimDef>
    for (const facing of CREATURE_DIRECTIONS) {
      byDir[facing] = {
        key: creatureAnimKey(id, anim, facing),
        frames: [0, 1, 2, 3].map((frame) => creatureFrameIndex(facing, anim, frame)),
        frameRate: FRAME_RATES[anim],
        repeat: REPEATS[anim],
      }
    }
    anims[anim] = byDir
  }
  return anims
}

function model(id: string, displayName: string, footprint: { width: number; height: number }): CreatureModel {
  return {
    id,
    displayName,
    sheetUrl: `/game/sprites/creatures/${id}.png`,
    textureKey: `creature-${id}`,
    frameWidth: CREATURE_FRAME_PX,
    frameHeight: CREATURE_FRAME_PX,
    columns: CREATURE_SHEET_COLUMNS,
    origin: CREATURE_ORIGIN,
    displayScale: CREATURE_DISPLAY_SCALE,
    footprint,
    anims: buildAnims(id),
  }
}

/** Slice roster. Extra creatures land after the slice PR. */
export const CREATURE_MODELS: readonly CreatureModel[] = [
  model("wolf", "Rivervale wolf", { width: 28, height: 16 }),
  model("goblin", "Whisperwood goblin", { width: 20, height: 14 }),
]

const BY_ID = new Map(CREATURE_MODELS.map((entry) => [entry.id, entry]))

export function listCreatureModels(): readonly CreatureModel[] {
  return CREATURE_MODELS
}

export function getCreatureModel(id: string): CreatureModel | undefined {
  return BY_ID.get(id.trim().toLowerCase())
}

export function creatureSheetUrls(): string[] {
  return CREATURE_MODELS.map((entry) => entry.sheetUrl)
}

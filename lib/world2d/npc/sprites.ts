import {
  ART_SPRITE_SCALE,
  WALK_DIRECTIONS,
  WALK_FRAME_HEIGHT,
  WALK_FRAME_WIDTH,
  WALK_FRAMES_PER_DIRECTION,
  type WalkDirection,
} from "@/lib/world2d/constants"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { spritesV1CharacterForNpc } from "@/lib/world2d/sprites-v1"

export const NPC_SPRITE_BASE = "/world/sprites/npc"

export type NpcSheetKey =
  | "mira"
  | "doran"
  | "selene"
  | "npc-gran-hesk"
  | "npc-prior-aldrin"
  | "npc-seraphine-dumont"

const NPC_SHEET_BY_ID: Record<string, NpcSheetKey> = {
  "ysra-venn": "mira",
  mira: "mira",
  "orren-vale": "doran",
  doran: "doran",
  "nerissa-tide": "selene",
  selene: "selene",
  "gran-hesk": "npc-gran-hesk",
  "npc-gran-hesk": "npc-gran-hesk",
  "prior-aldrin": "npc-prior-aldrin",
  "npc-prior-aldrin": "npc-prior-aldrin",
  "seraphine-dumont": "npc-seraphine-dumont",
  "npc-seraphine-dumont": "npc-seraphine-dumont",
}

export const NPC_SHEET_FILES: Record<NpcSheetKey, { walk: string; idle: string }> = {
  mira: { walk: "mira-walk.png", idle: "mira-idle.png" },
  doran: { walk: "doran-walk.png", idle: "doran-idle.png" },
  selene: { walk: "selene-walk.png", idle: "selene-idle.png" },
  "npc-gran-hesk": { walk: "npc-gran-hesk-walk.png", idle: "npc-gran-hesk-idle.png" },
  "npc-prior-aldrin": { walk: "npc-prior-aldrin-walk.png", idle: "npc-prior-aldrin-idle.png" },
  "npc-seraphine-dumont": {
    walk: "npc-seraphine-dumont-walk.png",
    idle: "npc-seraphine-dumont-idle.png",
  },
}

export function npcSheetKeyFor(npcId: string, spriteProp?: string): NpcSheetKey | null {
  const sprite = (spriteProp ?? "").trim().toLowerCase()
  if (sprite && sprite in NPC_SHEET_FILES) return sprite as NpcSheetKey
  if (sprite && NPC_SHEET_BY_ID[sprite]) return NPC_SHEET_BY_ID[sprite]!
  const id = canonicalNpcId(npcId)
  if (NPC_SHEET_BY_ID[id]) return NPC_SHEET_BY_ID[id]!
  const v1 = spritesV1CharacterForNpc(npcId)
  if (v1 === "mira" || v1 === "doran" || v1 === "selene") return v1
  return null
}

export function npcWalkTextureKey(sheet: NpcSheetKey): string {
  return `${sheet}-walk`
}

export function npcIdleTextureKey(sheet: NpcSheetKey): string {
  return `${sheet}-idle`
}

export function npcWalkAnimKey(sheet: string, facing: WalkDirection): string {
  return `${sheet}-walk-${facing}`
}

export function npcIdleAnimKey(sheet: string, facing: WalkDirection): string {
  return `${sheet}-idle-${facing}`
}

export function npcSheetUrl(file: string): string {
  return `${NPC_SPRITE_BASE}/${file}`
}

const DIR_ROW: Record<WalkDirection, number> = { down: 0, left: 1, right: 2, up: 3 }
const IDLE_COL: Record<WalkDirection, number> = { down: 0, left: 1, right: 2, up: 3 }

export type AnimFrame = { key: string; frame: number }

export type NpcAnimDef = {
  key: string
  frames: AnimFrame[]
  frameRate: number
  repeat: number
}

/** Walk: 4 frames per direction. Idle: 4-frame cycle of the authored pose (sheet has 1 pose/dir). */
export function npcAnimationDefs(sheet: NpcSheetKey): NpcAnimDef[] {
  const walkTex = npcWalkTextureKey(sheet)
  const idleTex = npcIdleTextureKey(sheet)
  const out: NpcAnimDef[] = []
  for (const dir of WALK_DIRECTIONS) {
    const row = DIR_ROW[dir]
    const walkFrames: AnimFrame[] = []
    for (let i = 0; i < WALK_FRAMES_PER_DIRECTION; i++) {
      walkFrames.push({ key: walkTex, frame: row * WALK_FRAMES_PER_DIRECTION + i })
    }
    out.push({ key: npcWalkAnimKey(sheet, dir), frames: walkFrames, frameRate: 8, repeat: -1 })
    const pose = IDLE_COL[dir]
    const idleFrames: AnimFrame[] = Array.from({ length: WALK_FRAMES_PER_DIRECTION }, () => ({
      key: idleTex,
      frame: pose,
    }))
    out.push({ key: npcIdleAnimKey(sheet, dir), frames: idleFrames, frameRate: 4, repeat: -1 })
  }
  return out
}

export const NPC_SPRITE_DISPLAY = {
  scale: ART_SPRITE_SCALE,
  originX: 0.5,
  originY: 1,
  frameWidth: WALK_FRAME_WIDTH,
  frameHeight: WALK_FRAME_HEIGHT,
} as const

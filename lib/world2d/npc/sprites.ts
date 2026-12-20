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

/** Named Rivervale + Harbor NPCs with dedicated walk/idle sheets. */
export const NAMED_NPC_IDS = [
  "kael-thornmantle",
  "isyra-vale",
  "tomas-briar",
  "ysra-venn",
  "orren-vale",
  "miri-lark",
  "cael-maren",
  "mara",
  "corwin-tamsell",
  "nerissa-tide",
  "pell-ashby",
  "nyx-arden",
  "dame-ilsa-brennick",
  "gran-hesk",
  "prior-aldrin",
  "seraphine-dumont",
] as const

export type NamedNpcId = (typeof NAMED_NPC_IDS)[number]

/** sprites-v1.2: 13 remaining NPCs; walk and idle are both 4×4 grids. Pell uses the v1.3 woman sheets on the same layout. */
export const SPRITES_V12_NPC_IDS = [
  "kael-thornmantle",
  "isyra-vale",
  "tomas-briar",
  "ysra-venn",
  "orren-vale",
  "miri-lark",
  "cael-maren",
  "mara",
  "corwin-tamsell",
  "nerissa-tide",
  "pell-ashby",
  "nyx-arden",
  "dame-ilsa-brennick",
] as const

export type NpcSheetKey =
  | "mira"
  | "doran"
  | "selene"
  | "npc-gran-hesk"
  | "npc-prior-aldrin"
  | "npc-seraphine-dumont"
  | "npc-kael-thornmantle"
  | "npc-isyra-vale"
  | "npc-tomas-briar"
  | "npc-ysra-venn"
  | "npc-orren-vale"
  | "npc-miri-lark"
  | "npc-cael-maren"
  | "npc-mara"
  | "npc-corwin-tamsell"
  | "npc-nerissa-tide"
  | "npc-pell-ashby"
  | "npc-nyx-arden"
  | "npc-dame-ilsa-brennick"

const V12_IDLE_GRID = new Set<NpcSheetKey>(
  SPRITES_V12_NPC_IDS.map((id) => `npc-${id}` as NpcSheetKey),
)

/** sprites-v1.4: 4-frame idle grids for the sheets that used to be 1 pose per direction. */
export const SPRITES_V14_IDLE_SHEETS = [
  "mira",
  "doran",
  "selene",
  "npc-gran-hesk",
  "npc-prior-aldrin",
  "npc-seraphine-dumont",
] as const satisfies readonly NpcSheetKey[]

const V14_IDLE_GRID = new Set<NpcSheetKey>(SPRITES_V14_IDLE_SHEETS)

function sheetFiles(sheet: NpcSheetKey): { walk: string; idle: string } {
  return { walk: `${sheet}-walk.png`, idle: `${sheet}-idle.png` }
}

export const NPC_SHEET_FILES: Record<NpcSheetKey, { walk: string; idle: string }> = {
  mira: { walk: "mira-walk.png", idle: "mira-idle.png" },
  doran: { walk: "doran-walk.png", idle: "doran-idle.png" },
  selene: { walk: "selene-walk.png", idle: "selene-idle.png" },
  "npc-gran-hesk": sheetFiles("npc-gran-hesk"),
  "npc-prior-aldrin": sheetFiles("npc-prior-aldrin"),
  "npc-seraphine-dumont": sheetFiles("npc-seraphine-dumont"),
  "npc-kael-thornmantle": sheetFiles("npc-kael-thornmantle"),
  "npc-isyra-vale": sheetFiles("npc-isyra-vale"),
  "npc-tomas-briar": sheetFiles("npc-tomas-briar"),
  "npc-ysra-venn": sheetFiles("npc-ysra-venn"),
  "npc-orren-vale": sheetFiles("npc-orren-vale"),
  "npc-miri-lark": sheetFiles("npc-miri-lark"),
  "npc-cael-maren": sheetFiles("npc-cael-maren"),
  "npc-mara": sheetFiles("npc-mara"),
  "npc-corwin-tamsell": sheetFiles("npc-corwin-tamsell"),
  "npc-nerissa-tide": sheetFiles("npc-nerissa-tide"),
  "npc-pell-ashby": sheetFiles("npc-pell-ashby"),
  "npc-nyx-arden": sheetFiles("npc-nyx-arden"),
  "npc-dame-ilsa-brennick": sheetFiles("npc-dame-ilsa-brennick"),
}

const NPC_SHEET_BY_ID: Record<string, NpcSheetKey> = {
  mira: "mira",
  doran: "doran",
  selene: "selene",
}

for (const id of NAMED_NPC_IDS) {
  const sheet = `npc-${id}` as NpcSheetKey
  NPC_SHEET_BY_ID[id] = sheet
  NPC_SHEET_BY_ID[sheet] = sheet
}

const STAND_IN_SPRITES = new Set(["mira", "doran", "selene", "npc-marker"])

export function npcSheetKeyFor(npcId: string, spriteProp?: string): NpcSheetKey | null {
  const id = canonicalNpcId(npcId)
  const dedicated = NPC_SHEET_BY_ID[id]
  if (dedicated && dedicated.startsWith("npc-")) return dedicated
  const sprite = (spriteProp ?? "").trim().toLowerCase()
  if (sprite && !STAND_IN_SPRITES.has(sprite) && sprite in NPC_SHEET_FILES) return sprite as NpcSheetKey
  if (sprite && !STAND_IN_SPRITES.has(sprite) && NPC_SHEET_BY_ID[sprite]) return NPC_SHEET_BY_ID[sprite]!
  const spriteCanon = sprite && !STAND_IN_SPRITES.has(sprite) ? canonicalNpcId(sprite) : ""
  if (spriteCanon && NPC_SHEET_BY_ID[spriteCanon]?.startsWith("npc-")) return NPC_SHEET_BY_ID[spriteCanon]!
  if (dedicated) return dedicated
  if (sprite && sprite in NPC_SHEET_FILES) return sprite as NpcSheetKey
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
  if (file.startsWith("npc-pell-ashby-")) return `/world/sprites/v1.3/${file}`
  const idleSheet = file.replace(/-idle\.png$/, "") as NpcSheetKey
  if (file.endsWith("-idle.png") && V14_IDLE_GRID.has(idleSheet)) {
    return `/world/sprites/v1.4/${file}`
  }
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

export function npcIdleUsesGrid(sheet: NpcSheetKey): boolean {
  return V12_IDLE_GRID.has(sheet) || V14_IDLE_GRID.has(sheet)
}

/**
 * Walk: 4 frames per direction.
 * Idle: v1.2 sheets use 4 breathing frames per direction; v1/v1.1 idle sheets
 * have 1 pose per direction, repeated across the 4-frame cycle.
 */
export function npcAnimationDefs(sheet: NpcSheetKey): NpcAnimDef[] {
  const walkTex = npcWalkTextureKey(sheet)
  const idleTex = npcIdleTextureKey(sheet)
  const idleGrid = npcIdleUsesGrid(sheet)
  const out: NpcAnimDef[] = []
  for (const dir of WALK_DIRECTIONS) {
    const row = DIR_ROW[dir]
    const walkFrames: AnimFrame[] = []
    for (let i = 0; i < WALK_FRAMES_PER_DIRECTION; i++) {
      walkFrames.push({ key: walkTex, frame: row * WALK_FRAMES_PER_DIRECTION + i })
    }
    out.push({ key: npcWalkAnimKey(sheet, dir), frames: walkFrames, frameRate: 8, repeat: -1 })
    const idleFrames: AnimFrame[] = []
    if (idleGrid) {
      for (let i = 0; i < WALK_FRAMES_PER_DIRECTION; i++) {
        idleFrames.push({ key: idleTex, frame: row * WALK_FRAMES_PER_DIRECTION + i })
      }
    } else {
      const pose = IDLE_COL[dir]
      for (let i = 0; i < WALK_FRAMES_PER_DIRECTION; i++) {
        idleFrames.push({ key: idleTex, frame: pose })
      }
    }
    out.push({
      key: npcIdleAnimKey(sheet, dir),
      frames: idleFrames,
      frameRate: idleGrid ? 3 : 4,
      repeat: -1,
    })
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

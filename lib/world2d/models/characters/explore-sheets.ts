import {
  sheetBackgroundMetrics,
  type SpriteSheetGrid,
  type SheetCell,
} from "@/lib/world2d/models/characters/sheet-grid"

export type ExploreSpriteFacing = "down" | "up" | "left" | "right"

export type ExploreSheetLayout = {
  idle: SpriteSheetGrid
  walk: SpriteSheetGrid
  idleCell: Record<ExploreSpriteFacing, SheetCell>
  walkCell: Record<ExploreSpriteFacing, SheetCell>
  mirrorLeft: boolean
}

export const EXPLORE_SPRITE_FRAME = { frameW: 160, frameH: 192 } as const
const EXPLORE_FRAME = EXPLORE_SPRITE_FRAME

function grid(src: string, cols: number, rows: number): SpriteSheetGrid {
  return { src, cols, rows, ...EXPLORE_FRAME }
}

const PLAYER_IDLE_CELLS: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 0, row: 0 },
  left: { col: 1, row: 0 },
  right: { col: 2, row: 0 },
  up: { col: 3, row: 0 },
}

/** 5x4 walk sheet rows: down, three-quarter, side, back. Column 0 is the rest pose. */
const PLAYER_WALK_CELLS: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 1, row: 0 },
  left: { col: 1, row: 2 },
  right: { col: 1, row: 2 },
  up: { col: 1, row: 3 },
}

const YSRA_IDLE_CELLS: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 0, row: 0 },
  right: { col: 1, row: 0 },
  left: { col: 2, row: 0 },
  up: { col: 0, row: 0 },
}

/** 5x3 NPC sheets: row 0 down, row 1 three-quarter, row 2 side profile. Column 0 is idle. */
const NPC_FIVE_BY_THREE_IDLE: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 0, row: 0 },
  right: { col: 0, row: 1 },
  left: { col: 0, row: 2 },
  up: { col: 0, row: 0 },
}

const NPC_FIVE_BY_THREE_WALK: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 1, row: 0 },
  right: { col: 1, row: 1 },
  left: { col: 1, row: 2 },
  up: { col: 1, row: 0 },
}

function npcFiveByThree(stem: string): ExploreSheetLayout {
  const src = `/images/eldoria/cartoon/explore/sprites/${stem}-sheet.webp`
  const sheet = grid(src, 5, 3)
  return {
    idle: sheet,
    walk: sheet,
    idleCell: NPC_FIVE_BY_THREE_IDLE,
    walkCell: NPC_FIVE_BY_THREE_WALK,
    mirrorLeft: true,
  }
}

/**
 * Classic Explore DOM sheets. Grids are measured from the shipped files:
 * - avatar idle 640x192 = 4x1
 * - avatar walk 800x768 = 5x4
 * - ysra idle 480x192 = 3x1
 * - ysra walk and every other npc-*-sheet.webp 800x576 = 5x3
 */
export const EXPLORE_SPRITE_SHEETS = {
  "avatar-player": {
    idle: grid("/images/eldoria/cartoon/explore/sprites/avatar-player-sample-sheet.webp", 4, 1),
    walk: grid("/images/eldoria/cartoon/explore/sprites/avatar-player-sample-anim-sheet.webp", 5, 4),
    idleCell: PLAYER_IDLE_CELLS,
    walkCell: PLAYER_WALK_CELLS,
    mirrorLeft: true,
  },
  "npc-ysra-venn": {
    idle: grid("/images/eldoria/cartoon/explore/sprites/npc-ysra-venn-sheet.webp", 3, 1),
    walk: grid("/images/eldoria/cartoon/explore/sprites/npc-ysra-venn-anim-sheet.webp", 5, 3),
    idleCell: YSRA_IDLE_CELLS,
    walkCell: NPC_FIVE_BY_THREE_WALK,
    mirrorLeft: true,
  },
  "npc-orren-vale": npcFiveByThree("npc-orren-vale"),
  "npc-miri": npcFiveByThree("npc-miri"),
  "npc-cael-maren": npcFiveByThree("npc-cael-maren"),
  "npc-nerissa-solis": npcFiveByThree("npc-nerissa-solis"),
  "npc-corwin-tamsell": npcFiveByThree("npc-corwin-tamsell"),
  "npc-pell-ashby": npcFiveByThree("npc-pell-ashby"),
  "npc-mara": npcFiveByThree("npc-mara"),
  "npc-nyx-arden": npcFiveByThree("npc-nyx-arden"),
  "npc-dame-ilsa-brennick": npcFiveByThree("npc-dame-ilsa-brennick"),
} as const satisfies Record<string, ExploreSheetLayout>

export type ExploreSpriteSheet = keyof typeof EXPLORE_SPRITE_SHEETS

export function getExploreSpriteSheet(id: string): ExploreSheetLayout | null {
  if (id in EXPLORE_SPRITE_SHEETS) {
    return EXPLORE_SPRITE_SHEETS[id as ExploreSpriteSheet]
  }
  return null
}

export function listExploreSpriteSheets(): Array<{ id: ExploreSpriteSheet; layout: ExploreSheetLayout }> {
  return (Object.keys(EXPLORE_SPRITE_SHEETS) as ExploreSpriteSheet[]).map((id) => ({
    id,
    layout: EXPLORE_SPRITE_SHEETS[id],
  }))
}

export function exploreSpritePaint(
  sheet: ExploreSpriteSheet,
  facing: ExploreSpriteFacing,
  walking: boolean,
  displayHeightPx: number,
) {
  const layout = EXPLORE_SPRITE_SHEETS[sheet]
  const grid = walking ? layout.walk : layout.idle
  const cell = walking ? layout.walkCell[facing] : layout.idleCell[facing]
  const metrics = sheetBackgroundMetrics(grid, cell, displayHeightPx)
  const mirror = facing === "left" && layout.mirrorLeft
  return { grid, cell, metrics, mirror }
}

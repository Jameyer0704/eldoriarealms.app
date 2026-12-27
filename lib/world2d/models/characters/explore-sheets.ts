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
  walkFrameCount: number
  mirrorLeft: boolean
}

export const EXPLORE_SPRITE_FRAME = { frameW: 160, frameH: 192 } as const
const EXPLORE_FRAME = EXPLORE_SPRITE_FRAME

function grid(src: string, cols: number, rows: number): SpriteSheetGrid {
  return { src, cols, rows, ...EXPLORE_FRAME }
}

/** 5x4 Harbor v2.1 sheets: row 0 down, row 1 left, row 2 right, row 3 up. Col 0 idle, cols 1..4 walk. */
const V21_IDLE_CELLS: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 0, row: 0 },
  left: { col: 0, row: 1 },
  right: { col: 0, row: 2 },
  up: { col: 0, row: 3 },
}

const V21_WALK_CELLS: Record<ExploreSpriteFacing, SheetCell> = {
  down: { col: 1, row: 0 },
  left: { col: 1, row: 1 },
  right: { col: 1, row: 2 },
  up: { col: 1, row: 3 },
}

function harborV21Sheet(stem: string, version = "v2.3"): ExploreSheetLayout {
  const src = `/images/eldoria/cartoon/explore/sprites/${stem}-${version}-sheet.webp`
  const sheet = grid(src, 5, 4)
  return {
    idle: sheet,
    walk: sheet,
    idleCell: V21_IDLE_CELLS,
    walkCell: V21_WALK_CELLS,
    walkFrameCount: 4,
    mirrorLeft: false,
  }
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
    walkFrameCount: 4,
    mirrorLeft: true,
  }
}

/**
 * Classic Explore DOM sheets. Grids are measured from the shipped files:
 * - Harbor Docks v2.1 cast (player, Ysra, Orren, Corwin): 800x768 = 5x4 (row 0 down, 1 left, 2 right, 3 up)
 * - Other npc-*-sheet.webp: 800x576 = 5x3
 */
export const EXPLORE_SPRITE_SHEETS = {
  "avatar-player": harborV21Sheet("avatar-player-sample", "v2.3"),
  "npc-ysra-venn": harborV21Sheet("npc-ysra-venn"),
  "npc-orren-vale": harborV21Sheet("npc-orren-vale"),
  "npc-miri": npcFiveByThree("npc-miri"),
  "npc-cael-maren": npcFiveByThree("npc-cael-maren"),
  "npc-nerissa-solis": npcFiveByThree("npc-nerissa-solis"),
  "npc-corwin-tamsell": harborV21Sheet("npc-corwin-tamsell"),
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
  walkFrame = 0,
) {
  const layout = EXPLORE_SPRITE_SHEETS[sheet]
  const grid = walking ? layout.walk : layout.idle
  const baseCell = walking ? layout.walkCell[facing] : layout.idleCell[facing]
  const stepCount = Math.max(1, layout.walkFrameCount)
  const cell: SheetCell = walking
    ? { col: baseCell.col + (((walkFrame % stepCount) + stepCount) % stepCount), row: baseCell.row }
    : baseCell
  const metrics = sheetBackgroundMetrics(grid, cell, displayHeightPx)
  const mirror = facing === "left" && layout.mirrorLeft
  return { grid, cell, metrics, mirror }
}

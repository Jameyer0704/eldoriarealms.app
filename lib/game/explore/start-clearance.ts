import {
  EXPLORE_WALK_COLS,
  EXPLORE_WALK_ROWS,
  isWalkableCell,
  normToWalkCell,
  type ExploreScene,
} from "@/lib/game/explore/schema"
import { cellCenterNorm, type NormPoint } from "@/lib/game/explore/path"
import { EXPLORE_SPRITE_FRAME } from "@/lib/world2d/models/characters/explore-sheets"

/** Shipped explore avatar display height. Width follows the 160x192 sheet frame. */
export const EXPLORE_PLAYER_DISPLAY_HEIGHT_PX = 56
/** Shipped explore NPC display height. Width follows the 160x192 sheet frame. */
export const EXPLORE_NPC_DISPLAY_HEIGHT_PX = 52

/**
 * Conservative /dev/explore plate. The preview is at most 480px wide, and a
 * shorter plate makes each sprite occupy more of the normalized scene.
 */
export const EXPLORE_CLEARANCE_PLATE = { widthPx: 390, heightPx: 640 } as const

/** Matches `.avatar` / `.npcActor` transform: translate(-50%, -90%). */
const FOOT_ANCHOR = 0.9

export type ExploreClearanceOptions = {
  playerHeightPx?: number
  npcHeightPx?: number
  plate?: { widthPx: number; heightPx: number }
}

type SpriteBox = {
  left: number
  right: number
  top: number
  bottom: number
}

function spriteBox(
  at: NormPoint,
  displayHeightPx: number,
  plate: { widthPx: number; heightPx: number },
): SpriteBox {
  const widthPx = (displayHeightPx * EXPLORE_SPRITE_FRAME.frameW) / EXPLORE_SPRITE_FRAME.frameH
  return {
    left: at.x - widthPx / 2 / plate.widthPx,
    right: at.x + widthPx / 2 / plate.widthPx,
    top: at.y - (displayHeightPx * FOOT_ANCHOR) / plate.heightPx,
    bottom: at.y + (displayHeightPx * (1 - FOOT_ANCHOR)) / plate.heightPx,
  }
}

function boxesClearWithTileGap(player: SpriteBox, npc: SpriteBox): boolean {
  const gapX = 1 / EXPLORE_WALK_COLS
  const gapY = 1 / EXPLORE_WALK_ROWS
  const separatedX = player.left >= npc.right + gapX || npc.left >= player.right + gapX
  const separatedY = player.top >= npc.bottom + gapY || npc.top >= player.bottom + gapY
  return separatedX || separatedY
}

function resolvedOptions(options?: ExploreClearanceOptions) {
  return {
    playerHeightPx: options?.playerHeightPx ?? EXPLORE_PLAYER_DISPLAY_HEIGHT_PX,
    npcHeightPx: options?.npcHeightPx ?? EXPLORE_NPC_DISPLAY_HEIGHT_PX,
    plate: options?.plate ?? EXPLORE_CLEARANCE_PLATE,
  }
}

/** True when the player footprint stays at least one walk tile away from every NPC footprint. */
export function exploreStartClearsNpcs(
  scene: ExploreScene,
  start: NormPoint,
  options?: ExploreClearanceOptions,
): boolean {
  const { playerHeightPx, npcHeightPx, plate } = resolvedOptions(options)
  const player = spriteBox(start, playerHeightPx, plate)
  return scene.npcSpawns.every((spawn) =>
    boxesClearWithTileGap(player, spriteBox(spawn.at, npcHeightPx, plate)),
  )
}

function startIsWalkable(scene: ExploreScene, start: NormPoint): boolean {
  const cell = normToWalkCell(start.x, start.y)
  return isWalkableCell(scene.walkable, cell.row, cell.col)
}

/**
 * Keep a clear walkable start. Otherwise move to the nearest walkable cell
 * whose sprite footprint stays one tile clear of every NPC. Authored NPC
 * positions stay put.
 */
export function resolveExploreStart(
  scene: ExploreScene,
  requested: NormPoint = scene.spawns.default,
  options?: ExploreClearanceOptions,
): NormPoint {
  if (startIsWalkable(scene, requested) && exploreStartClearsNpcs(scene, requested, options)) {
    return requested
  }

  let best: NormPoint | null = null
  let bestDist = Number.POSITIVE_INFINITY
  for (let row = 0; row < EXPLORE_WALK_ROWS; row++) {
    for (let col = 0; col < EXPLORE_WALK_COLS; col++) {
      if (!isWalkableCell(scene.walkable, row, col)) continue
      const candidate = cellCenterNorm(row, col)
      if (!exploreStartClearsNpcs(scene, candidate, options)) continue
      const dist = (candidate.x - requested.x) ** 2 + (candidate.y - requested.y) ** 2
      if (dist < bestDist) {
        bestDist = dist
        best = candidate
      }
    }
  }
  return best ?? requested
}

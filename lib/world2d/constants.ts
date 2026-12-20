/** Logical world grid — see docs/world/art-spec.md and docs/plans/world-2d.md */
export const LOGICAL_TILE_PX = 32
export const REGION_COLS = 96
export const REGION_ROWS = 54
export const SCENE_COLS = 32
export const SCENE_ROWS = 18
export const CHUNK_GRID = 3

/** Authored art is 2×; render at half size on the logical grid (world-design §2.0). */
export const ART_TILE_PX = 64
export const ART_SPRITE_SCALE = 0.5

export const WALK_FRAME_WIDTH = 64
export const WALK_FRAME_HEIGHT = 96
export const WALK_FRAMES_PER_DIRECTION = 4
export const WALK_DIRECTIONS = ["down", "left", "right", "up"] as const
export type WalkDirection = (typeof WALK_DIRECTIONS)[number]

export const PHONE_REFERENCE_CSS_WIDTH = 390

/** Hotspot / NPC UI tap targets (world-design §2.0), not tile footprint. */
export const MIN_UI_TAP_TARGET_CSS_PX = 44

export const PLAYER_BODY_WIDTH = 32
export const PLAYER_BODY_HEIGHT = 16

export const WORLD_ASSET_BASE = "/world"
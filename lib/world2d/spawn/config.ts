/**
 * Random player spawn. Independent of encounter selection, encounter RNG,
 * and encounter config.
 */
export const PLAYER_SPAWN_CONFIG = {
  /** Chebyshev radius: 1 means the spawn tile and its eight neighbors are blocked. */
  clearanceTiles: 1,
  /** New-game starts stay near the authored default so the hub remains reachable. */
  startRadiusTiles: 8,
  authoredWeight: 4,
  nearbyWeight: 1,
} as const

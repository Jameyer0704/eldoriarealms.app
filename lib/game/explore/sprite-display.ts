/** Explore renderer display heights. Width follows the 160x192 sheet frame. */
export const EXPLORE_PLAYER_DISPLAY_HEIGHT_PX = 112
/** Explore NPC display height used by ExploreNpcActor. */
export const EXPLORE_NPC_DISPLAY_HEIGHT_PX = 104

/** Lyra sheet sizes QA measured against the Harbor start. */
export const EXPLORE_LYRA_PLAYER_DISPLAY_HEIGHT_PX = 112
export const EXPLORE_LYRA_NPC_DISPLAY_HEIGHT_PX = 104

export function exploreRendererSpriteSizes() {
  return {
    playerHeightPx: EXPLORE_PLAYER_DISPLAY_HEIGHT_PX,
    npcHeightPx: EXPLORE_NPC_DISPLAY_HEIGHT_PX,
  }
}

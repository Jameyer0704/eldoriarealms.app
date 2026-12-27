/**
 * MOD-A character model registry.
 *
 * Engine-agnostic (no Phaser imports):
 * - getCharacterModel(id), listCharacterModels()
 * - planCharacterSpawn / planCharacterLoads / planCharacterPlayback
 * - sheet grids, layer order, animation frame lists
 *
 * Phaser adapter only:
 * - spawnCharacter(scene, id, x, y)
 * - queueCharacterModelLoads(load)
 * - playCharacterCombatHook(handle, hook)
 *
 * Other streams:
 * - ENG-A / NPC: queue loads in preload, spawn through the adapter
 * - ENG-B: read model.frame for scale/origin
 * - Codex combat: playCharacterCombatHook
 * - Classic Explore: EXPLORE_SPRITE_SHEETS grids (cols, rows, frameW, frameH)
 */
export {
  CHARACTER_LAYER_ORDER,
  type CharacterAnimName,
  type CharacterCombatHook,
  type CharacterLayerSlot,
  type CharacterModel,
} from "@/lib/world2d/models/characters/types"
export {
  WORLD2D_ATTACK_FRAMES,
  WORLD2D_DEATH_FRAMES,
  WORLD2D_FEET_Y,
  WORLD2D_FRAME_HEIGHT,
  WORLD2D_FRAME_WIDTH,
  WORLD2D_HURT_FRAMES,
  WORLD2D_IDLE_FRAMES,
  WORLD2D_SPRITE_ORIGIN,
  WORLD2D_SPRITE_SCALE,
  WORLD2D_WALK_FRAMES,
  characterAnimKey,
  characterTextureKey,
  createCharacterAnimations,
  framesForDirection,
  world2dSheetGrid,
} from "@/lib/world2d/models/characters/anims"
export {
  composeLayers,
  composeModelLayers,
  layerCompositionOrder,
} from "@/lib/world2d/models/characters/layers"
export {
  getCharacterModel,
  listCharacterModels,
  listSliceCharacterModels,
  requireCharacterModel,
  resolveCharacterId,
} from "@/lib/world2d/models/characters/registry"
export {
  combatHookToAnim,
  planCharacterPlayback,
  planCharacterSpawn,
  type CharacterPlayback,
  type CharacterSpawnPlan,
} from "@/lib/world2d/models/characters/spawn"
export { planCharacterLoads, type CharacterLoadEntry } from "@/lib/world2d/models/characters/load-plan"
export {
  authoredWorldTextureKeys,
  createAuthoredWorldCharacterAnimations,
  playAuthoredWorldNpcAnim,
  playCharacterCombatHook,
  queueAuthoredWorldCharacterLoads,
  queueCharacterModelLoads,
  spawnAuthoredWorldNpc,
  spawnCharacter,
  type CharacterHandle,
  type CharacterSceneLike,
} from "@/lib/world2d/models/characters/phaser-adapter"
export {
  authoredWorldCharacter,
  listAuthoredWorldCharacterIds,
} from "@/lib/world2d/models/characters/world-visual"
export {
  EXPLORE_SPRITE_SHEETS,
  getExploreSpriteSheet,
  listExploreSpriteSheets,
  type ExploreSpriteSheet,
} from "@/lib/world2d/models/characters/explore-sheets"
export {
  sheetBackgroundMetrics,
  sheetPixelSize,
  type SpriteSheetGrid,
} from "@/lib/world2d/models/characters/sheet-grid"

/**
 * ENG-A render pipeline public API.
 *
 * These modules are engine-agnostic TypeScript: no Phaser imports. The Phaser
 * host in `components/world2d/world-view-2d-inner.tsx` is the thin adapter.
 * A later engine switch should reuse this math, manifests, and lighting.
 *
 * Other streams should import from `@/lib/world2d/render`:
 * - registerAssets(manifest)
 * - setTimeOfDayTint(scene, time)
 * - ySortDepth / sortActorsByDepth
 * - spawnWorld2dParticles
 *
 * Codex items/save/combat stay unimplemented here. This module only draws.
 */

export {
  registerAssets,
  getRegisteredAssets,
  buildDefaultWorld2dAssetManifest,
  queueWorld2dManifestLoads,
  resetRegisteredAssetsForTests,
  type World2dAssetEntry,
  type World2dAssetManifest,
} from "@/lib/world2d/render/manifest"

export {
  setTimeOfDayTint,
  resizeTimeOfDayTint,
  tintForTimeOfDay,
  normalizeWorld2dTimeOfDay,
  type World2dTimeOfDay,
  type World2dTint,
} from "@/lib/world2d/render/lighting"

export {
  ySortDepth,
  sortActorsByDepth,
  compareYSortDepth,
  layerDepthForBand,
  overheadDepth,
  tileFeetDepth,
  ABOVE_LAYER_DEPTH,
} from "@/lib/world2d/render/depth"

export { spawnWorld2dParticles, type World2dParticleBurst } from "@/lib/world2d/render/particles"

export {
  world2dRenderDpr,
  world2dBackingStoreSize,
  world2dCameraZoomForDpr,
  applyWorld2dCanvasScale,
  WORLD2D_MAX_RENDER_DPR,
} from "@/lib/world2d/render/dpr"

export {
  ensureSpritesheetFrames,
  textureLooksUnsliced,
  spritesheetFrameCount,
  characterDisplaySize,
  WORLD2D_PLACEHOLDER_TEXTURE,
} from "@/lib/world2d/render/sprites"

export { createWorld2dBootGuard, shouldAcceptWorld2dBoot } from "@/lib/world2d/render/boot"
export { applyWorld2dTextureFilters } from "@/lib/world2d/render/filters"
export {
  ensurePlaceholderTextures,
  ensureTextureOrPlaceholder,
  ensureNamedPlaceholder,
} from "@/lib/world2d/render/placeholders"
export { extrudedTilesetLayout } from "@/lib/world2d/render/extrusion"
export {
  depthForPaintLayer,
  visiblePaintLayers,
  tilesetSliceSize,
  contractLayersIncludeDecorAndAbove,
} from "@/lib/world2d/render/tilemap"

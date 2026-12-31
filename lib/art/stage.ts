export {
  STAGE_CARTOON_PORTRAIT_SLUGS,
  STAGE_ENEMY_SLUGS,
  STAGE_FALLBACK_LOCATION,
  STAGE_LOCATION_LABELS,
  STAGE_LOCATION_SLUGS,
  STAGE_PAINTED_PLATES,
  STAGE_PAINTED_PORTRAIT_SLUGS,
  allStageArtPaths,
  type StageLocationSlug,
} from "@/lib/art/stage-catalog"
export {
  clampStageHotspots,
  hotspotActionLabel,
  type StageHotspot,
  type StageHotspotInput,
  type StageHotspotKind,
} from "@/lib/art/stage-hotspots"
export {
  normalizeStageWeather,
  resolveStageLocationSlug,
  resolveStagePlate,
  stagePlateExistsOnCatalog,
  stagePlateVariant,
  type StagePlateResolution,
  type StageWeather,
} from "@/lib/art/stage-plates"
export {
  normalizePortraitMood,
  resolveStageEnemyPortrait,
  resolveStagePortrait,
  type StagePortraitResolution,
} from "@/lib/art/stage-portraits"

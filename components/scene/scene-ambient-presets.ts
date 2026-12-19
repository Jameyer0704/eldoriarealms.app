import type { AmbientPresetId, LocationPlateVariant } from "@/components/scene/scene-types"

type PresetList = AmbientPresetId[]

/** Batch-09 §4.2 — location × time ambient stacks (CSS-only). */
const AMBIENT_TABLE: Record<string, Record<LocationPlateVariant, PresetList>> = {
  "harbor-docks": {
    day: ["water-shimmer"],
    dusk: ["lantern-flicker", "water-shimmer"],
    night: ["lantern-flicker", "fog-low", "water-shimmer"],
  },
  "lantern-and-lark": {
    day: ["dust-motes"],
    dusk: ["candle-flicker"],
    night: ["candle-flicker", "lantern-flicker"],
  },
  "moon-garden": {
    day: ["petals-falling"],
    dusk: ["petals-falling", "lantern-flicker"],
    night: ["fireflies", "fog-low"],
  },
  "tide-observatory": {
    day: ["light-shafts"],
    dusk: ["light-shafts"],
    night: ["star-twinkle", "candle-flicker"],
  },
  "salt-market": {
    day: ["dust-motes", "banner-sway"],
    dusk: ["lantern-flicker"],
    night: ["lantern-flicker", "fog-low"],
  },
  "maren-manor": {
    day: ["light-shafts"],
    dusk: ["candle-flicker"],
    night: ["candle-flicker", "fog-low"],
  },
  "moonpetal-grove": {
    day: ["petals-falling", "light-shafts"],
    dusk: ["petals-falling", "fireflies"],
    night: ["fireflies", "fog-low"],
  },
  "salt-archive": {
    day: ["dust-motes", "light-shafts"],
    dusk: ["candle-flicker"],
    night: ["candle-flicker"],
  },
}

export function ambientPresetsFor(
  locationSlug: string,
  variant: LocationPlateVariant,
): AmbientPresetId[] {
  const row = AMBIENT_TABLE[locationSlug]
  if (!row) return []
  return row[variant] ?? []
}
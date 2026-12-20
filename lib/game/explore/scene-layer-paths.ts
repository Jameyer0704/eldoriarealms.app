import { normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"

export type ExplorePlateTime = "day" | "dusk" | "night"
export type ExploreLayerSlot = "sky" | "mid" | "fg"

const LAYER_ROOT = "/images/eldoria/cartoon/locations/layers"

/** Wren amendments: dawn/morning/afternoon → day; dusk → dusk; night → night. */
export function explorePlateTime(time: TimeOfDay | string): ExplorePlateTime {
  const bucket = normalizeTimeOfDay(typeof time === "string" ? time : time)
  if (bucket === "dawn" || bucket === "morning" || bucket === "afternoon") return "day"
  if (bucket === "dusk") return "dusk"
  return "night"
}

/**
 * Map a Wren §7 layer asset key to Lyra's `location-<loc>-{time}-{sky|mid|fg}` stem (no extension).
 * See explore-mode-spec.md Amendments + art-direction §10.1i.
 */
export function wrenExploreKeyToLayerStem(wrenKey: string, slot: ExploreLayerSlot, time: ExplorePlateTime): string {
  const key = wrenKey.trim().replace(/^TODO:/, "")
  if (slot === "mid") {
    const mid = key.match(/^location-(.+)-(day|dusk|night)$/)
    if (mid) return `location-${mid[1]}-${mid[2]}-mid`
  }
  if (slot === "sky") {
    const sky = key.match(/^scene-(.+)-sky-(day|dusk|night)$/)
    if (sky) return `location-${sky[1]}-${sky[2]}-sky`
  }
  if (slot === "fg") {
    const layer = key.match(/^location-(.+)-(day|dusk|night)-fg$/)
    if (layer) return `location-${layer[1]}-${time}-fg`
    const fgTime = key.match(/^scene-(.+)-fg-(day|dusk|night)$/)
    if (fgTime) return `location-${fgTime[1]}-${fgTime[2]}-fg`
    const fg = key.match(/^scene-(.+)-fg$/)
    if (fg) return `location-${fg[1]}-${time}-fg`
  }
  if (key.startsWith("location-") && key.endsWith(`-${slot}`)) return key
  return key
}

export function exploreLayerSrc(stem: string, mobile: boolean): string {
  const suffix = mobile ? "-mobile.webp" : ".webp"
  return `${LAYER_ROOT}/${stem}${suffix}`
}

export const EXPLORE_LAYER_PARALLAX: Record<ExploreLayerSlot, number> = {
  sky: 0.02,
  mid: 0.05,
  fg: 0.09,
}

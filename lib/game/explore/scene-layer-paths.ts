import type { ExploreScene } from "@/lib/game/explore/schema"
import { normalizeTimeOfDay, type TimeOfDay } from "@/lib/art/eldoria-plates"

export type ExplorePlateTime = "day" | "dusk" | "night"
export type ExploreLayerSlot = "sky" | "mid" | "fg"

const ART = "/images/eldoria/cartoon"
const DUNGEON = /^location-(harbor-vaults|privy-gallery|privy-vault)-/
const SKY_LAYERS = new Set([
  "harbor-docks",
  "maren-manor",
  "moon-garden",
  "moonpetal-grove",
  "salt-market",
])

/** Wren amendments: dawn/morning/afternoon → day; dusk → dusk; night → night. */
export function explorePlateTime(time: TimeOfDay | string): ExplorePlateTime {
  const bucket = normalizeTimeOfDay(time)
  if (bucket === "dawn" || bucket === "morning" || bucket === "afternoon") return "day"
  if (bucket === "dusk") return "dusk"
  return "night"
}

/**
 * Map a Wren §7 layer asset key to Lyra's `location-<loc>-{time}-{sky|mid|fg}` stem (no extension).
 * See explore-mode-spec.md Amendments + art-direction §10.1i.
 */
export function wrenExploreKeyToLayerStem(
  wrenKey: string,
  slot: ExploreLayerSlot,
  time: ExplorePlateTime,
): string {
  const key = wrenKey.trim()
  if (key.startsWith("scene-template-")) return key
  if (slot === "mid") {
    const mid = key.match(/^location-(.+)-(day|dusk|night)$/)
    if (mid) return `location-${mid[1]}-${mid[2]}-mid`
  }
  if (slot === "sky") {
    const sky = key.match(/^scene-(.+)-sky-(day|dusk|night)$/)
    if (sky) return `location-${sky[1]}-${sky[2]}-sky`
  }
  if (slot === "fg") {
    const fgTime = key.match(/^scene-(.+)-fg-(day|dusk|night)$/)
    if (fgTime) return `location-${fgTime[1]}-${fgTime[2]}-fg`
    const fgLoc = key.match(/^(?:TODO:)?location-(lantern-and-lark)-(?:day|dusk|night)-fg$/)
    if (fgLoc) return `location-${fgLoc[1]}-${time}-fg`
    const fg = key.match(/^scene-(.+)-fg$/)
    if (fg) return `location-${fg[1]}-${time}-fg`
  }
  if (key.startsWith("location-") && key.endsWith(`-${slot}`)) return key
  return key
}

export function exploreLayerSrc(stem: string, mobile: boolean): string {
  const suffix = mobile ? "-mobile.webp" : ".webp"
  const folder = DUNGEON.test(stem)
    ? "explore/dungeons"
    : stem.startsWith("scene-template-")
      ? "explore/templates"
      : "locations/layers"
  const original = stem.replace(/^location-lantern-lark-/, "location-lantern-and-lark-")
  return `${ART}/${folder}/${original}${suffix}`
}

function usable(key?: string) {
  return key && !key.startsWith("TODO:") ? key : undefined
}

/** Keep all three layers in the same time bucket. Some older packs only name a flat plate. */
export function exploreSceneLayers(scene: ExploreScene, time: ExplorePlateTime, mobile: boolean) {
  const { layers } = scene
  const slug = scene.locationId.replace(/^loc-/, "")
  const dungeon = DUNGEON.test(`location-${slug}-`)
  const requested = time === "dusk" && dungeon && slug.startsWith("privy-") ? "night" : time
  const result: { slot: ExploreLayerSlot; src: string }[] = []
  function add(slot: ExploreLayerSlot, key: string | undefined, bucket: ExplorePlateTime) {
    if (!key) return
    result.push({
      slot,
      src: exploreLayerSrc(wrenExploreKeyToLayerStem(key, slot, bucket), mobile),
    })
  }

  // The original Harbor plates have full day/dusk/night layers, even where
  // the pack only lists the day and night shorthand. Privy ships day + night.
  const legacy = layers.midground.day?.match(/^location-(.+)-day$/)?.[1]
  const bundled = legacy || (dungeon ? slug : undefined)
  const midFor = (t: ExplorePlateTime) =>
    usable(mobile ? layers.mobileMidground?.[t] : undefined) ?? usable(layers.midground[t])
  const fallback: ExplorePlateTime[] = ["dusk", "night", "day"]
  const bucket = bundled || midFor(requested) ? requested : fallback.find(midFor)
  if (!bucket) {
    if (scene.template) {
      const stem = `scene-template-${scene.template}`
      add("mid", `${stem}-mid`, time)
      add("fg", `${stem}-fg`, time)
    }
    return result
  }

  const stem = bundled && `location-${bundled}-${bucket}`
  const sky =
    usable(layers.background?.[bucket]) ??
    (stem && SKY_LAYERS.has(slug) ? `${stem}-sky` : undefined)
  const mid = midFor(bucket)
  const fg =
    usable(layers.foregroundByTime?.[bucket]) ??
    (mid ? usable(layers.foreground) : undefined) ??
    (stem && `${stem}-fg`)
  add("sky", sky, bucket)
  add("mid", mid ?? (stem && `${stem}-mid`), bucket)
  add("fg", fg, bucket)
  return result
}

export const EXPLORE_LAYER_PARALLAX: Record<ExploreLayerSlot, number> = {
  sky: 0.02,
  mid: 0.05,
  fg: 0.09,
}

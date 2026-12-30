import { ELDORIA_REGIONS, regionIdForLocation } from "@/lib/world/eldoria-bible"
import { PLACES, placesInRegion, type PlaceRegionId } from "@/lib/content/places"
import { placeLabel, savedPlace } from "./place-label"
import { realmJourney, stops, travelDestinations, type Place } from "./world-view"

export type MapPoint = { id: string; name: string; label: string; x: number; y: number; lx: number; ly: number }
export type MapArea = PlaceRegionId | "harbor"

type LocalMapPainting = {src: string; column: 0 | 1; row: 0 | 1}
const platesA = "/images/eldoria-regional-plates-a.webp"
const platesB = "/images/eldoria-regional-plates-b.webp"
export const atlasPainting = {
  src: "/images/eldoria-painted-atlas.webp",
  mobileFile: "atlas-mobile.webp",
}

/** The position of each 3:2 scene in its 2×2 painting sheet. */
export const localMapPaintings = {
  rivervale: {src: platesA, column: 0, row: 0},
  silvergale: {src: platesA, column: 1, row: 0},
  silkwood: {src: platesA, column: 0, row: 1},
  ashbound_marches: {src: platesA, column: 1, row: 1},
  frosthold: {src: platesB, column: 0, row: 0},
  emberforge: {src: platesB, column: 1, row: 0},
  llerivalen: {src: platesB, column: 0, row: 1},
  harbor: {src: platesB, column: 1, row: 1},
} satisfies Record<MapArea, LocalMapPainting>

/** Public URL of one build-time crop, shared by the lobby and the play board. */
export function regionArtUrl(area: MapArea) {
  return `/images/regions/${area}.webp`
}

// All three scales use the same 720 × 480 coordinate system. Detached labels
// keep the buildings, bridges and the moving hero visible on small displays.
function point(id: string, name: string, label: string, x: number, y: number, lx = x, ly = y + 45): MapPoint {
  return { id, name, label, x, y, lx, ly }
}

export const harborPoints = [
  point("tavern", stops.tavern, "Tavern", 83, 250, 111, 100),
  point("tower", stops.tower, "Observatory", 374, 156, 375, 235),
  point("garden", stops.garden, "Moon Garden", 590, 303, 607, 159),
  point("quay", placeLabel(stops.quay), "Harbor Docks", 130, 324, 141, 411),
  point("salt-market", "Salt Market", "Salt Market", 58, 216, 48, 78),
  point("maren-manor", "Maren Manor", "Maren Manor", 518, 106, 500, 48),
  point("moonpetal-grove", "Moonpetal Grove", "Moonpetal Grove", 446, 394, 458, 300),
  point("salt-archive", "Salt Archive", "Salt Archive", 274, 374, 286, 280),
]

/** Harbor travel-graph pins only — exact canvas aliases, not substring resolveLocationId. */
const HARBOR_GRAPH_PIN_BY_ALIAS: Readonly<Record<string, string>> = {
  "salt market": "salt-market",
  "night market": "salt-market",
  loc_salt_market: "salt-market",
  "maren manor": "maren-manor",
  "lord maren's manor": "maren-manor",
  loc_maren_manor: "maren-manor",
  "moonpetal grove": "moonpetal-grove",
  loc_moonpetal_grove: "moonpetal-grove",
  "salt archive": "salt-archive",
  loc_salt_archive: "salt-archive",
}

function roadTowardPlace(location: string) {
  return /\b(?:road|trail|path|bridge|roadside|roadway|turnoff)\s+(?:to|towards?|toward)\b/i.test(location)
}

function harborGraphPinId(location: string): string | undefined {
  if (roadTowardPlace(location)) return undefined
  const norm = key(savedPlace(location))
  return HARBOR_GRAPH_PIN_BY_ALIAS[norm]
}

const regions: Record<PlaceRegionId, [number, number, Place]> = {
  frosthold: [141, 80, "court"],
  emberforge: [535, 84, "ruins"],
  silvergale: [107, 220, "garden"],
  rivervale: [350, 113, "quay"],
  silkwood: [133, 364, "wilds"],
  llerivalen: [343, 256, "court"],
  ashbound_marches: [594, 301, "ruins"],
}

// Crop the landscape only. The right half of the winter banner depicts a couple
// who are not necessarily in the player's party.
export const regionPaintings: Partial<Record<PlaceRegionId, string>> = {
  frosthold: "/images/hero-desktop-16x9.jpg",
  llerivalen: "/tidebound.webp",
}

export const worldPoints = [
  ...ELDORIA_REGIONS.map(region => {
    const [x, y] = regions[region.id]
    const destination = travelDestinations.find(entry => regionIdForLocation(entry.location) === region.id)
    return point(region.id, destination?.location ?? region.name,
      region.id === "ashbound_marches" ? "Ashbound Marches" : region.name, x, y)
  }),
  point("harbor", placeLabel(stops.quay), "Harbor Docks", 350, 400),
]

export function localChart(area: MapArea) {
  if (area === "harbor") return { art: "quay" as const, points: harborPoints }
  const places = placesInRegion(area)
  const entry = worldPoints.find(p => p.id === area)!
  return {
    art: regions[area][2],
    points: [
      point(entry.id, entry.name, entry.label, 360, 356, 360, 425),
      ...places.map((site, index) => {
        const x = (index + 1) * 180 - 60 + index * 60
        return point(site.id, site.name, site.name.replace(/^The /, ""), x, index === 1 ? 204 : 295, x, index === 1 ? 74 : 150)
      }),
    ],
  }
}

const key = (name: string) => name.trim().toLowerCase().replace(/^the /, "")

// CSS transforms on an SVG figure are screen pixels. Chart paths are user
// units, so an unscaled shift walks the hero off the map and leaves travel locked.
export function spriteShift(dx: number, dy: number, scaleX: number, scaleY: number) {
  return `translate(${dx * scaleX}px,${dy * scaleY}px)`
}

// "Llerivalen — The Masked Gallery" still names one landmark. A road toward
// that landmark does not.
function placeNamedIn(location: string) {
  if (/\b(?:road|trail|path|bridge|roadside|roadway|turnoff)\s+(?:to|towards?|toward)\b/i.test(location)) return
  const hay = location.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ")
  let best: (typeof PLACES)[number] | undefined
  for (const place of PLACES) {
    const phrase = place.name.toLowerCase().replace(/[’‘]/g, "'")
    // Most locations name a region only. Avoid compiling a Unicode boundary
    // expression for every landmark that is absent from the label.
    if (!hay.includes(phrase)) continue
    const pattern = new RegExp(
      `(?:^|[^\\p{L}\\p{N}'-])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^\\p{L}\\p{N}'-])`,
      "u",
    )
    if (pattern.test(hay) && (!best || place.name.length > best.name.length)) best = place
  }
  return best
}

// Never infer a move from a draft or a mention in prose. Only the player's
// confirmed location supplies the marker, including after reload or rewind.
export function canvasPosition(location: string): { area: MapArea; id: string } | undefined {
  const name = key(savedPlace(location))
  const graphPin = harborGraphPinId(location)
  if (graphPin) return { area: "harbor", id: graphPin }
  const harbor = harborPoints.find(p => key(savedPlace(p.name)) === name || p.id === name)
  if (harbor) return { area: "harbor", id: harbor.id }
  if (["bar", "inn", "pub", "lantern and lark"].includes(name)) return { area: "harbor", id: "tavern" }
  if (["docks", "pier", "quay", "harbour"].includes(name)) return { area: "harbor", id: "quay" }
  if (name === "observatory") return { area: "harbor", id: "tower" }
  const place = PLACES.find(p => p.id === name || key(p.name) === name) ?? placeNamedIn(location)
  if (place) return { area: place.regionId, id: place.id }
  const area = regionIdForLocation(location) ?? regionIdForLocation(realmJourney("travel to " + location)?.location ?? "")
  return area ? { area, id: area } : undefined
}

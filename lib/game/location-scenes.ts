import { PLACES } from "@/lib/content/places"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import type { MapArea } from "./world-canvas"
import { backdropFor, stops, type Place as Backdrop } from "./world-view"

export type SceneContact = { name: string; line?: string }
export type LocationScene = { name: string; lede: string; backdrop: Backdrop; contacts: SceneContact[] }

const harborScenes: Record<string, LocationScene> = {
  tavern: {
    name: stops.tavern, backdrop: "tavern",
    lede: "Lamplight pools on the timber floor. There’s room at the bar and an empty seat by the hearth.",
    contacts: [{ name: "Miri" }],
  },
  tower: {
    name: stops.tower, backdrop: "tower",
    lede: "Brass instruments and blue glass look out across the harbor.",
    contacts: [{ name: "Orren Vale" }],
  },
  garden: {
    name: stops.garden, backdrop: "garden",
    lede: "A path winds between the trees, out of earshot of the docks.",
    contacts: [{ name: "Ysra Venn" }],
  },
}

const stageByLandmark: Partial<Record<string, Backdrop>> = {
  "rivervale.cider-cellar": "ruins", "rivervale.mill-stairs": "quay",
  "llerivalen.tide-ledger": "ruins", "llerivalen.queens-stair": "court",
  "frosthold.scar-hall": "court", "emberforge.cooling-floor": "tavern",
  "emberforge.third-hook": "ruins", "emberforge.night-shift": "tavern",
  "silkwood.beautiful-clearing": "garden",
}

// The room follows the saved location, never a clicked or suggested destination.
export function locationScene(area: MapArea, id: string): LocationScene | undefined {
  if (area === "harbor") return Object.hasOwn(harborScenes, id) ? harborScenes[id] : undefined
  const place = PLACES.find(item => item.id === id && item.regionId === area)
  if (!place) return
  return {
    name: place.name, lede: place.lede,
    backdrop: stageByLandmark[id] ?? backdropFor(place.name),
    contacts: place.anchors.flatMap(anchor => {
      const npc = npcDefinitionById(anchor.npcId)
      return npc ? [{ name: npc.name, line: anchor.line }] : []
    }),
  }
}

export function mapPinAction({ atlas, here, blocked, walking, roomAvailable = false }: {
  atlas: boolean; here: boolean; blocked: boolean; walking: boolean; roomAvailable?: boolean
}): "local" | "enter" | "travel" | "disabled" {
  if (walking) return "disabled"
  if (here) return atlas ? "local" : roomAvailable ? "enter" : "disabled"
  return blocked ? "disabled" : "travel"
}

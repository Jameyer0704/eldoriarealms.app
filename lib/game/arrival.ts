import { savedPlace } from "@/lib/game/place-label"
import { portOpenings, type HarborPort } from "@/lib/game/port-openings"

function arrivalFromPort(port: HarborPort) {
  const opening = portOpenings[port]
  return {
    location: opening.location,
    companion: opening.companion,
    scene: opening.scene,
    dialogue: opening.dialogue,
    prompt: opening.prompt,
    ideas: [...opening.ideas],
  }
}

// The creator, first page and narrator all use the same fixed edition.
// Only a new empty seat receives an origin. Subsequent visits use players.location.
export const arrivals = {
  quay: arrivalFromPort("quay"),
  tower: arrivalFromPort("tower"),
  garden: arrivalFromPort("garden"),
  tavern: arrivalFromPort("tavern"),
} as const

export type ArrivalPort = keyof typeof arrivals

type Port = ArrivalPort
const vocations: Record<string, [Port, Port]> = {
  fighter: ["quay", "tavern"], rogue: ["tavern", "quay"], bard: ["tavern", "garden"],
  wizard: ["tower", "garden"], sorcerer: ["quay", "tower"], warlock: ["tower", "tavern"],
  cleric: ["garden", "tower"], ranger: ["garden", "quay"], druid: ["garden", "tower"],
  paladin: ["quay", "garden"], monk: ["tower", "quay"], barbarian: ["tavern", "quay"],
}
const roots: Record<string, Port> = {
  human: "quay", "high-elf": "tower", fae: "garden", celestial: "tower",
  "half-vampire": "tavern", shadowborn: "tavern", tiefling: "tavern",
}

export function firstPort(role: string, lineage: string): Port {
  const key = role.toLowerCase()
  const [primary, alternate] = Object.hasOwn(vocations, key) ? vocations[key] : ["quay", "garden"] as const
  // Each class has two plausible jobs. Ancestry tips the balance toward
  // the second only when it fits. A preview never changes on submission.
  return roots[lineage] === alternate ? alternate : primary
}

export function arrivalAt(location: string | null | undefined) {
  const key = savedPlace(location ?? "")
  return Object.values(arrivals).find(place => place.location === key)
}

export function portForLocation(location: string | null | undefined): Port | undefined {
  const key = savedPlace(location ?? "")
  for (const [port, place] of Object.entries(arrivals) as [Port, (typeof arrivals)[Port]][]) {
    if (place.location === key) return port
  }
}
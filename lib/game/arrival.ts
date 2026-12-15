import { savedPlace } from "@/lib/game/place-label"

// The creator, first page and narrator all use the same fixed edition.
// Only a new empty seat receives an origin. Subsequent visits use players.location.
export const arrivals = {
  quay: {
    location: "Lantern Quay", companion: "Ysra Venn",
    scene: "You’re at Harbor Docks, where the city’s ferries leave. Ysra Venn, the captain, holds the gangplank steady for you. You’ve come to cross the river. Miss this boat and you’ll have to wait until dawn.",
    dialogue: "“Last crossing,” she calls. “Coming aboard?”",
    prompt: "Ysra, how much for a ticket?",
    ideas: ["Step aboard", "Ask the fare", "Stay ashore"],
  },
  tower: {
    location: "Tide Observatory", companion: "Orren Vale",
    scene: "The Tide Observatory overlooks the city docks. Orren Vale, the royal astronomer, asked you here to check his telescope. Through the lens, the ferry is sinking. Out the window, it’s still tied to the pier.",
    dialogue: "“That bell warns the captain,” Orren says. “Should we ring it?”",
    prompt: "Orren, what did you see?",
    ideas: ["Ring the bell", "Check the lens", "Run to the pier"],
  },
  garden: {
    location: "Moon Garden", companion: "Mara",
    scene: "The Moon Garden grows around the city bell tower. Mara, the bell keeper, hired you to find out who rings it at midnight. She hands you the only key. Above you, the bell begins to swing.",
    dialogue: "“I’ll hold the lantern,” Mara says. “Will you open the door?”",
    prompt: "Mara, is anyone inside?",
    ideas: ["Unlock the door", "Call upstairs", "Check the lock"],
  },
  tavern: {
    location: "The Lantern & Lark", companion: "Miri",
    scene: "The Lantern & Lark is a tavern by the docks. Miri, the innkeeper, is drying glasses behind the bar. You’ve come for a room. When you sign the guest book, you spot your own signature on yesterday’s page.",
    dialogue: "“Same room as last night?” Miri asks, reaching for a key.",
    prompt: "Miri, who stayed here?",
    ideas: ["Take the key", "Ask about last night", "Compare signatures"],
  },
} as const

type Port = keyof typeof arrivals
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

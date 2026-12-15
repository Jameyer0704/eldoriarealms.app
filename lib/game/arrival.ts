// The creator, first page and narrator all use the same fixed edition.
// Only a new empty seat receives an origin. Subsequent visits use players.location.
export const arrivals = {
  quay: {
    location: "Lantern Quay", companion: "Ysra Venn",
    scene: "The last ferry is pulling away when Ysra throws you the mooring line. Twelve names vanish from the register at her feet. Yours is still wet.",
    dialogue: "“Pull me back,” she calls, “or jump.”",
    prompt: "Ysra, who paid my fare?",
    ideas: ["Jump aboard", "Pull her back", "Read the ink"],
  },
  tower: {
    location: "Tide Observatory", companion: "Orren Vale",
    scene: "Orren takes his hand off the brass telescope. Through the lens, the ferry sinks. Outside the window, it hasn’t left yet.",
    dialogue: "“We have nine minutes,” he says. “Tell me you saw it too.”",
    prompt: "Orren, can we stop it?",
    ideas: ["Find survivors", "Ring the bell", "Turn the lens"],
  },
  garden: {
    location: "Moon Garden", companion: "Mara",
    scene: "Mara cuts a pear from a silver branch. Inside it, folded small as a moth, is a ferry ticket bearing your name.",
    dialogue: "“I buried that ticket with my sister,” she says.",
    prompt: "Mara, what was her name?",
    ideas: ["Read the back", "Take her hand", "Go to the quay"],
  },
  tavern: {
    location: "The Lantern & Lark", companion: "Miri",
    scene: "Miri sets down a glass of blackberry wine. In the mirror behind the bar, your reflection takes a sip and slips a note under the glass.",
    dialogue: "“Don’t turn around,” Miri whispers. “It can see you now.”",
    prompt: "Miri, what can see me?",
    ideas: ["Pass Miri the note", "Speak to the mirror", "Check the glass"],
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
  return Object.values(arrivals).find(place => place.location === location)
}

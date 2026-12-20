/** Authored Harbor opening beats (second person, present tense). */

export type HarborPort = "quay" | "tower" | "garden" | "tavern"

export interface PortOpening {
  location: string
  companion: string
  scene: string
  dialogue: string
  prompt: string
  ideas: readonly [string, string, string]
}

export const portOpenings: Record<HarborPort, PortOpening> = {
  quay: {
    location: "Lantern Quay",
    companion: "Ysra Venn",
    scene: `You stand at the Harbor Docks at dusk, where the city's last ferry waits with one lamp lit. Captain Ysra Venn holds the gangplank and nods at the passenger book in your hands. As you read, twelve names fade off the page, letter by letter, while the river wind turns cold. Miss this crossing and the far bank stays closed until dawn. The rope creaks against the post. Across the water, the windows are dark.`,
    dialogue: `"Last ferry," Ysra says. "Those names go with you, or they stay here and vanish."`,
    prompt: "Ysra, who is cutting the names?",
    ideas: ["Step aboard with the book", "Ask who cut the names", "Call the fading names aloud"],
  },
  tower: {
    location: "Tide Observatory",
    companion: "Orren Vale",
    scene: `You climb to the Tide Observatory above the docks, where Orren Vale asked you to check his telescope. Through the lens the ferry is already sinking, lanterns tipping into black water. You lower the glass. Out the window the same ferry is still tied to the pier, dry and waiting. Orren's hands are steady on the brass ring, but his voice is not. The warning bell hangs within reach. If the lens is true, the captain has minutes. If the lens is lying, ringing the bell will start a panic on the quay.`,
    dialogue: `"That bell warns the captain," Orren says. "Should we ring it?"`,
    prompt: "Orren, what did you see in the lens?",
    ideas: ["Ring the warning bell", "Check the lens for a trick", "Run down to the pier"],
  },
  garden: {
    location: "Moon Garden",
    companion: "Mara",
    scene: `You enter the Moon Garden around the city bell tower, hired to learn who rings the bell at midnight. Mara, the bell keeper, puts the only iron key in your palm and lifts her lantern. Above you the great bell begins to swing, though no hand is on the rope. The tower door is shut. Gravel shifts on the path behind the pear trees. If you wait, whoever is inside may finish and leave by the stair you cannot see. Mara stays at your shoulder, watching the dark arch.`,
    dialogue: `"I'll hold the lantern," Mara says. "Will you open the door?"`,
    prompt: "Mara, is anyone inside the tower?",
    ideas: ["Unlock the tower door", "Call up the stair", "Check the lock for scratches"],
  },
  tavern: {
    location: "The Lantern & Lark",
    companion: "Miri",
    scene: `You step into the Lantern and Lark, a tavern by the docks, and ask Miri for a room. She is drying glasses behind the bar. When you sign the guest book, your own signature is already on yesterday's page, in the same hand, though you have never slept here. The ink is dry. A brass key for the corner room hangs on the hook behind her. Rain ticks the window. If that signature is yours, someone used your name last night. If it is not, someone wants you to believe you did.`,
    dialogue: `"Same room as last night?" Miri asks, reaching for the key.`,
    prompt: "Miri, who used my name last night?",
    ideas: ["Take the corner-room key", "Ask who used your name", "Compare the two signatures"],
  },
}

const OPENING_IDS: Record<string, HarborPort> = {
  quay: "quay",
  tower: "tower",
  garden: "garden",
  tavern: "tavern",
  "lantern quay": "quay",
  "harbor docks": "quay",
  "loc-harbor-docks": "quay",
  loc_harbor_docks: "quay",
  "tide observatory": "tower",
  "loc-tide-observatory": "tower",
  loc_tide_observatory: "tower",
  "moon garden": "garden",
  "loc-moon-garden": "garden",
  loc_moon_garden: "garden",
  "the lantern & lark": "tavern",
  "lantern & lark": "tavern",
  "the lantern and lark": "tavern",
  "loc-lantern-lark": "tavern",
  loc_lantern_lark: "tavern",
}

/** Three authored turn-0 ideas for a Harbor opening port, location name, or location id. */
export function getOpeningChoices(openingId: string): string[] {
  const key = openingId.trim().toLowerCase().replace(/^the\s+/, "the ")
  const port = OPENING_IDS[openingId.trim().toLowerCase()] ?? OPENING_IDS[key]
  if (!port) return []
  return [...portOpenings[port].ideas]
}

export function openingWordCount(opening: PortOpening): number {
  const prose = `${opening.scene} ${opening.dialogue.replace(/^"|"$/g, "")}`
  return prose.split(/\s+/).filter(Boolean).length
}

export function sceneAndDialogue(opening: PortOpening): string {
  return `${opening.scene}\n\n${opening.dialogue}`
}
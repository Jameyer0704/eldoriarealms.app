import { npcDefinitionById } from "@/lib/world/npc-cast"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import type { StoryMemory } from "@/lib/game/story-memory"

export type ScenarioGenre = "intrigue" | "heist" | "romance" | "academy" | "mystery" | "survival"
export type ScenarioTone = "court-intrigue" | "caper" | "slow-burn" | "campus" | "cozy" | "frontier"
export type StarterArchetypeId = "enchantress" | "scholar" | "shadow" | "knight" | "wanderer" | "devoted"

export interface StarterScenario {
  id: string
  title: string
  tagline: string
  genres: ScenarioGenre[]
  tone: ScenarioTone
  location: string
  timeOfDay: string
  openingHook: string
  openingGuidance: string
  fallbackNarration: string
  publicSecret: string
  threadTitle: string
  threadStakes: string
  questTitle: string
  questObjective: string
  companionId: string
  archetypeId: StarterArchetypeId
}

const CHOICE_RULE =
  "Write 70–110 words only. The first two sentences put the hero in immediate trouble at the named place. One named companion speaks one line. Then [CHOICES] with exactly 3 concrete actions. Do not write the hero's dialogue. Do not decide the hero's feelings. Stay in this place for the opening chapter."

function guidance(place: string, companion: string): string {
  return `OPENING CHAPTER at ${place}. Companion on stage: ${companion}. ${CHOICE_RULE}`
}

export const STARTER_SCENARIOS: readonly StarterScenario[] = [
  {
    id: "sunken-court",
    title: "The Sunken Court",
    tagline: "A tide-flooded palace, a dripping ledger, and a handmaiden who already knows your name.",
    genres: ["intrigue"],
    tone: "court-intrigue",
    location: "Llerivalen — the Sunken Court",
    timeOfDay: "night",
    openingHook: "The Sunken Court floods a little more each tide, and tonight a ledger lists your name as the next person the palace will forget.",
    openingGuidance: guidance("Llerivalen — the Sunken Court", "Seraphine DuMont"),
    fallbackNarration: `The marble stair under Llerivalen's Sunken Court is slick with tidewater. A masked clerk holds a dripping ledger toward you as the lamps gutter.

"Your name is the next line," Seraphine DuMont says. "Sign, or the court forgets you by morning."

Boots echo on the stair above.

[CHOICES]
Take the ledger and follow Seraphine into the lower gallery
Refuse and ask who sent the clerk
Slip past both of them toward the tide gate`,
    publicSecret: "Seraphine is cataloguing names the court wants erased.",
    threadTitle: "The forgetting ledger",
    threadStakes: "If your name is blotted out, the court will treat you as a stranger by dawn.",
    questTitle: "Keep your name on the ledger",
    questObjective: "Learn who adds names to the forgetting ledger",
    companionId: "sera_llerivalen",
    archetypeId: "enchantress",
  },
  {
    id: "ironspire-heist",
    title: "The Ironspire Heist",
    tagline: "One vault, one smith who wants his blade back, and a shift change in four minutes.",
    genres: ["heist"],
    tone: "caper",
    location: "Emberforge — Ironspire",
    timeOfDay: "dusk",
    openingHook: "Ironspire's vault holds a blade that can cut a lie, and the forge bell says the guards rotate before the glass cools.",
    openingGuidance: guidance("Emberforge — Ironspire", "Daren Coalhand"),
    fallbackNarration: `Heat rolls off Emberforge's Ironspire as the shift bell clangs. Daren Coalhand presses a cooling brand into your palm and nods at a side door still swinging.

"Four minutes," he says. "The blade is on the third hook. Don't let them lock the brand away."

A guard's lantern swings into the hall.

[CHOICES]
Take the side door with Daren before the lantern arrives
Stall the guard and ask what the brand opens
Climb the gantry and look for the third hook yourself`,
    publicSecret: "The Ember Pact wants that blade, and Daren does not.",
    threadTitle: "The third hook",
    threadStakes: "The vault seals at the next bell, and the blade leaves with whoever holds the brand.",
    questTitle: "Lift the brand from Ironspire",
    questObjective: "Reach the third hook before the vault seals",
    companionId: "daren_ember",
    archetypeId: "shadow",
  },
  {
    id: "blackmere-castle",
    title: "Blackmere Castle",
    tagline: "A frost-bound keep, a slow dance of trust, and a knight who will not name his accuser.",
    genres: ["romance"],
    tone: "slow-burn",
    location: "Frosthold — Blackmere Castle",
    timeOfDay: "evening",
    openingHook: "Blackmere Castle offers you a seat at a winter feast, and the exiled knight beside you is the only person who will not drink to the host.",
    openingGuidance: guidance("Frosthold — Blackmere Castle", "Theron Ashvein"),
    fallbackNarration: `Snow ticks against the tall windows of Frosthold's Blackmere Castle. A steward sets a second cup at your place. Theron Ashvein does not sit until you do.

"They will toast the lord who exiled me," he says quietly. "Stay through the cup, or leave before they ask your name."

The hall doors boom once.

[CHOICES]
Stay and let Theron tell you why he will not drink
Leave with him before the toast begins
Ask the steward who wanted you at this table`,
    publicSecret: "Theron refused an order to burn a village, and the host still calls that treason.",
    threadTitle: "The winter toast",
    threadStakes: "Drinking to the host ties you to the exile's accuser. Leaving with Theron makes an enemy of the hall.",
    questTitle: "Decide who you stand with at Blackmere",
    questObjective: "Learn why Theron will not drink the toast",
    companionId: "theron_frosthold",
    archetypeId: "knight",
  },
  {
    id: "starfall-academy",
    title: "Starfall Academy",
    tagline: "A moonlit school of memory-magic where the freshmen's names are already wrong.",
    genres: ["academy"],
    tone: "campus",
    location: "Silvergale — Starfall Academy",
    timeOfDay: "night",
    openingHook: "Starfall Academy's new term begins under a cracked moon, and the archivist says the enrollment book has your name in a hand you did not write.",
    openingGuidance: guidance("Silvergale — Starfall Academy", "Lyra Moonwhisper"),
    fallbackNarration: `Lanterns drift above Silvergale's Starfall Academy as students cross the frost court. Lyra Moonwhisper closes the enrollment book on your fingers, gentle and sudden.

"That is not your handwriting," she says. "Come to the stacks, or the book will finish the signature for you."

A bell for curfew starts to ring.

[CHOICES]
Go with Lyra to the stacks and see the signature
Stay in the court and ask who else has a forged name
Hide the book under your cloak before the bell ends`,
    publicSecret: "Lyra has seen the hero's bloodline in a record the school insists was never written.",
    threadTitle: "The forged enrollment",
    threadStakes: "If the book finishes the signature, the academy will remember a version of you that you did not live.",
    questTitle: "Find who signed your name",
    questObjective: "Compare the enrollment book with the stack records",
    companionId: "lyra_silvergale",
    archetypeId: "scholar",
  },
  {
    id: "briarwood-mystery",
    title: "The Briarwood Mystery",
    tagline: "A warm tavern, a missing regular, and a smuggler who saved you the corner stool.",
    genres: ["mystery"],
    tone: "cozy",
    location: "Rivervale — the Briarwood",
    timeOfDay: "evening",
    openingHook: "The Briarwood saved a stool for a regular who never came back, and the cider on it is still warm.",
    openingGuidance: guidance("Rivervale — the Briarwood", "Kael Thornmantle"),
    fallbackNarration: `Rain beads on the windows of Rivervale's Briarwood. A full cider sits on an empty stool. Kael Thornmantle wipes the bar and will not look at the door.

"She steps out to feed the horse every night," he says. "Tonight the horse is still hungry. Sit, or help me check the yard."

Someone knocks, then thinks better of it.

[CHOICES]
Check the yard with Kael before the knock returns
Sit and ask who the cider was poured for
Watch the door and see who walks away`,
    publicSecret: "Kael carries letters he has not delivered, and one of them is about the missing regular.",
    threadTitle: "The warm cider",
    threadStakes: "The missing regular knew something about the letters under the bar.",
    questTitle: "Find the Briarwood regular",
    questObjective: "Learn who left the cider and did not come back",
    companionId: "kael_rivervale",
    archetypeId: "wanderer",
  },
  {
    id: "ashen-frontier",
    title: "The Ashen Frontier",
    tagline: "A burned mile of border road, a mercenary captain, and a storm that will bury the tracks.",
    genres: ["survival"],
    tone: "frontier",
    location: "The Ashbound Marches",
    timeOfDay: "dusk",
    openingHook: "Ash on the Marches is still warm, the tracks lead two ways, and the storm will erase both before full dark.",
    openingGuidance: guidance("The Ashbound Marches", "Commander Venn"),
    fallbackNarration: `Wind scrapes ash across the Ashbound Marches. Commander Venn crouches over two sets of tracks and tosses you a waterskin that is already light.

"Village is east. My company is west," she says. "Pick before the storm picks for you."

Thunder answers from the ridge.

[CHOICES]
Go east with Venn toward the village smoke
Take the west tracks and ask who her company is hunting
Shelter in the rocks and wait for the tracks to tell the truth`,
    publicSecret: "Venn has already been paid for a battle that has not started.",
    threadTitle: "Tracks before the storm",
    threadStakes: "The storm will hide who burned the mile, and both roads cost someone their night.",
    questTitle: "Cross the ash before dark",
    questObjective: "Choose a road and find shelter before the storm",
    companionId: "commander_ash",
    archetypeId: "devoted",
  },
]

export function sanitizeStarterScenarioId(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined
  if (!/^[a-z0-9-]{1,40}$/.test(raw)) return undefined
  return starterScenarioById(raw)?.id
}

export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined {
  if (!id) return undefined
  return STARTER_SCENARIOS.find((s) => s.id === id)
}

export function applyStarterScenario(memory: StoryMemory, scenario: StarterScenario): StoryMemory {
  const def = npcDefinitionById(scenario.companionId)
  const companionName = def?.name ?? "A companion"
  const npcs = memory.npcs.map((n) =>
    n.id === scenario.companionId ? { ...n, primary: true, affection: Math.max(n.affection, 1) } : n,
  )
  const companions = [
    ...memory.companions.filter((c) => c.id !== `scenario_${scenario.id}`),
    {
      id: `scenario_${scenario.id}`,
      name: companionName,
      role: def?.role ?? "Companion",
      recruited: true,
      affection: 1,
      trust: 1,
      tension: 0,
      romanceable: def?.romanceable ?? false,
      primary: true,
      voice: def?.voice ?? "steady",
      traits: (def?.traits ?? []).slice(0, 4),
    },
  ]
  return {
    ...memory,
    starterScenarioId: scenario.id,
    threads: [
      {
        id: `scenario_${scenario.id}`,
        title: scenario.threadTitle,
        stakes: scenario.threadStakes,
        status: "open",
      },
    ],
    quests: [
      {
        id: `quest_${scenario.id}`,
        title: scenario.questTitle,
        kind: "main",
        objectives: [{ id: "start", text: scenario.questObjective, done: false }],
        reward: "A story that started where you chose",
        status: "active",
      },
    ],
    companions,
    npcs,
    places: [scenario.location, ...memory.places.filter((p) => p !== scenario.location)],
    scene: {
      where: scenario.location,
      present: [companionName],
      timeOfDay: scenario.timeOfDay,
      tension: 2,
      beat: "rising",
    },
    hook: {
      threat: scenario.openingHook,
      patron: companionName,
      secret: scenario.publicSecret,
    },
  }
}

export function openingSceneLine(scenario: StarterScenario | undefined): string {
  if (!scenario) {
    return "Set the scene in Rivervale at dusk. Use the campaign hook in STORY MEMORY (Hollow Crown mystery). Introduce at least one recurring NPC from the cast with a distinct voice."
  }
  const name = npcDefinitionById(scenario.companionId)?.name ?? "the companion"
  return `Set the scene at ${scenario.location}. Use this opening hook: ${scenario.openingHook} ${name} speaks one line. Do not move the opening to a different town. The wider realm can wait.`
}

export function openingFallbackFor(scenario: StarterScenario | undefined): string {
  return scenario?.fallbackNarration ?? OPENING_FALLBACK_NARRATION
}

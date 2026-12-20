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
  "Write 70–110 words. First explain what this place is, who is here and why the hero came. Show one concrete change and one consequence. Give the named companion a short question. End with [CHOICES] and exactly 3 distinct actions, each tagged risk:, heart: or wit:, grounded in this scene. Omit [CHOICES] only on rolls. Use only people or objects already present and keep each action under six words. Never choose the hero’s words or feelings."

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
    openingHook: "Someone crossed your name off the palace guest list. If the entry is not restored before dawn the guards will turn you away.",
    openingGuidance: guidance("Llerivalen — the Sunken Court", "Seraphine DuMont"),
    fallbackNarration: `The Sunken Court is Llerivalen’s palace by the sea. Seraphine DuMont, a royal handmaiden, meets you at the flooded entrance. You’ve come to renew your right to enter the palace. Someone has crossed your name off the guest list.

“Without a signature by dawn, the guards will turn you away,” she says. “Do you recognize the handwriting?”

[CHOICES]
Study the ink
Ask who changed the list
Speak to the guards`,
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
    openingHook: "Daren hired you to recover a stolen blade. His brass brand opens the vault for four minutes while the guards change shifts.",
    openingGuidance: guidance("Emberforge — Ironspire", "Daren Coalhand"),
    fallbackNarration: `Ironspire is the royal forge in Emberforge. Daren Coalhand, a smith, has hired you to recover a blade stolen from his workshop. He shows you the brass brand that opens the vault and points to a side door. The guards are changing shifts.

“Four minutes before the vault seals,” Daren whispers. “Third hook on the left. Ready?”

[CHOICES]
Take the side door
Ask Daren for the brand
Watch the guards`,
    publicSecret: "Daren wants the stolen blade out of the vault before the Ember Pact can claim it.",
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
    openingHook: "You came to witness an exiled knight’s pardon. Instead the host is proposing a toast to the lord who banished him.",
    openingGuidance: guidance("Frosthold — Blackmere Castle", "Theron Ashvein"),
    fallbackNarration: `At Blackmere Castle in Frosthold, the winter feast is about to begin. Theron Ashvein, an exiled knight, pulls out the chair beside him. You’ve been invited to witness his pardon. Instead, the host raises a cup to the man who banished him.

“If you drink, they’ll say you agree with him,” Theron murmurs. “Will you stay beside me?”

[CHOICES]
Set down my cup
Ask why he was exiled
Leave with Theron`,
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
    openingHook: "You came to enroll. A forged signature says you graduated ten years ago. At curfew the academy’s records become real.",
    openingGuidance: guidance("Silvergale — Starfall Academy", "Lyra Moonwhisper"),
    fallbackNarration: `Starfall Academy is Silvergale’s college of memory magic. Lyra Moonwhisper, the archivist, meets you at the admissions desk. You’ve come to enroll, but someone has already signed your name. The book says you graduated ten years ago.

“At curfew the book makes its records real,” Lyra says. “Can you show me your handwriting?”

[CHOICES]
Write on a loose page
Ask for the old records
Close the book`,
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
    openingHook: "A courier vanished before your meeting at the Briarwood. Her cider is still warm and someone is knocking at the back door.",
    openingGuidance: guidance("Rivervale — the Briarwood", "Kael Thornmantle"),
    fallbackNarration: `The Briarwood is a riverside tavern in Rivervale. Kael Thornmantle, the smuggler who arranged your meeting, has kept a stool for you. The courier you came to meet left to feed her horse. Her cider is still warm, but her horse is gone.

Someone knocks at the back door. “Expecting anyone else?” Kael asks.

[CHOICES]
Call out to the visitor
Check the stable
Question Kael`,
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
    openingHook: "You are guiding Commander Venn through a burned pass. Tracks lead east to a village and west to a missing patrol. Rain will erase them soon.",
    openingGuidance: guidance("The Ashbound Marches", "Commander Venn"),
    fallbackNarration: `The Ashbound Marches form the kingdom’s southern border. Commander Venn, a mercenary captain, hired you to guide her patrol through the pass. A fire has buried the road in ash. Two sets of footprints lead away from it.

“East goes to the village. West leads to my missing patrol,” she says. “Which way before the rain washes the tracks away?”

[CHOICES]
Head for the village
Follow the patrol
Examine the footprints`,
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
  const scene = scenario.fallbackNarration.split("[CHOICES]")[0].trim()
  return `Set the scene at ${scenario.location}. Keep these opening facts and the immediate dilemma: ${scene} Only ${name} speaks. Keep the hero here until the player acts.`
}

export function openingFallbackFor(scenario: StarterScenario | undefined): string {
  return scenario?.fallbackNarration ?? OPENING_FALLBACK_NARRATION
}

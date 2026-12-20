export interface QuickActionDefinition {
  id: string
  label: string
  phrase: string
}

export const EXPLORATION_QUICK_ACTIONS: readonly QuickActionDefinition[] = [
  {
    id: "look",
    label: "Look around",
    phrase: "I look around carefully, taking in the scene.",
  },
  {
    id: "search",
    label: "Search area",
    phrase: "I search the area thoroughly for anything hidden.",
  },
  {
    id: "talk",
    label: "Talk",
    phrase: "I approach the nearest person and start a conversation.",
  },
  {
    id: "rest",
    label: "Rest",
    phrase: "I take a short rest and catch my breath.",
  },
  {
    id: "advance",
    label: "Advance",
    phrase: "I move forward cautiously, staying alert for danger.",
  },
]

export const COMBAT_QUICK_ACTIONS: readonly QuickActionDefinition[] = [
  {
    id: "attack",
    label: "Attack!",
    phrase: "I attack the nearest enemy with my weapon.",
  },
  {
    id: "defend",
    label: "Defend",
    phrase: "I take a defensive stance and watch for the next blow.",
  },
  {
    id: "dodge",
    label: "Dodge",
    phrase: "I dodge, trying to stay out of reach.",
  },
  {
    id: "heal",
    label: "Heal",
    phrase: "I drink a healing potion to recover.",
  },
  {
    id: "flee",
    label: "Flee!",
    phrase: "I disengage and try to flee from combat.",
  },
]

const LABEL_ALIASES: Record<string, string> = {
  "look around the scene": "I look around carefully, taking in the scene.",
  "ask a direct question": "I ask a direct question about what I just saw.",
  "wait and watch": "I wait and watch what happens next.",
  "step closer": "I step closer and take in the details.",
}

const PHRASE_BY_LABEL = new Map<string, string>([
  ...EXPLORATION_QUICK_ACTIONS.map((action) => [action.label.toLowerCase(), action.phrase] as const),
  ...COMBAT_QUICK_ACTIONS.map((action) => [action.label.toLowerCase(), action.phrase] as const),
  ...Object.entries(LABEL_ALIASES),
])

export const PLAYABLE_FALLBACK_PHRASES = [
  LABEL_ALIASES["look around the scene"]!,
  LABEL_ALIASES["ask a direct question"]!,
  LABEL_ALIASES["wait and watch"]!,
  LABEL_ALIASES["step closer"]!,
] as const

export function expandQuickAction(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return trimmed
  const talk = trimmed.match(/^talk to (.+)$/i)
  if (talk?.[1]) return `I talk to ${talk[1].trim()} and ask what they know.`
  return PHRASE_BY_LABEL.get(trimmed.toLowerCase()) ?? trimmed
}

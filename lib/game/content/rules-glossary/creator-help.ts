export interface CreatorHelpLabel {
  id: string
  name: string
  kind: "race" | "class"
  blurb: string
  beginnerRecommended: boolean
}

export const BEGINNER_RACE_ID = "human"
export const BEGINNER_CLASS_ID = "fighter"

export const CREATOR_RACE_HELP: CreatorHelpLabel[] = [
  {
    id: "human",
    name: "Human",
    kind: "race",
    blurb: "Flexible and easy to learn. Good at every role, with no extra rules to remember.",
    beginnerRecommended: true,
  },
  {
    id: "elf",
    name: "Elf",
    kind: "race",
    blurb: "Keen senses and a light step. Strong for scouts, archers, and spellcasters.",
    beginnerRecommended: false,
  },
  {
    id: "dwarf",
    name: "Dwarf",
    kind: "race",
    blurb: "Hardy and steady. A natural fit for front-line heroes who stay standing.",
    beginnerRecommended: false,
  },
  {
    id: "halfling",
    name: "Halfling",
    kind: "race",
    blurb: "Lucky and brave. Small, nimble, and hard to pin down.",
    beginnerRecommended: false,
  },
  {
    id: "dragonborn",
    name: "Dragonborn",
    kind: "race",
    blurb: "Draconic ancestry and a breath weapon. Bold, durable, and direct.",
    beginnerRecommended: false,
  },
  {
    id: "tiefling",
    name: "Tiefling",
    kind: "race",
    blurb: "Infernal heritage and innate magic. Charisma and fire resistance stand out.",
    beginnerRecommended: false,
  },
  {
    id: "half-elf",
    name: "Half-Elf",
    kind: "race",
    blurb: "Human adaptability with elven grace. Strong for faces of the party.",
    beginnerRecommended: false,
  },
  {
    id: "half-orc",
    name: "Half-Orc",
    kind: "race",
    blurb: "Powerful and relentless. Built for heroes who hit hard and stay up.",
    beginnerRecommended: false,
  },
  {
    id: "gnome",
    name: "Gnome",
    kind: "race",
    blurb: "Curious and clever. Excellent with magic, gadgets, and odd problems.",
    beginnerRecommended: false,
  },
  {
    id: "goliath",
    name: "Goliath",
    kind: "race",
    blurb: "Mountain-born strength. Tough, tall, and hard to shove aside.",
    beginnerRecommended: false,
  },
  {
    id: "aasimar",
    name: "Aasimar",
    kind: "race",
    blurb: "A celestial spark. Suited to protectors, healers, and radiant magic.",
    beginnerRecommended: false,
  },
  {
    id: "tabaxi",
    name: "Tabaxi",
    kind: "race",
    blurb: "Catlike speed and curiosity. Great for scouts who want to see everything.",
    beginnerRecommended: false,
  },
]

export const CREATOR_CLASS_HELP: CreatorHelpLabel[] = [
  {
    id: "fighter",
    name: "Fighter",
    kind: "class",
    blurb: "Straightforward weapons and armor. The clearest first class for a new player.",
    beginnerRecommended: true,
  },
  {
    id: "wizard",
    name: "Wizard",
    kind: "class",
    blurb: "A spellbook of prepared magic. Powerful, and more rules to learn.",
    beginnerRecommended: false,
  },
  {
    id: "rogue",
    name: "Rogue",
    kind: "class",
    blurb: "Sneak, skill, and precise strikes. Rewards positioning and clever plans.",
    beginnerRecommended: false,
  },
  {
    id: "cleric",
    name: "Cleric",
    kind: "class",
    blurb: "Divine magic, healing, and armor. Keeps allies standing.",
    beginnerRecommended: false,
  },
  {
    id: "ranger",
    name: "Ranger",
    kind: "class",
    blurb: "Wilderness hunter with a bow or blades. Tracks, travels, and fights at range.",
    beginnerRecommended: false,
  },
  {
    id: "paladin",
    name: "Paladin",
    kind: "class",
    blurb: "Armored champion with oaths and a little magic. Protects and smites.",
    beginnerRecommended: false,
  },
  {
    id: "barbarian",
    name: "Barbarian",
    kind: "class",
    blurb: "Rage, toughness, and heavy hits. Simple to play in a fight.",
    beginnerRecommended: false,
  },
  {
    id: "bard",
    name: "Bard",
    kind: "class",
    blurb: "Music, charm, and versatile magic. Strong in talk and support.",
    beginnerRecommended: false,
  },
  {
    id: "druid",
    name: "Druid",
    kind: "class",
    blurb: "Nature magic and wild shapes. Flexible, with extra forms to manage.",
    beginnerRecommended: false,
  },
  {
    id: "monk",
    name: "Monk",
    kind: "class",
    blurb: "Unarmed speed and focus. Mobile, precise, and light on armor.",
    beginnerRecommended: false,
  },
  {
    id: "sorcerer",
    name: "Sorcerer",
    kind: "class",
    blurb: "Magic in the blood. Fewer spells than a wizard, more ways to twist them.",
    beginnerRecommended: false,
  },
  {
    id: "warlock",
    name: "Warlock",
    kind: "class",
    blurb: "A pact patron and short-rest magic. Distinct rules, high flavor.",
    beginnerRecommended: false,
  },
]

export function recommendedCreatorPicks(): { race: CreatorHelpLabel; class: CreatorHelpLabel } {
  const race = CREATOR_RACE_HELP.find((row) => row.id === BEGINNER_RACE_ID)
  const klass = CREATOR_CLASS_HELP.find((row) => row.id === BEGINNER_CLASS_ID)
  if (!race || !klass) {
    throw new Error("LEARN_CREATOR_HELP_MISSING_RECOMMENDATION")
  }
  return { race, class: klass }
}

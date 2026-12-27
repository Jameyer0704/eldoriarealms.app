import type { GlossaryEntry, LearnTooltipId } from "./types"

export const RULES_GLOSSARY: GlossaryEntry[] = [
  {
    id: "d20",
    term: "d20",
    aliases: ["twenty-sided", "die", "dice", "natural"],
    category: "dice",
    short: "A d20 is a twenty-sided die. High rolls are better.",
    body: "Most risky actions use a twenty-sided die, written d20. You roll it, add a bonus from your hero, and compare the total to a target number. A 20 on the die itself is a natural 20.",
  },
  {
    id: "ability_check",
    term: "Ability check",
    aliases: ["skill check", "check", "dc", "difficulty"],
    category: "checks",
    short: "An ability check is d20 plus your bonus, trying to meet a target number.",
    body: "When the story asks if you notice, persuade, climb, or recall something, you make an ability check. Roll a d20, add the matching ability or skill bonus, and try to meet the Difficulty Class (DC). Meeting or beating the DC succeeds.",
  },
  {
    id: "ac",
    term: "Armor Class (AC)",
    aliases: ["armor class", "armour class", "to hit"],
    category: "combat",
    short: "AC is how hard you are to hit. An attack must meet or beat it.",
    body: "Armor Class is a number on your hero sheet. When someone attacks you, they roll a d20, add their attack bonus, and hit if the total is equal to or higher than your AC. Shields, armor, and a high Dexterity can raise AC.",
  },
  {
    id: "hp",
    term: "Hit Points (HP)",
    aliases: ["hit points", "health", "damage"],
    category: "combat",
    short: "HP is how much harm you can take before you fall.",
    body: "Hit Points measure how much punishment your hero can take. Damage lowers HP. At 0 HP you fall and must make death saves unless a rule or rescue brings you back. Resting and healing restore HP.",
  },
  {
    id: "advantage",
    term: "Advantage",
    aliases: ["disadvantage", "roll twice"],
    category: "dice",
    short: "Advantage means roll two d20s and keep the higher one.",
    body: "Advantage is a favor from the scene: high ground, help, or a clever setup. Roll two d20s and use the higher result. Disadvantage is the reverse: roll two and keep the lower. They cancel if you have both.",
  },
  {
    id: "saving_throw",
    term: "Saving throw",
    aliases: ["save", "saving throws", "resist"],
    category: "checks",
    short: "A saving throw is a d20 roll to resist harm, magic, or a hazard.",
    body: "When fire, poison, a spell, or a collapsing floor hits you, you make a saving throw. Roll a d20, add the matching save bonus, and try to meet the DC. Success often means half damage or no effect.",
  },
  {
    id: "modifier",
    term: "Modifier",
    aliases: ["bonus", "ability modifier"],
    category: "character",
    short: "A modifier is the bonus or penalty added to the d20.",
    body: "Each ability score becomes a modifier. A 10 or 11 is +0, 12 or 13 is +1, and so on. Trained skills also add your proficiency bonus. The modifier is what you add after the die lands.",
  },
  {
    id: "proficiency",
    term: "Proficiency",
    aliases: ["trained", "proficiency bonus"],
    category: "character",
    short: "Proficiency is extra bonus on things your hero is trained to do.",
    body: "If your class or background trained you in a skill, save, weapon, or tool, you add a proficiency bonus. It starts at +2 and grows as you level. Untrained checks use only the ability modifier.",
  },
  {
    id: "initiative",
    term: "Initiative",
    aliases: ["turn order", "who goes first"],
    category: "combat",
    short: "Initiative is a d20 roll that sets who acts first in a fight.",
    body: "When a fight starts, each combatant rolls initiative: d20 plus Dexterity modifier. Highest total acts first, then the next, and the order repeats each round.",
  },
  {
    id: "attack_roll",
    term: "Attack roll",
    aliases: ["to-hit", "hit"],
    category: "combat",
    short: "An attack roll is d20 plus your attack bonus, trying to meet the target's AC.",
    body: "To hit with a weapon or spell attack, roll a d20 and add your attack bonus. If the total meets or beats the target's AC, you hit and then roll damage.",
  },
  {
    id: "journal",
    term: "Journal",
    aliases: ["quests", "log"],
    category: "exploration",
    short: "The journal holds quests, notes, and what just happened.",
    body: "Open Quests on the play dock, or the story drawer, to read objectives. The journal does not spend a turn. Use it when you forget a name, a place, or the next step.",
  },
  {
    id: "talk",
    term: "Talk",
    aliases: ["npc", "conversation"],
    category: "exploration",
    short: "Walk up to a person and use Interact or E to talk.",
    body: "People on the map are NPCs. Stand beside them and press E, tap Interact, or choose Talk. Talking can start quests, share rumors, or change how someone feels about you.",
  },
  {
    id: "inspect",
    term: "Inspect",
    aliases: ["look", "examine", "search"],
    category: "exploration",
    short: "Inspect looks closer at an object without taking it.",
    body: "Stand by a slate, rail, crate, or door and inspect it. You learn what it is. Some objects hide a check, a clue, or a later quest step.",
  },
  {
    id: "pick_up",
    term: "Pick up",
    aliases: ["loot", "take", "item"],
    category: "exploration",
    short: "Pick up puts a nearby item in your bag.",
    body: "If an object can be taken, use pick up. The item goes to your inventory. Some finds are unique and only appear once.",
  },
]

export const LEARN_TOOLTIP_IDS: LearnTooltipId[] = [
  "d20",
  "ability_check",
  "ac",
  "hp",
  "advantage",
  "saving_throw",
]

export function glossaryEntryById(id: string): GlossaryEntry | undefined {
  return RULES_GLOSSARY.find((entry) => entry.id === id)
}

export function tooltipCopy(id: LearnTooltipId): { term: string; short: string } {
  const entry = glossaryEntryById(id)
  if (!entry) {
    return { term: id, short: "" }
  }
  return { term: entry.term, short: entry.short }
}

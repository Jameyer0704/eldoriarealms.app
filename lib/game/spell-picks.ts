import type { CharacterClass } from "@/lib/types"
import { SPELLCASTER_SPELLS } from "@/lib/types"
import { lookupSpell } from "@/lib/game/content/spells"

export type SpellIconKind =
  | "sparkles"
  | "flame"
  | "heart"
  | "shield"
  | "zap"
  | "eye"
  | "moon"
  | "sun"
  | "wand"

export interface SpellPickInfo {
  tagline: string
  when: string
  icon: SpellIconKind
  levelLabel: "Cantrip" | "1st level"
}

const SPELL_COPY: Record<string, Omit<SpellPickInfo, "levelLabel">> = {
  "Charm Person": {
    tagline: "Make someone friendly to you for a while.",
    when: "Sweet-talk a guard, soften a rival, or spark a flirtation.",
    icon: "heart",
  },
  Shield: {
    tagline: "A quick shield of force when danger strikes.",
    when: "Right before an enemy's attack lands on you.",
    icon: "shield",
  },
  "Fire Bolt": {
    tagline: "Hurl a bolt of fire at a far target.",
    when: "Open a fight or finish a wounded foe from safety.",
    icon: "flame",
  },
  Prestidigitation: {
    tagline: "Tiny harmless magic tricks and flair.",
    when: "Add atmosphere, distractions, or a touch of drama.",
    icon: "sparkles",
  },
  "Magic Missile": {
    tagline: "Three unmissable darts of force.",
    when: "When you cannot afford a bad roll.",
    icon: "zap",
  },
  "Mage Hand": {
    tagline: "A floating hand moves small objects.",
    when: "Reach something risky or play a prank from afar.",
    icon: "wand",
  },
  "Sacred Flame": {
    tagline: "Radiant fire that ignores cover.",
    when: "Smite foes hiding behind allies or barricades.",
    icon: "sun",
  },
  Guidance: {
    tagline: "Bless someone with a little extra luck.",
    when: "Before an ally—or you—attempts something tricky.",
    icon: "sparkles",
  },
  "Cure Wounds": {
    tagline: "Close-range healing touch.",
    when: "After a nasty hit when you can reach your ally.",
    icon: "heart",
  },
  Bless: {
    tagline: "Bolster allies' attacks and saves.",
    when: "Right before a tense roll or battle.",
    icon: "sun",
  },
  "Hunter's Mark": {
    tagline: "Mark a quarry to hit harder and track it.",
    when: "When one enemy must fall or be hunted down.",
    icon: "eye",
  },
  Sleep: {
    tagline: "Gently drop weak foes into slumber.",
    when: "Outnumbering low-HP enemies without killing them.",
    icon: "moon",
  },
  "Eldritch Blast": {
    tagline: "Your signature crackling beam.",
    when: "Reliable damage every turn at range.",
    icon: "zap",
  },
  Hex: {
    tagline: "Curse a foe to take extra damage.",
    when: "Focus fire on one boss or rival.",
    icon: "eye",
  },
}

/** Curated loadouts — same spirit as guided archetype presets (5 spells). */
export const RECOMMENDED_SPELLS_BY_CLASS: Record<string, string[]> = {
  Sorcerer: ["Fire Bolt", "Prestidigitation", "Charm Person", "Shield", "Magic Missile"],
  Wizard: ["Fire Bolt", "Mage Hand", "Magic Missile", "Shield", "Charm Person"],
  Rogue: [],
  Fighter: [],
  Cleric: ["Sacred Flame", "Guidance", "Cure Wounds", "Bless", "Shield of Faith"],
  Ranger: ["Cure Wounds", "Hunter's Mark", "Speak with Animals", "Fog Cloud", "Ensnaring Strike"],
  Warlock: ["Eldritch Blast", "Prestidigitation", "Hex", "Charm Person", "Armor of Agathys"],
  Druid: ["Guidance", "Produce Flame", "Cure Wounds", "Entangle", "Goodberry"],
  Bard: ["Vicious Mockery", "Prestidigitation", "Charm Person", "Healing Word", "Sleep"],
  Paladin: ["Cure Wounds", "Bless", "Shield of Faith", "Divine Favor", "Command"],
}

export const RECOMMENDED_SPELLS_BY_ARCHETYPE: Record<string, string[]> = {
  enchantress: RECOMMENDED_SPELLS_BY_CLASS.Sorcerer,
  scholar: RECOMMENDED_SPELLS_BY_CLASS.Wizard,
  shadow: [],
  knight: [],
  wanderer: RECOMMENDED_SPELLS_BY_CLASS.Ranger,
  devoted: RECOMMENDED_SPELLS_BY_CLASS.Cleric,
}

export const SPELLS_REQUIRED_COUNT = 5

export function recommendedSpellsForClass(characterClass: CharacterClass): string[] {
  const curated = RECOMMENDED_SPELLS_BY_CLASS[characterClass] ?? []
  if (curated.length >= SPELLS_REQUIRED_COUNT) return curated.slice(0, SPELLS_REQUIRED_COUNT)

  const pool = SPELLCASTER_SPELLS[characterClass]
  if (!pool) return curated
  const merged = [...curated, ...pool.cantrips, ...pool.level1]
  const seen = new Set<string>()
  const out: string[] = []
  for (const name of merged) {
    if (seen.has(name)) continue
    seen.add(name)
    out.push(name)
    if (out.length >= SPELLS_REQUIRED_COUNT) break
  }
  return out
}

export function spellLevelLabel(name: string, characterClass: CharacterClass): SpellPickInfo["levelLabel"] {
  const pool = SPELLCASTER_SPELLS[characterClass]
  if (!pool) return "1st level"
  if (pool.cantrips.includes(name)) return "Cantrip"
  return "1st level"
}

export function getSpellPickInfo(name: string, characterClass: CharacterClass): SpellPickInfo {
  const levelLabel = spellLevelLabel(name, characterClass)
  const copy = SPELL_COPY[name]
  if (copy) return { ...copy, levelLabel }

  const canonical = lookupSpell(name)
  const tagline = canonical
    ? canonical.description.split(".")[0]!.slice(0, 90) + "."
    : "A handy spell from your class list."
  return {
    tagline,
    when: "When the story calls for this kind of magic.",
    icon: "wand",
    levelLabel,
  }
}

export function spellsPickStatus(selected: number, required = SPELLS_REQUIRED_COUNT): string {
  if (selected >= required) return `All set (${required}/${required})`
  const left = required - selected
  return `Pick ${left} more spell${left === 1 ? "" : "s"} (${selected}/${required})`
}
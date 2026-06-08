/**
 * Canonical race definitions for Eldoria.
 * Covers all 12 races listed in lib/types.ts CHARACTER_RACES plus extras.
 * Stats follow 5th-edition SRD conventions.
 */

import type { RaceDefinition } from "./types"

export const CANONICAL_RACES: Record<string, RaceDefinition> = {

  human: {
    id: "human",
    name: "Human",
    description:
      "The most numerous and diverse of all peoples in Eldoria, humans are defined not by any single trait but by their extraordinary adaptability. Their short lifespans push them toward ambition and passion, and their empires have shaped the world more than any other race.",
    abilityScoreIncreases: [
      { ability: "Strength", increase: 1 },
      { ability: "Dexterity", increase: 1 },
      { ability: "Constitution", increase: 1 },
      { ability: "Intelligence", increase: 1 },
      { ability: "Wisdom", increase: 1 },
      { ability: "Charisma", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "one extra language of your choice"],
    features: [
      {
        name: "Adaptable",
        description:
          "Humans gain +1 to all six ability scores, reflecting their remarkable versatility. They lack the focused power of dwarven endurance or elven grace, but excel in every field they turn their hands to.",
      },
      {
        name: "Extra Language",
        description:
          "Humans grow up in cosmopolitan settings and pick up one additional language of their choice, reflecting their talent for trade and diplomacy.",
      },
    ],
  },

  elf: {
    id: "elf",
    name: "Elf",
    description:
      "Graceful, long-lived, and deeply attuned to the magical underpinnings of the world, elves have walked Eldoria for millennia. Their keen senses, innate magical affinity, and legendary patience make them formidable mages and scouts alike.",
    abilityScoreIncreases: [
      { ability: "Dexterity", increase: 2 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Elvish"],
    darkvision: 60,
    features: [
      {
        name: "Keen Senses",
        description:
          "You have proficiency in the Perception skill, reflecting your sharp elven senses honed over centuries of vigilance in ancient forests.",
      },
      {
        name: "Fey Ancestry",
        description:
          "You have advantage on saving throws against being charmed, and magic can't put you to sleep. The enchantments of lesser fey and mortal spellcasters simply do not take hold on an elven mind.",
      },
      {
        name: "Trance",
        description:
          "Elves don't need to sleep. Instead, they meditate deeply for 4 hours a day — the equivalent of a long rest. While meditating, they dream after a fashion, communing with memories stretching back centuries.",
      },
      {
        name: "Elven Subrace",
        description:
          "High elves gain +1 Intelligence, proficiency with longsword, shortsword, shortbow and longbow, one cantrip from the wizard list, and an extra language. Wood elves gain +1 Wisdom, proficiency with those same weapons, a 35-foot speed, and the Mask of the Wild feature.",
      },
    ],
  },

  dwarf: {
    id: "dwarf",
    name: "Dwarf",
    description:
      "Stout, sturdy, and stubborn, dwarves are masters of stone and steel forged over centuries beneath Eldoria's mountains. Their deep bond with the earth gives them unnatural resilience against poison and magic, and their memories for grudges — and oaths — are legendary.",
    abilityScoreIncreases: [
      { ability: "Constitution", increase: 2 },
    ],
    speed: 25,
    size: "Medium",
    languages: ["Common", "Dwarvish"],
    darkvision: 60,
    features: [
      {
        name: "Dwarven Resilience",
        description:
          "You have advantage on saving throws against poison, and you have resistance against poison damage. Centuries of brewing and mining in toxic environments have inured dwarven constitutions against most toxins.",
      },
      {
        name: "Dwarven Combat Training",
        description:
          "You have proficiency with the battleaxe, handaxe, light hammer, and warhammer — the classical weapons of dwarven warriors and craftspeople.",
      },
      {
        name: "Stonecunning",
        description:
          "Whenever you make an Intelligence (History) check related to the origin of stonework, you are considered proficient in the History skill and add double your proficiency bonus to the check.",
      },
      {
        name: "Dwarven Subrace",
        description:
          "Hill dwarves gain +1 Wisdom, proficiency with the healer's kit, and 1 additional hit point per level. Mountain dwarves gain +2 Strength and armor proficiency with light and medium armor.",
      },
    ],
  },

  halfling: {
    id: "halfling",
    name: "Halfling",
    description:
      "Small and nimble, halflings survive in a world of larger folk through luck, pluck, and an uncanny ability to go unnoticed. They are warm, community-minded people who nonetheless produce some of the most capable rogues, scouts, and burglars in Eldoria.",
    abilityScoreIncreases: [
      { ability: "Dexterity", increase: 2 },
    ],
    speed: 25,
    size: "Small",
    languages: ["Common", "Halfling"],
    features: [
      {
        name: "Lucky",
        description:
          "When you roll a 1 on the d20 for an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll. This uncanny luck seems to follow halflings wherever they go.",
      },
      {
        name: "Brave",
        description:
          "You have advantage on saving throws against being frightened. Despite their small stature, halflings are known throughout Eldoria for their unshakeable courage in the face of monsters far larger than themselves.",
      },
      {
        name: "Halfling Nimbleness",
        description:
          "You can move through the space of any creature that is of a size larger than yours.",
      },
      {
        name: "Halfling Subrace",
        description:
          "Lightfoot halflings gain +1 Charisma and the ability to hide behind creatures one size larger. Stout halflings gain +1 Constitution, advantage on saves against poison, and resistance to poison damage.",
      },
    ],
  },

  dragonborn: {
    id: "dragonborn",
    name: "Dragonborn",
    description:
      "Born of draconic power and forged in the image of the great wyrms of legend, dragonborn walk through Eldoria as living reminders that the age of dragons is not entirely past. Each carries the legacy of a particular dragon color in their scales, breath, and soul.",
    abilityScoreIncreases: [
      { ability: "Strength", increase: 2 },
      { ability: "Charisma", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Draconic"],
    features: [
      {
        name: "Draconic Ancestry",
        description:
          "You have draconic ancestry of a particular dragon type — Black (acid), Blue (lightning), Brass (fire), Bronze (lightning), Copper (acid), Gold (fire), Green (poison), Red (fire), Silver (cold), or White (cold). This determines your breath weapon's damage type and your damage resistance.",
      },
      {
        name: "Breath Weapon",
        description:
          "You can use your action to exhale destructive energy. The breath weapon's shape, size, and damage type depend on your draconic ancestry (typically a 15-foot cone or 30-foot line dealing 2d6 damage, with a Dexterity or Constitution save). Usable once per short rest.",
      },
      {
        name: "Damage Resistance",
        description:
          "You have resistance to the damage type associated with your draconic ancestry, reflecting your scales' deep connection to the element your forebears breathed.",
      },
    ],
  },

  gnome: {
    id: "gnome",
    name: "Gnome",
    description:
      "The most curious and inventive of all folk, gnomes greet the world with insatiable enthusiasm and boundless imagination. Whether tinkering with mechanical contraptions or unraveling the secrets of illusion magic, gnomes bring an infectious energy to every adventuring party.",
    abilityScoreIncreases: [
      { ability: "Intelligence", increase: 2 },
    ],
    speed: 25,
    size: "Small",
    languages: ["Common", "Gnomish"],
    darkvision: 60,
    features: [
      {
        name: "Gnome Cunning",
        description:
          "You have advantage on all Intelligence, Wisdom, and Charisma saving throws against magic. Gnome scholars believe this resistance stems from the same fey ancestry that produces their natural curiosity.",
      },
      {
        name: "Gnome Subrace",
        description:
          "Forest gnomes gain +1 Dexterity, the Minor Illusion cantrip, and the ability to speak with small beasts. Rock gnomes gain +1 Constitution and proficiency with tinker's tools, allowing them to craft tiny clockwork devices.",
      },
    ],
  },

  half_elf: {
    id: "half_elf",
    name: "Half-Elf",
    description:
      "Walking between two worlds, half-elves inherit the elves' grace and magical intuition alongside the adaptable ambition of their human heritage. They are often diplomats and explorers, equally at home in elven courts and human cities — and sometimes fully welcome in neither.",
    abilityScoreIncreases: [
      { ability: "Charisma", increase: 2 },
      { ability: "Strength", increase: 1 },
      { ability: "Dexterity", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Elvish", "one extra language of your choice"],
    darkvision: 60,
    features: [
      {
        name: "Fey Ancestry",
        description:
          "You have advantage on saving throws against being charmed, and magic can't put you to sleep — an inheritance from your elven bloodline.",
      },
      {
        name: "Skill Versatility",
        description:
          "You gain proficiency in two skills of your choice, reflecting the broad competence half-elves develop navigating multiple cultures.",
      },
    ],
  },

  half_orc: {
    id: "half_orc",
    name: "Half-Orc",
    description:
      "Powerful and intimidating, half-orcs bear the physical strength of their orcish heritage tempered by human endurance and grit. They are often underestimated until they stand back up from wounds that would drop anyone else — their relentless vitality is the stuff of battlefield legend.",
    abilityScoreIncreases: [
      { ability: "Strength", increase: 2 },
      { ability: "Constitution", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Orc"],
    darkvision: 60,
    features: [
      {
        name: "Menacing",
        description:
          "You gain proficiency in the Intimidation skill. Your imposing presence and orcish features have a way of ending arguments before they begin.",
      },
      {
        name: "Relentless Endurance",
        description:
          "When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. You can't use this feature again until you finish a long rest.",
      },
      {
        name: "Savage Attacks",
        description:
          "When you score a critical hit with a melee weapon attack, you can roll one of the weapon's damage dice one additional time and add it to the extra damage of the critical hit.",
      },
    ],
  },

  tiefling: {
    id: "tiefling",
    name: "Tiefling",
    description:
      "Descendants of humans who made dark pacts with infernal powers, tieflings carry the mark of their diabolical ancestry in horns, tails, and unnaturally colored skin. They are often met with suspicion — but their infernal heritage also grants them an iron will and a natural affinity for dark magic.",
    abilityScoreIncreases: [
      { ability: "Intelligence", increase: 1 },
      { ability: "Charisma", increase: 2 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Infernal"],
    darkvision: 60,
    features: [
      {
        name: "Hellish Resistance",
        description:
          "You have resistance to fire damage. The blood of Asmodeus and his kin that flows in your veins protects you from the fires of the Nine Hells.",
      },
      {
        name: "Infernal Legacy",
        description:
          "You know the Thaumaturgy cantrip. At 3rd level you can cast Hellish Rebuke once per day as a 2nd-level spell. At 5th level you can cast Darkness once per day. Charisma is your spellcasting ability for these.",
      },
    ],
  },

  goliath: {
    id: "goliath",
    name: "Goliath",
    description:
      "Born on the highest mountain peaks of Eldoria, goliaths are giant-kin who have inherited the sheer size and strength of their colossal ancestors. They live by a strict code of personal excellence and fair competition, and their legendary endurance lets them push past limits that would break lesser beings.",
    abilityScoreIncreases: [
      { ability: "Strength", increase: 2 },
      { ability: "Constitution", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Giant"],
    features: [
      {
        name: "Natural Athlete",
        description:
          "You have proficiency in the Athletics skill. Your body was shaped by a lifetime of climbing sheer cliff faces and crossing glaciers in howling winds.",
      },
      {
        name: "Stone's Endurance",
        description:
          "You can focus yourself to occasionally shrug off injury. When you take damage, you can use your reaction to roll a d12 and add your Constitution modifier, reducing the damage by that total. You must finish a short or long rest before you can use this feature again.",
      },
      {
        name: "Powerful Build",
        description:
          "You count as one size larger when determining your carrying capacity and the weight you can push, drag, or lift.",
      },
      {
        name: "Mountain Born",
        description:
          "You are acclimated to high altitude, including elevations above 20,000 feet. You are also naturally adapted to cold climates and have resistance to cold damage.",
      },
    ],
  },

  aasimar: {
    id: "aasimar",
    name: "Aasimar",
    description:
      "Touched by celestial blood, aasimar carry a spark of divine light within them. Some are descended from angels, others blessed by gods at birth. They stand as beacons of hope and righteousness in Eldoria — or, when corrupted, as tragic warnings of fallen grace.",
    abilityScoreIncreases: [
      { ability: "Charisma", increase: 2 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "Celestial"],
    darkvision: 60,
    features: [
      {
        name: "Celestial Resistance",
        description:
          "You have resistance to necrotic damage and radiant damage, inherited from your celestial heritage.",
      },
      {
        name: "Healing Hands",
        description:
          "As an action, you can touch a creature and cause it to regain a number of hit points equal to your level. Once you use this trait, you can't use it again until you finish a long rest.",
      },
      {
        name: "Light Bearer",
        description:
          "You know the Light cantrip. Charisma is your spellcasting ability for it.",
      },
      {
        name: "Celestial Subrace",
        description:
          "Protector aasimar gain +1 Wisdom and can unfurl wings at 3rd level to gain a flying speed of 30 feet. Scourge aasimar gain +1 Constitution and can emit searing light in an aura. Fallen aasimar gain +1 Strength and can radiate necrotic energy to weaken foes.",
      },
    ],
  },

  tabaxi: {
    id: "tabaxi",
    name: "Tabaxi",
    description:
      "Lithe feline humanoids from distant jungles, tabaxi are driven by an insatiable curiosity about the wider world. They collect knowledge, trinkets, and stories with equal enthusiasm, and their catlike bodies make them among the fastest climbers and most dexterous scouts in all of Eldoria.",
    abilityScoreIncreases: [
      { ability: "Dexterity", increase: 2 },
      { ability: "Charisma", increase: 1 },
    ],
    speed: 30,
    size: "Medium",
    languages: ["Common", "one extra language of your choice"],
    darkvision: 60,
    features: [
      {
        name: "Feline Agility",
        description:
          "Your reflexes and agility allow you to move with a burst of speed. When you move on your turn in combat, you can double your speed until the end of the turn. Once you use this trait, you can't use it again until you move 0 feet on one of your turns.",
      },
      {
        name: "Cat's Claws",
        description:
          "Because of your claws, you have a climbing speed of 20 feet. In addition, your claws are natural weapons, which you can use to make unarmed strikes dealing 1d4 slashing damage.",
      },
      {
        name: "Cat's Talent",
        description:
          "You have proficiency in the Perception and Stealth skills, reflecting the tabaxi's legendary predatory senses.",
      },
    ],
  },
}

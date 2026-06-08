/**
 * Canonical class definitions for Eldoria.
 * All 12 classes from the 5e SRD, with starting equipment referencing
 * canonical item IDs from items.ts.
 */

import type { ClassDefinition } from "./types"

export const CANONICAL_CLASSES: Record<string, ClassDefinition> = {

  fighter: {
    id: "fighter",
    name: "Fighter",
    description:
      "Masters of combat, fighters are the most versatile warriors in Eldoria. They combine superb athleticism with broad weapon skill and armor mastery — whether holding the line with sword and shield or unleashing a hail of arrow fire from range.",
    hitDie: 10,
    primaryAbility: ["Strength", "Dexterity"],
    savingThrows: ["Strength", "Constitution"],
    armorProficiencies: ["light", "medium", "heavy", "shields"],
    weaponProficiencies: ["simple", "martial"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Acrobatics", "Animal Handling", "Athletics", "History",
      "Insight", "Intimidation", "Perception", "Survival",
    ],
    isSpellcaster: false,
    features: [
      {
        name: "Fighting Style",
        level: 1,
        description:
          "You adopt a particular style of fighting: Archery (+2 to ranged attack rolls), Defense (+1 AC while armored), Dueling (+2 damage with a one-handed weapon when no other weapon is held), or Great Weapon Fighting (reroll 1s and 2s on damage dice with two-handed weapons).",
      },
      {
        name: "Second Wind",
        level: 1,
        description:
          "You have a limited well of stamina that you can draw on to protect yourself from harm. On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level. You must finish a short or long rest to use this feature again.",
      },
      {
        name: "Action Surge",
        level: 2,
        description:
          "Starting at 2nd level, you can push yourself beyond your normal limits for a moment. On your turn, you can take one additional action on top of your regular action. You must finish a short or long rest to use this feature again.",
      },
      {
        name: "Extra Attack",
        level: 5,
        description:
          "Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn. The number of attacks increases to three when you reach 11th level and to four at 20th level.",
      },
      {
        name: "Indomitable",
        level: 9,
        description:
          "Beginning at 9th level, you can reroll a saving throw that you fail. If you do so, you must use the new roll, and you can't use this feature again until you finish a long rest.",
      },
    ],
    startingGold: 100,
    startingEquipmentIds: ["chain_mail", "longsword", "shield", "handaxe", "handaxe", "dungeoneers_pack"],
  },

  wizard: {
    id: "wizard",
    name: "Wizard",
    description:
      "Scholars of the arcane, wizards spend decades mastering spells recorded in their spellbooks. Through study and intellect rather than divine blessing or innate power, they bend reality itself — unleashing fire, conjuring lightning, and unraveling the fabric of the world.",
    hitDie: 6,
    primaryAbility: ["Intelligence"],
    savingThrows: ["Intelligence", "Wisdom"],
    armorProficiencies: [],
    weaponProficiencies: ["daggers", "darts", "slings", "quarterstaffs", "light crossbows"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Arcana", "History", "Insight", "Investigation", "Medicine", "Religion",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Intelligence",
    features: [
      {
        name: "Spellcasting",
        level: 1,
        description:
          "As a student of arcane magic, you have a spellbook containing six 1st-level wizard spells. You prepare a number of spells equal to your Intelligence modifier + your wizard level each day, casting them using spell slots that replenish on a long rest.",
      },
      {
        name: "Arcane Recovery",
        level: 1,
        description:
          "You have learned to regain some of your magical energy by studying your spellbook. Once per day after a short rest, you can recover expended spell slots with a combined level no greater than half your wizard level (rounded up).",
      },
      {
        name: "Arcane Tradition",
        level: 2,
        description:
          "When you reach 2nd level, you choose an arcane tradition, shaping your practice of magic: School of Evocation, School of Abjuration, School of Illusion, and others. Your choice grants you features at 2nd, 6th, 10th, and 14th level.",
      },
      {
        name: "Spell Mastery",
        level: 18,
        description:
          "At 18th level, you have achieved mastery over two spells. Choose two spells of 1st or 2nd level in your spellbook. You can cast each of them at their lowest level without expending a spell slot.",
      },
      {
        name: "Signature Spells",
        level: 20,
        description:
          "At 20th level, you gain mastery over two powerful spells and can cast them with little effort. Choose two 3rd-level wizard spells in your spellbook as your signature spells. You always have them prepared and can cast each once without a spell slot per short rest.",
      },
    ],
    startingGold: 100,
    startingEquipmentIds: ["quarterstaff", "spellbook", "arcane_focus", "explorers_pack"],
  },

  rogue: {
    id: "rogue",
    name: "Rogue",
    description:
      "Cunning, adaptable, and deadly in the shadows, rogues rely on stealth and cunning rather than raw might. A rogue who gets the drop on a foe deals crippling sneak-attack damage — and when cornered, their uncanny reflexes help them dodge attacks that would floor anyone else.",
    hitDie: 8,
    primaryAbility: ["Dexterity"],
    savingThrows: ["Dexterity", "Intelligence"],
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple", "hand crossbows", "longswords", "rapiers", "shortswords"],
    skillChoiceCount: 4,
    skillChoicePool: [
      "Acrobatics", "Athletics", "Deception", "Insight", "Intimidation",
      "Investigation", "Perception", "Performance", "Persuasion", "Sleight of Hand", "Stealth",
    ],
    isSpellcaster: false,
    features: [
      {
        name: "Sneak Attack",
        level: 1,
        description:
          "Beginning at 1st level, you know how to strike subtly and exploit a foe's distraction. Once per turn, you can deal an extra 1d6 damage to one creature you hit with an attack if you have advantage on the attack roll or an ally is adjacent to the target. This damage increases as you level.",
      },
      {
        name: "Thieves' Cant",
        level: 1,
        description:
          "During your rogue training you learned thieves' cant, a secret mix of dialect, jargon, and code that allows you to hide messages in seemingly normal conversation. You can also understand and speak the argot of the criminal underworld.",
      },
      {
        name: "Cunning Action",
        level: 2,
        description:
          "Starting at 2nd level, your quick thinking and agility allow you to move and act quickly. You can take a bonus action each turn to take the Dash, Disengage, or Hide action.",
      },
      {
        name: "Uncanny Dodge",
        level: 5,
        description:
          "Starting at 5th level, when an attacker that you can see hits you with an attack, you can use your reaction to halve the attack's damage against you.",
      },
      {
        name: "Evasion",
        level: 7,
        description:
          "Beginning at 7th level, you can nimbly dodge out of the way of certain area effects. When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage on a success and only half damage on a failure.",
      },
    ],
    startingGold: 100,
    startingEquipmentIds: ["rapier", "shortbow", "leather", "thieves_tools", "dungeoneers_pack"],
  },

  cleric: {
    id: "cleric",
    name: "Cleric",
    description:
      "Divine conduits between the mortal world and the gods, clerics channel sacred power to heal the wounded, smite the wicked, and bend the forces of life and death. No two clerics are alike — each divine domain grants strikingly different abilities.",
    hitDie: 8,
    primaryAbility: ["Wisdom"],
    savingThrows: ["Wisdom", "Charisma"],
    armorProficiencies: ["light", "medium", "shields"],
    weaponProficiencies: ["simple"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "History", "Insight", "Medicine", "Persuasion", "Religion",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Wisdom",
    features: [
      {
        name: "Spellcasting",
        level: 1,
        description:
          "As a conduit for divine power, you can cast cleric spells. You prepare a number of spells equal to your Wisdom modifier + your cleric level each day from the entire cleric spell list, and cast them using spell slots that replenish on a long rest.",
      },
      {
        name: "Divine Domain",
        level: 1,
        description:
          "Choose a domain related to your deity: Life, Light, War, Knowledge, Trickery, Nature, Tempest, or Death. Each domain grants bonus spells and special features at 1st, 2nd, 6th, 8th, and 17th level.",
      },
      {
        name: "Channel Divinity",
        level: 2,
        description:
          "At 2nd level, you gain the ability to channel divine energy directly from your deity, using that energy to fuel magical effects. You start with two such effects: Turn Undead and an effect determined by your domain.",
      },
      {
        name: "Destroy Undead",
        level: 5,
        description:
          "Starting at 5th level, when an undead fails its saving throw against your Turn Undead feature, the creature is instantly destroyed if its challenge rating is at or below a threshold determined by your cleric level.",
      },
      {
        name: "Divine Intervention",
        level: 10,
        description:
          "Beginning at 10th level, you can call on your deity to intervene on your behalf. Roll a d100; if you roll equal to or lower than your cleric level, your deity intervenes. At 20th level, the call automatically succeeds.",
      },
    ],
    startingGold: 125,
    startingEquipmentIds: ["mace", "scale_mail", "shield", "holy_symbol", "explorers_pack"],
  },

  ranger: {
    id: "ranger",
    name: "Ranger",
    description:
      "Wilderness experts who blend martial prowess with light magic, rangers are the wardens of the untamed world. They track quarry across any terrain, fight with bow or blade, and call upon nature's power to aid their hunts and protect their companions.",
    hitDie: 10,
    primaryAbility: ["Dexterity", "Wisdom"],
    savingThrows: ["Strength", "Dexterity"],
    armorProficiencies: ["light", "medium", "shields"],
    weaponProficiencies: ["simple", "martial"],
    skillChoiceCount: 3,
    skillChoicePool: [
      "Animal Handling", "Athletics", "Insight", "Investigation",
      "Nature", "Perception", "Stealth", "Survival",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Wisdom",
    features: [
      {
        name: "Favored Enemy",
        level: 1,
        description:
          "You have significant experience studying, tracking, hunting, and even talking to a certain type of enemy: beasts, humanoids, undead, or one other type of your choice. You have advantage on Survival checks to track and Intelligence checks to recall information about them.",
      },
      {
        name: "Natural Explorer",
        level: 1,
        description:
          "You are a master of navigating the natural world, and you react with swift and decisive action when attacked. When traveling in your favored terrain, difficult terrain doesn't slow your group, your group can't become lost by nonmagical means, and you move stealthily at a normal pace.",
      },
      {
        name: "Fighting Style",
        level: 2,
        description:
          "At 2nd level, you adopt a fighting style: Archery, Defense, Dueling, or Two-Weapon Fighting, shaping your combat approach.",
      },
      {
        name: "Primeval Awareness",
        level: 3,
        description:
          "Beginning at 3rd level, you can use your action to focus your awareness on the region around you. For 1 minute per ranger level you expend a spell slot, you can sense whether certain types of creatures are present within 1 mile.",
      },
      {
        name: "Extra Attack",
        level: 5,
        description:
          "Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.",
      },
    ],
    startingGold: 125,
    startingEquipmentIds: ["shortsword", "shortsword", "longbow", "leather", "dungeoneers_pack"],
  },

  barbarian: {
    id: "barbarian",
    name: "Barbarian",
    description:
      "Primal warriors who channel fury into unstoppable combat power, barbarians hail from fierce tribal cultures or untamed wildernesses. When they rage, they shrug off wounds that would drop others and strike with terrifying force — a berserker on the battlefield is both ally and force of nature.",
    hitDie: 12,
    primaryAbility: ["Strength"],
    savingThrows: ["Strength", "Constitution"],
    armorProficiencies: ["light", "medium", "shields"],
    weaponProficiencies: ["simple", "martial"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Animal Handling", "Athletics", "Intimidation",
      "Nature", "Perception", "Survival",
    ],
    isSpellcaster: false,
    features: [
      {
        name: "Rage",
        level: 1,
        description:
          "In battle, you fight with primal ferocity. On your turn, you can enter a rage as a bonus action. While raging you have advantage on Strength checks and saves, gain bonus damage (+2 at level 1), and have resistance to bludgeoning, piercing, and slashing damage. Rage lasts 1 minute.",
      },
      {
        name: "Unarmored Defense",
        level: 1,
        description:
          "While you are not wearing any armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit.",
      },
      {
        name: "Reckless Attack",
        level: 2,
        description:
          "Starting at 2nd level, you can throw aside all concern for defense to attack with fierce desperation. When you make your first attack on your turn, you can decide to attack recklessly. Doing so gives you advantage on melee weapon attacks using Strength during this turn, but attack rolls against you have advantage until your next turn.",
      },
      {
        name: "Extra Attack",
        level: 5,
        description:
          "Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.",
      },
      {
        name: "Brutal Critical",
        level: 9,
        description:
          "Beginning at 9th level, you can roll one additional weapon damage die when determining the extra damage for a critical hit with a melee attack. This increases to two additional dice at 13th level and three at 17th.",
      },
    ],
    startingGold: 20,
    startingEquipmentIds: ["greataxe", "handaxe", "handaxe", "explorers_pack"],
  },

  bard: {
    id: "bard",
    name: "Bard",
    description:
      "Weaving magic through music, words, and performance, bards are jacks of all trades who support allies, manipulate enemies, and fill in wherever the party needs help. A bard's Bardic Inspiration is one of the most broadly useful resources in all of Eldoria.",
    hitDie: 8,
    primaryAbility: ["Charisma"],
    savingThrows: ["Dexterity", "Charisma"],
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple", "hand crossbows", "longswords", "rapiers", "shortswords"],
    skillChoiceCount: 3,
    skillChoicePool: [
      "Acrobatics", "Animal Handling", "Arcana", "Athletics", "Deception",
      "History", "Insight", "Intimidation", "Investigation", "Medicine",
      "Nature", "Perception", "Performance", "Persuasion", "Religion",
      "Sleight of Hand", "Stealth", "Survival",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Charisma",
    features: [
      {
        name: "Spellcasting",
        level: 1,
        description:
          "You have learned to untangle and reshape the fabric of reality in harmony with your wishes and music. Your spells are part of your vast repertoire, magic that you can tune to different situations.",
      },
      {
        name: "Bardic Inspiration",
        level: 1,
        description:
          "You can inspire others through stirring words or music. As a bonus action, choose one creature other than yourself within 60 feet who can hear you. That creature gains a Bardic Inspiration die (d6) to add to one ability check, attack roll, or saving throw within 10 minutes.",
      },
      {
        name: "Jack of All Trades",
        level: 2,
        description:
          "Starting at 2nd level, you can add half your proficiency bonus, rounded down, to any ability check you make that doesn't already include your proficiency bonus.",
      },
      {
        name: "Song of Rest",
        level: 2,
        description:
          "Beginning at 2nd level, you can use soothing music or oration to help revitalize your wounded allies during a short rest. Creatures that hear your performance and spend Hit Dice during that rest regain an extra 1d6 hit points.",
      },
      {
        name: "Countercharm",
        level: 6,
        description:
          "At 6th level, you gain the ability to use musical notes or words of power to disrupt mind-influencing effects. As an action you can start a performance that lasts until the end of your next turn. Friendly creatures within 30 feet of you have advantage on saving throws against being frightened or charmed.",
      },
    ],
    startingGold: 125,
    startingEquipmentIds: ["rapier", "lute", "leather", "dungeoneers_pack"],
  },

  druid: {
    id: "druid",
    name: "Druid",
    description:
      "Priests of the Old Faith who draw power from the natural world, druids can transform into beasts, control weather, and speak with the land itself. They stand as guardians of the wild, holding in balance forces that civilized folk often forget.",
    hitDie: 8,
    primaryAbility: ["Wisdom"],
    savingThrows: ["Intelligence", "Wisdom"],
    armorProficiencies: ["light", "medium", "shields"],
    weaponProficiencies: ["clubs", "daggers", "darts", "javelins", "maces", "quarterstaffs", "scimitars", "sickles", "slings", "spears"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Arcana", "Animal Handling", "Insight", "Medicine",
      "Nature", "Perception", "Religion", "Survival",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Wisdom",
    features: [
      {
        name: "Druidic",
        level: 1,
        description:
          "You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages. You and others who know this language automatically spot such a message.",
      },
      {
        name: "Spellcasting",
        level: 1,
        description:
          "Drawing on the divine essence of nature itself, you can cast spells to shape that essence to your will. You prepare spells from the druid list equal to your Wisdom modifier + your druid level, refreshing them on a long rest.",
      },
      {
        name: "Wild Shape",
        level: 2,
        description:
          "Starting at 2nd level, you can use your action to magically assume the shape of a beast you have seen before. You can use this feature twice, regaining expended uses on a short or long rest. The challenge rating of the beast is limited by your druid level.",
      },
      {
        name: "Timeless Body",
        level: 18,
        description:
          "Starting at 18th level, the primal magic that you wield causes you to age more slowly. For every 10 years that pass, your body ages only 1 year.",
      },
      {
        name: "Beast Spells",
        level: 18,
        description:
          "Beginning at 18th level, you can cast many of your druid spells in any shape you assume using Wild Shape. You can perform the somatic and verbal components of a druid spell while in a beast shape, but you aren't able to provide material components.",
      },
    ],
    startingGold: 50,
    startingEquipmentIds: ["scimitar", "druidic_focus", "leather", "explorers_pack"],
  },

  monk: {
    id: "monk",
    name: "Monk",
    description:
      "Through years of rigorous training, monks harness ki — the mystical energy that flows through all living creatures — to perform extraordinary feats. They strike with martial precision, deflect arrows bare-handed, and move with supernatural speed.",
    hitDie: 8,
    primaryAbility: ["Dexterity", "Wisdom"],
    savingThrows: ["Strength", "Dexterity"],
    armorProficiencies: [],
    weaponProficiencies: ["simple", "shortswords"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Acrobatics", "Athletics", "History", "Insight", "Religion", "Stealth",
    ],
    isSpellcaster: false,
    features: [
      {
        name: "Unarmored Defense",
        level: 1,
        description:
          "Beginning at 1st level, while you are wearing no armor and not wielding a shield, your AC equals 10 + your Dexterity modifier + your Wisdom modifier.",
      },
      {
        name: "Martial Arts",
        level: 1,
        description:
          "Your practice of martial arts gives you mastery of combat styles that use unarmed strikes and monk weapons. You can use Dexterity for attack and damage, your unarmed strikes use a d4 (improving at higher levels), and you can make one unarmed strike as a bonus action.",
      },
      {
        name: "Ki",
        level: 2,
        description:
          "Starting at 2nd level, your training allows you to harness the mystic energy of ki. You have a number of ki points equal to your monk level, which you can spend to power Flurry of Blows, Patient Defense, or Step of the Wind.",
      },
      {
        name: "Stunning Strike",
        level: 5,
        description:
          "Starting at 5th level, you can interfere with the flow of ki in an opponent's body. When you hit another creature with a melee weapon attack, you can spend 1 ki point to stun the target. It must make a Constitution saving throw or be stunned until the end of your next turn.",
      },
      {
        name: "Evasion",
        level: 7,
        description:
          "At 7th level, your instinctive agility lets you dodge out of the way of certain area effects. When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage on a success, and only half damage on a failure.",
      },
    ],
    startingGold: 10,
    startingEquipmentIds: ["shortsword", "dungeoneers_pack"],
  },

  paladin: {
    id: "paladin",
    name: "Paladin",
    description:
      "Holy warriors bound by an oath to serve a sacred cause, paladins combine the martial prowess of a fighter with the divine magic of a cleric. Their sacred oaths imbue them with auras that protect allies, smites that devastate evil, and healing touch that saves lives.",
    hitDie: 10,
    primaryAbility: ["Strength", "Charisma"],
    savingThrows: ["Wisdom", "Charisma"],
    armorProficiencies: ["light", "medium", "heavy", "shields"],
    weaponProficiencies: ["simple", "martial"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Athletics", "Insight", "Intimidation", "Medicine", "Persuasion", "Religion",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Charisma",
    features: [
      {
        name: "Divine Sense",
        level: 1,
        description:
          "The presence of strong evil registers on your senses like a noxious odor, and powerful good rings like heavenly music. You can use your action to open your awareness to detect such forces. Until the end of your next turn, you know the location of any celestial, fiend, or undead within 60 feet that is not behind total cover.",
      },
      {
        name: "Lay on Hands",
        level: 1,
        description:
          "Your blessed touch can heal wounds. You have a pool of healing power equal to 5 × your paladin level. As an action, you can touch a creature and draw power from the pool, restoring any number of hit points up to the pool's maximum. Alternatively, you can expend 5 points to cure a disease or neutralize a poison.",
      },
      {
        name: "Divine Smite",
        level: 2,
        description:
          "Starting at 2nd level, when you hit a creature with a melee weapon attack, you can expend one spell slot to deal radiant damage to the target, in addition to the weapon's damage. The extra damage is 2d8 for a 1st-level spell slot, plus 1d8 for each spell level higher than 1st.",
      },
      {
        name: "Sacred Oath",
        level: 3,
        description:
          "When you reach 3rd level, you swear the oath that binds you as a paladin forever. Choose the Oath of Devotion, the Oath of the Ancients, or the Oath of Vengeance. Your oath grants you features at 3rd and 7th level and a set of oath spells.",
      },
      {
        name: "Aura of Protection",
        level: 6,
        description:
          "Starting at 6th level, whenever you or a friendly creature within 10 feet makes a saving throw, the creature gains a bonus to the saving throw equal to your Charisma modifier (with a minimum bonus of +1). You must be conscious to grant this bonus.",
      },
    ],
    startingGold: 125,
    startingEquipmentIds: ["longsword", "shield", "chain_mail", "holy_symbol", "explorers_pack"],
  },

  sorcerer: {
    id: "sorcerer",
    name: "Sorcerer",
    description:
      "Magic flows through sorcerers as naturally as blood, born of draconic ancestry, wild magic surges, or other primal forces. Unlike wizards who study spells, sorcerers instinctively wield power from within — and their Metamagic ability lets them twist spells in ways no book-learner can match.",
    hitDie: 6,
    primaryAbility: ["Charisma"],
    savingThrows: ["Constitution", "Charisma"],
    armorProficiencies: [],
    weaponProficiencies: ["daggers", "darts", "slings", "quarterstaffs", "light crossbows"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Arcana", "Deception", "Insight", "Intimidation", "Persuasion", "Religion",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Charisma",
    features: [
      {
        name: "Sorcerous Origin",
        level: 1,
        description:
          "Choose a sorcerous origin that explains the source of your innate magical power: Draconic Bloodline or Wild Magic. Your choice grants you features at 1st, 6th, 14th, and 18th levels.",
      },
      {
        name: "Spellcasting",
        level: 1,
        description:
          "An event in your past, or in the life of a parent or ancestor, left an indelible mark on you, infusing you with arcane magic. Your spells come from your own inner power rather than a book, and you know a fixed number of sorcerer spells that you can cast at will.",
      },
      {
        name: "Font of Magic",
        level: 2,
        description:
          "At 2nd level, you tap into a deep wellspring of magic within yourself. This source is represented by sorcery points, which allow you to create additional spell slots or power metamagic. You have 2 sorcery points, gaining 1 more per level.",
      },
      {
        name: "Metamagic",
        level: 3,
        description:
          "At 3rd level, you gain the ability to twist your spells to suit your needs. You gain two of the following Metamagic options: Careful Spell, Distant Spell, Empowered Spell, Extended Spell, Heightened Spell, Quickened Spell, Subtle Spell, Twinned Spell.",
      },
      {
        name: "Sorcerous Restoration",
        level: 20,
        description:
          "At 20th level, you regain 4 expended sorcery points whenever you finish a short rest.",
      },
    ],
    startingGold: 75,
    startingEquipmentIds: ["dagger", "dagger", "component_pouch", "explorers_pack"],
  },

  warlock: {
    id: "warlock",
    name: "Warlock",
    description:
      "Power-seekers who have struck a bargain with an otherworldly patron — a fiend, an archfey, or an elder entity — warlocks gain magical might in exchange for service. Their spell slots are few but restore on a short rest, and their Eldritch Invocations grant them unique abilities no other class can match.",
    hitDie: 8,
    primaryAbility: ["Charisma"],
    savingThrows: ["Wisdom", "Charisma"],
    armorProficiencies: ["light"],
    weaponProficiencies: ["simple"],
    skillChoiceCount: 2,
    skillChoicePool: [
      "Arcana", "Deception", "History", "Intimidation", "Investigation",
      "Nature", "Religion",
    ],
    isSpellcaster: true,
    spellcastingAbility: "Charisma",
    features: [
      {
        name: "Otherworldly Patron",
        level: 1,
        description:
          "At 1st level, you have struck a bargain with an otherworldly being of your choice: the Archfey, the Fiend, or the Great Old One. Your choice grants you features at 1st, 6th, 10th, and 14th levels.",
      },
      {
        name: "Pact Magic",
        level: 1,
        description:
          "Your arcane research and the magic bestowed on you by your patron have given you facility with spells. You have a small number of spell slots that recharge on a short or long rest — unlike any other caster class, making warlocks exceptionally resilient over an adventuring day.",
      },
      {
        name: "Eldritch Invocations",
        level: 2,
        description:
          "In your study of occult lore, you have unearthed eldritch invocations, fragments of forbidden knowledge that imbue you with an abiding magical ability. You learn two eldritch invocations of your choice, gaining more as you level.",
      },
      {
        name: "Pact Boon",
        level: 3,
        description:
          "At 3rd level, your otherworldly patron bestows a gift upon you for your loyal service. You gain one of: Pact of the Chain (familiar), Pact of the Blade (summoned weapon), or Pact of the Tome (Book of Shadows with additional cantrips and rituals).",
      },
      {
        name: "Mystic Arcanum",
        level: 11,
        description:
          "At 11th level, your patron bestows upon you a magical secret called an arcanum. Choose one 6th-level spell from the warlock spell list as this arcanum. You can cast your arcanum spell once without expending a spell slot, regaining the ability on a long rest.",
      },
    ],
    startingGold: 100,
    startingEquipmentIds: ["dagger", "dagger", "arcane_focus", "explorers_pack"],
  },
}

/**
 * Canonical spell registry for Eldoria.
 * Covers all spells referenced in lib/types.ts SPELLCASTER_SPELLS and
 * components/spellbook.tsx SPELL_DETAILS, plus a generous high-level superset.
 * Stats follow 5th-edition SRD conventions.
 */

import type { CanonicalSpell } from "./types"

// ---------------------------------------------------------------------------
// Spell catalog (25 cantrips + 30 level-1 + 12 level 2-3 = 67 total)
// ---------------------------------------------------------------------------

export const CANONICAL_SPELLS: Record<string, CanonicalSpell> = {

  // =====================================================================
  // CANTRIPS (level 0)
  // =====================================================================

  fire_bolt: {
    id: "fire_bolt",
    name: "Fire Bolt",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You hurl a mote of fire at a creature or object within range. Make a ranged spell attack. On a hit, the target takes 1d10 fire damage. A flammable object hit by this spell ignites if it isn't being worn or carried.",
    damage: "1d10",
    attackRoll: "ranged",
    classes: ["Wizard", "Sorcerer"],
  },

  ray_of_frost: {
    id: "ray_of_frost",
    name: "Ray of Frost",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A frigid beam of blue-white light streaks toward a creature within range. Make a ranged spell attack. On a hit, it takes 1d8 cold damage, and its speed is reduced by 10 feet until the start of your next turn.",
    damage: "1d8",
    attackRoll: "ranged",
    classes: ["Wizard", "Sorcerer"],
  },

  eldritch_blast: {
    id: "eldritch_blast",
    name: "Eldritch Blast",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A beam of crackling energy streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 force damage. At higher character levels you create multiple beams.",
    damage: "1d10",
    attackRoll: "ranged",
    classes: ["Warlock"],
  },

  mage_hand: {
    id: "mage_hand",
    name: "Mage Hand",
    level: 0,
    school: "Conjuration",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true },
    duration: "1 minute",
    concentration: false,
    description:
      "A spectral, floating hand appears at a point you choose within range. It lasts for the duration or until you dismiss it. You can use it to manipulate objects, open doors, stow items, or pour potions — but it cannot attack and cannot carry more than 10 pounds.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  prestidigitation: {
    id: "prestidigitation",
    name: "Prestidigitation",
    level: 0,
    school: "Transmutation",
    castTime: "1 action",
    range: "10 feet",
    components: { verbal: true, somatic: true },
    duration: "Up to 1 hour",
    concentration: false,
    description:
      "This spell is a minor magical trick that novice spellcasters use for practice. You can perform one of several harmless minor effects: create a small sensory effect, light or snuff a flame, clean or soil an object, chill or warm a small amount of matter, or leave a small mark.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  minor_illusion: {
    id: "minor_illusion",
    name: "Minor Illusion",
    level: 0,
    school: "Illusion",
    castTime: "1 action",
    range: "30 feet",
    components: { somatic: true, material: "a bit of fleece", verbal: false },
    duration: "1 minute",
    concentration: false,
    description:
      "You create a sound or an image of an object within range that lasts for the duration. A creature that uses its action to examine the illusion can discern it is fake with a successful Intelligence (Investigation) check against your spell save DC.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  sacred_flame: {
    id: "sacred_flame",
    name: "Sacred Flame",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "Flame-like radiance descends on a creature you can see within range. The target must succeed on a Dexterity saving throw or take 1d8 radiant damage. The target gains no benefit from cover for this saving throw.",
    damage: "1d8",
    savingThrow: "Dexterity",
    classes: ["Cleric"],
  },

  guidance: {
    id: "guidance",
    name: "Guidance",
    level: 0,
    school: "Divination",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "You touch one willing creature. Once before the spell ends, the target can roll a d4 and add the number rolled to one ability check of its choice. It can roll the die before or after making the ability check. The spell then ends.",
    classes: ["Cleric", "Druid"],
  },

  light: {
    id: "light",
    name: "Light",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, material: "a firefly or phosphorescent moss", somatic: false },
    duration: "1 hour",
    concentration: false,
    description:
      "You touch one object that is no larger than 10 feet in any dimension. Until the spell ends, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. If a hostile creature holds the object, it must succeed on a Dexterity saving throw to avoid the spell.",
    classes: ["Wizard", "Sorcerer", "Cleric", "Bard"],
  },

  shocking_grasp: {
    id: "shocking_grasp",
    name: "Shocking Grasp",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "Lightning springs from your hand to deliver a shock to a creature you try to touch. Make a melee spell attack against the target. You have advantage if the target is wearing metal armor. On a hit, the target takes 1d8 lightning damage and can't take reactions until the start of its next turn.",
    damage: "1d8",
    attackRoll: "melee",
    classes: ["Wizard", "Sorcerer"],
  },

  poison_spray: {
    id: "poison_spray",
    name: "Poison Spray",
    level: 0,
    school: "Conjuration",
    castTime: "1 action",
    range: "10 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You extend your hand toward a creature you can see within range and project a puff of noxious gas. The creature must succeed on a Constitution saving throw or take 1d12 poison damage.",
    damage: "1d12",
    savingThrow: "Constitution",
    classes: ["Druid", "Sorcerer", "Warlock", "Wizard"],
  },

  acid_splash: {
    id: "acid_splash",
    name: "Acid Splash",
    level: 0,
    school: "Conjuration",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You hurl a bubble of acid. Choose one creature within range, or choose two creatures within range that are within 5 feet of each other. A target must succeed on a Dexterity saving throw or take 1d6 acid damage.",
    damage: "1d6",
    savingThrow: "Dexterity",
    classes: ["Wizard", "Sorcerer"],
  },

  vicious_mockery: {
    id: "vicious_mockery",
    name: "Vicious Mockery",
    level: 0,
    school: "Enchantment",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: false },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You unleash a string of insults laced with subtle enchantments at a creature you can see within range. The target must succeed on a Wisdom saving throw or take 1d4 psychic damage and have disadvantage on the next attack roll it makes before the end of its next turn.",
    damage: "1d4",
    savingThrow: "Wisdom",
    classes: ["Bard"],
  },

  druidcraft: {
    id: "druidcraft",
    name: "Druidcraft",
    level: 0,
    school: "Transmutation",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "Whispering to the spirits of nature, you create one of the following harmless effects: predict weather for the next 24 hours, make a flower bloom or a seed sprout, create a tiny harmless sensory effect that evokes nature, or light or snuff a small flame.",
    classes: ["Druid"],
  },

  produce_flame: {
    id: "produce_flame",
    name: "Produce Flame",
    level: 0,
    school: "Conjuration",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true },
    duration: "10 minutes",
    concentration: false,
    description:
      "A flickering flame appears in your hand, shedding bright light in a 10-foot radius and dim light for an additional 10 feet. The spell ends if you dismiss it. You can hurl the flame as a ranged spell attack at a creature within 30 feet, dealing 1d8 fire damage on a hit.",
    damage: "1d8",
    attackRoll: "ranged",
    classes: ["Druid"],
  },

  thaumaturgy: {
    id: "thaumaturgy",
    name: "Thaumaturgy",
    level: 0,
    school: "Transmutation",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: false },
    duration: "Up to 1 minute",
    concentration: false,
    description:
      "You manifest a minor wonder, a sign of supernatural power. You can create one of the following effects: your voice booms, flames flicker, harmless tremors shake the ground, you cause an unlocked door to fly open, or your eyes turn an unnatural color. Up to three of these effects can be active at a time.",
    classes: ["Cleric"],
  },

  chill_touch: {
    id: "chill_touch",
    name: "Chill Touch",
    level: 0,
    school: "Necromancy",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "1 round",
    concentration: false,
    description:
      "You create a ghostly, skeletal hand in the space of a creature within range. Make a ranged spell attack against the creature. On a hit, the target takes 1d8 necrotic damage and can't regain hit points until the start of your next turn. If the target is undead, it also has disadvantage on attack rolls against you.",
    damage: "1d8",
    attackRoll: "ranged",
    classes: ["Wizard", "Sorcerer", "Warlock"],
  },

  dancing_lights: {
    id: "dancing_lights",
    name: "Dancing Lights",
    level: 0,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true, material: "a bit of phosphorus or wychwood, or a glowworm" },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "You create up to four torch-sized lights within range, making them appear as torches, lanterns, or glowing orbs that hover in the air. You can combine them into one glowing Medium creature-shape. You can move the lights up to 60 feet each turn as a bonus action.",
    classes: ["Wizard", "Sorcerer", "Bard"],
  },

  true_strike: {
    id: "true_strike",
    name: "True Strike",
    level: 0,
    school: "Divination",
    castTime: "1 action",
    range: "30 feet",
    components: { somatic: true, verbal: false },
    duration: "Up to 1 round",
    concentration: true,
    description:
      "You extend your hand and point a finger at a target in range. Your magic grants you a brief insight into the target's defenses. On your next turn, you gain advantage on your first attack roll against the target, provided that this spell hasn't ended.",
    classes: ["Warlock", "Bard"],
  },

  mending: {
    id: "mending",
    name: "Mending",
    level: 0,
    school: "Transmutation",
    castTime: "1 minute",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "two lodestones" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "This spell repairs a single break or tear in an object you touch, such as a broken chain link, two halves of a broken key, or a torn cloak. As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage.",
    classes: ["Wizard", "Sorcerer", "Bard", "Druid", "Cleric"],
  },

  message: {
    id: "message",
    name: "Message",
    level: 0,
    school: "Transmutation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true, material: "a short piece of copper wire" },
    duration: "1 round",
    concentration: false,
    description:
      "You point your finger toward a creature within range and whisper a message. The target (and only the target) hears the message and can reply in a whisper that only you can hear. You can cast this spell through solid objects if you are familiar with the target, but it is blocked by magical silence.",
    classes: ["Wizard", "Bard", "Sorcerer"],
  },

  spare_the_dying: {
    id: "spare_the_dying",
    name: "Spare the Dying",
    level: 0,
    school: "Necromancy",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You touch a living creature that has 0 hit points. The creature becomes stable. This spell has no effect on undead or constructs — it works only on the living teetering on the edge of death.",
    classes: ["Cleric"],
  },

  resistance: {
    id: "resistance",
    name: "Resistance",
    level: 0,
    school: "Abjuration",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a miniature cloak" },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "You touch one willing creature. Once before the spell ends, the target can roll a d4 and add the number rolled to one saving throw of its choice. It can roll the die before or after making the saving throw.",
    classes: ["Cleric", "Druid"],
  },

  blade_ward: {
    id: "blade_ward",
    name: "Blade Ward",
    level: 0,
    school: "Abjuration",
    castTime: "1 action",
    range: "Self",
    components: { verbal: true, somatic: true },
    duration: "1 round",
    concentration: false,
    description:
      "You extend your hand and trace a sigil of warding in the air. Until the end of your next turn, you have resistance against bludgeoning, piercing, and slashing damage dealt by weapon attacks.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  toll_the_dead: {
    id: "toll_the_dead",
    name: "Toll the Dead",
    level: 0,
    school: "Necromancy",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You point at one creature you can see within range, and the sound of a dolorous bell fills the air around it for a moment. The target must succeed on a Wisdom saving throw or take 1d8 necrotic damage. If the target is missing any of its hit points, it instead takes 1d12 necrotic damage.",
    damage: "1d8",
    savingThrow: "Wisdom",
    classes: ["Cleric", "Warlock", "Wizard"],
  },

  // =====================================================================
  // LEVEL 1 SPELLS
  // =====================================================================

  magic_missile: {
    id: "magic_missile",
    name: "Magic Missile",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You create three glowing darts of magical force that unerringly strike their targets. Each dart hits a creature of your choice within range for 1d4+1 force damage. All darts strike simultaneously and always hit — no attack roll required.",
    damage: "1d4+1",
    upcastEffect: "The spell creates one more dart for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer"],
  },

  cure_wounds: {
    id: "cure_wounds",
    name: "Cure Wounds",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A creature you touch regains a number of hit points equal to 1d8 plus your spellcasting ability modifier. This spell has no effect on undead or constructs.",
    healingDie: "1d8",
    upcastEffect: "Healing increases by 1d8 for each slot level above 1st.",
    classes: ["Cleric", "Druid", "Paladin", "Ranger", "Bard"],
  },

  healing_word: {
    id: "healing_word",
    name: "Healing Word",
    level: 1,
    school: "Evocation",
    castTime: "1 bonus action",
    range: "60 feet",
    components: { verbal: true, somatic: false },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A creature of your choice within range regains hit points equal to 1d4 plus your spellcasting ability modifier. Its bonus-action casting time means you can still take a full action on your turn — invaluable for reviving a fallen ally mid-combat.",
    healingDie: "1d4",
    upcastEffect: "Healing increases by 1d4 for each slot level above 1st.",
    classes: ["Cleric", "Druid", "Bard"],
  },

  shield: {
    id: "shield",
    name: "Shield",
    level: 1,
    school: "Abjuration",
    castTime: "1 reaction",
    range: "Self",
    components: { verbal: true, somatic: true },
    duration: "1 round",
    concentration: false,
    description:
      "An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from magic missile.",
    classes: ["Wizard", "Sorcerer"],
  },

  mage_armor: {
    id: "mage_armor",
    name: "Mage Armor",
    level: 1,
    school: "Abjuration",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a piece of cured leather" },
    duration: "8 hours",
    concentration: false,
    description:
      "You touch a willing creature who isn't wearing armor, and a protective magical force surrounds it. The target's base AC becomes 13 + its Dexterity modifier. The spell ends if the target dons armor.",
    classes: ["Wizard", "Sorcerer"],
  },

  burning_hands: {
    id: "burning_hands",
    name: "Burning Hands",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "Self (15-foot cone)",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth. Each creature in a 15-foot cone must make a Dexterity saving throw, taking 3d6 fire damage on a failure or half on a success. Flammable objects in the area ignite.",
    damage: "3d6",
    savingThrow: "Dexterity",
    upcastEffect: "Damage increases by 1d6 for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer"],
  },

  thunderwave: {
    id: "thunderwave",
    name: "Thunderwave",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "Self (15-foot cube)",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a Constitution saving throw, taking 2d8 thunder damage and being pushed 10 feet on a failure, or half damage and no push on a success. Unsecured objects are pushed as well.",
    damage: "2d8",
    savingThrow: "Constitution",
    upcastEffect: "Damage increases by 1d8 for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer", "Druid", "Bard"],
  },

  sleep: {
    id: "sleep",
    name: "Sleep",
    level: 1,
    school: "Enchantment",
    castTime: "1 action",
    range: "90 feet",
    components: { verbal: true, somatic: true, material: "a pinch of fine sand, rose petals, or a cricket" },
    duration: "1 minute",
    concentration: false,
    description:
      "This spell sends creatures into a magical slumber. Roll 5d8; the total is how many hit points of creatures this spell can affect. Starting from the creature with the lowest current HP (nearest you if tied), each creature that would bring the total to or below the sum falls unconscious.",
    upcastEffect: "Roll an additional 2d8 for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer", "Bard"],
  },

  charm_person: {
    id: "charm_person",
    name: "Charm Person",
    level: 1,
    school: "Enchantment",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true },
    duration: "1 hour",
    concentration: false,
    description:
      "You attempt to charm a humanoid you can see within range. It must make a Wisdom saving throw; if it fails, it is charmed by you until the spell ends or you or your companions do anything harmful to it. The charmed creature regards you as a friendly acquaintance.",
    savingThrow: "Wisdom",
    upcastEffect: "You can target one additional creature for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard", "Druid"],
  },

  detect_magic: {
    id: "detect_magic",
    name: "Detect Magic",
    level: 1,
    school: "Divination",
    castTime: "1 action",
    range: "Self",
    components: { verbal: true, somatic: true },
    duration: "Up to 10 minutes",
    concentration: true,
    description:
      "For the duration, you sense the presence of magic within 30 feet. If you sense magic, you can use your action to see a faint aura around any visible creature or object that bears magic, and you learn its school of magic, if any. The spell can penetrate most barriers.",
    classes: ["Wizard", "Sorcerer", "Cleric", "Druid", "Paladin", "Ranger", "Bard"],
  },

  bless: {
    id: "bless",
    name: "Bless",
    level: 1,
    school: "Enchantment",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true, material: "a sprinkling of holy water" },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "You bless up to three creatures of your choice within range. Whenever a target makes an attack roll or a saving throw before the spell ends, the target can roll a d4 and add the number rolled to the attack roll or saving throw.",
    upcastEffect: "You can target one additional creature for each slot level above 1st.",
    classes: ["Cleric", "Paladin"],
  },

  command: {
    id: "command",
    name: "Command",
    level: 1,
    school: "Enchantment",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: false },
    duration: "1 round",
    concentration: false,
    description:
      "You speak a one-word command to a creature you can see within range. The target must succeed on a Wisdom saving throw or follow the command on its next turn. Common commands include Approach, Drop, Flee, Grovel, and Halt.",
    savingThrow: "Wisdom",
    upcastEffect: "You can target one additional creature for each slot level above 1st.",
    classes: ["Cleric", "Paladin"],
  },

  faerie_fire: {
    id: "faerie_fire",
    name: "Faerie Fire",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: false },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "Each object in a 20-foot cube within range is outlined in blue, green, or violet light (your choice). Any creature in the area when the spell is cast is also outlined if it fails a Dexterity saving throw. Outlined creatures and objects shed dim light, and attack rolls against them have advantage.",
    savingThrow: "Dexterity",
    classes: ["Druid", "Bard"],
  },

  guiding_bolt: {
    id: "guiding_bolt",
    name: "Guiding Bolt",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "1 round",
    concentration: false,
    description:
      "A flash of light streaks toward a creature of your choice within range. Make a ranged spell attack against the target. On a hit, the target takes 4d6 radiant damage, and the next attack roll made against this target before the end of your next turn has advantage, as mystic light clings to it.",
    damage: "4d6",
    attackRoll: "ranged",
    upcastEffect: "Damage increases by 1d6 for each slot level above 1st.",
    classes: ["Cleric"],
  },

  hunters_mark: {
    id: "hunters_mark",
    name: "Hunter's Mark",
    level: 1,
    school: "Divination",
    castTime: "1 bonus action",
    range: "90 feet",
    components: { verbal: true, somatic: false },
    duration: "Up to 1 hour",
    concentration: true,
    description:
      "You choose a creature you can see within range and mystically mark it as your quarry. Until the spell ends, you deal an extra 1d6 damage to the target whenever you hit it with a weapon attack, and you have advantage on any Wisdom (Perception) or Wisdom (Survival) checks to find it.",
    damage: "1d6",
    upcastEffect: "Duration increases to 8 hours (2nd slot) or 24 hours (3rd+ slot).",
    classes: ["Ranger"],
  },

  hex: {
    id: "hex",
    name: "Hex",
    level: 1,
    school: "Enchantment",
    castTime: "1 bonus action",
    range: "90 feet",
    components: { verbal: true, somatic: true, material: "the petrified eye of a newt" },
    duration: "Up to 1 hour",
    concentration: true,
    description:
      "You place a curse on a creature you can see within range. Until the spell ends, you deal an extra 1d6 necrotic damage to the target whenever you hit it with an attack. Also, choose one ability when you cast the spell; the target has disadvantage on ability checks made with the chosen ability.",
    damage: "1d6",
    upcastEffect: "Duration increases to 8 hours (2nd slot) or 24 hours (3rd+ slot).",
    classes: ["Warlock"],
  },

  witch_bolt: {
    id: "witch_bolt",
    name: "Witch Bolt",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true, material: "a twig from a tree that has been struck by lightning" },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "A beam of crackling, blue energy lances out toward a creature within range, forming a sustained arc of lightning between you and the target. Make a ranged spell attack; on a hit, the target takes 1d12 lightning damage. On each of your turns while the arc lasts, you can use your action to deal 1d12 lightning damage automatically.",
    damage: "1d12",
    attackRoll: "ranged",
    upcastEffect: "Initial damage increases by 1d12 for each slot level above 1st.",
    classes: ["Warlock"],
  },

  chromatic_orb: {
    id: "chromatic_orb",
    name: "Chromatic Orb",
    level: 1,
    school: "Evocation",
    castTime: "1 action",
    range: "90 feet",
    components: { verbal: true, somatic: true, material: "a diamond worth at least 50 gp" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You hurl a 4-inch-diameter sphere of energy at a creature you can see within range. You choose acid, cold, fire, lightning, poison, or thunder for the damage type. Make a ranged spell attack; on a hit, the target takes 3d8 damage of the chosen type.",
    damage: "3d8",
    attackRoll: "ranged",
    upcastEffect: "Damage increases by 1d8 for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer"],
  },

  disguise_self: {
    id: "disguise_self",
    name: "Disguise Self",
    level: 1,
    school: "Illusion",
    castTime: "1 action",
    range: "Self",
    components: { verbal: true, somatic: true },
    duration: "1 hour",
    concentration: false,
    description:
      "You make yourself — including your clothing, armor, weapons, and other belongings — look different until the spell ends or you use your action to dismiss it. You can seem up to 1 foot shorter or taller, thin or fat or in between. A creature that uses its action to examine you can see through the disguise with a successful Intelligence (Investigation) check.",
    classes: ["Wizard", "Sorcerer", "Bard"],
  },

  expeditious_retreat: {
    id: "expeditious_retreat",
    name: "Expeditious Retreat",
    level: 1,
    school: "Transmutation",
    castTime: "1 bonus action",
    range: "Self",
    components: { verbal: true, somatic: true },
    duration: "Up to 10 minutes",
    concentration: true,
    description:
      "This spell allows you to move at an incredible pace. When you cast this spell and as a bonus action on each of your turns until the spell ends, you can take the Dash action.",
    classes: ["Wizard", "Sorcerer", "Warlock"],
  },

  feather_fall: {
    id: "feather_fall",
    name: "Feather Fall",
    level: 1,
    school: "Transmutation",
    castTime: "1 reaction",
    range: "60 feet",
    components: { verbal: true, material: "a small feather or piece of down", somatic: false },
    duration: "1 minute",
    concentration: false,
    description:
      "Choose up to five falling creatures within range. A falling creature's rate of descent slows to 60 feet per round until the spell ends. If the creature lands before the spell ends, it takes no falling damage and can land on its feet.",
    classes: ["Wizard", "Sorcerer", "Bard"],
  },

  fog_cloud: {
    id: "fog_cloud",
    name: "Fog Cloud",
    level: 1,
    school: "Conjuration",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "Up to 1 hour",
    concentration: true,
    description:
      "You create a 20-foot-radius sphere of fog centered on a point within range. The sphere spreads around corners, and its area is heavily obscured. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it.",
    upcastEffect: "The radius of the fog increases by 20 feet for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer", "Druid", "Ranger"],
  },

  grease: {
    id: "grease",
    name: "Grease",
    level: 1,
    school: "Conjuration",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true, material: "a bit of pork rind or butter" },
    duration: "1 minute",
    concentration: false,
    description:
      "Slick grease covers the ground in a 10-foot square within range for the duration. When it appears, each creature standing in its area must succeed on a Dexterity saving throw or fall prone. A creature that enters the area or ends its turn there must also succeed on that saving throw or fall prone.",
    savingThrow: "Dexterity",
    classes: ["Wizard"],
  },

  jump: {
    id: "jump",
    name: "Jump",
    level: 1,
    school: "Transmutation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a grasshopper's hind leg" },
    duration: "1 minute",
    concentration: false,
    description:
      "You touch a creature. The creature's jump distance is tripled until the spell ends, allowing it to leap over obstacles and chasms that would stop a normal warrior.",
    classes: ["Wizard", "Druid", "Ranger"],
  },

  longstrider: {
    id: "longstrider",
    name: "Longstrider",
    level: 1,
    school: "Transmutation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a pinch of dirt" },
    duration: "1 hour",
    concentration: false,
    description:
      "You touch a creature. The target's speed increases by 10 feet until the spell ends — invaluable for scouts who must cover ground quickly or adventurers trying to outrun pursuit.",
    upcastEffect: "You can target one additional creature for each slot level above 1st.",
    classes: ["Wizard", "Druid", "Ranger", "Bard"],
  },

  protection_from_evil_and_good: {
    id: "protection_from_evil_and_good",
    name: "Protection from Evil and Good",
    level: 1,
    school: "Abjuration",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "holy water or powdered silver and iron worth 1 gp" },
    duration: "Up to 10 minutes",
    concentration: true,
    description:
      "Until the spell ends, one willing creature you touch is protected against aberrations, celestials, elementals, fey, fiends, and undead. Such creatures have disadvantage on attack rolls against the target, cannot charm, frighten, or possess the target, and the target has advantage on saves against their special abilities.",
    classes: ["Cleric", "Paladin", "Warlock", "Wizard"],
  },

  ray_of_sickness: {
    id: "ray_of_sickness",
    name: "Ray of Sickness",
    level: 1,
    school: "Necromancy",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A ray of sickening greenish energy lashes out toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes 2d8 poison damage and must make a Constitution saving throw. On a failure, it is also poisoned until the end of your next turn.",
    damage: "2d8",
    attackRoll: "ranged",
    savingThrow: "Constitution",
    upcastEffect: "Damage increases by 1d8 for each slot level above 1st.",
    classes: ["Wizard", "Sorcerer"],
  },

  sanctuary: {
    id: "sanctuary",
    name: "Sanctuary",
    level: 1,
    school: "Abjuration",
    castTime: "1 bonus action",
    range: "30 feet",
    components: { verbal: true, somatic: true, material: "a small silver mirror" },
    duration: "1 minute",
    concentration: false,
    description:
      "You ward a creature within range against attack. Until the spell ends, any creature that targets the warded creature with an attack or a harmful spell must first make a Wisdom saving throw. On a failure, the creature must choose a new target or lose the attack or spell.",
    savingThrow: "Wisdom",
    classes: ["Cleric"],
  },

  shield_of_faith: {
    id: "shield_of_faith",
    name: "Shield of Faith",
    level: 1,
    school: "Abjuration",
    castTime: "1 bonus action",
    range: "60 feet",
    components: { verbal: true, somatic: true, material: "a small parchment with holy text" },
    duration: "Up to 10 minutes",
    concentration: true,
    description:
      "A shimmering field appears and surrounds a creature of your choice within range, granting it a +2 bonus to AC for the duration. The glow of divine favor is visible to all who behold it.",
    classes: ["Cleric", "Paladin"],
  },

  thunderous_smite: {
    id: "thunderous_smite",
    name: "Thunderous Smite",
    level: 1,
    school: "Evocation",
    castTime: "1 bonus action",
    range: "Self",
    components: { verbal: true, somatic: false },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "The first time you hit with a melee weapon attack during this spell's duration, your weapon rings with thunder that is audible within 300 feet of you. The attack deals an extra 2d6 thunder damage to the target. Additionally, if the target is a creature, it must succeed on a Strength saving throw or be pushed 10 feet away and knocked prone.",
    damage: "2d6",
    savingThrow: "Strength",
    classes: ["Paladin"],
  },

  entangle: {
    id: "entangle",
    name: "Entangle",
    level: 1,
    school: "Conjuration",
    castTime: "1 action",
    range: "90 feet",
    components: { verbal: true, somatic: true },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "Grasping weeds and vines sprout from the ground in a 20-foot square originating from a point within range. For the duration, these plants turn the ground into difficult terrain. A creature in the area when the spell is cast must succeed on a Strength saving throw or be restrained by the entangling plants until the spell ends.",
    savingThrow: "Strength",
    classes: ["Druid"],
  },

  goodberry: {
    id: "goodberry",
    name: "Goodberry",
    level: 1,
    school: "Transmutation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a sprig of mistletoe" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "Up to ten berries appear in your hand imbued with magic for the duration. A creature can use its action to eat one berry, regaining 1 hit point. The berry loses its potency after 24 hours.",
    healingDie: "1",
    classes: ["Druid", "Ranger"],
  },

  // =====================================================================
  // LEVEL 2-3 SPELLS (high-value superset)
  // =====================================================================

  scorching_ray: {
    id: "scorching_ray",
    name: "Scorching Ray",
    level: 2,
    school: "Evocation",
    castTime: "1 action",
    range: "120 feet",
    components: { verbal: true, somatic: true },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You create three rays of fire and hurl them at targets within range. You can hurl them at one target or several. Make a ranged spell attack for each ray. On a hit, the target takes 2d6 fire damage.",
    damage: "2d6",
    attackRoll: "ranged",
    upcastEffect: "One additional ray is created for each slot level above 2nd.",
    classes: ["Wizard", "Sorcerer"],
  },

  hold_person: {
    id: "hold_person",
    name: "Hold Person",
    level: 2,
    school: "Enchantment",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true, material: "a small, straight piece of iron" },
    duration: "Up to 1 minute",
    concentration: true,
    description:
      "Choose a humanoid that you can see within range. The target must succeed on a Wisdom saving throw or be paralyzed for the duration. At the end of each of its turns, the target can make another Wisdom saving throw. On a success, the spell ends.",
    savingThrow: "Wisdom",
    upcastEffect: "You can target one additional humanoid for each slot level above 2nd.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Cleric", "Druid", "Bard"],
  },

  misty_step: {
    id: "misty_step",
    name: "Misty Step",
    level: 2,
    school: "Conjuration",
    castTime: "1 bonus action",
    range: "Self",
    components: { verbal: true, somatic: false },
    duration: "Instantaneous",
    concentration: false,
    description:
      "Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space that you can see. One of the most efficient escape and repositioning tools available to a spellcaster.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Paladin"],
  },

  invisibility: {
    id: "invisibility",
    name: "Invisibility",
    level: 2,
    school: "Illusion",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "an eyelash encased in gum arabic" },
    duration: "Up to 1 hour",
    concentration: true,
    description:
      "A creature you touch becomes invisible until the spell ends. Anything the target is wearing or carrying is invisible as long as it is on the target's person. The spell ends for a target that attacks or casts a spell.",
    upcastEffect: "You can target one additional creature for each slot level above 2nd.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  web: {
    id: "web",
    name: "Web",
    level: 2,
    school: "Conjuration",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true, material: "a bit of spiderweb" },
    duration: "Up to 1 hour",
    concentration: true,
    description:
      "You conjure a mass of thick, sticky webbing at a point of your choice within range. The webs fill a 20-foot cube from that point, making the area difficult terrain. Each creature that starts its turn in the webs or enters them must make a Dexterity saving throw or be restrained.",
    savingThrow: "Dexterity",
    classes: ["Wizard", "Sorcerer"],
  },

  shatter: {
    id: "shatter",
    name: "Shatter",
    level: 2,
    school: "Evocation",
    castTime: "1 action",
    range: "60 feet",
    components: { verbal: true, somatic: true, material: "a chip of mica" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A sudden loud ringing noise, painfully intense, erupts from a point of your choice within range. Each creature in a 10-foot-radius sphere centered on that point must make a Constitution saving throw, taking 3d8 thunder damage on a failure or half on a success. Nonmagical objects that aren't worn or carried also take damage.",
    damage: "3d8",
    savingThrow: "Constitution",
    upcastEffect: "Damage increases by 1d8 for each slot level above 2nd.",
    classes: ["Wizard", "Sorcerer", "Warlock", "Bard"],
  },

  spiritual_weapon: {
    id: "spiritual_weapon",
    name: "Spiritual Weapon",
    level: 2,
    school: "Evocation",
    castTime: "1 bonus action",
    range: "60 feet",
    components: { verbal: true, somatic: true },
    duration: "1 minute",
    concentration: false,
    description:
      "You create a floating, spectral weapon within range that lasts for the duration. When you cast the spell and as a bonus action on each subsequent turn, you can move the weapon up to 20 feet and make a melee spell attack against a creature within 5 feet of it, dealing 1d8 + your spellcasting ability modifier force damage.",
    damage: "1d8",
    attackRoll: "melee",
    upcastEffect: "Damage increases by 1d8 for every two slot levels above 2nd.",
    classes: ["Cleric"],
  },

  aid: {
    id: "aid",
    name: "Aid",
    level: 2,
    school: "Abjuration",
    castTime: "1 action",
    range: "30 feet",
    components: { verbal: true, somatic: true, material: "a tiny strip of white cloth" },
    duration: "8 hours",
    concentration: false,
    description:
      "Your spell bolsters your allies with toughness and resolve. Choose up to three creatures within range. Each target's hit point maximum and current hit points increase by 5 for the duration.",
    upcastEffect: "Hit points increase by an additional 5 for each slot level above 2nd.",
    classes: ["Cleric", "Paladin", "Bard"],
  },

  fireball: {
    id: "fireball",
    name: "Fireball",
    level: 3,
    school: "Evocation",
    castTime: "1 action",
    range: "150 feet",
    components: { verbal: true, somatic: true, material: "a tiny ball of bat guano and sulfur" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into an explosion of flame. Each creature in a 20-foot-radius sphere centered on that point must make a Dexterity saving throw, taking 8d6 fire damage on a failure or half on a success. The fire spreads around corners and ignites flammable objects.",
    damage: "8d6",
    savingThrow: "Dexterity",
    upcastEffect: "Damage increases by 1d6 for each slot level above 3rd.",
    classes: ["Wizard", "Sorcerer"],
  },

  lightning_bolt: {
    id: "lightning_bolt",
    name: "Lightning Bolt",
    level: 3,
    school: "Evocation",
    castTime: "1 action",
    range: "Self (100-foot line)",
    components: { verbal: true, somatic: true, material: "a bit of fur and a rod of amber, crystal, or glass" },
    duration: "Instantaneous",
    concentration: false,
    description:
      "A stroke of lightning forming a line 100 feet long and 5 feet wide blasts out from you in a direction you choose. Each creature in the line must make a Dexterity saving throw, taking 8d6 lightning damage on a failure or half on a success. The lightning ignites flammable objects and can set fires.",
    damage: "8d6",
    savingThrow: "Dexterity",
    upcastEffect: "Damage increases by 1d6 for each slot level above 3rd.",
    classes: ["Wizard", "Sorcerer"],
  },

  counterspell: {
    id: "counterspell",
    name: "Counterspell",
    level: 3,
    school: "Abjuration",
    castTime: "1 reaction",
    range: "60 feet",
    components: { somatic: true, verbal: false },
    duration: "Instantaneous",
    concentration: false,
    description:
      "You attempt to interrupt a creature in the process of casting a spell. If the creature is casting a spell of 3rd level or lower, its spell fails. If it is casting a spell of 4th level or higher, make an ability check using your spellcasting ability with a DC of 10 + the spell's level — on a success, the creature's spell fails.",
    classes: ["Wizard", "Sorcerer", "Warlock"],
  },

  fly: {
    id: "fly",
    name: "Fly",
    level: 3,
    school: "Transmutation",
    castTime: "1 action",
    range: "Touch",
    components: { verbal: true, somatic: true, material: "a wing feather from any bird" },
    duration: "Up to 10 minutes",
    concentration: true,
    description:
      "You touch a willing creature. The target gains a flying speed of 60 feet for the duration. When the spell ends, the target falls if it is still aloft, unless it can stop the fall.",
    upcastEffect: "You can target one additional creature for each slot level above 3rd.",
    classes: ["Wizard", "Sorcerer", "Warlock"],
  },
}

// ---------------------------------------------------------------------------
// Lookup helper
// ---------------------------------------------------------------------------

function normalizeSpellName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[\s\-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
}

/**
 * Resolve a free-text spell name to its canonical entry.
 * Normalizes capitalization, whitespace, hyphens, and apostrophes.
 *
 * @param name - Raw spell name (e.g. "Magic Missile", "hunter's mark")
 * @returns The matching `CanonicalSpell` or `undefined` if not found.
 */
export function lookupSpell(name: string): CanonicalSpell | undefined {
  return CANONICAL_SPELLS[normalizeSpellName(name)]
}

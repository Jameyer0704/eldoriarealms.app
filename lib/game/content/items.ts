/**
 * Canonical item registry for Eldoria.
 * All stat blocks are faithful to 5th-edition SRD values.
 */

import type {
  CanonicalWeapon,
  CanonicalArmor,
  CanonicalPotion,
  CanonicalMiscItem,
  CanonicalItem,
} from "./types"

// ---------------------------------------------------------------------------
// Weapons (23 entries)
// ---------------------------------------------------------------------------

export const CANONICAL_WEAPONS: Record<string, CanonicalWeapon> = {
  dagger: {
    id: "dagger",
    name: "Dagger",
    item_type: "weapon",
    description:
      "A short, double-edged blade favored by rogues and assassins. Light enough to throw in a pinch, its keen edge makes it equally lethal in melee.",
    damage: "1d4",
    damageType: "piercing",
    properties: ["simple", "finesse", "light", "thrown"],
    range: [20, 60],
    weight: 1,
    valueGP: 2,
    rarity: "common",
  },
  shortsword: {
    id: "shortsword",
    name: "Shortsword",
    item_type: "weapon",
    description:
      "A nimble one-handed blade about two feet long, well-suited for those who value speed over reach. Its finesse property makes it a favourite of dexterous fighters and monks.",
    damage: "1d6",
    damageType: "piercing",
    properties: ["martial", "finesse", "light"],
    weight: 2,
    valueGP: 10,
    rarity: "common",
  },
  longsword: {
    id: "longsword",
    name: "Longsword",
    item_type: "weapon",
    description:
      "The iconic weapon of knights and soldiers throughout Eldoria. This straight, double-edged sword can be wielded one-handed or gripped with both for greater striking power.",
    damage: "1d8",
    damageType: "slashing",
    properties: ["martial", "versatile"],
    weight: 3,
    valueGP: 15,
    rarity: "common",
  },
  greatsword: {
    id: "greatsword",
    name: "Greatsword",
    item_type: "weapon",
    description:
      "A massive two-handed blade that cleaves through enemies in devastating arcs. Only the strongest warriors can wield it effectively, but few things match its raw destructive power.",
    damage: "2d6",
    damageType: "slashing",
    properties: ["martial", "heavy", "two_handed"],
    weight: 6,
    valueGP: 50,
    rarity: "common",
  },
  greataxe: {
    id: "greataxe",
    name: "Greataxe",
    item_type: "weapon",
    description:
      "A brutish two-handed axe with a broad, heavy blade mounted on a long haft. Barbarians prize it for its ability to deal catastrophic blows, especially when raging.",
    damage: "1d12",
    damageType: "slashing",
    properties: ["martial", "heavy", "two_handed"],
    weight: 7,
    valueGP: 30,
    rarity: "common",
  },
  handaxe: {
    id: "handaxe",
    name: "Handaxe",
    item_type: "weapon",
    description:
      "A small, one-handed hatchet equally suited for chopping wood and splitting skulls. Its balanced weight allows it to be hurled at enemies with surprising accuracy.",
    damage: "1d6",
    damageType: "slashing",
    properties: ["simple", "light", "thrown"],
    range: [20, 60],
    weight: 2,
    valueGP: 5,
    rarity: "common",
  },
  battleaxe: {
    id: "battleaxe",
    name: "Battleaxe",
    item_type: "weapon",
    description:
      "A single-headed war axe with a reinforced haft. Versatile enough to be wielded in one hand alongside a shield, or two-handed for devastating chops that can split armor.",
    damage: "1d8",
    damageType: "slashing",
    properties: ["martial", "versatile"],
    weight: 4,
    valueGP: 10,
    rarity: "common",
  },
  mace: {
    id: "mace",
    name: "Mace",
    item_type: "weapon",
    description:
      "A flanged metal head atop a sturdy haft, designed to batter through armor rather than pierce it. Clerics favor it as a weapon that doesn't technically 'shed blood.'",
    damage: "1d6",
    damageType: "bludgeoning",
    properties: ["simple"],
    weight: 4,
    valueGP: 5,
    rarity: "common",
  },
  warhammer: {
    id: "warhammer",
    name: "Warhammer",
    item_type: "weapon",
    description:
      "A heavy hammer with a broad, flat striking face and a spiked poll. Dwarven smiths are renowned for crafting warhammers that can shatter stone as easily as bone.",
    damage: "1d8",
    damageType: "bludgeoning",
    properties: ["martial", "versatile"],
    weight: 5,
    valueGP: 15,
    rarity: "common",
  },
  quarterstaff: {
    id: "quarterstaff",
    name: "Quarterstaff",
    item_type: "weapon",
    description:
      "A six-foot shaft of hardwood, deceptively simple yet remarkably effective. Druids, monks, and wizards alike carry the quarterstaff as both a walking tool and a potent weapon.",
    damage: "1d6",
    damageType: "bludgeoning",
    properties: ["simple", "versatile"],
    weight: 4,
    valueGP: 2,
    rarity: "common",
  },
  spear: {
    id: "spear",
    name: "Spear",
    item_type: "weapon",
    description:
      "A shaft of ash wood tipped with a sharpened iron head. One of the oldest weapons in existence, the spear excels at keeping enemies at distance and can be hurled in desperation.",
    damage: "1d6",
    damageType: "piercing",
    properties: ["simple", "thrown", "versatile"],
    range: [20, 60],
    weight: 3,
    valueGP: 1,
    rarity: "common",
  },
  rapier: {
    id: "rapier",
    name: "Rapier",
    item_type: "weapon",
    description:
      "A slender, sharply pointed dueling blade with an elaborate hand guard. The rapier rewards precision over brute force, making it the weapon of choice for swashbuckling bards and elegant rogues.",
    damage: "1d8",
    damageType: "piercing",
    properties: ["martial", "finesse"],
    weight: 2,
    valueGP: 25,
    rarity: "common",
  },
  scimitar: {
    id: "scimitar",
    name: "Scimitar",
    item_type: "weapon",
    description:
      "A curved, single-edged blade with a slight forward curve that concentrates slashing force on the tip. Common in southern Eldoria, it is beloved by rangers and cavalry fighters.",
    damage: "1d6",
    damageType: "slashing",
    properties: ["martial", "finesse", "light"],
    weight: 3,
    valueGP: 25,
    rarity: "common",
  },
  club: {
    id: "club",
    name: "Club",
    item_type: "weapon",
    description:
      "A simple length of hardwood, weighted at one end. Crude but undeniably effective, the club requires no training and costs nothing—making it the first weapon of desperate survivors.",
    damage: "1d4",
    damageType: "bludgeoning",
    properties: ["simple", "light"],
    weight: 2,
    valueGP: 0.1,
    rarity: "common",
  },
  sickle: {
    id: "sickle",
    name: "Sickle",
    item_type: "weapon",
    description:
      "A curved, single-edged agricultural blade repurposed as a weapon. Druids sometimes carry sickles as ceremonial tools, and they prove equally useful for harvesting grain and enemies.",
    damage: "1d4",
    damageType: "slashing",
    properties: ["simple", "light"],
    weight: 2,
    valueGP: 1,
    rarity: "common",
  },
  light_crossbow: {
    id: "light_crossbow",
    name: "Light Crossbow",
    item_type: "weapon",
    description:
      "A compact mechanical bow that fires bolts with enough force to punch through chain mail. Its self-cocking mechanism makes it easy to load, though still slower than a trained archer.",
    damage: "1d8",
    damageType: "piercing",
    properties: ["simple", "ammunition", "loading", "two_handed"],
    range: [80, 320],
    weight: 5,
    valueGP: 25,
    rarity: "common",
  },
  heavy_crossbow: {
    id: "heavy_crossbow",
    name: "Heavy Crossbow",
    item_type: "weapon",
    description:
      "A powerful siege-grade crossbow mounted with a windlass crank. Its heavy bolts can bring down heavily armored targets at long range, though reloading demands precious time.",
    damage: "1d10",
    damageType: "piercing",
    properties: ["martial", "ammunition", "heavy", "loading", "two_handed"],
    range: [100, 400],
    weight: 18,
    valueGP: 50,
    rarity: "common",
  },
  shortbow: {
    id: "shortbow",
    name: "Shortbow",
    item_type: "weapon",
    description:
      "A compact recurve bow made from layered horn and sinew. Rangers and scouts prize it for its portability in dense woodland, sacrificing some range for ease of use on horseback.",
    damage: "1d6",
    damageType: "piercing",
    properties: ["simple", "ammunition", "two_handed"],
    range: [80, 320],
    weight: 2,
    valueGP: 25,
    rarity: "common",
  },
  longbow: {
    id: "longbow",
    name: "Longbow",
    item_type: "weapon",
    description:
      "A six-foot bow of yew or ash that can send arrows a quarter-mile. Skilled archers train for years to draw its heavy poundage, but at full draw the longbow can pierce plate armor.",
    damage: "1d8",
    damageType: "piercing",
    properties: ["martial", "ammunition", "heavy", "two_handed"],
    range: [150, 600],
    weight: 2,
    valueGP: 50,
    rarity: "common",
  },
  sling: {
    id: "sling",
    name: "Sling",
    item_type: "weapon",
    description:
      "A leather pouch on two cords that hurls smooth stones with devastating force. Simple and cheap, the sling is the classic weapon of shepherds and halfling defenders.",
    damage: "1d4",
    damageType: "bludgeoning",
    properties: ["simple", "ammunition"],
    range: [30, 120],
    weight: 0,
    valueGP: 0.1,
    rarity: "common",
  },
  javelin: {
    id: "javelin",
    name: "Javelin",
    item_type: "weapon",
    description:
      "A lightweight throwing spear with an iron head designed to bend on impact, preventing it from being thrown back. Soldiers carry several into battle to soften enemy formations.",
    damage: "1d6",
    damageType: "piercing",
    properties: ["simple", "thrown"],
    range: [30, 120],
    weight: 2,
    valueGP: 0.5,
    rarity: "common",
  },
  dart: {
    id: "dart",
    name: "Dart",
    item_type: "weapon",
    description:
      "A slender, needle-pointed missile weighted at the back for stable flight. Monks and assassins favor darts for their near-silent delivery and the ability to coat them in poison.",
    damage: "1d4",
    damageType: "piercing",
    properties: ["simple", "finesse", "thrown"],
    range: [20, 60],
    weight: 0.25,
    valueGP: 0.05,
    rarity: "common",
  },
  trident: {
    id: "trident",
    name: "Trident",
    item_type: "weapon",
    description:
      "A three-pronged polearm with maritime origins, favored by sea-folk and aquatic warriors. The trident can be thrown with surprising accuracy and is versatile enough to parry with.",
    damage: "1d6",
    damageType: "piercing",
    properties: ["martial", "thrown", "versatile"],
    range: [20, 60],
    weight: 4,
    valueGP: 5,
    rarity: "common",
  },
}

// ---------------------------------------------------------------------------
// Armor (13 entries)
// ---------------------------------------------------------------------------

export const CANONICAL_ARMOR: Record<string, CanonicalArmor> = {
  padded: {
    id: "padded",
    name: "Padded Armor",
    item_type: "armor",
    description:
      "Quilted layers of cloth and batting stitched together into a protective garment. Though the cheapest armor available, padded armor muffles sound poorly and still turns the odd blade.",
    armorBonus: 11,
    armorCategory: "light",
    stealthDisadvantage: true,
    weight: 8,
    valueGP: 5,
    rarity: "common",
  },
  leather: {
    id: "leather",
    name: "Leather Armor",
    item_type: "armor",
    description:
      "Boiled and hardened cowhide formed into a cuirass with leather pauldrons and bracers. The standard protection of scouts and roguish adventurers who prize mobility over raw defense.",
    armorBonus: 11,
    armorCategory: "light",
    weight: 10,
    valueGP: 10,
    rarity: "common",
  },
  studded_leather: {
    id: "studded_leather",
    name: "Studded Leather Armor",
    item_type: "armor",
    description:
      "Supple leather reinforced with close-set rivets of iron or steel. Each rivet catches and deflects blows, offering meaningfully better protection than plain leather without sacrificing agility.",
    armorBonus: 12,
    armorCategory: "light",
    weight: 13,
    valueGP: 45,
    rarity: "common",
  },
  hide: {
    id: "hide",
    name: "Hide Armor",
    item_type: "armor",
    description:
      "A crude breastplate and upper-arm guards fashioned from the thick hides of beasts. Barbarians and druids craft it themselves, and its natural origins make it acceptable to nature-worshippers.",
    armorBonus: 12,
    armorCategory: "medium",
    maxDexBonus: 2,
    weight: 12,
    valueGP: 10,
    rarity: "common",
  },
  chain_shirt: {
    id: "chain_shirt",
    name: "Chain Shirt",
    item_type: "armor",
    description:
      "A torso-length coat of interlocked iron rings, worn over a padded gambeson. Lighter than full chain mail, it sacrifices coverage for speed and can be worn under ordinary clothing.",
    armorBonus: 13,
    armorCategory: "medium",
    maxDexBonus: 2,
    weight: 20,
    valueGP: 50,
    rarity: "common",
  },
  scale_mail: {
    id: "scale_mail",
    name: "Scale Mail",
    item_type: "armor",
    description:
      "Overlapping metal scales sewn onto a leather backing, imitating the hide of a dragon. Each scale redirects a blow to its neighbor, giving solid all-round protection with some loss of agility.",
    armorBonus: 14,
    armorCategory: "medium",
    maxDexBonus: 2,
    stealthDisadvantage: true,
    weight: 45,
    valueGP: 50,
    rarity: "common",
  },
  breastplate: {
    id: "breastplate",
    name: "Breastplate",
    item_type: "armor",
    description:
      "A fitted metal chestplate and backplate joined at the shoulders and sides. Nobles and wealthy warriors favor it for its elegant appearance and balance of protection and mobility.",
    armorBonus: 14,
    armorCategory: "medium",
    maxDexBonus: 2,
    weight: 20,
    valueGP: 400,
    rarity: "common",
  },
  half_plate: {
    id: "half_plate",
    name: "Half Plate",
    item_type: "armor",
    description:
      "Shaped metal plates protecting the torso, arms, and legs while leaving the joints covered only by chainmail. Heavy enough to hinder stealth, but a serious step toward the protection of full plate.",
    armorBonus: 15,
    armorCategory: "medium",
    maxDexBonus: 2,
    stealthDisadvantage: true,
    weight: 40,
    valueGP: 750,
    rarity: "common",
  },
  ring_mail: {
    id: "ring_mail",
    name: "Ring Mail",
    item_type: "armor",
    description:
      "Leather backing with large iron rings sewn directly onto it — an inferior cousin of chain mail. Its gaps offer less protection but it can be produced cheaply by a village blacksmith.",
    armorBonus: 14,
    armorCategory: "heavy",
    stealthDisadvantage: true,
    weight: 40,
    valueGP: 30,
    rarity: "common",
  },
  chain_mail: {
    id: "chain_mail",
    name: "Chain Mail",
    item_type: "armor",
    description:
      "A full suit of interlocked iron rings covering the torso, arms, and thighs, worn over thick padding. The standard armor of soldiers and city guards across Eldoria, time-tested on countless battlefields.",
    armorBonus: 16,
    armorCategory: "heavy",
    strengthReq: 13,
    stealthDisadvantage: true,
    weight: 55,
    valueGP: 75,
    rarity: "common",
  },
  splint: {
    id: "splint",
    name: "Splint Armor",
    item_type: "armor",
    description:
      "Narrow vertical strips of metal riveted to a backing of leather and chain. Each strip protects a slice of the body; together they form a flexible yet formidable suit favored by veteran fighters.",
    armorBonus: 17,
    armorCategory: "heavy",
    strengthReq: 15,
    stealthDisadvantage: true,
    weight: 60,
    valueGP: 200,
    rarity: "common",
  },
  plate: {
    id: "plate",
    name: "Plate Armor",
    item_type: "armor",
    description:
      "The pinnacle of armorer's craft: interlocking plates of steel fitted precisely to the wearer's body, with articulated joints and no gap larger than a coin. Only the mightiest warriors can afford—and move in—a full plate harness.",
    armorBonus: 18,
    armorCategory: "heavy",
    strengthReq: 15,
    stealthDisadvantage: true,
    weight: 65,
    valueGP: 1500,
    rarity: "uncommon",
  },
  shield: {
    id: "shield",
    name: "Shield",
    item_type: "armor",
    description:
      "A wooden or metal disc strapped to the forearm. The shield's broad face interposes between sword and flesh, granting a reliable bonus to armor class for anyone willing to sacrifice a hand.",
    armorBonus: 2,
    armorCategory: "shield",
    weight: 6,
    valueGP: 10,
    rarity: "common",
  },
}

// ---------------------------------------------------------------------------
// Potions (6 entries)
// ---------------------------------------------------------------------------

export const CANONICAL_POTIONS: Record<string, CanonicalPotion> = {
  potion_of_healing: {
    id: "potion_of_healing",
    name: "Potion of Healing",
    item_type: "potion",
    description:
      "A vial of rose-pink liquid that glimmers faintly when swirled. Drinking it knits wounds closed and banishes pain, restoring a modest but welcome measure of vitality.",
    healingDie: "2d4+2",
    effect: "Restore 2d4+2 hit points.",
    weight: 0.5,
    valueGP: 50,
    rarity: "common",
  },
  potion_of_greater_healing: {
    id: "potion_of_greater_healing",
    name: "Potion of Greater Healing",
    item_type: "potion",
    description:
      "A bright crimson liquid that effervesces with golden motes. More potent than its common cousin, this draught seals deep gashes and mends cracked ribs in seconds.",
    healingDie: "4d4+4",
    effect: "Restore 4d4+4 hit points.",
    weight: 0.5,
    valueGP: 100,
    rarity: "uncommon",
  },
  potion_of_superior_healing: {
    id: "potion_of_superior_healing",
    name: "Potion of Superior Healing",
    item_type: "potion",
    description:
      "A vibrant magenta liquid that feels warm to the touch. Even grievous injuries close before the drinker draws their next breath; this potion is worth its weight in gold on the battlefield.",
    healingDie: "8d4+8",
    effect: "Restore 8d4+8 hit points.",
    weight: 0.5,
    valueGP: 500,
    rarity: "rare",
  },
  antitoxin: {
    id: "antitoxin",
    name: "Antitoxin",
    item_type: "potion",
    description:
      "A bitter, greenish tincture brewed from rare herbs that neutralize venom. Drinking it grants advantage on saving throws against poison for one hour — prudent adventurers never enter a dungeon without a vial.",
    effect: "Advantage on Constitution saving throws against poison for 1 hour.",
    weight: 0.5,
    valueGP: 50,
    rarity: "common",
  },
  potion_of_climbing: {
    id: "potion_of_climbing",
    name: "Potion of Climbing",
    item_type: "potion",
    description:
      "A thick, amber liquid laced with ground spider-silk. When consumed, the drinker's hands and feet adhere to surfaces, granting a climbing speed equal to their walking speed for one hour.",
    effect: "Gain a climbing speed equal to your walking speed for 1 hour. Advantage on Athletics checks to climb.",
    weight: 0.5,
    valueGP: 75,
    rarity: "common",
  },
  oil_of_slipperiness: {
    id: "oil_of_slipperiness",
    name: "Oil of Slipperiness",
    item_type: "potion",
    description:
      "A slick, translucent fluid that, when applied to skin or armor, makes the creature effectively immune to restraint. Escape artists and spies prize it, though it makes gripping anything a challenge.",
    effect: "Mimics the Freedom of Movement spell for 8 hours. Cannot be restrained by nonmagical means.",
    weight: 0.5,
    valueGP: 480,
    rarity: "uncommon",
  },
}

// ---------------------------------------------------------------------------
// Miscellaneous items (16 entries)
// ---------------------------------------------------------------------------

export const CANONICAL_MISC: Record<string, CanonicalMiscItem> = {
  torch: {
    id: "torch",
    name: "Torch",
    item_type: "misc",
    description:
      "A length of wood capped with oil-soaked tow. Burns for one hour, shedding bright light in a 20-foot radius and dim light for another 20 feet. Can also be used as a improvised club in desperation.",
    weight: 1,
    valueGP: 0.01,
    rarity: "common",
  },
  rope_hempen: {
    id: "rope_hempen",
    name: "Hempen Rope (50 ft.)",
    item_type: "misc",
    description:
      "Fifty feet of sturdy, tightly braided rope spun from hemp fibers. It can hold up to 300 pounds before snapping and is an indispensable tool for climbing, binding prisoners, or rigging makeshift traps.",
    weight: 10,
    valueGP: 1,
    rarity: "common",
  },
  rations: {
    id: "rations",
    name: "Rations (1 day)",
    item_type: "misc",
    description:
      "A day's worth of dried and salted provisions: hardtack, jerked meat, and a handful of dried fruit. Not delicious, but enough to keep an adventurer on their feet for one full day in the wild.",
    weight: 2,
    valueGP: 0.5,
    rarity: "common",
  },
  thieves_tools: {
    id: "thieves_tools",
    name: "Thieves' Tools",
    item_type: "misc",
    description:
      "A small leather roll containing a file, a set of lock picks, a small mirror, a pair of narrow-bladed scissors, and a pair of pliers. Proficiency lets you add your proficiency bonus to picking locks and disarming traps.",
    weight: 1,
    valueGP: 25,
    rarity: "common",
  },
  arcane_focus: {
    id: "arcane_focus",
    name: "Arcane Focus",
    item_type: "misc",
    description:
      "A crystal orb, rod, staff, or wand specially crafted to channel arcane magic. Spellcasters use it as a substitute for material components that lack a gold cost, keeping their hands free of pouch-rummaging.",
    weight: 1,
    valueGP: 10,
    rarity: "common",
  },
  holy_symbol: {
    id: "holy_symbol",
    name: "Holy Symbol",
    item_type: "misc",
    description:
      "A silver amulet engraved with a deity's emblem, a reliquary box containing a holy relic, or an embossed shield bearing the deity's mark. Clerics and paladins use it as a spellcasting focus and a ward against undead.",
    weight: 1,
    valueGP: 5,
    rarity: "common",
  },
  spellbook: {
    id: "spellbook",
    name: "Spellbook",
    item_type: "misc",
    description:
      "A leather-bound tome of 100 vellum pages covered in precise magical notation. Every wizard's most precious possession — it contains the full formulae for their prepared spells and is irreplaceable.",
    weight: 3,
    valueGP: 50,
    rarity: "common",
  },
  druidic_focus: {
    id: "druidic_focus",
    name: "Druidic Focus",
    item_type: "misc",
    description:
      "A sprig of mistletoe, a totem, or a wooden staff carved with nature runes. Druids use it as a spellcasting focus, drawing on the natural world's essence rather than manufactured reagents.",
    weight: 1,
    valueGP: 1,
    rarity: "common",
  },
  explorers_pack: {
    id: "explorers_pack",
    name: "Explorer's Pack",
    item_type: "misc",
    description:
      "A sturdy canvas backpack containing a bedroll, a mess kit, a tinderbox, ten torches, ten days' rations, and a waterskin, plus 50 feet of hempen rope strapped to the side. The essential kit for any wilderness expedition.",
    weight: 59,
    valueGP: 10,
    rarity: "common",
  },
  dungeoneers_pack: {
    id: "dungeoneers_pack",
    name: "Dungeoneer's Pack",
    item_type: "misc",
    description:
      "A heavy pack optimized for underground delving: a crowbar, a hammer, ten pitons, ten torches, a tinderbox, ten days' rations, a waterskin, and 50 feet of rope. Everything needed to descend into darkness and return alive.",
    weight: 61.5,
    valueGP: 12,
    rarity: "common",
  },
  healers_kit: {
    id: "healers_kit",
    name: "Healer's Kit",
    item_type: "misc",
    description:
      "A leather satchel containing bandages, salves, and splints. It has ten uses; each use lets you stabilize a creature at 0 hit points without a Wisdom (Medicine) check, a boon when lives hang in the balance.",
    weight: 3,
    valueGP: 5,
    rarity: "common",
  },
  lute: {
    id: "lute",
    name: "Lute",
    item_type: "misc",
    description:
      "A beautifully carved stringed instrument with a pear-shaped body and a bent peg-box. In the hands of a bard it serves as a spellcasting focus; even without magic, its music can lift morale after a hard day's march.",
    weight: 2,
    valueGP: 35,
    rarity: "common",
  },
  crowbar: {
    id: "crowbar",
    name: "Crowbar",
    item_type: "misc",
    description:
      "A tapered iron bar with a flattened, forked end. Using it to pry open doors or chests grants advantage on Strength checks where leverage applies. Also serviceable as an improvised bludgeoning weapon.",
    weight: 5,
    valueGP: 2,
    rarity: "common",
  },
  lantern_bullseye: {
    id: "lantern_bullseye",
    name: "Bullseye Lantern",
    item_type: "misc",
    description:
      "A hooded oil lantern with a shaped reflector that concentrates its light into a 60-foot cone of bright light (and another 60 feet of dim light). Burns for six hours per flask of oil, and can be shuttered to darkness in an instant.",
    weight: 2,
    valueGP: 10,
    rarity: "common",
  },
  bedroll: {
    id: "bedroll",
    name: "Bedroll",
    item_type: "misc",
    description:
      "A wool blanket wrapped around a thin pad of padding, tied with leather straps. It insulates the sleeper from the cold ground and is the difference between a miserable rest and actually recovering hit points.",
    weight: 7,
    valueGP: 1,
    rarity: "common",
  },
  component_pouch: {
    id: "component_pouch",
    name: "Component Pouch",
    item_type: "misc",
    description:
      "A small, watertight leather belt pouch with many interior pockets, pre-stocked with all the material components for spells that don't have a listed gold cost. An alternative to a focus for arcane casters.",
    weight: 2,
    valueGP: 25,
    rarity: "common",
  },
}

// ---------------------------------------------------------------------------
// Lookup helper
// ---------------------------------------------------------------------------

function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’]/g, "") // strip apostrophes
    .replace(/[\s\-]+/g, "_") // spaces and hyphens → underscore
    .replace(/[^a-z0-9_]/g, "") // strip remaining non-alphanum
}

/**
 * Resolve a free-text item name to its canonical entry.
 * Normalizes whitespace, apostrophes, and hyphens, then strips a trailing 's'
 * if the exact form is not found (handles simple English plurals).
 *
 * @param name - Raw item name (e.g. "Longsword", "thieves' tools", "daggers")
 * @returns The matching `CanonicalItem` or `undefined` if not found.
 */
export function lookupCanonicalItem(name: string): CanonicalItem | undefined {
  const key = normalizeName(name)

  const found =
    CANONICAL_WEAPONS[key] ??
    CANONICAL_ARMOR[key] ??
    CANONICAL_POTIONS[key] ??
    CANONICAL_MISC[key]

  if (found) return found

  // Try stripping a trailing 's' for simple plurals (e.g. "daggers" → "dagger")
  if (key.endsWith("s")) {
    const singular = key.slice(0, -1)
    return (
      CANONICAL_WEAPONS[singular] ??
      CANONICAL_ARMOR[singular] ??
      CANONICAL_POTIONS[singular] ??
      CANONICAL_MISC[singular]
    )
  }

  return undefined
}

import type { CanonicalItem } from "@/lib/game/content/types"
import {
  CANONICAL_WEAPONS,
  CANONICAL_ARMOR,
  CANONICAL_POTIONS,
  CANONICAL_MISC,
} from "@/lib/game/content/items"
import type { LibraryItem } from "@/lib/content/library"

/** Custom sensory lines when the canonical description's first sentence exceeds 90 chars. */
export const CANONICAL_SENSORY: Record<string, string> = {
  antitoxin: "A bitter, greenish tincture brewed from rare herbs that neutralize venom.",
  arcane_focus: "A crystal orb, rod, staff, or wand specially crafted to channel arcane magic.",
  battleaxe: "A single-headed war axe with a reinforced haft.",
  bedroll: "A wool blanket wrapped around a thin pad of padding, tied with leather straps.",
  breastplate: "A fitted metal chestplate and backplate joined at the shoulders and sides.",
  chain_mail: "Interlocked iron rings over thick padding, the armor city guards trust on long watches.",
  chain_shirt: "A torso-length coat of interlocked iron rings, worn over a padded gambeson.",
  club: "A simple length of hardwood, weighted at one end.",
  component_pouch: "A watertight belt pouch stocked with spell components that lack a listed gold cost.",
  crowbar: "A tapered iron bar with a flattened, forked end.",
  dagger: "A short, double-edged blade favored by rogues and assassins.",
  dart: "A slender, needle-pointed missile weighted at the back for stable flight.",
  druidic_focus: "A sprig of mistletoe, a totem, or a wooden staff carved with nature runes.",
  dungeoneers_pack: "A heavy pack with crowbar, pitons, torches, and rope for stone halls below.",
  explorers_pack: "A canvas backpack with bedroll, torches, rations, rope—ready for the open trail.",
  greataxe: "A brutish two-handed axe with a broad, heavy blade mounted on a long haft.",
  greatsword: "A massive two-handed blade that cleaves through enemies in devastating arcs.",
  half_plate: "Shaped plates guard torso and limbs while chainmail fills the joints, loud in stealth.",
  handaxe: "A small, one-handed hatchet equally suited for chopping wood and splitting skulls.",
  healers_kit: "A leather satchel containing bandages, salves, and splints.",
  heavy_crossbow: "A powerful siege-grade crossbow mounted with a windlass crank.",
  hide: "A crude breastplate and upper-arm guards fashioned from the thick hides of beasts.",
  holy_symbol: "A sacred emblem worn as focus and ward, polished by nights at a roadside shrine.",
  javelin: "A light throwing spear whose iron head bends on impact so foes cannot throw it back.",
  lantern_bullseye: "A hooded oil lantern throwing a bright sixty-foot cone you can shutter in one click.",
  leather: "Boiled and hardened cowhide formed into a cuirass with leather pauldrons and bracers.",
  light_crossbow: "A compact mechanical bow that fires bolts with enough force to punch through chain mail.",
  longbow: "A six-foot bow of yew or ash that can send arrows a quarter-mile.",
  longsword: "The iconic weapon of knights and soldiers throughout Eldoria.",
  lute: "A beautifully carved stringed instrument with a pear-shaped body and a bent peg-box.",
  mace: "A flanged metal head on a sturdy haft built to batter through armor, not pierce it.",
  oil_of_slipperiness: "Slick translucent oil that makes restraint nearly impossible once it coats skin.",
  padded: "Quilted layers of cloth and batting stitched together into a protective garment.",
  plate: "Interlocking steel plates fitted to the body leave gaps no larger than a coin.",
  potion_of_climbing: "A thick, amber liquid laced with ground spider-silk.",
  potion_of_greater_healing: "A bright crimson liquid that effervesces with golden motes.",
  potion_of_healing: "A vial of rose-pink liquid that glimmers faintly when swirled.",
  potion_of_superior_healing: "A vibrant magenta liquid that feels warm to the touch.",
  quarterstaff: "A six-foot shaft of hardwood, deceptively simple yet remarkably effective.",
  rapier: "A slender, sharply pointed dueling blade with an elaborate hand guard.",
  rations: "Dried hardtack, jerked meat, and fruit that keep you walking for one hard day.",
  ring_mail: "Iron rings sewn to leather backing—cheaper chain that still turns clumsy blade work.",
  rope_hempen: "Fifty feet of sturdy, tightly braided rope spun from hemp fibers.",
  scale_mail: "Overlapping metal scales sewn onto a leather backing, imitating the hide of a dragon.",
  scimitar: "A curved single-edged blade whose forward sweep concentrates force at the tip.",
  shield: "A wooden or metal disc strapped to the forearm.",
  shortbow: "A compact recurve bow made from layered horn and sinew.",
  shortsword: "A nimble one-handed blade about two feet long, prized by dexterous fighters.",
  sickle: "A curved, single-edged agricultural blade repurposed as a weapon.",
  sling: "A leather pouch on two cords that hurls smooth stones with devastating force.",
  spear: "A shaft of ash wood tipped with a sharpened iron head.",
  spellbook: "A leather-bound tome of 100 vellum pages covered in precise magical notation.",
  splint: "Narrow vertical strips of metal riveted to a backing of leather and chain.",
  studded_leather: "Supple leather reinforced with close-set rivets of iron or steel.",
  thieves_tools: "A leather roll of picks, mirrors, and narrow tools for locks and traps.",
  torch: "A length of wood capped with oil-soaked tow.",
  trident: "A three-pronged polearm with maritime origins, favored by sea-folk and aquatic warriors.",
  warhammer: "A heavy hammer with a broad, flat striking face and a spiked poll.",
}

function allCanonical(): CanonicalItem[] {
  return [
    ...Object.values(CANONICAL_WEAPONS),
    ...Object.values(CANONICAL_ARMOR),
    ...Object.values(CANONICAL_POTIONS),
    ...Object.values(CANONICAL_MISC),
  ]
}

function itemTypeFor(item: CanonicalItem): LibraryItem["itemType"] {
  if (item.item_type === "weapon") return "weapon"
  if (item.item_type === "armor") return "armor"
  if (item.item_type === "potion") return "supply"
  return "gear"
}

function mechanicalFor(item: CanonicalItem): string {
  if (item.item_type === "weapon") return `${item.damage} ${item.damageType}`.slice(0, 80)
  if (item.item_type === "armor") {
    if (item.armorCategory === "shield") return `+${item.armorBonus} AC shield`.slice(0, 80)
    return `AC ${item.armorBonus} ${item.armorCategory}`.slice(0, 80)
  }
  if (item.item_type === "potion") return item.effect.slice(0, 80)
  return `weight ${item.weight} lb`.slice(0, 80)
}

export function libraryItemFromCanonical(id: string): LibraryItem | undefined {
  const item = allCanonical().find((c) => c.id === id)
  return item && toLibraryItem(item)
}

function toLibraryItem(item: CanonicalItem): LibraryItem {
  const sensory = CANONICAL_SENSORY[item.id] ?? item.description.split(/(?<=[.!?])\s+/)[0].trim()
  return {
    kind: "item",
    id: item.id,
    name: item.name,
    sensory: sensory.slice(0, 90),
    mechanical: mechanicalFor(item),
    regionId: "canonical",
    itemType: itemTypeFor(item),
  }
}

/** 58 canonical items adapted from lib/game/content/items.ts */
export const CANONICAL_LIBRARY_ITEMS: LibraryItem[] = allCanonical()
  .sort((a, b) => a.id.localeCompare(b.id))
  .map(toLibraryItem)

"use client"

import { HarborFigure } from "@/components/character/harbor-figure"
import styles from "./world-props.module.css"

function hash(text: string) {
  let number = 0
  for (const char of text) number = (Math.imul(number, 31) + char.charCodeAt(0)) >>> 0
  return number
}

// Row-major cells of the six-by-six inventory painting. The final two
// cells are variants of the healing flask at index 16.
const itemCells = {
  bell: 0, leaf: 1, quill: 2, wakeglass: 3, seal: 4, clapper: 5,
  writ: 6, plate: 7, impression: 8, lens: 9, key: 10, moonKey: 11,
  blossom: 12, starling: 13, pearl: 14, finch: 15, flask: 16, tome: 17,
  jewel: 18, lantern: 19, pack: 20, armor: 21, shield: 22, blade: 23,
  bow: 24, staff: 25, hammer: 26, cloak: 27, rope: 28, lute: 29,
  bread: 30, teacup: 31, mug: 32, coin: 33,
} as const
type IconName = keyof typeof itemCells
const inventory: [RegExp, IconName, number?][] = [
  [/wakeglass/, "wakeglass"],
  [/seal of the ninth bell/, "seal"],
  [/silver clapper/, "clapper"],
  [/mirror writ/, "writ"],
  [/signature plate/, "plate"],
  [/key impression/, "impression"],
  [/lens|spyglass/, "lens"],
  [/moon key/, "moonKey"],
  [/key/, "key"],
  [/pearl fare/, "pearl"],
  [/finch/, "finch"],
  [/starling/, "starling"],
  [/blossom|petal|flower|rose\b/, "blossom"],
  [/herb|sprig|leaf|root|moss|frond|mint|bark|sage\b/, "leaf"],
  [/quill|plume|feather/, "quill"],
  [/bell\b|chime/, "bell"],
  [/pack\b|satchel|kit\b|pouch|sack|bag\b|sachet|tools|bedroll|bundle/, "pack"],
  [/potion.*healing|healing potion|elixir/, "flask", 0],
  [/antitoxin|venom/, "flask", 1],
  [/potion|oil of|vial|jar|preserves|waterskin|ink well|honey/, "flask", 2],
  [/book|ledger|journal|codex|register|diary/, "tome"],
  [/map|letter|writ|scroll|receipt|paper|note|stub|label|permit|page|card|ticket|deed/, "writ"],
  [/shield|buckler/, "shield"],
  [/armor|plate|mail|chain shirt/, "armor"],
  [/cloak|robe|sash|gown|cape|mantle|scarf|cloth|dress|tunic|coat\b/, "cloak"],
  [/axe|hammer|mace|club|crowbar/, "hammer"],
  [/bow\b|arrow/, "bow"],
  [/staff|scepter|wand|rod\b|focus|cane|switch/, "staff"],
  [/blade|sword|dagger|rapier|scimitar|knife|sickle|spear|javelin|trident|dart/, "blade"],
  [/lamp|lantern|candle|torch|flame/, "lantern"],
  [/braid|twine|rope|thread|sling|coil|cord\b|ribbon|strap|spool|chain\b|lace\b/, "rope"],
  [/gem|jewel|glass|stone|amulet|ring|bead|pin|charm|symbol|pearl|brooch|shard|crystal/, "jewel"],
  [/lute|flute|harp|lyre/, "lute"],
  [/bread|rations|cake|oat|food|fruit/, "bread"],
  [/teacup/, "teacup"],
  [/mug|cider|cup|wine|flagon|tankard/, "mug"],
  [/coin|gold|token|medal|crown/, "coin"],
  [/seal|stamp|wax/, "seal"],
]

const portraits = new Map([
  ["kael thornmantle", 0], ["kael_rivervale", 0],
  ["seraphine dumont", 1], ["sera_llerivalen", 1],
  ["lyra moonwhisper", 2], ["lyra_silvergale", 2],
])

function PaintedCell({ column, row, size }: { column: number; row: 0 | 1; size: number }) {
  return (
    <svg className={`${styles.art} ${styles.painted}`} width={size} height={size}
      viewBox={`${column * 512} ${row * 512} 512 512`} aria-hidden focusable="false">
      <image href="/images/eldoria-painted-portraits-relics.webp" width="1536" height="1024" />
    </svg>
  )
}

export function WorldItem({ name, size = 32 }: { name: string; size?: number }) {
  const key = name.trim().toLowerCase()
  const match = inventory.find(([pattern]) => pattern.test(key))
  const kind = match?.[1] ?? "pack"
  const variant = match?.[2]
  const cell = kind === "flask" && variant ? 33 + variant : itemCells[kind]
  return (
    <svg
      className={`${styles.art} ${styles.item}`}
      width={size}
      height={size}
      viewBox="0 0 1 1"
      style={{ backgroundPosition: `${(cell % 6) * 20}% ${Math.floor(cell / 6) * 20}%` }}
      aria-hidden
      focusable="false"
    />
  )
}

// Keep established cast looks distinct across returns to the same save.
const castLooks: Record<string, string> = {
  seraphine: "201112212132", kael: "110032121301", theron: "233022323200",
  lyra: "031110033103", daren: "312232110200", isyra: "301102133331",
  tavia: "010030121113", gran: "132231313111", miri: "120010100122",
  edda: "331210310103", neris: "232100300301", marrow: "210131211121",
  prior: "032010300103", commander: "303030021200",
}

export function companionLook(name: string) {
  const key = name.trim().toLowerCase()
  const first = key.split(/[^a-z]/)[0]
  const role = first === "sera" ? "seraphine" : first === "innkeeper" || first === "tavern" ? "gran" : first
  return Object.hasOwn(castLooks, role)
    ? castLooks[role]
    : hash(key).toString(4).padStart(12, "0").slice(-12)
}

export function WorldCompanion({ name, size = 84 }: { name: string; size?: number }) {
  const key = name.trim().toLowerCase()
  const column = portraits.get(key)
  if (column !== undefined) return <PaintedCell column={column} row={0} size={size} />
  return (
    <svg
      className={styles.art}
      width={(size * 32) / 43}
      height={size}
      viewBox="0 0 32 43"
      shapeRendering="geometricPrecision"
      aria-hidden
      focusable="false"
    >
      <g transform="translate(16 40) scale(.44)">
        <HarborFigure look={companionLook(key)} companion={key} />
      </g>
    </svg>
  )
}

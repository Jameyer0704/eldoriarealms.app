/**
 * Engine-agnostic item icon lookup for the Codex items stream.
 * Accepts catalog ids with hyphens or underscores. Never imports item logic.
 */

export const ITEM_ICON_ATLAS_KEY = "eldoria-item-icons"
export const ITEM_ICON_ATLAS_PNG = "/game/sprites/icons/item-icons.png"
export const ITEM_ICON_ATLAS_JSON = "/game/sprites/icons/item-icons.json"
export const ITEM_ICON_FRAME_PX = 64

export type ItemIconRef = {
  key: string
  atlasKey: string
  frame: string
  atlasPng: string
  atlasJson: string
  frameSize: number
}

export type ItemIconAtlasFrame = {
  frame: { x: number; y: number; w: number; h: number }
  rotated: boolean
  trimmed: boolean
  spriteSourceSize: { x: number; y: number; w: number; h: number }
  sourceSize: { w: number; h: number }
}

export type ItemIconAtlasFile = {
  frames: Record<string, ItemIconAtlasFrame>
  meta: {
    app: string
    image: string
    format: string
    size: { w: number; h: number }
    scale: string
  }
  frameSize: number
  columns: number
}

const GENERIC = {
  weapon: "icon-iron-sword",
  armor: "icon-leather-vest",
  potion: "icon-heal-potion",
  quest: "icon-sealed-letter",
  trinket: "icon-brass-ring",
  unknown: "icon-unknown",
} as const

/** Slice atlas keys. Expanded after the slice PR. */
export const ITEM_ICON_KEYS = [
  "icon-iron-sword",
  "icon-steel-dagger",
  "icon-hunting-bow",
  "icon-oak-staff",
  "icon-leather-vest",
  "icon-iron-shield",
  "icon-heal-potion",
  "icon-cider-draught",
  "icon-war-elixir",
  "icon-vault-key",
  "icon-sealed-letter",
  "icon-star-chart",
  "icon-harbor-lantern",
  "icon-brass-ring",
  "icon-pearl-comb",
  "icon-moonpetal",
  "icon-unknown",
] as const

/**
 * Every authored catalog id resolves to a slice icon.
 * Keys are stored hyphenated; lookup normalizes underscores.
 */
const CATALOG_TO_ICON: Record<string, string> = {
  "i-pear-blossom-comb": "icon-pearl-comb",
  "i-salt-glass-bead": "icon-brass-ring",
  "i-ferry-rope-bracelet": "icon-brass-ring",
  "i-brass-star-chart": "icon-star-chart",
  "i-dawn-lens": "icon-oak-staff",
  "i-ink-and-quill": "icon-sealed-letter",
  "i-honey-cakes": "icon-heal-potion",
  "i-lark-song-box": "icon-brass-ring",
  "i-harbor-lantern": "icon-harbor-lantern",
  "i-court-perfume": "icon-cider-draught",
  "i-forged-seal-rubbing": "icon-sealed-letter",
  "i-guest-book-page": "icon-sealed-letter",
  "i-ninth-bell-clapper": "icon-brass-ring",
  "i-wakeglass-tide-lens": "icon-oak-staff",
  "i-moonpetal-night-bloom": "icon-moonpetal",
  "i-hollow-crown-signet": "icon-brass-ring",
  "archive-key": "icon-vault-key",
  "i-concord-moon-quill": "icon-sealed-letter",
  "i-moth-marked-ribbon": "icon-brass-ring",
  "i-nerissa-tide-pearl": "icon-brass-ring",
  "i-nerissa-treaty-stone": "icon-sealed-letter",
  "i-rv-veiled-signet": "icon-brass-ring",
  "i-rv-cider-locket": "icon-brass-ring",
  "i-rv-spiced-draught": "icon-cider-draught",
  "i-rv-blank-toll-coin": "icon-brass-ring",
  "i-rv-crown-bond": "icon-sealed-letter",
  "i-rv-cider-note": "icon-sealed-letter",
  "i-rv-treaty-page": "icon-sealed-letter",
  "i-rv-informant-slip": "icon-sealed-letter",
  "i-rv-masquerade-invitation": "icon-sealed-letter",
  "i-rv-treaty-stone-rubbing": "icon-sealed-letter",
  "i-rv-pressed-blossom": "icon-moonpetal",
  "i-rv-silver-lantern-charm": "icon-harbor-lantern",
  "i-rv-rope-knot-bracelet": "icon-brass-ring",
  "i-rv-moth-veil-pin": "icon-brass-ring",
  "i-rv-bridge-lantern": "icon-harbor-lantern",
  "i-rv-ferry-rope-cloak": "icon-leather-vest",
  "i-rv-lantern-treaty-seal": "icon-sealed-letter",
  "i-rv-moth-wing-charm": "icon-brass-ring",
  "i-tomas-moon-herb-charm": "icon-moonpetal",
  "i-tomas-moon-herb": "icon-moonpetal",
  "i-ll-masquerade-ribbon": "icon-brass-ring",
  "i-ll-silver-hairpin": "icon-steel-dagger",
  "i-boss-ink-signet": "icon-brass-ring",
  "i-ll-gilded-mask": "icon-brass-ring",
  "i-ll-queens-blue-ribbon": "icon-brass-ring",
  "i-ll-gallery-fan": "icon-brass-ring",
  "i-ll-spire-champagne": "icon-cider-draught",
  "i-ll-unmade-list": "icon-sealed-letter",
  "i-ll-ledger-slip": "icon-sealed-letter",
  "i-ll-spire-glass-rose": "icon-moonpetal",
  "i-cassian-crimson-signet": "icon-brass-ring",
  "i-calista-emerald-hair-comb": "icon-pearl-comb",
  "i-ll-privy-vault-vial": "icon-heal-potion",
  "i-sg-star-pendant": "icon-brass-ring",
  "i-sg-vault-prism": "icon-oak-staff",
  "i-sg-twin-shard": "icon-oak-staff",
  "i-sg-silver-leaf-vow": "icon-moonpetal",
  "i-sg-cedar-ink": "icon-sealed-letter",
  "i-sg-star-chart": "icon-star-chart",
  "i-sg-chime-focus": "icon-oak-staff",
  "i-sg-moonwell-draught": "icon-heal-potion",
  "i-sg-moonwell-bracelet": "icon-brass-ring",
  "i-sg-drawer-folio": "icon-sealed-letter",
  "i-sg-sealed-bark": "icon-sealed-letter",
  "i-sg-concord-crescent": "icon-brass-ring",
  "i-sg-vowbound-star-glass": "icon-oak-staff",
  "i-zephyr-star-mote-vial": "icon-heal-potion",
  "i-corvus-bronze-memory-box": "icon-brass-ring",
  "i-fh-iron-ring": "icon-brass-ring",
  "i-boss-wolf-mantle": "icon-leather-vest",
  "i-fh-kestrel-pin": "icon-brass-ring",
  "i-fh-hearthstone-bead": "icon-brass-ring",
  "i-fh-skald-verse-ring": "icon-brass-ring",
  "i-fh-spiced-wine": "icon-cider-draught",
  "i-fh-wolf-fur-cloak": "icon-leather-vest",
  "i-fh-gate-iron-shield": "icon-iron-shield",
  "i-fh-korrs-orders": "icon-sealed-letter",
  "i-fh-ashvein-banner": "icon-sealed-letter",
  "i-fh-stonehelm-hearthstone": "icon-brass-ring",
  "i-fh-ashbound-pay-writ": "icon-sealed-letter",
  "i-fh-raven-summons": "icon-sealed-letter",
  "i-fh-ember-pact-sketch": "icon-sealed-letter",
  "i-leg-wolf-oath-iron": "icon-iron-sword",
  "i-boss-korr-halberd": "icon-iron-sword",
  "i-ef-star-obsidian": "icon-brass-ring",
  "i-ef-ember-cuff": "icon-leather-vest",
  "i-leg-cindervow": "icon-iron-sword",
  "i-boss-crucible-heart": "icon-brass-ring",
  "i-ef-sable-watch-cord": "icon-brass-ring",
  "i-ef-ignis-torque-shard": "icon-brass-ring",
  "i-ef-malakai-burned-contract": "icon-sealed-letter",
  "i-ef-brass-rune-tongs": "icon-oak-staff",
  "i-ef-obsidian-knife": "icon-steel-dagger",
  "i-ef-forge-salve": "icon-heal-potion",
  "i-ef-coal-pepper-rolls": "icon-heal-potion",
  "i-ef-pact-guild-mark": "icon-brass-ring",
  "i-ef-crown-assassin-orders": "icon-sealed-letter",
  "i-ef-marr-charter": "icon-sealed-letter",
  "i-ef-sola-guild-seal": "icon-sealed-letter",
  "i-ef-debt-chain-link": "icon-brass-ring",
  "i-ef-obsidian-glass-rose": "icon-moonpetal",
  "i-sw-silk-cloak": "icon-leather-vest",
  "i-boss-briar-thorn": "icon-steel-dagger",
  "i-sw-rowan-orchid-pin": "icon-moonpetal",
  "i-sw-sylva-arrowhead": "icon-steel-dagger",
  "i-sw-night-orchid": "icon-moonpetal",
  "i-sw-mist-salve": "icon-heal-potion",
  "i-sw-orchid-comb": "icon-pearl-comb",
  "i-sw-silk-wraps": "icon-leather-vest",
  "i-sw-courier-satchel": "icon-leather-vest",
  "i-sw-toll-thread": "icon-sealed-letter",
  "i-sw-briar-petal": "icon-moonpetal",
  "i-sw-way-lantern-oil": "icon-harbor-lantern",
  "i-sw-woven-story": "icon-sealed-letter",
  "i-sw-spring-water": "icon-cider-draught",
  "i-sw-fern-charm": "icon-moonpetal",
  "i-sw-riddle-leaf": "icon-sealed-letter",
  "i-am-war-draught": "icon-war-elixir",
  "i-leg-crown-shard": "icon-brass-ring",
  "i-boss-vespera-diadem": "icon-brass-ring",
  "i-am-garrick-company-badge": "icon-brass-ring",
  "i-am-sable-star-cord": "icon-brass-ring",
  "i-am-marr-charter-freed": "icon-sealed-letter",
  "i-am-allied-banner": "icon-sealed-letter",
  "i-am-crown-supply-seal": "icon-sealed-letter",
  "i-am-dust-salve": "icon-heal-potion",
  "i-am-leather-bracer": "icon-leather-vest",
  "i-am-wolf-banner-scrap": "icon-sealed-letter",
  "i-am-border-rations": "icon-heal-potion",
  "i-am-signal-mirror": "icon-oak-staff",
  "i-am-erased-name-shard": "icon-brass-ring",
  "i-am-vanguard-map": "icon-star-chart",
  "i-am-captain-flask": "icon-cider-draught",
}

export function normalizeItemIconKey(key: string): string {
  return key.trim().toLowerCase().replace(/_/g, "-")
}

function heuristicIcon(normalized: string): string | null {
  if (/(chart|map)/.test(normalized)) return "icon-star-chart"
  if (/(petal|blossom|bloom|orchid|herb|rose|fern|leaf)/.test(normalized)) return "icon-moonpetal"
  if (/(lantern)/.test(normalized)) return "icon-harbor-lantern"
  if (/(comb)/.test(normalized)) return "icon-pearl-comb"
  if (/elixir/.test(normalized) || (/war/.test(normalized) && /draught/.test(normalized))) return "icon-war-elixir"
  if (/(cider|wine|champagne|perfume|flask)/.test(normalized)) return "icon-cider-draught"
  if (/(draught|potion|salve|cakes|rolls|rations)/.test(normalized)) return GENERIC.potion
  if (/(halberd|sword|blade|cindervow|axe|mace|hammer|spear|club|sickle)/.test(normalized)) return GENERIC.weapon
  if (/(dagger|knife|arrow|thorn)/.test(normalized)) return "icon-steel-dagger"
  if (/(bow|sling)/.test(normalized)) return "icon-hunting-bow"
  if (/(staff|focus|prism|lens|mirror|tongs)/.test(normalized)) return "icon-oak-staff"
  if (/(shield)/.test(normalized)) return "icon-iron-shield"
  if (/(cloak|mantle|vest|armor|armour|bracer|wrap|cuff|satchel)/.test(normalized)) return GENERIC.armor
  if (/(^|-)key($|-)|vault-key|archive-key/.test(normalized)) return "icon-vault-key"
  if (/(letter|page|note|orders|seal|writ|rubbing|folio|slip|charter|invitation|quill|ink|list|summons|sketch|story|bond)/.test(normalized)) {
    return GENERIC.quest
  }
  if (/(ring|bead|locket|ribbon|pendant|signet|bracelet|diadem|pin|charm|pearl|badge|coin|mask|fan|box)/.test(normalized)) {
    return GENERIC.trinket
  }
  return null
}

export function resolveItemIconKey(key: string): string {
  const normalized = normalizeItemIconKey(key)
  if ((ITEM_ICON_KEYS as readonly string[]).includes(normalized)) return normalized
  if ((ITEM_ICON_KEYS as readonly string[]).includes(`icon-${normalized}`)) return `icon-${normalized}`
  const mapped = CATALOG_TO_ICON[normalized]
  if (mapped) return mapped
  return heuristicIcon(normalized) ?? GENERIC.unknown
}

/** Codex items stream entry point. Always returns a drawable icon. */
export function getItemIcon(key: string): ItemIconRef {
  const frame = resolveItemIconKey(key)
  return {
    key: frame,
    atlasKey: ITEM_ICON_ATLAS_KEY,
    frame,
    atlasPng: ITEM_ICON_ATLAS_PNG,
    atlasJson: ITEM_ICON_ATLAS_JSON,
    frameSize: ITEM_ICON_FRAME_PX,
  }
}

/** Catalog ids covered by the slice map. Used by tests; not a runtime import of item logic. */
export const MAPPED_CATALOG_ICON_IDS = Object.keys(CATALOG_TO_ICON)

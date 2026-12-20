import type {
  AttireId,
  CharacterAppearance,
  HairStyleId,
  PresentationId,
  BuildId,
} from "@/lib/game/appearance"

/** Z-order back → front for compositing. */
export const CREATOR_LAYER_ORDER = [
  "hair-back",
  "body",
  "face",
  "outfit",
  "accessory",
  "hair-front",
] as const

export type CreatorLayerSlot = (typeof CREATOR_LAYER_ORDER)[number]
export type CreatorAssetCategory = "body" | "hair" | "outfit" | "accessory"

export const CREATOR_CANVAS = { width: 1024, height: 1536 } as const

export interface CartoonCreatorLayers {
  bodyId: string
  hairFrontId: string | null
  hairBackId: string | null
  outfitId: string | null
  faceIds: string[]
  accessoryIds: string[]
}

export interface CartoonCreatorColors {
  skinHex: string
  hairHex: string
  eyeHex: string
}

export const DEFAULT_CREATOR_LAYERS: CartoonCreatorLayers = {
  bodyId: "body-feminine-athletic-base",
  hairFrontId: "hair-loose-waves-long-front",
  hairBackId: null,
  outfitId: "outfit-court-gown",
  faceIds: [],
  accessoryIds: [],
}

export const DEFAULT_CREATOR_COLORS: CartoonCreatorColors = {
  skinHex: "#E8B48F",
  hairHex: "#8A5A32",
  eyeHex: "#5C7A4A",
}

export const CARTOON_SKIN_SWATCHES = [
  { id: "skin-1", label: "Fair", hex: "#F6D3B8" },
  { id: "skin-2", label: "Warm", hex: "#E8B48F" },
  { id: "skin-3", label: "Golden", hex: "#C98A62" },
  { id: "skin-4", label: "Bronze", hex: "#9C6443" },
  { id: "skin-5", label: "Deep", hex: "#6E4430" },
  { id: "skin-6", label: "Rich", hex: "#4A2C20" },
] as const

export const CARTOON_HAIR_SWATCHES = [
  { id: "hair-1", label: "Ink black", hex: "#1B1410" },
  { id: "hair-2", label: "Chestnut", hex: "#4A2E1E" },
  { id: "hair-3", label: "Auburn", hex: "#8A5A32" },
  { id: "hair-4", label: "Honey", hex: "#C9A15A" },
  { id: "hair-5", label: "Silver", hex: "#D9D3C7" },
  { id: "hair-6", label: "Rose", hex: "#B8404A" },
  { id: "hair-7", label: "Sea", hex: "#3E6FA8" },
  { id: "hair-8", label: "Violet", hex: "#7A4FB0" },
  { id: "hair-9", label: "Blush", hex: "#E8A0B8" },
] as const

export const CARTOON_EYE_SWATCHES = [
  { id: "eye-1", label: "Brown", hex: "#3B2A20" },
  { id: "eye-2", label: "Forest", hex: "#5C7A4A" },
  { id: "eye-3", label: "Ocean", hex: "#3E6FA8" },
  { id: "eye-4", label: "Storm", hex: "#7A8C99" },
  { id: "eye-5", label: "Amethyst", hex: "#7A4FB0" },
  { id: "eye-6", label: "Amber", hex: "#C68A45" },
] as const

/** Layers shipped in public/assets (Lyra batch 06). */
export const SHIPPED_CREATOR_ASSETS = {
  bodies: [
    "body-feminine-athletic-base",
    "body-masculine-athletic-base",
    "body-androgynous-slim-base",
  ],
  hairFront: [
    "hair-loose-waves-long-front",
    "hair-braided-crown-front",
    "hair-long-straight-front",
    "hair-short-tousled-front",
    "hair-high-ponytail-front",
    "hair-bob-bangs-front",
  ],
  outfits: [
    "outfit-court-gown",
    "outfit-travel-cloak",
    "outfit-everyday-tunic",
    "outfit-armor-lite",
    "outfit-romance-evening",
    "outfit-scholar-robe",
  ],
  accessories: ["acc-circlet", "acc-earrings", "acc-scarf", "acc-cape"],
  /** Face, eye, length, and feature overlays. Empty until Lyra ships those layers. */
  faces: [] as readonly string[],
  hairLengths: [] as readonly string[],
  features: [] as readonly string[],
} as const

export function creatorDollHasHairLengthLayers(): boolean {
  return SHIPPED_CREATOR_ASSETS.hairLengths.length > 0
}

export function creatorDollHasEyeShapeLayers(): boolean {
  return SHIPPED_CREATOR_ASSETS.faces.length > 0
}

export function creatorDollHasEyeColorLayers(): boolean {
  return SHIPPED_CREATOR_ASSETS.faces.length > 0
}

export function creatorDollHasFeatureLayers(): boolean {
  return SHIPPED_CREATOR_ASSETS.features.length > 0
}

export const HAIR_LAYER_OPTIONS: {
  layerId: (typeof SHIPPED_CREATOR_ASSETS.hairFront)[number]
  label: string
  hairStyle: HairStyleId
}[] = [
  { layerId: "hair-loose-waves-long-front", label: "Loose waves", hairStyle: "loose-waves" },
  { layerId: "hair-braided-crown-front", label: "Braided crown", hairStyle: "braided-crown" },
  { layerId: "hair-long-straight-front", label: "Long straight", hairStyle: "long-straight" },
  { layerId: "hair-short-tousled-front", label: "Short tousled", hairStyle: "slicked" },
  { layerId: "hair-high-ponytail-front", label: "High ponytail", hairStyle: "half-up" },
  { layerId: "hair-bob-bangs-front", label: "Bob with bangs", hairStyle: "wild-curls" },
]

export const OUTFIT_LAYER_OPTIONS: {
  layerId: (typeof SHIPPED_CREATOR_ASSETS.outfits)[number]
  label: string
  attire: AttireId
}[] = [
  { layerId: "outfit-court-gown", label: "Court gown", attire: "court-gown" },
  { layerId: "outfit-travel-cloak", label: "Travel cloak", attire: "travel-cloak" },
  { layerId: "outfit-everyday-tunic", label: "Everyday tunic", attire: "shadow-leather" },
  { layerId: "outfit-armor-lite", label: "Armor lite", attire: "silver-armor" },
  { layerId: "outfit-romance-evening", label: "Evening romance", attire: "velvet-corset" },
  { layerId: "outfit-scholar-robe", label: "Scholar robes", attire: "starlight-robes" },
]

export const ACCESSORY_OPTIONS: {
  layerId: (typeof SHIPPED_CREATOR_ASSETS.accessories)[number]
  label: string
}[] = [
  { layerId: "acc-circlet", label: "Circlet" },
  { layerId: "acc-earrings", label: "Earrings" },
  { layerId: "acc-scarf", label: "Scarf" },
  { layerId: "acc-cape", label: "Cape" },
]

const HAIR_STYLE_TO_LAYER = new Map(HAIR_LAYER_OPTIONS.map((row) => [row.hairStyle, row.layerId]))
const ATTIRE_TO_LAYER = new Map(OUTFIT_LAYER_OPTIONS.map((row) => [row.attire, row.layerId]))

const LEGACY_SKIN_HEX: Record<string, string> = {
  Porcelain: "#F6D3B8",
  "Warm beige": "#E8B48F",
  Golden: "#C98A62",
  "Deep bronze": "#9C6443",
  "Rich mahogany": "#4A2C20",
  Olive: "#9C6443",
}

const LEGACY_HAIR_HEX: Record<string, string> = {
  "Raven black": "#1B1410",
  Golden: "#C9A15A",
  Auburn: "#8A5A32",
  Silver: "#D9D3C7",
  Chestnut: "#4A2E1E",
  Copper: "#C68A45",
  "White-gold": "#D9D3C7",
}

const LEGACY_EYE_HEX: Record<string, string> = {
  Green: "#5C7A4A",
  Forest: "#5C7A4A",
  Amber: "#C68A45",
  Ocean: "#3E6FA8",
  Storm: "#7A8C99",
  Amethyst: "#7A4FB0",
  Violet: "#7A4FB0",
  "Storm grey": "#7A8C99",
  "Warm brown": "#3B2A20",
  Brown: "#3B2A20",
}

export const CARTOON_SKIN_LEGACY: Record<string, string> = {
  Fair: "Porcelain",
  Warm: "Warm beige",
  Golden: "Golden",
  Bronze: "Deep bronze",
  Deep: "Deep bronze",
  Rich: "Rich mahogany",
}

export const CARTOON_HAIR_LEGACY: Record<string, string> = {
  "Ink black": "Raven black",
  Chestnut: "Chestnut",
  Auburn: "Auburn",
  Honey: "Golden",
  Silver: "Silver",
  Rose: "Copper",
  Sea: "Raven black",
  Violet: "Auburn",
  Blush: "Copper",
}

export const CARTOON_EYE_LEGACY: Record<string, string> = {
  Brown: "Warm brown",
  Forest: "Green",
  Ocean: "Violet",
  Storm: "Storm grey",
  Amethyst: "Violet",
  Amber: "Amber",
}

const BODY_IDS = new Set<string>(SHIPPED_CREATOR_ASSETS.bodies)

export function creatorAssetPath(category: CreatorAssetCategory, fileName: string): string {
  return `/assets/cartoon/creator/${category}/${fileName}.webp`
}

export function bodyLayerId(presentation: PresentationId, build: BuildId): string {
  if (presentation === "masculine") return "body-masculine-athletic-base"
  if (presentation === "androgynous" || build === "willowy" || build === "soft") {
    return "body-androgynous-slim-base"
  }
  return "body-feminine-athletic-base"
}

export function hairFrontLayerId(hairStyle: HairStyleId, hairLength?: CharacterAppearance["hairLength"]): string | null {
  if (creatorDollHasHairLengthLayers() && hairLength) {
    const lengthLayer = `hair-${hairStyle}-${hairLength}-front`
    if ((SHIPPED_CREATOR_ASSETS.hairLengths as readonly string[]).includes(lengthLayer)) {
      return lengthLayer
    }
  }
  return HAIR_STYLE_TO_LAYER.get(hairStyle) ?? DEFAULT_CREATOR_LAYERS.hairFrontId
}

export function outfitLayerId(attire: AttireId): string | null {
  return ATTIRE_TO_LAYER.get(attire) ?? DEFAULT_CREATOR_LAYERS.outfitId
}

function faceLayerIds(appearance: CharacterAppearance): string[] {
  if (!creatorDollHasEyeShapeLayers() && !creatorDollHasFeatureLayers()) return []
  const ids: string[] = []
  if (creatorDollHasEyeShapeLayers()) {
    const eyeLayer = `face-eyes-${appearance.eyeShape}`
    if ((SHIPPED_CREATOR_ASSETS.faces as readonly string[]).includes(eyeLayer)) ids.push(eyeLayer)
  }
  if (creatorDollHasFeatureLayers()) {
    for (const feature of appearance.features) {
      const featureLayer = `face-${feature}`
      if ((SHIPPED_CREATOR_ASSETS.features as readonly string[]).includes(featureLayer)) ids.push(featureLayer)
    }
  }
  return ids
}

export function resolveCreatorLayers(
  appearance: CharacterAppearance,
  options?: { accessoryId?: string | null },
): CartoonCreatorLayers {
  const bodyId = bodyLayerId(appearance.presentation, appearance.build)
  const safeBody = BODY_IDS.has(bodyId) ? bodyId : DEFAULT_CREATOR_LAYERS.bodyId
  const accessorySet = new Set<string>(SHIPPED_CREATOR_ASSETS.accessories)
  const accessoryIds =
    options?.accessoryId && accessorySet.has(options.accessoryId) ? [options.accessoryId] : []
  return {
    bodyId: safeBody,
    hairFrontId: hairFrontLayerId(appearance.hairStyle, appearance.hairLength),
    hairBackId: null,
    outfitId: outfitLayerId(appearance.attire),
    faceIds: faceLayerIds(appearance),
    accessoryIds,
  }
}

export function colorsFromLegacyLook(
  skinTone?: string,
  hair?: string,
  eyes?: string,
): CartoonCreatorColors {
  return {
    skinHex: (skinTone && LEGACY_SKIN_HEX[skinTone]) || DEFAULT_CREATOR_COLORS.skinHex,
    hairHex: (hair && LEGACY_HAIR_HEX[hair]) || DEFAULT_CREATOR_COLORS.hairHex,
    eyeHex: (eyes && LEGACY_EYE_HEX[eyes]) || DEFAULT_CREATOR_COLORS.eyeHex,
  }
}

export function layersForMeta(
  appearance: CharacterAppearance | undefined,
  legacy: { skinTone?: string; hair?: string; eyes?: string },
  accessoryId?: string | null,
): { layers: CartoonCreatorLayers; colors: CartoonCreatorColors } {
  const layers = appearance
    ? resolveCreatorLayers(appearance, { accessoryId })
    : { ...DEFAULT_CREATOR_LAYERS }
  const colors = colorsFromLegacyLook(legacy.skinTone, legacy.hair, legacy.eyes)
  return { layers, colors }
}

export const CREATOR_DRAFT_KEY = "eldoria-cartoon-creator-draft"

export interface CreatorDraft {
  archetypeId: string
  appearance: CharacterAppearance
  hair: string
  eyes: string
  skinTone: string
  palette: string
  name: string
  accessoryId?: string | null
}

export function readCreatorDraft(): CreatorDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(CREATOR_DRAFT_KEY)
    if (!raw) return null
    return JSON.parse(raw) as CreatorDraft
  } catch {
    return null
  }
}

export function writeCreatorDraft(draft: CreatorDraft): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    /* quota */
  }
}
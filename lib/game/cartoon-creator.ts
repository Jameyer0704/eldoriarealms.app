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

const READY_BODY = new Set(["body-feminine-athletic-base"])
const READY_HAIR_FRONT: Partial<Record<HairStyleId, string>> = {
  "loose-waves": "hair-loose-waves-long-front",
  "braided-crown": "hair-braided-crown-front",
}
const READY_OUTFIT: Partial<Record<AttireId, string>> = {
  "court-gown": "outfit-court-gown",
  "travel-cloak": "outfit-travel-cloak",
}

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

/** Cartoon UI labels → strings stored on CharacterMeta (legacy lists). */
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

export function creatorAssetPath(category: "body" | "hair" | "outfit", fileName: string): string {
  return `/images/eldoria/cartoon/creator/${category}/${fileName}.webp`
}

export function bodyLayerId(_presentation: PresentationId, _build: BuildId): string {
  return DEFAULT_CREATOR_LAYERS.bodyId
}

export function hairFrontLayerId(hairStyle: HairStyleId): string | null {
  const id = READY_HAIR_FRONT[hairStyle]
  return id ?? DEFAULT_CREATOR_LAYERS.hairFrontId
}

export function outfitLayerId(attire: AttireId): string | null {
  const id = READY_OUTFIT[attire]
  if (id) return id
  if (attire === "travel-cloak" || attire === "shadow-leather") return "outfit-travel-cloak"
  return DEFAULT_CREATOR_LAYERS.outfitId
}

export function resolveCreatorLayers(appearance: CharacterAppearance): CartoonCreatorLayers {
  const bodyId = bodyLayerId(appearance.presentation, appearance.build)
  const safeBody = READY_BODY.has(bodyId) ? bodyId : DEFAULT_CREATOR_LAYERS.bodyId
  return {
    bodyId: safeBody,
    hairFrontId: hairFrontLayerId(appearance.hairStyle),
    hairBackId: null,
    outfitId: outfitLayerId(appearance.attire),
    faceIds: [],
    accessoryIds: [],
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
): { layers: CartoonCreatorLayers; colors: CartoonCreatorColors } {
  const baseAppearance = appearance
  const layers = baseAppearance ? resolveCreatorLayers(baseAppearance) : { ...DEFAULT_CREATOR_LAYERS }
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

/** Layers shipped in public/ (proof set). */
export const SHIPPED_CREATOR_ASSETS = {
  bodies: ["body-feminine-athletic-base"],
  hairFront: ["hair-loose-waves-long-front", "hair-braided-crown-front"],
  outfits: ["outfit-court-gown", "outfit-travel-cloak"],
} as const
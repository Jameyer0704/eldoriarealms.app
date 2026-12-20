import { ROMANTASY_ART_PREFIX } from "@/lib/art/direction"
import { createHash } from "node:crypto"
import type { CharacterGender } from "@/lib/game/character-meta"
import { formatGenderForPortrait } from "@/lib/game/character-meta"
import type {
  AttireId,
  DistinguishingFeatureId,
  EyeShapeId,
  HairLengthId,
  HairStyleId,
  LineageId,
} from "@/lib/game/appearance"
import { FEATURE_LABELS, LINEAGE_LABELS, lineageToCharacterRace } from "@/lib/game/appearance"

export interface PortraitPromptInput {
  gender?: CharacterGender
  name?: string
  archetypeTitle?: string
  characterClass?: string
  characterRace?: string
  hair?: string
  hairStyle?: HairStyleId
  hairLength?: HairLengthId
  eyes?: string
  eyeShape?: EyeShapeId
  skinTone?: string
  style?: string
  palette?: string
  lineage?: LineageId
  features?: DistinguishingFeatureId[]
  attire?: AttireId
}

function traitPayload(look: PortraitPromptInput): Record<string, unknown> {
  const features = [...(look.features ?? [])].sort()
  return {
    v: 2,
    gender: look.gender ?? "woman",
    archetypeTitle: look.archetypeTitle ?? "",
    characterClass: look.characterClass ?? "",
    characterRace: look.characterRace ?? "",
    hair: look.hair ?? "",
    hairStyle: look.hairStyle ?? "",
    hairLength: look.hairLength ?? "",
    eyes: look.eyes ?? "",
    eyeShape: look.eyeShape ?? "",
    skinTone: look.skinTone ?? "",
    style: look.style ?? "",
    palette: look.palette ?? "",
    lineage: look.lineage ?? "",
    attire: look.attire ?? "",
    features,
  }
}

export function portraitCacheKey(look: PortraitPromptInput): string {
  const json = JSON.stringify(traitPayload(look))
  const hash = createHash("sha256").update(json).digest("hex").slice(0, 24)
  return `portrait.player.${hash}`
}

export function buildPlayerPortraitPrompt(look: PortraitPromptInput): string {
  const genderFrame = formatGenderForPortrait({
    gender: look.gender ?? "woman",
    pronouns: "",
    hair: look.hair ?? "",
    eyes: look.eyes ?? "",
    style: look.style ?? "",
    archetypeTitle: look.archetypeTitle ?? "",
  })

  const traitParts: string[] = []
  if (look.lineage) {
    const lineageRace = lineageToCharacterRace(look.lineage)
    if (!look.characterRace || lineageRace === look.characterRace) {
      traitParts.push(LINEAGE_LABELS[look.lineage])
    }
  }
  if (look.features?.length) {
    for (const f of look.features) traitParts.push(FEATURE_LABELS[f])
  }
  if (look.hairStyle) traitParts.push(`${look.hairStyle.replace(/-/g, " ")} hair`)
  if (look.eyeShape) traitParts.push(`${look.eyeShape.replace(/-/g, " ")} eyes`)

  const lookLine = [
    look.archetypeTitle,
    look.characterRace,
    look.characterClass,
    look.hair && `${look.hair} hair`,
    look.eyes && `${look.eyes} eyes`,
    look.skinTone && `${look.skinTone} skin`,
    look.style && `wearing ${look.style.toLowerCase()}`,
    look.palette && `${look.palette} color palette`,
  ]
    .filter(Boolean)
    .join(", ")

  let painted = `${ROMANTASY_ART_PREFIX}, detailed traditional oil portrait for a fantasy romance novel cover; natural adult anatomy, restrained features, layered glaze, fine canvas texture, subtle shadows, no oversized eyes or head, no flat illustration, head and shoulders, ${genderFrame}, ${traitParts.join(", ")}, ${lookLine}, fictional adult, original character, not a real person`
  if (painted.length > 1500) painted = painted.slice(0, 1500)
  return painted
}
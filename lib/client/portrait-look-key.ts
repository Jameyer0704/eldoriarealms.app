import type { PortraitLook } from "@/components/character-portrait-preview"

/** Client-stable trait fingerprint (matches server portraitCacheKey inputs, excluding name). */
export function portraitLookFingerprint(look: PortraitLook): string {
  const features = [...(look.features ?? [])].sort()
  return JSON.stringify({
    v: 1,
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
  })
}
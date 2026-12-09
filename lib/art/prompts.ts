import { ROMANTASY_ART_PREFIX } from "@/lib/art/direction"
import { visualPromptForCharacter } from "@/lib/art/canonical-characters"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { WORLD_LOCATIONS } from "@/lib/types"

/** PG-13 shared library art — no explicit content, no text/UI in image. */
export function pgArt(desc: string): string {
  return `${ROMANTASY_ART_PREFIX}, ${desc}, elegant fantasy romance, no text, no UI, no watermark`
}

export function characterShotPrompt(id: string, shot: "portrait" | "mood" | "scene"): string {
  const shotLine =
    shot === "portrait"
      ? "waist-up portrait card, soft rim light, ornamental filigree frame"
      : shot === "mood"
        ? "cinematic mood shot, atmospheric environment, character in three-quarter view"
        : "story scene tableau, mid-action frozen moment, cinematic depth"
  return pgArt(visualPromptForCharacter(id, shotLine))
}

export function regionPrompt(name: string, mood: string): string {
  return pgArt(`wide landscape environment of ${name}, ${mood}, empty of characters, cinematic depth, golden hour jewel tones`)
}

export function locationInteriorPrompt(name: string, description: string): string {
  return pgArt(`interior or landmark of ${name}: ${description}, wide establishing shot, no characters`)
}

export function momentPrompt(desc: string): string {
  return pgArt(`key story moment illustration: ${desc}, dramatic candlelight, painterly`)
}

export function enemyPrompt(name: string, visual: string): string {
  return pgArt(`fantasy enemy creature ${name}, ${visual}, threatening but PG-13, no gore`)
}

export function regionMoodFromBible(regionId: string): string {
  const r = ELDORIA_REGIONS.find((x) => x.id === regionId)
  return r ? `${r.name}, ${r.mood}` : regionId.replace(/_/g, " ")
}

export function worldLocationDesc(id: string): string {
  const loc = WORLD_LOCATIONS.find((l) => l.id === id)
  return loc ? `${loc.name} — ${loc.description}` : id
}
/** Shared romantasy art direction for OpenRouter image models. */

export const ROMANTASY_ART_STYLE =
  "detailed romantasy oil and gouache painting, fine brushwork over translucent glazes, soft amber lantern light fading into deep midnight-navy and muted teal shadows with wine-rose accents, tactile materials and atmospheric depth, elegant and modern, all people clearly adult, PG-13"

export const ROMANTASY_ART_NEGATIVE =
  "no comic outlines, no anime, no cel shading, no pixel art, no 3D render, no photograph, no text, no letters, no signature, no UI, no watermark, no frame, no border, no nudity, no gore, no minors"

/** Prepended to every runtime image prompt so generated art matches shipped plates. */
export const ROMANTASY_ART_PREFIX = `${ROMANTASY_ART_STYLE}, ${ROMANTASY_ART_NEGATIVE}`

export function landingHeroPrompt(): string {
  return `${ROMANTASY_ART_PREFIX}, panoramic view of elven spires and river lanterns at dusk, heroine silhouette on a bridge, roses and mist, gold leaf ornaments`
}

export function archetypeArtPrompt(archetypeId: string, title: string): string {
  const vibes: Record<string, string> = {
    enchantress: "sorceress in rose-gold court gown, arcane sparks, seductive confidence",
    scholar: "elven scholar in moonlit library, star charts, thoughtful gaze",
    shadow: "rogue in leather and lace, alley lantern, smirk",
    knight: "armored knight with warm eyes, banner and candlelight",
    wanderer: "ranger on forest path, silver bow, wind in hair",
    devoted: "healer priest in warm torchlight, gentle strength",
  }
  return `${ROMANTASY_ART_PREFIX}, character portrait card, ${vibes[archetypeId] ?? title}, waist-up, ornamental frame`
}

export function regionBackgroundPrompt(regionId: string, name: string): string {
  return `${ROMANTASY_ART_PREFIX}, wide environment background for ${name}, layered terrain and weathered architecture at human scale, no characters in foreground`
}

export function npcPortraitPrompt(npcId: string, name: string, role: string): string {
  return `${ROMANTASY_ART_PREFIX}, portrait of ${name}, ${role}, shoulders and face, natural proportions, expressive eyes, individually painted hair and fabric, reflected light`
}
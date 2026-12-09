/** Shared romantasy art direction for OpenRouter image models. */

export const ROMANTASY_ART_PREFIX =
  "romantasy digital painting, jeweled candlelight palette, parchment-on-night mood, painterly book-cover quality, elegant fantasy, adult characters clearly 21+, no text, no UI, no watermark"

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
  return `${ROMANTASY_ART_PREFIX}, wide environment background for ${name}, cinematic depth, no characters in foreground`
}

export function npcPortraitPrompt(npcId: string, name: string, role: string): string {
  return `${ROMANTASY_ART_PREFIX}, portrait of ${name}, ${role}, shoulders and face, distinctive fantasy fashion, soft rim light`
}
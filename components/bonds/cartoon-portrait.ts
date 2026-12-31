import { portraitSlugForNpc } from "@/lib/art/eldoria-plates"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import { hasOnlyPaintedPortrait, portraitSlugForSpeaker } from "@/components/game/board-cartoon-portraits"
import { affinityWord, tensionWord, trustWord } from "@/lib/game/bonds"
import { portraitSlugForCastId } from "@/lib/world/cast/portraits"

export type CartoonPortraitMood = "neutral" | "warm" | "guarded" | "hurt"

const CARTOON_ROOT = "/assets/cartoon/portraits"
const PAINTED_ROOT = "/images/eldoria/portraits"

export function portraitSlugFromNpcId(npcId: string): string {
  // Map canon cast ids and content aliases (e.g. theron_frosthold, mara_bell) to
  // the portrait file slug; fall back to the plain id for everything else.
  return portraitSlugForCastId(npcId) ?? portraitSlugForNpc(npcId)
}

export function slugFromDisplayName(name: string): string {
  return portraitSlugForSpeaker(name.trim().toLowerCase().replace(/\s+/g, "-"))
}

export function cartoonPortraitPath(
  npcId: string,
  mood: CartoonPortraitMood = "neutral",
): string {
  const slug = portraitSlugFromNpcId(npcId)
  if (isBlockedSpeakerName(npcId) || isBlockedSpeakerName(slug)) return ""
  return `${CARTOON_ROOT}/portrait-${slug}-${mood}.webp`
}

export function paintedPortraitPath(
  npcId: string,
  mood: CartoonPortraitMood = "neutral",
): string {
  const slug = portraitSlugFromNpcId(npcId)
  if (isBlockedSpeakerName(npcId) || isBlockedSpeakerName(slug)) return ""
  return `${PAINTED_ROOT}/portrait-${slug}-${mood}.webp`
}

/** Fallback chain for client `onError`: mood → neutral cartoon → painted neutral. */
export function portraitFallbackChain(
  npcId: string,
  mood: CartoonPortraitMood,
): string[] {
  if (isBlockedSpeakerName(npcId)) return []
  const slug = portraitSlugForSpeaker(portraitSlugForNpc(npcId))
  if (isBlockedSpeakerName(slug)) return []
  if (hasOnlyPaintedPortrait(slug)) return [paintedPortraitPath(slug, "neutral")]
  const urls: string[] = []
  const cartoon = cartoonPortraitPath(slug, mood)
  urls.push(cartoon)
  if (mood !== "neutral") {
    const neutral = cartoonPortraitPath(slug, "neutral")
    if (!urls.includes(neutral)) urls.push(neutral)
  }
  urls.push(paintedPortraitPath(slug, "neutral"))
  return urls
}

export function portraitMoodFromMeters(
  affection: number,
  trust: number,
  tension: number,
): CartoonPortraitMood {
  const tense = tensionWord(tension)
  if (tense === "Strained" || tense === "Frayed") return "hurt"
  const trustLabel = trustWord(trust)
  if (trustLabel === "Wary" || trustLabel === "Guarded") return "guarded"
  const aff = affinityWord(affection)
  if (aff === "Warm" || aff === "Drawn" || aff === "Devoted") return "warm"
  return "neutral"
}

export function monogramForName(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase()
  return `${parts[0]!.slice(0, 1)}${parts[parts.length - 1]!.slice(0, 1)}`.toUpperCase()
}
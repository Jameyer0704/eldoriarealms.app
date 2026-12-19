import {
  STEAMY_IMAGE_NEGATIVE_EXTRA,
  STEAMY_IMAGE_POSITIVE_CLAUSE,
} from "@/lib/ai/mature-images"
import type { SceneTier } from "@/lib/scene/types"
import type { TimeOfDay } from "@/lib/game/world-clock"
import type { ScenePose } from "@/lib/scene/types"
import type { PortraitMood } from "@/lib/art/eldoria-plates"
import type { LocationPlateVariant } from "@/lib/art/eldoria-plates"

export const STYLE_LOCK_BASE =
  "premium fantasy-romance painterly cartoon illustration, cartoon base with clean confident dark-plum outlines and smooth cel shading on characters, soft painterly lighting and softly painted atmospheric backgrounds, stylized appealing shapes, expressive large eyes, rich midnight-navy and teal palette with warm lantern gold and wine-rose accents, polished high-budget romance game art, all characters clearly adult"

export const NEGATIVE_LOCK =
  "no oil painting, no heavy visible brush strokes on characters, no photorealism, no 3D render, no pixel art, no chibi, no sketch lines, no text, no letters, no signature, no UI, no watermark, no frame, no border, no nudity, no gore, no minors, no childlike proportions on adults"

const TIER_MODIFIER: Record<SceneTier, string> = {
  pg13: "PG-13",
  steamy: `steamy tier: ${STEAMY_IMAGE_POSITIVE_CLAUSE}, clearly adult 21+ with mature proportions and mature facial structure`,
}

const TIER_NEGATIVES: Record<SceneTier, string> = {
  pg13: "",
  steamy: STEAMY_IMAGE_NEGATIVE_EXTRA,
}

export const TIME_TOKENS: Record<TimeOfDay, string> = {
  dawn: "pale dawn light, soft pink horizon",
  morning: "bright morning sun, clear day",
  afternoon: "warm afternoon light",
  dusk: "golden dusk, long shadows, lantern glow beginning",
  night: "moonlit night, lantern and candle light",
}

export const TENSION_TOKENS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "calm atmosphere",
  2: "gentle tension",
  3: "charged mood",
  4: "high stakes",
  5: "crisis intensity",
}

export const BEAT_TOKENS: Record<"quiet" | "rising" | "crisis" | "fallout", string> = {
  quiet: "quiet story beat",
  rising: "rising action",
  crisis: "crisis moment",
  fallout: "aftermath, weary calm",
}

export const POSE_TOKENS: Record<ScenePose, string> = {
  standing: "standing confidently",
  sitting: "seated naturally",
  leaning: "leaning relaxed",
  walking: "mid-step walking",
  talking: "conversational gesture",
  offering_gift: "offering a gift with both hands",
  embrace: "close embrace, covered clothing",
  kiss: "near-kiss romantic closeness, faces close",
  combat_ready: "combat-ready stance, weapon ready",
  injured: "hurt but standing, visible fatigue",
  resting: "resting, seated or leaning",
}

export const MOOD_TOKENS: Record<PortraitMood, string> = {
  neutral: "neutral expression",
  warm: "warm affectionate expression",
  guarded: "guarded cautious expression",
  hurt: "hurt guarded expression",
}

export const LOCATION_PLATE_TOKENS: Partial<Record<string, Partial<Record<LocationPlateVariant, string>>>> = {
  "harbor-docks": {
    day: "harbor docks, ferry ropes, wooden pier, teal water",
    dusk: "harbor docks at dusk, amber lanterns",
    night: "harbor docks at night, lantern reflections on water",
  },
  "lantern-and-lark": {
    day: "cozy tavern interior, sun through windows",
    dusk: "tavern at dusk, candle glow",
    night: "tavern at night, hearth and candles",
  },
}

export function tierModifier(tier: SceneTier): string {
  return TIER_MODIFIER[tier]
}

export function tierNegatives(tier: SceneTier): string {
  return TIER_NEGATIVES[tier]
}
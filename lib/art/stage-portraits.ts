import { portraitSlugForNpc, type PortraitMood } from "@/lib/art/eldoria-plates"
import { isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import {
  STAGE_CARTOON_PORTRAIT_SLUGS,
  STAGE_ENEMY_SLUGS,
  STAGE_PAINTED_PORTRAIT_SLUGS,
  STAGE_PORTRAIT_MOODS,
  cartoonPortraitPath,
  enemyPortraitPath,
  paintedPortraitPath,
} from "@/lib/art/stage-catalog"

export type StagePortraitFamily = "cartoon" | "painted" | "none"

export type StagePortraitResolution = {
  slug: string
  mood: PortraitMood
  src: string | null
  family: StagePortraitFamily
  fallbackMood: boolean
}

const CARTOON = new Set<string>(STAGE_CARTOON_PORTRAIT_SLUGS)
const PAINTED = new Set<string>(STAGE_PAINTED_PORTRAIT_SLUGS)
const MOODS = new Set<string>(STAGE_PORTRAIT_MOODS)
const ENEMIES = new Set<string>(STAGE_ENEMY_SLUGS)

export function normalizePortraitMood(raw: string | null | undefined): PortraitMood {
  const key = (raw ?? "neutral").trim().toLowerCase()
  if (MOODS.has(key)) return key as PortraitMood
  if (key === "happy" || key === "fond" || key === "smile") return "warm"
  if (key === "angry" || key === "cold" || key === "wary") return "guarded"
  if (key === "sad" || key === "wounded" || key === "injured") return "hurt"
  return "neutral"
}

export function resolveStagePortrait(
  npcSlugOrId: string | null | undefined,
  mood: PortraitMood | string = "neutral",
  displayName?: string,
): StagePortraitResolution {
  const requestedMood = typeof mood === "string" ? normalizePortraitMood(mood) : mood
  if (
    !npcSlugOrId?.trim() ||
    isBlockedSpeakerName(npcSlugOrId) ||
    (displayName != null && isBlockedSpeakerName(displayName))
  ) {
    return {
      slug: "",
      mood: requestedMood,
      src: null,
      family: "none",
      fallbackMood: false,
    }
  }

  const slug = portraitSlugForNpc(npcSlugOrId.trim())
  if (isBlockedSpeakerName(slug)) {
    return { slug, mood: requestedMood, src: null, family: "none", fallbackMood: false }
  }

  // Cartoon plates ship every mood, so they stay in one family across transitions.
  if (CARTOON.has(slug)) {
    return {
      slug,
      mood: requestedMood,
      src: cartoonPortraitPath(slug, requestedMood),
      family: "cartoon",
      fallbackMood: false,
    }
  }

  if (PAINTED.has(slug)) {
    return {
      slug,
      mood: requestedMood,
      src: paintedPortraitPath(slug),
      family: "painted",
      fallbackMood: requestedMood !== "neutral",
    }
  }

  return { slug, mood: requestedMood, src: null, family: "none", fallbackMood: false }
}

export function resolveStageEnemyPortrait(
  enemyId: string | null | undefined,
  mobile = false,
): { slug: string; src: string | null } {
  if (!enemyId?.trim()) return { slug: "", src: null }
  const slug = enemyId
    .trim()
    .toLowerCase()
    .replace(/^boss[-_]/, "")
    .replaceAll("_", "-")
  if (ENEMIES.has(slug)) return { slug, src: enemyPortraitPath(slug, mobile) }
  return { slug, src: enemyPortraitPath("korr", mobile) }
}

export function stagePortraitCatalogPaths(): string[] {
  const paths: string[] = []
  for (const slug of STAGE_PAINTED_PORTRAIT_SLUGS) paths.push(paintedPortraitPath(slug))
  for (const slug of STAGE_CARTOON_PORTRAIT_SLUGS) {
    for (const mood of STAGE_PORTRAIT_MOODS) paths.push(cartoonPortraitPath(slug, mood))
  }
  return paths
}

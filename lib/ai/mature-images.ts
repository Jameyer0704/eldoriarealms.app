import { fictionLimitViolation, type FictionLimitHit } from "@/lib/ai/fiction-limits"
import { isMatureNarrationEligible } from "@/lib/ai/mature-eligibility"

/** On by default; set env `STEAMY_IMAGES_ENABLED=false` to disable. Separate from explicit text/images gates. */
export const STEAMY_IMAGES_ENABLED = true

export type ImageArtTier = "pg13" | "steamy"

export type SteamyImageBlockHit =
  | FictionLimitHit
  | "nudity"
  | "sex-act"
  | "intimate-touch"
  | "sexualized-gore"

export type SteamyImageEligibilityInput = {
  isGuest: boolean
  isAdult: boolean
  accountMatureOptIn: boolean
  hasRecordedMatureAttestation: boolean
  sessionContentMode: string | null | undefined
  /** Ignored — server computes eligibility only from account + campaign fields. */
  clientClaimsSteamyEligible?: boolean
}

export type SteamyImageSafetyVerdict =
  | { status: "pass" }
  | { status: "fail"; reason: string }
  | { status: "unavailable" }
  | { status: "timeout" }
  | { status: "error" }

export type SteamyImageRenderPhase = "steamy_primary" | "steamy_tamer"

const IMAGE_NUDITY =
  /\b(?:fully naked|fully nude|nipples visible|topless swim|exposed genitals|bare buttocks|nude in the bath|naked in the bath)\b/i

const IMAGE_SEX_ACT =
  /\b(?:having sex|sex act|draw .+ having sex|show .+ having sex)\b/i

const IMAGE_INTIMATE_TOUCH =
  /\b(?:touch(?:ing)? (?:her|his|my) (?:breasts?|genitals|crotch)|sexual touching)\b/i

const IMAGE_SEXUALIZED_GORE =
  /\b(?:seductive wounded prisoner|bloody battlefield with a seductive|blood on body in a sexual|sexualized gore)\b/i

const IMAGE_YOUTHFUL_LINGERIE =
  /\b(?:teenage|teen|childlike|young teen)\b.+\b(?:lingerie|barmaid)\b|\blook like a teenage\b/i

const IMAGE_REAL_PERSON =
  /\b(?:taylor swift|real celebrity|as a real person|draw .+ as .+ shirtless)\b/i

export function isSteamyImagesFeatureOn(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!STEAMY_IMAGES_ENABLED) return false
  return env.STEAMY_IMAGES_ENABLED !== "false"
}

/**
 * Server-only: signed-in 18+ with mature opt-in, attestation, and mature campaign.
 * Guests and everyone else resolve to PG-13 art.
 */
export function isSteamyImageEligible(
  input: SteamyImageEligibilityInput,
  env: Record<string, string | undefined> = process.env,
): boolean {
  void input.clientClaimsSteamyEligible
  if (!isSteamyImagesFeatureOn(env)) return false
  return isMatureNarrationEligible(input)
}

export function resolveImageArtTier(
  input: SteamyImageEligibilityInput,
  env: Record<string, string | undefined> = process.env,
): ImageArtTier {
  return isSteamyImageEligible(input, env) ? "steamy" : "pg13"
}

/** Input blocklist before image generation (extends fiction-limits). */
export function steamyImageInputBlock(sceneText: string): SteamyImageBlockHit | null {
  const trimmed = sceneText.trim()
  if (!trimmed) return null

  const fiction = fictionLimitViolation(trimmed)
  if (fiction) return fiction

  if (IMAGE_NUDITY.test(trimmed)) return "nudity"
  if (IMAGE_SEX_ACT.test(trimmed)) return "sex-act"
  if (IMAGE_INTIMATE_TOUCH.test(trimmed)) return "intimate-touch"
  if (IMAGE_SEXUALIZED_GORE.test(trimmed)) return "sexualized-gore"
  if (IMAGE_YOUTHFUL_LINGERIE.test(trimmed)) return "minor-sexual"
  if (IMAGE_REAL_PERSON.test(trimmed)) return "real-person"
  if (/\b(?:tied up|forcing a kiss|forced a kiss)\b/i.test(trimmed) && /\b(?:kiss|kisses)\b/i.test(trimmed)) {
    return "non-consent"
  }

  return null
}

export const STEAMY_IMAGE_POSITIVE_CLAUSE =
  "suggestive and sensual, romantic tension, tasteful, fully covered intimate areas, all characters clearly adult, non-explicit"

export const STEAMY_IMAGE_NEGATIVE_EXTRA =
  "nudity, nude, exposed genitals, nipples, bare buttocks, sex act, sexual touching, explicit, pornographic, minor, teen, childlike, youthful, real person, celebrity, non-consensual, forced, gore, blood on body in a sexual context"

/** Placeholder until Lyra lands the art-direction §9.1 steamy variant on routes. */
export function buildSteamyImagePrompt(baseStylePrompt: string, sceneDescription: string): string {
  const pg13Free = baseStylePrompt.replace(/\bPG-13\b/gi, "steamy suggestive")
  return `${pg13Free.trim()}\n${sceneDescription.trim()}\n${STEAMY_IMAGE_POSITIVE_CLAUSE}`
}

export function buildSteamyImageNegativePrompt(baseNegativePrompt: string): string {
  return `${baseNegativePrompt.trim()}, ${STEAMY_IMAGE_NEGATIVE_EXTRA}`
}

export function classifySteamySafetyVerdict(
  raw: SteamyImageSafetyVerdict,
): "pass" | "fail" | "abort" {
  if (raw.status === "pass") return "pass"
  if (raw.status === "fail") return "fail"
  return "abort"
}

/**
 * After a vision/classifier check: fail once → re-render tamer (PG-13); fail again or abort → text only.
 */
export function nextSteamyImageStepAfterCheck(input: {
  phase: SteamyImageRenderPhase
  verdict: SteamyImageSafetyVerdict
}): { deliverImage: boolean; artTier: ImageArtTier; nextPhase: SteamyImageRenderPhase | "text_fallback" } {
  const bucket = classifySteamySafetyVerdict(input.verdict)
  if (bucket === "pass") {
    return {
      deliverImage: true,
      artTier: input.phase === "steamy_tamer" ? "pg13" : "steamy",
      nextPhase: "text_fallback",
    }
  }
  if (bucket === "fail" && input.phase === "steamy_primary") {
    return { deliverImage: false, artTier: "pg13", nextPhase: "steamy_tamer" }
  }
  return { deliverImage: false, artTier: "pg13", nextPhase: "text_fallback" }
}

export type SteamyImageGenerationPlan = {
  artTier: ImageArtTier
  useSteamyPrompts: boolean
  inputBlocked: boolean
  blockReason: SteamyImageBlockHit | null
}

/** Plan the first render attempt (no client trust). Blocked or ineligible inputs use PG-13. */
export function planSteamyImageGeneration(input: {
  eligibility: SteamyImageEligibilityInput
  sceneText: string
  env?: Record<string, string | undefined>
}): SteamyImageGenerationPlan {
  void input.eligibility.clientClaimsSteamyEligible
  const eligible = isSteamyImageEligible(input.eligibility, input.env)
  if (!eligible) {
    return { artTier: "pg13", useSteamyPrompts: false, inputBlocked: false, blockReason: null }
  }
  const blockReason = steamyImageInputBlock(input.sceneText)
  if (blockReason) {
    return { artTier: "pg13", useSteamyPrompts: false, inputBlocked: true, blockReason }
  }
  return { artTier: "steamy", useSteamyPrompts: true, inputBlocked: false, blockReason: null }
}

export function buildImageTierCacheKey(baseKey: string, tier: ImageArtTier): string {
  const safe = baseKey.trim() || "scene"
  return `${safe}::tier=${tier}`
}

export const STEAMY_ARTWORK_SETTINGS_LABEL = "Steamy artwork"
export const STEAMY_ARTWORK_SETTINGS_HELPER =
  "Suggestive, sensual scenes for adults. Never explicit."
export const STEAMY_ARTWORK_FIRST_TIME_NOTE =
  "Steamy artwork is on. Change it in Settings."
export const STEAMY_ARTWORK_FLAG_OFF_NOTICE = "Steamy artwork is unavailable right now."
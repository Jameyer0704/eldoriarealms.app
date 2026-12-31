export type QualityTier = "low" | "medium" | "high"
export type QualitySetting = QualityTier | "auto"

export interface QualityProfile {
  tier: QualityTier
  dpr: [number, number]
  shadows: boolean
  shadowMapSize: number
  bloom: boolean
  smaa: boolean
  vignette: boolean
  rainCount: number
  lanternLights: number
  waterReflect: boolean
  contactShadows: boolean
  starCount: number
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  low: {
    tier: "low",
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    bloom: false,
    smaa: false,
    vignette: true,
    rainCount: 280,
    lanternLights: 2,
    waterReflect: false,
    contactShadows: false,
    starCount: 400,
  },
  medium: {
    tier: "medium",
    dpr: [1, 1.25],
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    smaa: false,
    vignette: true,
    rainCount: 900,
    lanternLights: 3,
    waterReflect: false,
    contactShadows: false,
    starCount: 900,
  },
  high: {
    tier: "high",
    dpr: [1, 1.5],
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    smaa: true,
    vignette: true,
    rainCount: 1400,
    lanternLights: 4,
    waterReflect: false,
    contactShadows: true,
    starCount: 1200,
  },
}

export interface AutoQualityState {
  tier: QualityTier
  lowFpsSeconds: number
  highFpsSeconds: number
}

export const AUTO_QUALITY_DEFAULT: AutoQualityState = {
  tier: "high",
  lowFpsSeconds: 0,
  highFpsSeconds: 0,
}

const DOWNGRADE_FPS = 45
const UPGRADE_FPS = 57
const DOWNGRADE_HOLD = 1.6
const UPGRADE_HOLD = 8

export function profileFor(tier: QualityTier): QualityProfile {
  return QUALITY_PROFILES[tier]
}

export function resolveQualitySetting(
  setting: QualitySetting | undefined,
  viewportWidth: number,
): QualityTier {
  if (setting && setting !== "auto") return setting
  if (viewportWidth > 0 && viewportWidth <= 480) return "medium"
  return "high"
}

export function stepAutoQuality(state: AutoQualityState, fps: number, dt: number): AutoQualityState {
  const next: AutoQualityState = { ...state }
  if (fps < DOWNGRADE_FPS) {
    next.lowFpsSeconds += dt
    next.highFpsSeconds = 0
  } else if (fps >= UPGRADE_FPS) {
    next.highFpsSeconds += dt
    next.lowFpsSeconds = 0
  } else {
    next.lowFpsSeconds = Math.max(0, next.lowFpsSeconds - dt * 0.5)
    next.highFpsSeconds = 0
  }

  const severe = fps > 0 && fps < 22 && next.lowFpsSeconds >= 0.8
  if (severe || next.lowFpsSeconds >= DOWNGRADE_HOLD) {
    next.tier = next.tier === "high" ? "medium" : "low"
    next.lowFpsSeconds = 0
    next.highFpsSeconds = 0
  } else if (next.highFpsSeconds >= UPGRADE_HOLD) {
    next.tier = next.tier === "low" ? "medium" : "high"
    next.lowFpsSeconds = 0
    next.highFpsSeconds = 0
  }
  return next
}

export function downgradeTier(tier: QualityTier): QualityTier {
  if (tier === "high") return "medium"
  return "low"
}

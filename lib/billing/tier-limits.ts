import catalog from "./catalog.json"
import type { Tier, TierId } from "./plans"
import { getPlan } from "./plans"

export interface TierLimitProfile {
  aiTurnsPerMonth: number
  sceneImagesPerMonth: number
  portraitsPerMonth: number
  savedAdventures: number
  characterSlots: number
  storyMemoryChars: number
  turnRolloverPercent: number
  priorityDm: boolean
  premiumNarratorVoices: boolean
  exclusiveArchetypes: boolean
  portraitStyleCount: number
}

type CatalogPlan = (typeof catalog.plans)[number]

function fromCatalog(plan: CatalogPlan): TierLimitProfile {
  return {
    aiTurnsPerMonth: plan.aiTurnsPerMonth,
    sceneImagesPerMonth: plan.sceneImagesPerMonth,
    portraitsPerMonth: plan.portraitsPerMonth,
    savedAdventures: plan.savedAdventures,
    characterSlots: plan.characterSlots,
    storyMemoryChars: plan.storyMemoryChars,
    turnRolloverPercent: plan.turnRolloverPercent,
    priorityDm: plan.priorityDm,
    premiumNarratorVoices: plan.premiumNarratorVoices,
    exclusiveArchetypes: plan.exclusiveArchetypes,
    portraitStyleCount: plan.portraitStyleCount,
  }
}

const FREE_LIMITS: TierLimitProfile = {
  aiTurnsPerMonth: catalog.freeDailyTurns,
  sceneImagesPerMonth: 0,
  portraitsPerMonth: 0,
  savedAdventures: 1,
  characterSlots: 1,
  storyMemoryChars: 500,
  turnRolloverPercent: 0,
  priorityDm: false,
  premiumNarratorVoices: false,
  exclusiveArchetypes: false,
  portraitStyleCount: 1,
}

export function tierLimits(tier: Tier): TierLimitProfile {
  if (tier === "free") return FREE_LIMITS
  const plan = getPlan(tier)
  if (!plan?.limits) return FREE_LIMITS
  return plan.limits
}

export function tierLimitsForCatalog(id: TierId): TierLimitProfile {
  const row = catalog.plans.find((p) => p.id === id)
  return row ? fromCatalog(row) : FREE_LIMITS
}
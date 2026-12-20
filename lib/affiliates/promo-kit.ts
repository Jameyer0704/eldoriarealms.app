import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan, type Plan, type TierId } from "@/lib/billing/plans"

export type AffiliatePromoPlanRow = Pick<
  Plan,
  "id" | "name" | "priceUsd" | "aiTurnsPerMonth" | "limits"
>

export const AFFILIATE_PROMO_DISCLOSURE =
  "I earn a commission if you subscribe to Eldoria through my link."

export const AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS = 500
export const AFFILIATE_ESTIMATE_SLIDER_MAX = 100
export const AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS = 10

export type AffiliatePromoChannel = "x" | "tiktok" | "community" | "youtube"

export interface AffiliatePromoTemplate {
  id: AffiliatePromoChannel
  label: string
  text: string
}

export interface AffiliateEarningsEstimate {
  planId: TierId | null
  planName: string
  subscribers: number
  priceCents: number
  commissionCents: number
  rateBps: number
}

const MONTHLY_PLAN_IDS: readonly TierId[] = ["basic", "medium", "advanced", "max"]

function isMonthlyPlanId(planId: string): planId is TierId {
  return (MONTHLY_PLAN_IDS as readonly string[]).includes(planId)
}

function clampSubscribers(value: number): number {
  if (!Number.isFinite(value)) return 0
  const whole = Math.floor(value)
  if (whole <= 0) return 0
  return Math.min(whole, AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS)
}

export function buildAffiliatePromoTemplates(referralUrl: string): AffiliatePromoTemplate[] {
  const url = typeof referralUrl === "string" ? referralUrl.trim() : ""
  const disclosure = AFFILIATE_PROMO_DISCLOSURE
  return [
    {
      id: "x",
      label: "X / Twitter",
      text: `Play Eldoria, a free fantasy RPG in your browser. You are the hero. Make a choice. Roll the dice.\n\n${url}\n\n${disclosure}`,
    },
    {
      id: "tiktok",
      label: "TikTok / Reels",
      text: `A free fantasy RPG you play in the browser. No download. You make the choice, the dice decide the rest.\n\nPlay Eldoria: ${url}\n\n#Eldoria #FantasyRPG #BrowserGame\n\n${disclosure}`,
    },
    {
      id: "community",
      label: "Discord / Reddit",
      text: `I have been playing Eldoria, a free fantasy RPG that runs in the browser. You are the hero, you make choices, and the dice change the scene.\n\nHere is my link: ${url}\n\n${disclosure}`,
    },
    {
      id: "youtube",
      label: "YouTube description",
      text: `Play Eldoria, a free fantasy RPG in your browser: ${url}\n\nYou are the hero. Make a choice. Roll the dice. Nothing to install.\n\n${disclosure}`,
    },
  ]
}

export function estimateMonthlyAffiliateEarnings(
  subscribers: number,
  planId: string,
  plans?: readonly AffiliatePromoPlanRow[],
): AffiliateEarningsEstimate {
  const count = clampSubscribers(subscribers)
  const empty: AffiliateEarningsEstimate = {
    planId: null,
    planName: "",
    subscribers: count,
    priceCents: 0,
    commissionCents: 0,
    rateBps: DEFAULT_COMMISSION_RATE_BPS,
  }
  if (!isMonthlyPlanId(planId)) return empty
  const plan = plans ? plans.find((row) => row.id === planId) : getPlan(planId)
  if (!plan || plan.id !== planId) return empty
  const priceCents = Math.round(plan.priceUsd * 100)
  if (count === 0) {
    return {
      planId: plan.id,
      planName: plan.name,
      subscribers: 0,
      priceCents,
      commissionCents: 0,
      rateBps: DEFAULT_COMMISSION_RATE_BPS,
    }
  }
  const stripeFeeCents = estimateStripeFeeCents(priceCents)
  const aiCents = Math.round(
    worstCaseMonthlyAiUsd({
      aiTurnsPerMonth: plan.aiTurnsPerMonth,
      sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
      portraitsPerMonth: plan.limits.portraitsPerMonth,
    }) * 100,
  )
  const netCents = priceCents - stripeFeeCents - aiCents
  const perSubscriber = Math.floor((Math.max(0, netCents) * DEFAULT_COMMISSION_RATE_BPS) / 10000)
  return {
    planId: plan.id,
    planName: plan.name,
    subscribers: count,
    priceCents,
    commissionCents: perSubscriber * count,
    rateBps: DEFAULT_COMMISSION_RATE_BPS,
  }
}
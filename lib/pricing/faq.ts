import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { FREE_DAILY_AI_TURNS, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import type { TierLimitProfile } from "@/lib/billing/tier-limits"
import {
  PLAYER_REFERRAL_BONUS_TURNS,
  PLAYER_REFERRAL_MONTHLY_CAP,
} from "@/lib/growth/player-referral-math"
import { PARTY_HOST_OUT_OF_TURNS } from "@/lib/game/party-gate"

function formatUsd(amount: number): string {
  return amount.toFixed(2)
}

export interface PricingFaqItem {
  id: "turns" | "free" | "devices" | "cancel" | "coop"
  question: string
  answer: string
}

export interface PricingColumn {
  id: string
  name: string
  monthlyPriceLabel: string
  annualPriceLabel: string
  cells: Record<string, string>
}

export interface PricingComparison {
  columns: PricingColumn[]
  rows: { id: string; label: string }[]
}

const COMPARISON_ROWS: { id: string; label: string }[] = [
  { id: "turns", label: "AI story turns" },
  { id: "sceneImagesPerMonth", label: "Scene illustrations / month" },
  { id: "portraitsPerMonth", label: "Portrait previews / month" },
  { id: "savedAdventures", label: "Saved adventures" },
  { id: "characterSlots", label: "Character slots" },
  { id: "storyMemoryChars", label: "Story memory (chars)" },
  { id: "turnRolloverPercent", label: "Turn rollover" },
  { id: "priorityDm", label: "Priority DM speed" },
  { id: "premiumNarratorVoices", label: "Premium narrator voices" },
]

type LimitKey = keyof TierLimitProfile

function formatLimitCell(key: LimitKey, limits: TierLimitProfile): string {
  const v = limits[key]
  if (typeof v === "boolean") return v ? "Yes" : "—"
  if (key === "turnRolloverPercent") return v > 0 ? `${v}%` : "—"
  return String(v)
}

function shelves(count: number): string {
  return `${count} saved ${count === 1 ? "adventure" : "adventures"}`
}

function buildCellsForLimits(limits: TierLimitProfile, turnsCell: string): Record<string, string> {
  const cells: Record<string, string> = { turns: turnsCell }
  const keys: LimitKey[] = [
    "sceneImagesPerMonth",
    "portraitsPerMonth",
    "savedAdventures",
    "characterSlots",
    "storyMemoryChars",
    "turnRolloverPercent",
    "priorityDm",
    "premiumNarratorVoices",
  ]
  for (const key of keys) {
    cells[key] = formatLimitCell(key, limits)
  }
  return cells
}

export function pricingComparison(): PricingComparison {
  const freeLimits = tierLimits("free")
  const columns: PricingColumn[] = [
    {
      id: "free",
      name: "Free",
      monthlyPriceLabel: "Free",
      annualPriceLabel: "Free",
      cells: buildCellsForLimits(freeLimits, `${FREE_DAILY_AI_TURNS}/day`),
    },
    ...PLANS.map((plan) => ({
      id: plan.id,
      name: plan.name,
      monthlyPriceLabel: `$${plan.priceUsd}/mo`,
      annualPriceLabel: `$${formatUsd(plan.annualPriceUsd)}/yr`,
      cells: buildCellsForLimits(plan.limits, `${plan.aiTurnsPerMonth.toLocaleString()}/mo`),
    })),
  ]
  return { columns, rows: COMPARISON_ROWS }
}

export function pricingFaqs(): PricingFaqItem[] {
  const planTurnsBlob = PLANS.map(
    (plan) =>
      `${plan.name} includes ${plan.aiTurnsPerMonth.toLocaleString()} turns each month ($${plan.priceUsd}/month, or $${formatUsd(plan.annualPriceUsd)}/year).`,
  ).join(" ")

  const planShelvesBlob = PLANS.map((plan) => `${plan.name} includes ${shelves(plan.limits.savedAdventures)}`).join(
    ". ",
  )

  return [
    {
      id: "turns",
      question: "How do turns work?",
      answer: `A turn is one action you send. Free play includes ${FREE_DAILY_AI_TURNS} turns each UTC day. ${planTurnsBlob} The yearly price on a plan still refills that plan's monthly turns each calendar month. It does not grant a year of turns at once. ${TURN_PACK.name} adds ${TURN_PACK.turns} banked turns for $${TURN_PACK.priceUsd} once, used after the included allowance.`,
    },
    {
      id: "free",
      question: "How do free turns and friend invites work?",
      answer: `Guests get ${GUEST_TURN_CAP} turns in total. Signed-in players get ${FREE_DAILY_AI_TURNS} turns each UTC day before any paid plan. When a friend signs up from your invite and finishes a first turn, you each get ${PLAYER_REFERRAL_BONUS_TURNS} bonus turns, for up to ${PLAYER_REFERRAL_MONTHLY_CAP} friends each month. An invite to yourself does not add turns.`,
    },
    {
      id: "devices",
      question: "Can I keep a campaign on another device?",
      answer: `A guest campaign stays in that browser. Create an account or log in and the campaign is kept on that login, so you can open it on another device. Free play includes ${shelves(tierLimits("free").savedAdventures)}. ${planShelvesBlob}.`,
    },
    {
      id: "cancel",
      question: "Can I cancel anytime?",
      answer: `Yes. Open Account and choose Cancel Subscription for instant, self-serve cancellation in Stripe's billing portal. You keep the plan through the period you already paid for; paid amounts are not refunded. After that, play continues with ${FREE_DAILY_AI_TURNS} free turns each UTC day.`,
    },
    {
      id: "coop",
      question: "Who pays for turns when we play together?",
      answer: `A solo adventure spends the seated player's own turns. When two or more characters are seated, turns come from the host's allowance. ${PARTY_HOST_OUT_OF_TURNS} The host can add a plan or the ${TURN_PACK.name} from this page.`,
    },
  ]
}
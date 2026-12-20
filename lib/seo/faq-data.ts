import { FREE_DAILY_AI_TURNS, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { PARTY_HOST_OUT_OF_TURNS } from "@/lib/game/party-gate"
import {
  PLAYER_REFERRAL_BONUS_TURNS,
  PLAYER_REFERRAL_MONTHLY_CAP,
} from "@/lib/growth/player-referral-math"

export type FaqCategoryId = "getting-started" | "iphone" | "coop" | "plans"

function formatUsd(amount: number): string {
  return amount.toFixed(2)
}

export function faqGuide(): {
  id: FaqCategoryId
  title: string
  entries: { id: string; question: string; answer: string }[]
}[] {
  const planSentences = PLANS.map(
    (plan) =>
      `${plan.name} is $${plan.priceUsd}/month or $${formatUsd(plan.annualPriceUsd)}/year and includes ${plan.aiTurnsPerMonth.toLocaleString()} turns each month.`,
  ).join(" ")

  return [
    {
      id: "getting-started",
      title: "Getting Started",
      entries: [
        {
          id: "what-is-eldoria",
          question: "What is Eldoria?",
          answer:
            "Eldoria is a free fantasy story in your browser. You are the hero. You make a choice, roll the dice, and the story continues.",
        },
        {
          id: "start",
          question: "How do I start?",
          answer:
            `Tap Play Eldoria, confirm you are 13 or older, choose a hero, and begin. There is no download. Guests get ${GUEST_TURN_CAP} turns in total.`,
        },
        {
          id: "sign-in",
          question: "How do I sign in?",
          answer:
            "Create an account with email. When the sign-in screen shows Continue with Google, you can use that too. A guest tale stays in that browser until you sign in, and the account then keeps it.",
        },
        {
          id: "first-turns",
          question: "How many free turns do I start with?",
          answer: `Guests get ${GUEST_TURN_CAP} turns in total. Signed-in players with no plan get ${FREE_DAILY_AI_TURNS} turns each UTC day. The daily allowance refills the next UTC day.`,
        },
      ],
    },
    {
      id: "iphone",
      title: "Playing on iPhone and Mobile",
      entries: [
        {
          id: "iphone-safari",
          question: "Can I play on iPhone Safari?",
          answer: "Yes. Eldoria runs in Safari. There is no app to install.",
        },
        {
          id: "tap-targets",
          question: "Why does the page stay put when I tap a field?",
          answer:
            "Story and search fields use 16px type, and the main controls are at least 44px tall, so Safari does not zoom the page when you tap them.",
        },
        {
          id: "read",
          question: "How do I move through a long chapter?",
          answer:
            "Open Journal. Search jumps to a line. Chapters lists the beats. Read aloud uses the phone's own speech and does not spend a turn.",
        },
        {
          id: "resume-phone",
          question: "Can I leave and come back?",
          answer:
            "A signed-in adventure stays on the account. Open My Adventures or the lobby and choose Resume. A guest adventure stays in that browser until you sign in.",
        },
      ],
    },
    {
      id: "coop",
      title: "Co-op and Sharing Stories",
      entries: [
        {
          id: "invite",
          question: "How do I play with a friend?",
          answer: `The host copies an invite link. A friend opens that /join/ link and sits at the table. When two or more characters are seated, turns come from the host's allowance. ${PARTY_HOST_OUT_OF_TURNS}`,
        },
        {
          id: "export",
          question: "Can I save a copy of the story?",
          answer:
            "On the character sheet, Download story book saves Markdown. Download HTML Book saves a page you can open or print.",
        },
        {
          id: "notes",
          question: "Who can read my notes?",
          answer:
            "Your notes in the Journal are only for the adventure owner. The narrator does not read them. They are left out of the story book.",
        },
        {
          id: "worlds",
          question: "Can I make my own world?",
          answer:
            "Custom world on the lobby asks for a setting, a starting companion, and an optional opening hook. You can also start from a one-chapter scenario.",
        },
      ],
    },
    {
      id: "plans",
      title: "Plans and Free Turns",
      entries: [
        {
          id: "daily-and-pack",
          question: "What are the free turns and the turn pack?",
          answer: `You get ${FREE_DAILY_AI_TURNS} free turns each UTC day on the free tier. ${TURN_PACK.name} adds ${TURN_PACK.turns} banked turns for $${TURN_PACK.priceUsd} once, used after the included allowance. A friend who signs up from your invite and finishes a first turn grants ${PLAYER_REFERRAL_BONUS_TURNS} bonus turns to each of you, for up to ${PLAYER_REFERRAL_MONTHLY_CAP} friends a month. An invite to yourself adds nothing.`,
        },
        {
          id: "plans",
          question: "What do the plans include?",
          answer: `${planSentences} The yearly price still refills that plan's monthly turns each calendar month.`,
        },
        {
          id: "cancel",
          question: "Can I cancel anytime?",
          answer: `Yes. Open Account and choose Cancel Subscription. Eldoria sends you to Stripe's billing portal to confirm. You keep the plan through the period you already paid for, then play continues with ${FREE_DAILY_AI_TURNS} free turns each UTC day.`,
        },
        {
          id: "who-pays",
          question: "Who pays when we play together?",
          answer: `A solo adventure spends the seated player's own turns. When two or more characters are seated, turns come from the host's allowance. ${PARTY_HOST_OUT_OF_TURNS} See /pricing for the plan list.`,
        },
      ],
    },
  ]
}
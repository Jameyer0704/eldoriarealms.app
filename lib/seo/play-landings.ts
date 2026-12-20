import { ORGANIC_PLAY_LANDINGS } from "@/lib/seo/organic-play-landings"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"

export interface PlayFaq {
  question: string
  answer: string
}

export interface PlayBodySection {
  heading?: string
  paragraphs: readonly string[]
}

export interface PlayLandingPage {
  slug: string
  path: string
  title: string
  description: string
  heading: string
  lede: string
  points: readonly string[]
  scenarioId: string
  playLabel: string
  faqs: readonly PlayFaq[]
  sections?: readonly PlayBodySection[]
  heroImage?: { src: string; alt: string }
  relatedSlugs?: readonly string[]
  primaryCtaLabel?: string
}

const LEGACY_PLAY_LANDINGS: readonly PlayLandingPage[] = [
  {
    slug: "fantasy-romance",
    path: "/play/fantasy-romance",
    title: "Fantasy Romance RPG — Eldoria",
    description:
      "A free fantasy romance RPG in the browser. Make choices, meet companions, and keep a story that remembers you.",
    heading: "A fantasy romance you play",
    lede: "Eldoria is a fantasy romance told one choice at a time. You meet companions with their own wants, and the story remembers who you trusted.",
    points: [
      "Play in the browser. Nothing to install.",
      "Twelve turns a day are free.",
      "Dice, danger, and a slow story. The public tale stays PG-13.",
    ],
    scenarioId: "blackmere-castle",
    playLabel: "Play Blackmere Castle",
    faqs: [
      {
        question: "Is this a romance I play?",
        answer:
          "Yes. You make choices, roll dice, and meet companions with their own wants. The button opens the lobby with Blackmere Castle selected.",
      },
      {
        question: "What does the public tale include?",
        answer: "A slow story, danger, and dice. The public tale stays PG-13.",
      },
      {
        question: "How many turns are free?",
        answer: "Twelve turns a day are free. Nothing to install.",
      },
    ],
  },
  {
    slug: "solo-rpg",
    path: "/play/solo-rpg",
    title: "Solo Tabletop RPG — Eldoria",
    description:
      "A free solo tabletop RPG in the browser. One hero, real dice, and a story that remembers you.",
    heading: "A solo tabletop RPG in your browser",
    lede: "You do not need a table or a party. Eldoria deals the dice, keeps the rules, and writes the next scene from what you do.",
    points: [
      "One hero. You can still meet companions on the road.",
      "Rolls are real. Failed checks change the scene.",
      "Twelve turns a day are free.",
    ],
    scenarioId: "starfall-academy",
    playLabel: "Play a solo story",
    faqs: [
      {
        question: "Do I need a game master or a group?",
        answer:
          "No. Eldoria deals the dice and writes the next scene from what you do. The button selects Starfall Academy. You can pick another scenario in the lobby.",
      },
      {
        question: "Are the rolls real?",
        answer: "Yes. Failed checks change the scene.",
      },
      {
        question: "How many turns are free?",
        answer: "Twelve turns a day are free.",
      },
    ],
  },
  {
    slug: "gothic-romance",
    path: "/play/gothic-romance",
    title: "Gothic Romance RPG — Eldoria",
    description:
      "A free gothic romance RPG in the browser. A night palace, a masked court, and a story that remembers you.",
    heading: "A gothic romance you can play tonight",
    lede: "The Sunken Court is a tide-flooded palace where the lamps gutter and one companion already knows your name. You choose what happens next.",
    points: [
      "Play in the browser. Nothing to install.",
      "A night palace, a dripping ledger, and a slow courtship.",
      "The public tale stays PG-13. Twelve turns a day are free.",
    ],
    scenarioId: "sunken-court",
    playLabel: "Play The Sunken Court",
    faqs: [
      {
        question: "Can I play this gothic romance alone?",
        answer: "Yes. You are one hero. The button opens the lobby with The Sunken Court selected.",
      },
      {
        question: "What tone is the public tale?",
        answer: "A night court, danger, and a slow story. The public tale stays PG-13.",
      },
      {
        question: "How do I keep the story?",
        answer:
          `You can start as a guest with ${GUEST_TURN_CAP} turns in total after a quick 13+ confirmation. Create a free account for ${FREE_DAILY_AI_TURNS} turns a day and to keep the tale on your login.`,
      },
    ],
  },
  {
    slug: "cozy-fantasy",
    path: "/play/cozy-fantasy",
    title: "Cozy Fantasy RPG — Eldoria",
    description:
      "A free cozy fantasy RPG in the browser. A warm tavern, a quiet mystery, and a story that remembers you.",
    heading: "A cozy fantasy RPG by the fire",
    lede: "The Briarwood keeps a stool for a regular who did not come back, and the cider is still warm. You decide whether to sit or step into the rain.",
    points: [
      "One hero in a warm tavern mystery.",
      "Companions speak. You choose the next step.",
      "Twelve turns a day are free. Nothing to install.",
    ],
    scenarioId: "briarwood-mystery",
    playLabel: "Play The Briarwood Mystery",
    faqs: [
      {
        question: "What kind of cozy fantasy is this?",
        answer: "A tavern mystery in Rivervale. The button opens the lobby with The Briarwood Mystery selected.",
      },
      {
        question: "Do I need a party?",
        answer: "No. One hero is enough. Companions can join the scene as the story goes.",
      },
      {
        question: "How many turns are free?",
        answer: "Twelve turns a day are free.",
      },
    ],
  },
  {
    slug: "dark-fantasy",
    path: "/play/dark-fantasy",
    title: "Dark Fantasy RPG — Eldoria",
    description:
      "A free dark fantasy RPG in the browser. Ash on the road, real dice, and a story that remembers you.",
    heading: "A dark fantasy RPG with real dice",
    lede: "The Ashen Frontier is a burned mile of border road and a storm that will hide the tracks. You pick a road. Failed checks change the night.",
    points: [
      "Ash, weather, and a choice that will not wait.",
      "Rolls are real. The scene changes when you miss.",
      "The public tale stays PG-13. Twelve turns a day are free.",
    ],
    scenarioId: "ashen-frontier",
    playLabel: "Play The Ashen Frontier",
    faqs: [
      {
        question: "How dark is the public tale?",
        answer: "Ash, storms, and hard choices. The public tale stays PG-13.",
      },
      {
        question: "Which story does the button open?",
        answer:
          "The Ashen Frontier, selected in the lobby. You can still choose another scenario before you begin.",
      },
      {
        question: "How many turns are free?",
        answer: "Twelve turns a day are free. Nothing to install.",
      },
    ],
  },
  {
    slug: "coop-rpg",
    path: "/play/coop-rpg",
    title: "Co-op RPG Online — Eldoria",
    description: "A free co-op fantasy RPG in the browser. Start a tale, then invite friends to the same table.",
    heading: "A co-op RPG you play in the browser",
    lede: "Start with a heist on a ticking bell, or open a table and send your friends an invite. The story remembers the table you are at.",
    points: [
      "The Ironspire Heist is one way in: one vault, one companion, one shift bell.",
      "Play with friends on the lobby opens a campaign and an invite.",
      "Twelve turns a day are free. Nothing to install.",
    ],
    scenarioId: "ironspire-heist",
    playLabel: "Play The Ironspire Heist",
    faqs: [
      {
        question: "Can friends share a story?",
        answer:
          "Yes. On the lobby, Play with friends lets you name a campaign and invite them, or join with their code. The button on this page selects The Ironspire Heist so you can also start alone.",
      },
      {
        question: "Does that button open a multiplayer session by itself?",
        answer:
          "No. It opens the lobby with The Ironspire Heist selected. Party play is the Play with friends control on that page.",
      },
      {
        question: "Do we each need an account first?",
        answer:
          `You can start as a guest with ${GUEST_TURN_CAP} turns in total after a quick 13+ confirmation. A free account gets ${FREE_DAILY_AI_TURNS} turns a day and keeps the campaign on your login.`,
      },
    ],
  },
] as const

export const PLAY_LANDINGS: readonly PlayLandingPage[] = [
  ...LEGACY_PLAY_LANDINGS,
  ...ORGANIC_PLAY_LANDINGS,
]

export function playLandingBySlug(slug: string): PlayLandingPage | undefined {
  return PLAY_LANDINGS.find((page) => page.slug === slug)
}
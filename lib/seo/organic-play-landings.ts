import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"
import type { PlayLandingPage } from "@/lib/seo/play-landings"

const GUEST_THEN_FREE =
  `Try 4 turns as a guest; a free account gets ${FREE_DAILY_AI_TURNS} turns a day.`

/** Single data source for Dec 15 organic SEO /play pages. */
export const ORGANIC_PLAY_SLUGS = [
  "ai-fantasy-rpg",
  "ai-romance-adventure-game",
  "text-adventure-game-online",
  "choose-your-own-adventure-romance",
  "ai-dungeon-alternative",
  "dnd-solo-campaign-ai",
  "fantasy-story-game-for-women",
  "cozy-fantasy-rpg-browser",
] as const

export type OrganicPlaySlug = (typeof ORGANIC_PLAY_SLUGS)[number]

const HERO_IMAGES = {
  wide: "/images/hero-desktop-16x9.jpg",
  banner: "/images/hero-banner.png",
  action: "/images/hero-action.png",
  realm: "/images/world-map.png",
  forge: "/images/dungeons-20-26-20daggers-20in-20action.png",
} as const

function related(...slugs: OrganicPlaySlug[]): readonly OrganicPlaySlug[] {
  return slugs
}

function page(
  input: Omit<PlayLandingPage, "path" | "playLabel"> & {
    relatedSlugs: readonly OrganicPlaySlug[]
    primaryCtaLabel?: string
  },
): PlayLandingPage {
  return {
    ...input,
    path: `/play/${input.slug}`,
    playLabel: input.primaryCtaLabel ?? "Start your story free",
    primaryCtaLabel: input.primaryCtaLabel ?? "Start your story free",
  }
}

export const ORGANIC_PLAY_LANDINGS: readonly PlayLandingPage[] = [
  page({
    slug: "ai-fantasy-rpg",
    title: "AI Fantasy RPG — Play Free in Your Browser | Eldoria",
    description:
      `Play a free AI fantasy RPG in the browser. Roll dice, make choices, and keep a story that remembers your hero. ${GUEST_THEN_FREE} No download.`,
    heading: "An AI fantasy RPG you can start in one minute",
    lede:
      "Eldoria is a browser fantasy RPG where you are the hero. Type what you do, roll real dice on skill checks, and watch the next scene change when you miss.",
    points: [
      `Try 4 AI-guided turns as a guest; a free account gets ${FREE_DAILY_AI_TURNS} turns a day.`,
      "Starter scenarios with companions, quests, and a pinned story memory.",
      `Play as a guest with 4 turns after a quick 13+ confirmation, then create a free account for ${FREE_DAILY_AI_TURNS} turns a day when you want the tale saved.`,
    ],
    scenarioId: "blackmere-castle",
    heroImage: {
      src: HERO_IMAGES.wide,
      alt: "Fantasy heroes facing torchlight in a castle hall",
    },
    relatedSlugs: related(
      "text-adventure-game-online",
      "dnd-solo-campaign-ai",
      "ai-dungeon-alternative",
      "cozy-fantasy-rpg-browser",
    ),
    sections: [
      {
        heading: "How Eldoria plays",
        paragraphs: [
          "You begin in the lobby by picking a starter tale such as Blackmere Castle. Each turn you describe an action in plain language. When the scene calls for it, Eldoria asks for a roll and applies the result to what happens next.",
          "Companions can speak, quests stay visible on your sheet, and the journal keeps recap text so you can return after a break without rereading an entire chat log.",
        ],
      },
      {
        heading: "Dice, danger, and consequences",
        paragraphs: [
          "Checks use familiar dice math. A failed stealth roll can alert guards; a strong persuasion roll can open a door that was locked a moment ago. The narration reacts to those outcomes instead of repeating the same paragraph.",
          "Combat and exploration stay in the same thread, so you are not switching between a map tool and a separate writer window.",
        ],
      },
      {
        heading: "Free to try, easy to save",
        paragraphs: [
          `Guests get 4 turns. A free account includes ${FREE_DAILY_AI_TURNS} turns per UTC day. That is enough for a short scene or two while you decide whether the table fits your week.`,
          "Guests can play immediately. When you want the campaign tied to your login, sign up and continue from the lobby. Paid plans add monthly turn pools and extras, but you do not need a card to begin.",
        ],
      },
      {
        heading: "Play on phone or desktop",
        paragraphs: [
          "Eldoria runs in the mobile browser with large tap targets and drawers for inventory, party, and dice tools. There is nothing to install from an app store.",
          "Optional narration voices and scene art can appear during play. Those features respect your account settings and the same PG-13 story rules as the public tales.",
        ],
      },
      {
        heading: "From lobby to last roll",
        paragraphs: [
          "The lobby lists starter hooks, your remaining turns, and whether you are browsing as a guest or a signed-in player. Choosing Blackmere Castle loads quest text, companions, and location context before you spend your first action.",
          "On a phone, narration stays on top while the tools drawer holds dice, map, and spell shortcuts sized for 44px taps. Desktop layouts keep the same data, so you can switch devices after you create an account.",
          "When guest turns run out, or a free account's daily turns are spent, the UI says so directly. You can still read recap text, adjust character notes, or visit pricing if you want a higher monthly turn pool for longer sessions.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is Eldoria an AI fantasy RPG?",
        answer:
          "Yes. You make choices, the story responds, and dice rolls matter. It plays in the browser with no download.",
      },
      {
        question: "How many free turns do I get?",
        answer: `${GUEST_THEN_FREE} Turn packs and subscriptions add more when you need them.`,
      },
      {
        question: "Do I need a game master?",
        answer:
          "No. Eldoria runs the scene and calls for rolls. You can invite friends from the lobby if you want a shared table.",
      },
      {
        question: "Which story does the button open?",
        answer:
          "Blackmere Castle is pre-selected in the lobby. You can switch to another starter scenario before you roll.",
      },
    ],
  }),
  page({
    slug: "ai-romance-adventure-game",
    title: "AI Romance Adventure Game — Free Story RPG | Eldoria",
    description:
      "A free AI romance adventure game in the browser. Slow-burn companions, real choices, and a story that remembers who you trusted.",
    heading: "An AI romance adventure you steer with choices",
    lede:
      "If you want romance inside a real adventure—not a static visual novel—Eldoria pairs court intrigue, travel, and companions who push back when you hesitate.",
    points: [
      "Companions with their own goals appear in starter tales across Eldoria's realms.",
      "The public story stays PG-13: tension and chemistry without explicit scenes.",
      `${GUEST_THEN_FREE} Accounts keep bookmarks and campaign progress.`,
    ],
    scenarioId: "sunken-court",
    heroImage: {
      src: HERO_IMAGES.banner,
      alt: "Moonlit fantasy court with banners and stone arches",
    },
    relatedSlugs: related(
      "choose-your-own-adventure-romance",
      "fantasy-story-game-for-women",
      "ai-fantasy-rpg",
      "cozy-fantasy-rpg-browser",
    ),
    sections: [
      {
        heading: "Romance that moves the plot",
        paragraphs: [
          "In The Sunken Court, a tide-flooded palace sets the stakes while a companion already knows your name. You choose whether to trust her leads, refuse the ledger, or slip toward the tide gate.",
          "Romance beats are woven into objectives. Helping a companion can unlock a safer path; ignoring them can close a door later. The journal records those shifts so the table feels continuous.",
        ],
      },
      {
        heading: "Choices you type, not preset branches only",
        paragraphs: [
          "Every turn you write what your hero does in your own words. Suggested choices appear when you want speed, but you can always propose something the list did not include.",
          "When persuasion or deception matters, Eldoria calls for a roll and writes the outcome into the scene.",
        ],
      },
      {
        heading: "Built for slow evenings",
        paragraphs: [
          "Each session can be short. Guest turns and a free account's daily turns are sized for a bedtime chapter rather than an all-night grind.",
          "Recap text and pinned facts help you pick up threads days later without losing emotional context.",
        ],
      },
      {
        heading: "Safe public tone",
        paragraphs: [
          "Public tales follow PG-13 content rules. That means longing glances, witty tension, and high stakes without explicit description.",
          "You can read the content policy and FAQ before you play if you want the full wording Eldoria uses for player-facing safety.",
        ],
      },
      {
        heading: "Sessions that fit real life",
        paragraphs: [
          "Romance adventures here are meant to be resumed. The journal stores recap paragraphs, pinned facts, and bookmarks you control, so a busy week does not force a reboot.",
          "The Sunken Court starter is pre-selected on this page, but the guides directory links every play guide if you want a cozier or more tactical tone next.",
          "Signing up is a separate step from flirting in-fiction: your email login keeps campaigns, milestones, and billing in one place when you decide you are ready.",
          "Daily turn limits are listed publicly, so you always know how many scenes you can play before the counter resets at midnight UTC on the free tier.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is this a romance game I can play alone?",
        answer: "Yes. You are one hero. Companions react to your choices in scenes such as The Sunken Court.",
      },
      {
        question: "How steamy is the public story?",
        answer: "The public tale stays PG-13. Chemistry and danger are allowed; explicit scenes are not.",
      },
      {
        question: "Can I switch stories later?",
        answer: "Yes. The lobby lists every starter scenario. Your account can run multiple campaigns.",
      },
      {
        question: "Does romance cost extra?",
        answer: `No. Romance-forward starters are included in guest play and a free account's ${FREE_DAILY_AI_TURNS} daily turns.`,
      },
    ],
  }),
  page({
    slug: "text-adventure-game-online",
    title: "Text Adventure Game Online — Free Fantasy RPG | Eldoria",
    description:
      "Play a free text adventure game online. Type your actions, roll dice, and build a fantasy story that remembers you—no download.",
    heading: "A text adventure game online, with real dice",
    lede:
      "Classic text adventures let you explore with words. Eldoria keeps that feel and adds visible dice, companions, inventory, and a journal that persists between sessions.",
    points: [
      "Type actions in plain English each turn.",
      "See rolls, hit points, gear, and party members on the same screen.",
      `${GUEST_THEN_FREE} Play from any modern browser.`,
    ],
    scenarioId: "briarwood-mystery",
    heroImage: {
      src: HERO_IMAGES.realm,
      alt: "Hand-drawn fantasy map of forests and roads",
    },
    relatedSlugs: related(
      "ai-fantasy-rpg",
      "cozy-fantasy-rpg-browser",
      "ai-dungeon-alternative",
      "dnd-solo-campaign-ai",
    ),
    sections: [
      {
        heading: "Text-first, table-backed",
        paragraphs: [
          "You read narration in the story panel and reply with what you try next. When the rules matter, Eldoria shows the die result beside the text instead of hiding it behind prose.",
          "Inventory, gold, and equipped items live in the bag drawer. You can equip gear and use consumables without leaving the scene.",
        ],
      },
      {
        heading: "A mystery starter for newcomers",
        paragraphs: [
          "The Briarwood Mystery begins in a warm tavern with a quiet problem on the hearth. It is a gentle on-ramp if you have not played a text RPG before.",
          "Companions can comment from the sidelines, and the recap reminds you which clues you already uncovered.",
        ],
      },
      {
        heading: "Searchable journal and bookmarks",
        paragraphs: [
          "Long campaigns accumulate memory. Eldoria stores recap paragraphs, pinned facts, and player notes you control.",
          "Bookmarks let you jump back to a message if you want to reread a clue or share a moment with friends.",
        ],
      },
      {
        heading: "No client install",
        paragraphs: [
          "Because the game runs online, you can open a link on a laptop at lunch and continue on your phone at night with the same account.",
          "Voice narration and scene images are optional flourishes. The core loop works as text plus dice even when images are off.",
        ],
      },
      {
        heading: "Reader-friendly UI details",
        paragraphs: [
          "Text size and contrast follow the same mobile-first layout as the main game, so long paragraphs remain readable without horizontal scrolling on a 375px viewport.",
          "Transcript search and bookmarks help when a mystery sprawl across several evenings. You can jump back to an old clue without rereading hundreds of lines.",
          "Starter selection for this guide points at The Briarwood Mystery, but every scenario uses the same text-and-dice interface once you are in play.",
          "Party invite links and host controls exist for groups, yet solo typing is the default path when you click Start your story free on this page.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is this like old parser adventures?",
        answer:
          "You still type actions, but Eldoria understands flexible phrasing and shows RPG sheets, dice, and companions alongside the text.",
      },
      {
        question: "Do I need to download anything?",
        answer: "No. It runs in the browser on desktop or mobile.",
      },
      {
        question: "How long is a free session?",
        answer: `${GUEST_THEN_FREE} Each turn is one player action and the DM response.`,
      },
      {
        question: "Can friends read my story?",
        answer:
          "Campaigns can be private to your account. Co-op invites are optional from the lobby when you want shared play.",
      },
    ],
  }),
  page({
    slug: "choose-your-own-adventure-romance",
    title: "Choose Your Own Adventure Romance — Free RPG | Eldoria",
    description:
      "A choose-your-own-adventure romance in the browser. Pick paths, roll dice, and keep a fantasy story that remembers your bonds.",
    heading: "Choose-your-own-adventure romance with real stakes",
    lede:
      "You still pick directions—left toward the garden, right toward the harbor—but Eldoria writes the consequences with dice, companions, and quests that can fail.",
    points: [
      "Three suggested choices appear many turns; you can always type your own idea.",
      "Romance arcs advance when you spend time with companions on the road.",
      `${GUEST_THEN_FREE} That is enough to sample a chapter before you subscribe.`,
    ],
    scenarioId: "blackmere-castle",
    heroImage: {
      src: HERO_IMAGES.action,
      alt: "Fantasy adventurers moving through torchlit ruins",
    },
    relatedSlugs: related(
      "ai-romance-adventure-game",
      "fantasy-story-game-for-women",
      "cozy-fantasy-rpg-browser",
      "ai-fantasy-rpg",
    ),
    sections: [
      {
        heading: "Choices that branch the world",
        paragraphs: [
          "When narration pauses for a decision, you can tap a suggested action or describe something else. The next paragraph reflects what you tried, not a canned path that ignores your input.",
          "Failed rolls create branches too. Missing a jump might mean a chase scene; succeeding might mean you overhear a secret conversation.",
        ],
      },
      {
        heading: "Romance as a slow burn",
        paragraphs: [
          "Companions remember favors. Helping Seraphine trace a ledger in one starter tale can earn trust that opens new dialogue later.",
          "You are not selecting CG galleries. You are playing a fantasy RPG where relationships ride alongside dungeons and mysteries.",
        ],
      },
      {
        heading: "Account tools for serial readers",
        paragraphs: [
          "If you read adventures chapter by chapter, bookmarks and recap text behave like a ribbon in a paperback.",
          "Signing up stores campaigns on your login so switching devices does not erase your place.",
        ],
      },
      {
        heading: "Pricing when you outgrow free turns",
        paragraphs: [
          `${GUEST_THEN_FREE} If you want longer evenings, paid plans add monthly AI turn pools and optional packs.`,
          "See pricing for exact plan names and limits. You can stay on free as long as you like.",
        ],
      },
      {
        heading: "Keep the story yours",
        paragraphs: [
          "Suggested choices appear when you want speed, yet the text field accepts any verb you type, which is how true branch-and-return moments happen.",
          "Hero cards and milestone strips give you shareable highlights without spoilers, useful when a friend asks what your romance arc is about.",
          "Blackmere Castle is the default scenario on this landing page; swap starters in the lobby anytime without losing other saved campaigns.",
          "Turn packs from pricing add bursts of actions without changing the rules, which is handy during cliffhangers when you do not want to wait for the daily reset.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is every ending predetermined?",
        answer:
          "No. Rolls and prior choices change scenes. You can recover from mistakes, but not every door stays open forever.",
      },
      {
        question: "Can I play without picking the suggested choices?",
        answer: "Yes. Type any action you want. Suggestions are shortcuts, not limits.",
      },
      {
        question: "Which starter fits romance readers?",
        answer:
          "Blackmere Castle and The Sunken Court are strong romance-adventure entries. The lobby previews each hook.",
      },
      {
        question: "Is signup required?",
        answer: "Guests can play. Create an account when you want progress saved across devices.",
      },
      {
        question: "Where is pricing listed?",
        answer: "Visit the pricing page for plans, turn limits, and checkout details.",
      },
    ],
  }),
  page({
    slug: "ai-dungeon-alternative",
    title: "AI Dungeon Alternative — Browser Fantasy RPG | Eldoria",
    description:
      `Looking for an AI dungeon alternative? Eldoria runs in the browser with dice, sheets, quests, and PG-13 rules. ${GUEST_THEN_FREE}`,
    heading: "A structured AI dungeon alternative in your browser",
    lede:
      "Open-ended AI writers are fun sandboxes. Eldoria adds tabletop structure: visible dice, character stats, inventory, starter quests, and campaigns you can return to.",
    points: [
      "Starter scenarios with locations, companions, and quest lines.",
      "Dice rolls change scenes instead of faking success every time.",
      `${GUEST_THEN_FREE} Optional co-op invites from the lobby.`,
    ],
    scenarioId: "starfall-academy",
    heroImage: {
      src: HERO_IMAGES.forge,
      alt: "Armored figures crossing a bridge near a forge",
    },
    relatedSlugs: related(
      "ai-fantasy-rpg",
      "dnd-solo-campaign-ai",
      "text-adventure-game-online",
      "cozy-fantasy-rpg-browser",
    ),
    sections: [
      {
        heading: "Memory you can audit",
        paragraphs: [
          "Story memory, pinned facts, and recap paragraphs are visible on your journal panel. You can see what the table believes about your hero instead of guessing hidden state.",
          "When you edit pinned facts as the host of a co-op campaign, everyone shares the same understanding of the world.",
        ],
      },
      {
        heading: "Starfall Academy as a tutorial hill",
        paragraphs: [
          "Starfall Academy drops you into campus stakes with a clear objective and a companion who speaks every few scenes. It is a focused alternative to blank-slate prompts.",
          "You can still type creative actions, but the scenario keeps you anchored in a place with a map name and time of day.",
        ],
      },
      {
        heading: "Safety and content rules",
        paragraphs: [
          "Public tales follow PG-13 guidelines documented in the content policy. Eldoria is built for fantasy adventure, not shock value.",
          "Reporting and acceptable-use pages explain how to flag problems if something slips through.",
        ],
      },
      {
        heading: "Clear free limits",
        paragraphs: [
          `Turn counts are published on the pricing page and FAQ. ${GUEST_THEN_FREE} No card is required to begin.`,
          "Turn packs and subscriptions are optional when you want marathon sessions.",
        ],
      },
      {
        heading: "Structured scenes, flexible verbs",
        paragraphs: [
          "Starfall Academy anchors you with a campus map name, a quest card, and companions who speak on-screen, which prevents the drift common in blank-prompt tools.",
          "Inventory, spell slots, and hit points remain visible so you always know what the engine thinks you carry, even when narration gets poetic.",
          "Co-op remains optional: this landing page opens solo play first, and the lobby explains how invites work if you later want a shared campaign.",
          "World and guides pages link deeper lore if you want reading material between sessions, but no lore homework is required to roll your first die.",
          "Reporting tools documented in the FAQ let you flag a bad line without leaving the campaign, which keeps the social contract visible to new organic players.",
        ],
      },
    ],
    faqs: [
      {
        question: "How is Eldoria different from open-ended AI writers?",
        answer:
          "You get character sheets, dice, quests, inventory, and starter tales. The journal shows recap and pinned memory.",
      },
      {
        question: "Is there a mobile app?",
        answer: "No install is required. Add the site to your home screen if you want an icon.",
      },
      {
        question: "Can I play solo?",
        answer: "Yes. Solo play is the default. Co-op is optional from the lobby.",
      },
      {
        question: "Does Eldoria cost money?",
        answer: `${GUEST_THEN_FREE} Paid plans add larger monthly pools.`,
      },
    ],
  }),
  page({
    slug: "dnd-solo-campaign-ai",
    title: "D&D Solo Campaign with AI — Free Browser RPG | Eldoria",
    description:
      "Run a D&D-style solo campaign with AI in the browser. One hero, real dice, quests, and a DM that remembers your last session.",
    heading: "A D&D-style solo campaign with an AI table",
    lede:
      "You do not need to schedule a group. Eldoria plays DM for one hero, calls for checks, and tracks gear while you explore starters such as The Ashen Frontier.",
    points: [
      "Familiar ability checks and combat pacing without a physical table.",
      "Character sheet, spell list, and inventory in the mobile drawer.",
      `${GUEST_THEN_FREE} Invite friends later if you want a party.`,
    ],
    scenarioId: "ashen-frontier",
    heroImage: {
      src: HERO_IMAGES.wide,
      alt: "Wide fantasy landscape with road and distant mountains",
    },
    relatedSlugs: related(
      "ai-fantasy-rpg",
      "ai-dungeon-alternative",
      "text-adventure-game-online",
      "cozy-fantasy-rpg-browser",
    ),
    sections: [
      {
        heading: "Solo first, party optional",
        paragraphs: [
          "Most tools in the drawer—dice, map, spellbook—assume one active hero. Companions NPCs can travel with you without another human player.",
          "When you are ready for friends, the lobby's co-op flow creates a campaign link they can join.",
        ],
      },
      {
        heading: "Frontier survival tone",
        paragraphs: [
          "The Ashen Frontier starter emphasizes weather, scarcity, and hard choices on a burned road. Failed survival rolls change the scene instead of hand-waving success.",
          "Quest cards keep your objective visible so solo play does not drift without purpose.",
        ],
      },
      {
        heading: "Character creation that respects time",
        paragraphs: [
          "Quick archetypes get you into play fast; deeper appearance tools are there when you want to invest in a look for portraits and hero cards.",
          "Portraits and shareable hero cards are optional cosmetics. They do not gate the story.",
        ],
      },
      {
        heading: "Honest limits",
        paragraphs: [
          "Eldoria is inspired by tabletop fantasy, but it is its own ruleset implemented in software. Expect AI narration with dice—not a licensed D&D product.",
          `${GUEST_THEN_FREE} Plans on the pricing page raise monthly caps.`,
        ],
      },
      {
        heading: "Solo campaign flow",
        paragraphs: [
          "Turn order, event log, and chapter recap give solo campaigns the same paper-trail feeling as a table, without scheduling five adults.",
          "The Ashen Frontier highlights survival checks and weather, so your dice results change routes instead of cosmetic flavor text.",
          "Character appearance tools and hero portraits are optional flavor; they never gate access to the next chapter.",
          "Spend tracking on accounts shows how many AI turns you have used in the current day or month, matching the numbers described on the public pricing table.",
          "Ironspire Heist, Briarwood, and other starters share the same solo flow, so learning one scenario teaches every rule you need for a DIY campaign night.",
          "The tools drawer exposes dice history so you can verify every roll after a tense fight.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is this official D&D?",
        answer:
          "No. Eldoria is an original fantasy RPG with dice and quests. It is not affiliated with Wizards of the Coast.",
      },
      {
        question: "Can one player run the whole campaign?",
        answer: "Yes. Solo play is supported in every starter scenario.",
      },
      {
        question: "Are rolls visible?",
        answer: "Yes. Die results appear in the UI and affect narration.",
      },
      {
        question: "What happens when I run out of free turns?",
        answer:
          `Guest turns do not refill. A free account's ${FREE_DAILY_AI_TURNS} turns refresh each UTC day. You can wait, buy a turn pack, or upgrade on the pricing page.`,
      },
    ],
  }),
  page({
    slug: "fantasy-story-game-for-women",
    title: "Fantasy Story Game for Women — Free RPG Online | Eldoria",
    description:
      `A fantasy story game for women who want agency, companions, and PG-13 adventure in the browser. ${GUEST_THEN_FREE}`,
    heading: "A fantasy story game built for women who want agency",
    lede:
      "You are the hero—not a side character. Eldoria centers your choices, your competence, and relationships that can be tender, rivalrous, or slow-burn without reducing you to a trophy.",
    points: [
      "Playable heroines and companions across gothic, cozy, and academy starters.",
      "PG-13 public tales with documented content rules.",
      "Journal, bookmarks, and recap text so life interruptions do not erase progress.",
    ],
    scenarioId: "blackmere-castle",
    heroImage: {
      src: HERO_IMAGES.banner,
      alt: "Elegant fantasy ballroom light with banners",
    },
    relatedSlugs: related(
      "ai-romance-adventure-game",
      "choose-your-own-adventure-romance",
      "cozy-fantasy-rpg-browser",
      "ai-fantasy-rpg",
    ),
    sections: [
      {
        heading: "Hero-first storytelling",
        paragraphs: [
          "Character creation lets you define name, class, and appearance before the first roll. Narration describes what you attempt and how the world pushes back—not how you should feel about it.",
          "Companions disagree, flirt, or challenge you, but the camera stays on your decisions.",
        ],
      },
      {
        heading: "Multiple tones to match your mood",
        paragraphs: [
          "Gothic courts, cozy tavern mysteries, and campus fantasy each offer a different emotional palette. The guides directory links every public play page if you want to browse hooks.",
          "You can run more than one campaign when you want a palate cleanser between arcs.",
        ],
      },
      {
        heading: "Safety tools in plain language",
        paragraphs: [
          "Content policy, acceptable use, and FAQ pages explain PG-13 expectations without hiding behind vague marketing.",
          "You can report issues from in-product flows documented on the help pages.",
        ],
      },
      {
        heading: "Flexible scheduling",
        paragraphs: [
          `A guest's 4 turns, or a free account's ${FREE_DAILY_AI_TURNS} turns a day, fit commutes or lunch breaks. Recap paragraphs greet you when you return days later.`,
          "Signing up is optional until you want cloud-saved campaigns.",
        ],
      },
      {
        heading: "Representation without gimmicks",
        paragraphs: [
          "Character creation lets you define appearance, class, and pronouns before play, and narration refers to the hero you built.",
          "Companions can be allies, rivals, or slow-burn interests across starters, but every scenario is playable without pursuing romance.",
          "Account settings keep email, billing, and campaign data together when you choose to register after a guest session.",
          "Milestones and hero cards celebrate progress without posting spoilers publicly unless you choose to share an image yourself.",
          "Guides and play pages interlink so you can discover gothic, cozy, or academy hooks without signing up for a mailing list—everything is one tap away in the footer.",
          "The free tier does not hide companions, dice, or journal tools behind a paywall. Guests get 4 turns; a free account then uses the published daily turn cap listed on pricing.",
        ],
      },
    ],
    faqs: [
      {
        question: "Do I have to play romance?",
        answer:
          "No. Starters include heist, mystery, and survival tones. Romance is available but never required.",
      },
      {
        question: "Can I create a heroine with my name and look?",
        answer: "Yes. Appearance and portrait tools help you recognize your hero in the UI.",
      },
      {
        question: "Is the story explicit?",
        answer: "Public tales stay PG-13. See the content policy for details.",
      },
      {
        question: "How do I start free?",
        answer:
          "Use the button below or sign up from the signup page. Guests can play 4 turns after a 13+ confirmation, and a free account gets a daily turn count in the lobby before you roll.",
      },
    ],
  }),
  page({
    slug: "cozy-fantasy-rpg-browser",
    title: "Cozy Fantasy RPG in Your Browser — Free | Eldoria",
    description:
      `A cozy fantasy RPG in the browser. Warm mysteries, gentle stakes, and no download. ${GUEST_THEN_FREE}`,
    heading: "A cozy fantasy RPG you can play in the browser",
    lede:
      "Sometimes you want a hearth, rain on the roof, and a mystery small enough to finish before bed. Eldoria's cozy starters keep stakes personal without dumping you into grim slaughter.",
    points: [
      "The Briarwood Mystery and similar starters foreground warmth and curiosity.",
      "Mobile drawers keep inventory and journal one thumb away.",
      `${GUEST_THEN_FREE} Optional narration keeps a relaxed pace.`,
    ],
    scenarioId: "briarwood-mystery",
    heroImage: {
      src: HERO_IMAGES.realm,
      alt: "Soft-lit fantasy map with villages and woods",
    },
    relatedSlugs: related(
      "text-adventure-game-online",
      "fantasy-story-game-for-women",
      "ai-romance-adventure-game",
      "ai-fantasy-rpg",
    ),
    sections: [
      {
        heading: "Low-friction evenings",
        paragraphs: [
          "Cozy play does not mean boring play. The Briarwood Mystery still asks you to investigate, question NPCs, and roll when you take risks.",
          "Because turns are limited on the free tier, each evening feels like a single chapter instead of an endless grind.",
        ],
      },
      {
        heading: "Companions who feel like regulars",
        paragraphs: [
          "Tavern patrons and traveling companions comment on your choices. Helping the staff can unlock rumors; ignoring them might leave you short on clues.",
          "Bond changes can surface in the companions panel so you see relationships evolve gently over time.",
        ],
      },
      {
        heading: "Browser-native comfort",
        paragraphs: [
          "No install means no updates stealing storage on your phone. Large buttons in the mobile HUD follow a 44px tap target guideline.",
          "Scene art and narration are optional if you prefer reading quietly.",
        ],
      },
      {
        heading: "Grow when you want more",
        paragraphs: [
          `Stay with 4 guest turns, then a free account's ${FREE_DAILY_AI_TURNS} turns a day, as long as you like. Pricing explains Hero and Legend plans if you want deeper monthly pools.`,
          "Keepsake cosmetic packs are optional portrait and journal accents—they do not grant random loot boxes.",
        ],
      },
      {
        heading: "Comfort without boredom",
        paragraphs: [
          "Cozy starters still track gold, clues, and relationships; the difference is scale and tone, not reduced mechanics.",
          "Bag and journal drawers use the same layout as higher-tension scenarios, so learning one interface covers every tale.",
          "This page opens The Briarwood Mystery by default, pairing warm imagery with a mystery sized for short evening chapters.",
          "If you prefer reading over listening, mute narration in the tools panel and enjoy the same story as silent text with dice.",
          "Keepsake packs on the pricing page are cosmetic only—portrait frames and journal themes—with no random loot or gacha mechanics tied to combat power.",
          "World pages offer optional lore reading between sessions if you want more atmosphere without spending a turn.",
        ],
      },
    ],
    faqs: [
      {
        question: "What makes a starter cozy?",
        answer:
          "Personal stakes, warmer locations, and mysteries sized for short sessions. The Briarwood Mystery is the default on this page.",
      },
      {
        question: "Can I play on my phone?",
        answer: "Yes. Eldoria is mobile-first with drawers for bag, hero, and tools.",
      },
      {
        question: "Are cozy tales violent?",
        answer:
          "Danger can appear, but public tales stay PG-13 and focus on tension rather than gore.",
      },
      {
        question: "How do I save progress?",
        answer:
          "Create an account from signup or the lobby when you want campaigns stored on your login and synced across devices.",
      },
    ],
  }),
]
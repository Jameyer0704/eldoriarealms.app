# Wave 23 — Story Moment Card, Quick Reference, and Worlds Hub

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a PG-13 player save a 1080×1350 picture of one narration page, open a four-section how-to-play sheet from the game header, and browse the six existing realms at `/worlds`.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure SVG builder plus a client share sheet, gated so a mature session never mounts the button and the builder returns null before it reads the excerpt. Batch 2 is a static copy module and one bottom sheet. Batch 3 derives every directory card from `WORLD_REALMS` and adds `/worlds` to the sitemap list the existing sitemap already maps. No migration. No new paid API. No new LLM call. No new npm dependency.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only), existing `heroCardSvg` / `HeroCardShare` raster path, existing `quoteShareState` / `EXPLICIT_SHARE`, existing `WORLD_REALMS`, existing `publicPageMetadata` / `serializeJsonLd` / `allPublicSitemapPaths`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `f97b3ff` (`Wave 21: Personal Notes, HTML Storybook Export, Dice Luck & SEO Cross-Linking (#81)`). There is no Wave 22 on this branch. Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` on this repo's dynamic routes are already `Promise<{ slug: string }>`. The new `/worlds` route has no dynamic params.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-11` (44px) and, when it is icon-only, `min-w-11`. New buttons set `text-base` and `h-auto`. Do not put `whitespace-nowrap` on a new label. Do not add `min-w-[640px]`, `md:text-sm`, `maximumScale`, or `userScalable: false`. New cards and sheets use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- The game shells and `PublicShell` already pad for the safe area. New UI sits in normal flow or in the existing Radix sheet. A new sheet adds only `pb-[max(1rem,env(safe-area-inset-bottom))]` and `max-h-[100dvh] overflow-y-auto overflow-x-hidden`, matching `components/growth/quote-share-card.tsx`. Do not add a second safe-area wrapper. Do not add a new `position: fixed` bar.
- Zero new paid services. Zero new SQL files. Zero new LLM calls. The story card is built in the browser from strings the board already holds. Do not import `generateText`, `@/lib/db`, or any file under `app/actions/` from the new modules. Do not edit `lib/ai/dm-context.ts`.
- Public copy on the new worlds files, the quick-reference files, and the footer/sitemap edits stays PG-13 fantasy adventure. Those files must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, including comments. `lib/game/story-moment-card.ts` is the exception: it must accept `isMatureSession` and therefore must not be added to that banned-word file list. Tests may contain the banned-word regex.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). The verification command is `pnpm typecheck && pnpm test && pnpm build`.

## Locked decisions

1. **The card is a pure function with a hard refuse.** `buildStoryMomentCard` and `storyMomentSvg` return `null` when `isMatureSession` is true, and they return that null on the first line, before stripping or interpolating `excerpt`. A PG-13 session whose excerpt fails the same share filter also returns `null`. The narration button is not mounted when the session is mature, and `StoryMomentShare` returns `null` again if the builder returns `null` or `isMatureSession` is true.
2. **Mature on the client is the session flag plus the live setting.** `game_sessions.content_mode` is `"mature"` or anything else. `contexts/game-settings.tsx` starts `matureMode` at `false` and `components/game-board.tsx` copies `initialSession.content_mode === "mature"` into that flag (`setNsfwMode`, around line 1192). The share gate is `initialSession.content_mode !== "mature" && !nsfwMode`, passed as `allowStoryShare`. Checking only the live flag would paint the button on the first frame of an already-mature session.
3. **No reaction picker and no emoji bar.** Nothing in the live HUD stores a reaction. `docs/MULTIPLAYER_PLAN.md` describes a future `event_reactions` table. Do not build it. `reactionLabel` is an optional field on the card input. The narration button does not pass it. The quick-reference copy calls the gold choice cards the way a player reacts, and it says there is no separate reaction button.
4. **There is no `/faq` route.** Questions live on `/pricing` (`PricingFaq` / `pricingFaqs`). The worlds hub links `Pricing` to `/pricing` and `Questions` to `/pricing`. Do not add `app/faq/page.tsx`.
5. **`/world` stays the lore index.** `app/world/page.tsx` and `WorldIndex` are unchanged. `/worlds` is a new directory of the six `WORLD_REALMS` only. Cards copy `title`, `kicker`, `summary`, `playLabel`, `ctaLabel`, `slug`, `scenarioId`, and `playSlug`. They do not copy `history`, `factions`, or `landmarks`.
6. **Realm breadcrumbs gain a Worlds crumb. Lore breadcrumbs do not.** `breadcrumbJsonLd` keeps today's default hub (`World` → `/world`) so `LoreArticle` stays put. `RealmArticle` passes a hub of `Worlds` → `/worlds` and renders a visible `Worlds` link. Do not point lore pages at `/worlds`.
7. **The picture never leaves the device except through the share sheet the player taps.** No fetch, no server action, no session id, no `/join/` URL, no player notes, no `story_memory` JSON. Footer host is the same public host as the hero card. The download name is always `eldoria-story-moment.png`.
8. **Settings → How to Play stays the coach-mark replay.** Do not retarget `handleHowToPlay` in `components/hud/settings-panel.tsx`. The new guide is a separate sheet.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/story-moment-card.ts` | Create | Strip, filter, wrap, escape, SVG. No I/O. |
| `components/game/story-moment-share.tsx` | Create | Preview sheet, Web Share file, PNG download. |
| `components/hud/narration-panel.tsx` | Modify | Mount the share button on narration turns when allowed. |
| `components/game-board.tsx` | Modify | Compute `allowStoryShare`. Mount the guide sheet. |
| `tests/game/story-moment-card.test.ts` | Create | Filter, wrap, escape, mature refuse, SVG size. |
| `tests/game/story-moment-markup.test.ts` | Create | Button, share API, mature gate in source. |
| `lib/game/quick-reference.ts` | Create | Four PG-13 sections. No I/O. |
| `components/hud/quick-reference-modal.tsx` | Create | Bottom sheet. |
| `components/game/game-header.tsx` | Modify | 44px `?` control, `aria-label="Guide"`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Tools-tab Guide row. |
| `tests/game/quick-reference.test.ts` | Create | Four titles and the live control names. |
| `tests/game/quick-reference-markup.test.ts` | Create | 44px, `100dvh`, header and drawer wiring. |
| `lib/seo/worlds-directory.ts` | Create | Cards and vibe filters from `WORLD_REALMS`. |
| `lib/seo/json-ld.ts` | Modify | Collection, item list, and optional breadcrumb hub. |
| `app/worlds/page.tsx` | Create | Metadata, JSON-LD, server shell. |
| `app/worlds/worlds-directory-client.tsx` | Create | Filter pills and cards. |
| `components/marketing/realm-article.tsx` | Modify | Visible Worlds link and breadcrumb hub. |
| `lib/seo/public-routes.ts` | Modify | Add `/worlds` after `/world`. |
| `components/legal/site-footer.tsx` | Modify | `Worlds` link after `World`. |
| `tests/seo/worlds-directory.test.ts` | Create | Catalog identity, filters, JSON-LD. |
| `tests/seo/worlds-directory-markup.test.ts` | Create | Route, pills, links, sitemap, footer. |
| `tests/seo/public-routes.test.ts` | Modify | Exact path array includes `/worlds`. |
| `tests/seo/realm-article-markup.test.ts` | Modify | Visible `/worlds` link. |
| `tests/lib/copy-lint.test.ts` | Modify | The three worlds files exist and stay clean. |

Do not edit `lib/game/hero-card.ts`, `components/game/hero-card-share.tsx`, `lib/game/quote-share.ts` (import `EXPLICIT_SHARE` only), `app/world/page.tsx`, `app/sitemap.ts`, `components/hud/settings-panel.tsx`, or any file under `scripts/`.

## Verified contracts (do not rename)

These symbols exist on `main` at `f97b3ff`.

```ts
// lib/game/hero-card.ts
export const HERO_CARD_WIDTH = 1080
export const HERO_CARD_HEIGHT = 1350
export const HERO_CARD_PUBLIC_HOST = "v0-dungeons-and-dragons-game-silk.vercel.app"
export const HERO_CARD_PUBLIC_URL = `https://${HERO_CARD_PUBLIC_HOST}`
export function publicCardLine(raw: string, max?: number): string | null
export function heroCardSvg(data: HeroCardData): string
// Colors: background #0d0d14, gold #e4c27a, body #f4efe4, muted #c8b89a. Wordmark ELDORIA.
// xmlEscape replaces & < > ". No <img>, no foreignObject, no webfont fetch.

// components/game/hero-card-share.tsx
// pngBlob: SVG blob → Image → canvas width/height constants → toBlob image/png
// share when typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })
// AbortError returns with no download. Any other failure, or canShare false, downloads the PNG.
// Button className includes min-h-[44px] and text-base.

// lib/game/quote-share.ts
export const EXPLICIT_SHARE: RegExp
export function quoteShareState(input: { contentMode: "standard" | "mature"; excerpt: string }): "public" | "private"
// contentMode "mature" OR EXPLICIT_SHARE → "private". Do not change this function.

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }

// contexts/game-settings.tsx — matureMode defaults to false. setNsfwMode writes settings.matureMode.
// components/game-board.tsx line ~232: const nsfwMode = gameSettings.matureMode
// components/game-board.tsx line ~1192: setNsfwMode(initialSession.content_mode === "mature")

// components/hud/narration-panel.tsx
// NarrationPanel props do not yet include a campaign title or a share flag.
// EventMessage renders narration when event.event_type === "narration".
// displayMessage is decodeNarrationMessage(event.message).narration.
// ReadAloudButton sits in <div className="mt-3 min-w-0"> under the prose.
// ShareKeepsakeButton is only on the latest narration when keepsakeQuote returns a string. Leave that block alone.

// components/game/game-header.tsx — GameHeaderProps. The right cluster is turns pill, GameSettingsPanel, leave button.
// The mobile menu button is aria-label="Open menu — character, quests, and tools".
// components/game/mobile-drawer-content.tsx tools tab is a grid of Map, Spells, Dice. Dice calls setRightPanelContent("dice").

// components/game/approach-pills.tsx — labels Bold, Charming, Cautious, Tender, Witty. aria-label="Approach".
// components/game/rewind-last-turn.tsx — label "Rewind last turn". Copy: "Undo your last choice and the reply. This does not give a turn back."
// Solo gate in game-board rewindVisible: max_players === 1 && allPlayers.length === 1 && owner matches && some player_action.
// components/hud/party-panel.tsx copies `${origin}/join/${sessionId}`. Toast "Invite link copied." Share text "Join my Eldoria adventure."
// components/hud/story-bookmark-button.tsx aria-label "Save bookmark" / "Remove bookmark". Cap toast mentions 25 pages and Journal → Saved.
// components/hud/player-notes-panel.tsx — owner only. Character sheet links: "Download story book" then "Download HTML Book" then HeroCardShare.
// components/hud/settings-panel.tsx handleHowToPlay dispatches COACH_REPLAY_EVENT. Leave it.

// lib/seo/world-realms.ts — file order, do not reorder
// sunken-court, gothic-romance, "Gothic romance", "The Sunken Court"
// ironspire-heist, coop-rpg, "Co-op RPG online", "Ironspire"
// blackmere-castle, fantasy-romance, "Fantasy romance", "Blackmere Castle"
// starfall-academy, solo-rpg, "Solo tabletop RPG", "Starfall Academy"
// briarwood-mystery, cozy-fantasy, "Cozy fantasy", "The Briarwood"
// ashen-frontier, dark-fantasy, "Dark fantasy", "The Ashen Frontier"
export function worldRealmBySlug(slug: string): WorldRealm | undefined
export function worldRealmPaths(): string[]

// lib/seo/public-routes.ts
export const PUBLIC_SITEMAP_PATHS // "/world" is the last path before the /play/* entries
export function allPublicSitemapPaths(): string[] // PUBLIC_SITEMAP_PATHS + lore + worldRealmPaths()
export function publicPageMetadata(input: { title: string; path: string; description?: string }): Metadata
export function siteOriginFromEnv(): string

// app/sitemap.ts maps allPublicSitemapPaths(). Do not edit it.
// tests/seo/public-routes.test.ts expects the exact PUBLIC_SITEMAP_PATHS array. Update that expectation in the same commit as the array.

// lib/seo/json-ld.ts
export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }): { "@type": "BreadcrumbList" }
// Today item 2 is name "World", item `${origin}/world`. Keep that when hub is omitted.
export function serializeJsonLd(data: unknown): string // JSON.stringify then "<" → "\\u003c"

// components/marketing/realm-article.tsx calls breadcrumbJsonLd({ origin, slug, title }) and creativeWorkJsonLd.
// app/world/[slug]/page.tsx passes playHref `/?scenario=${realm.scenarioId}` and playLabel realm.ctaLabel for realms only.
// components/marketing/public-shell.tsx is overflow-x-hidden, max-w-2xl, safe-area padding, then SiteFooter.
// components/legal/site-footer.tsx FOOTER_LINKS has { href: "/world", label: "World" } then Pricing. Each link is min-h-11 inside flex-wrap.

// tests/lib/copy-lint.test.ts
// A new file is covered only by an it() that asserts existsSync. The newest banned regex is /mature|adult|nsfw|18\+|21\+/i.
// lib/seo/json-ld.ts, lib/seo/public-routes.ts, and components/legal/site-footer.tsx are already in that scan. Do not put the banned substrings in them.
```

## iPhone Safari layout

- Share button on a narration turn: `inline-flex min-h-11 items-center px-3 text-base`. It sits in a `flex flex-wrap gap-2 min-w-0` row beside `ReadAloudButton`, not in a nowrap row.
- Share sheet: `side="bottom"`, `className="max-h-[100dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"`. Preview is `<img alt="Story moment preview" className="w-full h-auto max-w-full">`. Do not set the HTML `width` to `1080`. Share and Download are `grid grid-cols-1 gap-2`, each `min-h-11 w-full text-base`.
- Guide button in the header: icon-only `?`, `inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-base`, `aria-label="Guide"`. Place it in the right cluster immediately before `GameSettingsPanel`. No extra text node, so the 375px bar does not gain a word.
- Guide row in the mobile tools tab: full width, under the Map/Spells/Dice grid, label `Guide`, `min-h-11 w-full text-base`. It closes the drawer, then opens the sheet.
- Guide sheet: same bottom-sheet classes as the share sheet. Title `How to play`. One `h2` per section. Close button `min-h-11 w-full text-base` with text `Close`. Radix already closes on Escape and on the overlay. The built-in sheet X is `size-11`.
- Worlds pills: `flex flex-wrap gap-2`, not `overflow-x-auto`. Each pill `min-h-11 px-3 text-base` and `aria-pressed`. Page root inside the client: `min-w-0 max-w-full overflow-x-hidden`. Card links stack `flex flex-col`, each `inline-flex min-h-11 items-center break-words`.

## Security, privacy, and PG-13

- Builder order: if `isMatureSession` return `null`; then strip; then reject; then wrap; then, only inside the SVG, XML-escape. A refused call must not appear in a thrown error string.
- Strip `decodeNarrationMessage(...).narration`, then `<script>` and `<style>` blocks, then remaining tags, markdown images, markdown links (keep the label), `http` and `https` URLs, the characters `*_~\``, leading `#` marks, and raw `<>`.
- Reject when the stripped line is empty, when `EXPLICIT_SHARE` matches, when the lower-cased line contains a banned share word, or when it contains `lookvibe`, `formatgender`, `formatappearance`, or `__char_meta`. Assemble banned share words from fragments the way `shareBannedWords` does in `lib/game/hero-card.ts` (`m`+`ature`, `ns`+`fw`, `18`+`+`, `21`+`+`, `adu`+`lt`). Do not write those words as contiguous literals in `lib/game/story-moment-card.ts`.
- Also run `quoteShareState({ contentMode: "standard", excerpt: stripped })` and return `null` when it is `"private"`. That is the lightweight PG-13 check on top of the session gate. The `"standard"` literal is required so this call never treats the line as a mature bookmark. Do not pass through a caller-supplied content mode here. The session gate is only `isMatureSession`.
- XML-escape `& < > "` on every interpolated string. Numeric turn text is escaped too. Fixed strings (`ELDORIA`, colors, the public host) are constants.
- The SVG has no `<script>`, no `<foreignObject>`, no `<image>`, no `<img>`, no `href="http`, and no remote font.
- `StoryMomentShare` builds the PNG locally. `navigator.share` receives only the file, title `Eldoria`, the share text from `storyMomentShareText`, and `STORY_MOMENT_PUBLIC_URL`. `AbortError` shows no toast and does not download. Decode failure toasts `Couldn't build the card`. Download toasts `Story card saved`.
- Do not write the excerpt to `localStorage`, analytics, or a server action.

---

### Task 1: Story moment card builder

**Files:**
- Create: `lib/game/story-moment-card.ts`
- Test: `tests/game/story-moment-card.test.ts`

**Interfaces:**
- Consumes: `decodeNarrationMessage` from `@/lib/game/dm-choices`, `EXPLICIT_SHARE` and `quoteShareState` from `@/lib/game/quote-share`, `HERO_CARD_PUBLIC_HOST` from `@/lib/game/hero-card` (assert equality in the test; the card module keeps its own host constant so a typo fails the test).
- Produces: `STORY_MOMENT_WIDTH` `1080`, `STORY_MOMENT_HEIGHT` `1350`, `STORY_MOMENT_QUOTE_LINES` `8`, `STORY_MOMENT_QUOTE_CHARS` `28`, `STORY_MOMENT_ATTR_CHARS` `36`, `STORY_MOMENT_FILE` `"eldoria-story-moment.png"`, `STORY_MOMENT_PUBLIC_HOST`, `STORY_MOMENT_PUBLIC_URL`, `StoryMomentInput`, `StoryMomentCard`, `buildStoryMomentCard(input: StoryMomentInput): StoryMomentCard | null`, `storyMomentSvg(input: StoryMomentInput): string | null`, `storyMomentShareText(card: StoryMomentCard): string`.

`StoryMomentInput` is `{ excerpt: string; campaignTitle: string; heroName: string; worldName: string; reactionLabel?: string; turnNumber?: number; isMatureSession: boolean }`.

`StoryMomentCard` is `{ lines: string[]; heroName: string; campaignTitle: string; worldName: string; reactionLabel: string | null; turnNumber: number | null; footerHost: string }`. `lines` has length 1 through 8. Each line's length is at most 28. The last line ends with `…` only when the stripped quote did not fit.

- [ ] **Step 1: Write the failing test**

Create `tests/game/story-moment-card.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { HERO_CARD_PUBLIC_HOST } from "@/lib/game/hero-card"
import {
  STORY_MOMENT_FILE,
  STORY_MOMENT_HEIGHT,
  STORY_MOMENT_PUBLIC_HOST,
  STORY_MOMENT_PUBLIC_URL,
  STORY_MOMENT_WIDTH,
  buildStoryMomentCard,
  storyMomentShareText,
  storyMomentSvg,
} from "@/lib/game/story-moment-card"

const safe = {
  excerpt: "Rain ticked the gallery rail.",
  campaignTitle: "Tide Ledger",
  heroName: "Mira",
  worldName: "The Sunken Court",
  isMatureSession: false,
}

describe("buildStoryMomentCard", () => {
  it("refuses a mature session before it can print the excerpt", () => {
    expect(buildStoryMomentCard({ ...safe, isMatureSession: true, excerpt: "Rain on the rail." })).toBeNull()
    expect(storyMomentSvg({ ...safe, isMatureSession: true })).toBeNull()
  })

  it("strips markup, drops a tag, and keeps a short line", () => {
    const card = buildStoryMomentCard({
      ...safe,
      excerpt: "<b>Rain</b> ticked the rail.\n\n[CHOICES]\nRun\n<script>alert(1)</script>",
    })
    expect(card?.lines.join(" ")).toBe("Rain ticked the rail.")
    expect(card?.lines.join(" ")).not.toMatch(/script|alert|CHOICES|Run/)
  })

  it("wraps to eight lines and ellipsizes the last", () => {
    const card = buildStoryMomentCard({
      ...safe,
      excerpt: "lantern ".repeat(80),
    })
    expect(card?.lines).toHaveLength(8)
    expect(card?.lines.every((line) => line.length <= 28)).toBe(true)
    expect(card?.lines[7]?.endsWith("…")).toBe(true)
  })

  it("drops a line that is not safe to share", () => {
    expect(buildStoryMomentCard({ ...safe, excerpt: "a mature tale" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "NSFW scene" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "18+ only" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "an adult vow" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "lookVibe: velvet" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "an orgasm in the hall" })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "   " })).toBeNull()
    expect(buildStoryMomentCard({ ...safe, excerpt: "https://evil.example/x" })).toBeNull()
  })

  it("falls back on names and omits a bad reaction or turn", () => {
    const card = buildStoryMomentCard({
      ...safe,
      heroName: "  ",
      campaignTitle: "<b></b>",
      worldName: "   ",
      reactionLabel: "<script>",
      turnNumber: 0,
    })
    expect(card?.heroName).toBe("Adventurer")
    expect(card?.campaignTitle).toBe("Adventure")
    expect(card?.worldName).toBe("Eldoria")
    expect(card?.reactionLabel).toBeNull()
    expect(card?.turnNumber).toBeNull()
  })

  it("keeps a safe reaction and an in-range turn", () => {
    const card = buildStoryMomentCard({ ...safe, reactionLabel: "Held the lamp", turnNumber: 4.9 })
    expect(card?.reactionLabel).toBe("Held the lamp")
    expect(card?.turnNumber).toBe(4)
  })
})

describe("storyMomentSvg", () => {
  it("is a 1080 by 1350 parchment card with escaped text", () => {
    expect(STORY_MOMENT_PUBLIC_HOST).toBe(HERO_CARD_PUBLIC_HOST)
    const svg = storyMomentSvg({ ...safe, heroName: `Tom & "Jen"` })
    expect(svg).toContain(`width="${STORY_MOMENT_WIDTH}"`)
    expect(svg).toContain(`height="${STORY_MOMENT_HEIGHT}"`)
    expect(svg).toContain("ELDORIA")
    expect(svg).toContain("#0d0d14")
    expect(svg).toContain("#e4c27a")
    expect(svg).toContain("Tom &amp; &quot;Jen&quot;")
    expect(svg).not.toContain(`Tom & "Jen"`)
    expect(svg).toContain(STORY_MOMENT_PUBLIC_HOST)
    expect(svg).not.toMatch(/<script|<foreignObject|<image|<img|href="https?:/i)
    const card = buildStoryMomentCard(safe)
    expect(card).not.toBeNull()
    expect(storyMomentShareText(card!)).toContain("Rain ticked the gallery rail.")
    expect(storyMomentShareText(card!)).toContain(STORY_MOMENT_PUBLIC_URL)
    expect(STORY_MOMENT_FILE).toBe("eldoria-story-moment.png")
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/story-moment-card.test.ts`

Expected: FAIL because `@/lib/game/story-moment-card` does not exist.

- [ ] **Step 3: Write the builder**

Create `lib/game/story-moment-card.ts`.

```ts
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { EXPLICIT_SHARE, quoteShareState } from "@/lib/game/quote-share"

export const STORY_MOMENT_WIDTH = 1080
export const STORY_MOMENT_HEIGHT = 1350
export const STORY_MOMENT_QUOTE_LINES = 8
export const STORY_MOMENT_QUOTE_CHARS = 28
export const STORY_MOMENT_ATTR_CHARS = 36
export const STORY_MOMENT_FILE = "eldoria-story-moment.png"
export const STORY_MOMENT_PUBLIC_HOST = "v0-dungeons-and-dragons-game-silk.vercel.app"
export const STORY_MOMENT_PUBLIC_URL = `https://${STORY_MOMENT_PUBLIC_HOST}`

export interface StoryMomentInput {
  excerpt: string
  campaignTitle: string
  heroName: string
  worldName: string
  reactionLabel?: string
  turnNumber?: number
  isMatureSession: boolean
}

export interface StoryMomentCard {
  lines: string[]
  heroName: string
  campaignTitle: string
  worldName: string
  reactionLabel: string | null
  turnNumber: number | null
  footerHost: string
}

function shareBannedWords(): string[] {
  return [
    ["m", "ature"].join(""),
    ["ns", "fw"].join(""),
    ["18", "+"].join(""),
    ["21", "+"].join(""),
    ["adu", "lt"].join(""),
  ]
}

const ART_LEAK = ["lookvibe", "formatgender", "formatappearance", "__char_meta"]

function stripMarkup(raw: string): string {
  const narration = decodeNarrationMessage(typeof raw === "string" ? raw : "").narration
  return narration
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[*_~`]/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function rejected(stripped: string): boolean {
  if (!stripped) return true
  if (EXPLICIT_SHARE.test(stripped)) return true
  if (quoteShareState({ contentMode: "standard", excerpt: stripped }) === "private") return true
  const lower = stripped.toLowerCase()
  if (shareBannedWords().some((word) => lower.includes(word))) return true
  if (ART_LEAK.some((word) => lower.includes(word))) return true
  return false
}

function wrapLines(text: string, width: number, maxLines: number): string[] {
  const words = text.split(" ").filter(Boolean)
  const lines: string[] = []
  let current = ""
  let index = 0
  while (index < words.length && lines.length < maxLines) {
    const rawWord = words[index]!
    const piece = rawWord.length > width ? `${rawWord.slice(0, Math.max(1, width - 1))}…` : rawWord
    const next = current ? `${current} ${piece}` : piece
    if (next.length <= width) {
      current = next
      index += 1
      continue
    }
    if (current) {
      lines.push(current)
      current = ""
      continue
    }
    lines.push(piece.slice(0, width))
    index += 1
    current = ""
  }
  if (current && lines.length < maxLines) lines.push(current)
  const fitted = lines.slice(0, maxLines)
  const usedWords = fitted.join(" ").replace(/…$/, "").split(" ").filter(Boolean).length
  if (usedWords < words.length && fitted.length > 0) {
    const last = fitted[fitted.length - 1]!
    const room = Math.max(1, width - 1)
    fitted[fitted.length - 1] = `${last.slice(0, room).trimEnd()}…`
  }
  return fitted.filter((line) => line.length > 0 && line.length <= width)
}

function clipAttr(raw: string | undefined, fallback: string | null): string | null {
  const stripped = stripMarkup(raw ?? "")
  if (rejected(stripped)) return fallback
  if (stripped.length <= STORY_MOMENT_ATTR_CHARS) return stripped
  return `${stripped.slice(0, STORY_MOMENT_ATTR_CHARS - 1).trimEnd()}…`
}

function clipTurn(value: number | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  const turn = Math.trunc(value)
  if (turn < 1 || turn > 999) return null
  return turn
}

export function buildStoryMomentCard(input: StoryMomentInput): StoryMomentCard | null {
  if (input.isMatureSession) return null
  const stripped = stripMarkup(input.excerpt)
  if (rejected(stripped)) return null
  const lines = wrapLines(stripped, STORY_MOMENT_QUOTE_CHARS, STORY_MOMENT_QUOTE_LINES)
  if (lines.length === 0) return null
  return {
    lines,
    heroName: clipAttr(input.heroName, "Adventurer") ?? "Adventurer",
    campaignTitle: clipAttr(input.campaignTitle, "Adventure") ?? "Adventure",
    worldName: clipAttr(input.worldName, "Eldoria") ?? "Eldoria",
    reactionLabel: input.reactionLabel ? clipAttr(input.reactionLabel, null) : null,
    turnNumber: clipTurn(input.turnNumber),
    footerHost: STORY_MOMENT_PUBLIC_HOST,
  }
}

export function storyMomentShareText(card: StoryMomentCard): string {
  const lines = [
    ...card.lines,
    card.heroName,
    card.campaignTitle,
    card.worldName,
    card.reactionLabel ?? "",
    card.turnNumber ? `Turn ${card.turnNumber}` : "",
    STORY_MOMENT_PUBLIC_URL,
  ].filter(Boolean)
  return lines.join("\n")
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function storyMomentSvg(input: StoryMomentInput): string | null {
  const card = buildStoryMomentCard(input)
  if (!card) return null
  const quote = card.lines
    .map((line, index) => {
      const y = 280 + index * 56
      return `  <text x="540" y="${y}" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="40">${xmlEscape(line)}</text>`
    })
    .join("\n")
  const reaction = card.reactionLabel
    ? `  <text x="540" y="1000" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(card.reactionLabel)}</text>\n`
    : ""
  const turn = card.turnNumber
    ? `  <text x="540" y="1080" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(`Turn ${card.turnNumber}`)}</text>\n`
    : ""
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${STORY_MOMENT_WIDTH}" height="${STORY_MOMENT_HEIGHT}" viewBox="0 0 ${STORY_MOMENT_WIDTH} ${STORY_MOMENT_HEIGHT}">
  <rect width="${STORY_MOMENT_WIDTH}" height="${STORY_MOMENT_HEIGHT}" fill="#0d0d14"/>
  <rect x="48" y="48" width="984" height="1254" fill="none" stroke="#e4c27a" stroke-width="4"/>
  <text x="540" y="160" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="700">ELDORIA</text>
${quote}
  <text x="540" y="780" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(card.heroName)}</text>
  <text x="540" y="850" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(card.campaignTitle)}</text>
  <text x="540" y="920" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(card.worldName)}</text>
${reaction}${turn}  <text x="540" y="1240" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="28">${STORY_MOMENT_PUBLIC_HOST}</text>
</svg>`
}
```

`clipAttr` calls `rejected`, and `rejected` rejects the empty string. That is why an empty name falls through to the fallback. A banned name also falls through to the fallback. A banned reaction uses fallback `null` and is omitted. Do not call `clipAttr` on the quote body. The quote uses `rejected` once on the whole excerpt, then `wrapLines`.

The `orgasm` assertion stays in the test file. `quoteShareState` returns `"private"` for it. Do not copy that word into `lib/game/story-moment-card.ts`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/story-moment-card.test.ts`

Expected: PASS. If the long `lantern` fixture does not end with `…` or exceeds 28 characters, fix `wrapLines` until every emitted line length is `<= STORY_MOMENT_QUOTE_CHARS` and a quote that does not fit sets the ellipsis on the last line only. Do not raise the character budget to make the test pass.

- [ ] **Step 5: Commit**

```bash
git add lib/game/story-moment-card.ts tests/game/story-moment-card.test.ts
git commit -m "feat: add the PG-13 story moment card builder"
```

---

### Task 2: Share sheet on narration turns

**Files:**
- Create: `components/game/story-moment-share.tsx`
- Modify: `components/hud/narration-panel.tsx`
- Modify: `components/game-board.tsx` (the `NarrationPanel` mount near line 1565, and the props only)
- Test: `tests/game/story-moment-markup.test.ts`

**Interfaces:**
- Consumes: `StoryMomentInput`, `storyMomentSvg`, `storyMomentShareText`, `STORY_MOMENT_WIDTH`, `STORY_MOMENT_HEIGHT`, `STORY_MOMENT_FILE`, `STORY_MOMENT_PUBLIC_URL`, `buildStoryMomentCard` from Task 1.
- Produces: `StoryMomentShare({ input }: { input: StoryMomentInput })`. Renders nothing when `input.isMatureSession` is true or `buildStoryMomentCard(input)` is null. NarrationPanel gains optional `allowStoryShare?: boolean`, `campaignTitle?: string`, `worldName?: string`.

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/story-moment-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("story moment share markup", () => {
  it("shares a 1080 by 1350 png from a narration turn only when the session allows it", () => {
    const share = read("components/game/story-moment-share.tsx")
    expect(share).toMatch(/Share/)
    expect(share).toMatch(/Download PNG/)
    expect(share).toMatch(/min-h-11/)
    expect(share).toMatch(/text-base/)
    expect(share).toMatch(/max-h-\[100dvh\]/)
    expect(share).toMatch(/overflow-x-hidden/)
    expect(share).toMatch(/w-full h-auto max-w-full/)
    expect(share).toMatch(/storyMomentSvg/)
    expect(share).toMatch(/STORY_MOMENT_WIDTH/)
    expect(share).toMatch(/STORY_MOMENT_HEIGHT/)
    expect(share).toMatch(/navigator\.share/)
    expect(share).toMatch(/canShare/)
    expect(share).toMatch(/files:/)
    expect(share).toMatch(/eldoria-story-moment\.png/)
    expect(share).toMatch(/AbortError/)
    expect(share).toMatch(/Story card saved/)
    expect(share).toMatch(/Couldn't build the card/)
    expect(share).toMatch(/isMatureSession/)
    expect(share).toMatch(/buildStoryMomentCard/)
    expect(share).not.toMatch(/<img[^>]+width=\{?1080/)
    expect(share).not.toMatch(/foreignObject|generateText|from "@\/lib\/db"|localStorage/)

    const panel = read("components/hud/narration-panel.tsx")
    expect(panel).toMatch(/allowStoryShare/)
    expect(panel).toMatch(/StoryMomentShare/)
    expect(panel.indexOf("allowStoryShare")).toBeLessThan(panel.indexOf("<StoryMomentShare"))
    expect(panel).toMatch(/isMatureSession:\s*false/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/allowStoryShare=\{initialSession\.content_mode !== "mature" && !nsfwMode\}/)
    expect(board).toMatch(/worldName=\{heroCard\.realmTitle\}/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/story-moment-markup.test.ts`

Expected: FAIL because the share component does not exist.

- [ ] **Step 3: Write the sheet and wire it**

Create `components/game/story-moment-share.tsx` as a client component. Copy the `pngBlob` / `downloadPng` / `isAbortError` shape from `components/game/hero-card-share.tsx` and change the constants to the story-moment ones. Differences from the hero card button:

- Call `buildStoryMomentCard(input)` during render. If `input.isMatureSession` or the card is `null`, `return null`.
- The closed state is a `<button type="button" className="inline-flex min-h-11 items-center rounded-md border border-primary/30 px-3 text-base" aria-label="Share this moment">Share</button>`.
- Open state is a `Sheet` `side="bottom"` with the classes in the layout section. `SheetTitle` is `A moment from the tale`. `SheetDescription` is `Save a picture of this page.`
- On open, build an object URL from `new Blob([svg], { type: "image/svg+xml;charset=utf-8" })` where `svg` is `storyMomentSvg(input)`. Revoke it on close and on unmount. The preview `img` uses that URL, `alt="Story moment preview"`, and `className="w-full h-auto max-w-full"`. If `storyMomentSvg` returns null, render nothing.
- Share button label `Share`. Download button label `Download PNG`. Both `min-h-11 w-full text-base`. Share calls the same file-share path as the hero card with `STORY_MOMENT_FILE`, title `Eldoria`, `text: storyMomentShareText(card)`, `url: STORY_MOMENT_PUBLIC_URL`. Download always uses `downloadPng` and toasts `Story card saved`. A null blob toasts `Couldn't build the card`.

In `NarrationPanelProps` and `EventMessage`, add:

```ts
allowStoryShare?: boolean
campaignTitle?: string
worldName?: string
```

Default `allowStoryShare` to `false`. Inside the narration block, after the `ReadAloudButton` div, compute the turn as the 1-based count of `events` entries with `event_type === "narration"` whose index is `<=` the current index. Pass `events` and `index` into `EventMessage` so that count does not need a second filter of the whole list inside the child. Render:

```tsx
{allowStoryShare ? (
  <div className="mt-3 min-w-0">
    <StoryMomentShare
      input={{
        excerpt: displayMessage,
        campaignTitle: campaignTitle ?? "",
        heroName: currentPlayer?.character_name ?? "",
        worldName: worldName ?? "",
        turnNumber,
        isMatureSession: false,
      }}
    />
  </div>
) : null}
```

Do not render it for any other `event_type`. Do not render it on the streaming paragraph. Do not pass `reactionLabel`.

In `components/game-board.tsx`, on the existing `NarrationPanel` (about line 1565), add:

```tsx
allowStoryShare={initialSession.content_mode !== "mature" && !nsfwMode}
campaignTitle={initialSession.name || ""}
worldName={heroCard.realmTitle}
```

`nsfwMode` and `heroCard` already exist in that component. Do not add a second share button next to `ShareKeepsakeButton`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/story-moment-card.test.ts tests/game/story-moment-markup.test.ts tests/game/hero-card-markup.test.ts`

Expected: PASS. The hero-card markup test must stay green. `Share Hero Card` and `Download story book` are untouched.

- [ ] **Step 5: Commit**

```bash
git add components/game/story-moment-share.tsx components/hud/narration-panel.tsx components/game-board.tsx tests/game/story-moment-markup.test.ts
git commit -m "feat: share a story moment card from narration"
```

---

### Task 3: In-game quick reference

**Files:**
- Create: `lib/game/quick-reference.ts`
- Create: `components/hud/quick-reference-modal.tsx`
- Modify: `components/game/game-header.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Test: `tests/game/quick-reference.test.ts`
- Test: `tests/game/quick-reference-markup.test.ts`

**Interfaces:**
- Consumes: nothing from Tasks 1–2 except that `game-board.tsx` is already touched.
- Produces: `QuickReferenceSection` `{ id: "turn" | "dice" | "journal" | "coop"; title: string; paragraphs: readonly string[] }`, `QUICK_REFERENCE` with those four ids in that order, `QuickReferenceModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void })`. `GameHeader` gains optional `onOpenGuide?: () => void`. `MobileDrawerContent` gains optional `onOpenGuide?: () => void`.

- [ ] **Step 1: Write the failing tests**

Create `tests/game/quick-reference.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { QUICK_REFERENCE } from "@/lib/game/quick-reference"

describe("quick reference", () => {
  it("has four sections about the live controls", () => {
    expect(QUICK_REFERENCE.map((section) => section.title)).toEqual([
      "Playing Your Turn",
      "Dice & Skill Checks",
      "Journal, Notes & Rewind",
      "Co-op & Exporting",
    ])
    const text = QUICK_REFERENCE.map((section) => section.paragraphs.join(" ")).join("\n")
    expect(text).toMatch(/Bold/)
    expect(text).toMatch(/Charming/)
    expect(text).toMatch(/Cautious/)
    expect(text).toMatch(/Tender/)
    expect(text).toMatch(/Witty/)
    expect(text).toMatch(/Tools/)
    expect(text).toMatch(/Dice/)
    expect(text).toMatch(/bookmark/)
    expect(text).toMatch(/25 pages/)
    expect(text).toMatch(/Personal notes/)
    expect(text).toMatch(/Rewind last turn/)
    expect(text).toMatch(/\/join\//)
    expect(text).toMatch(/Download story book/)
    expect(text).toMatch(/Download HTML Book/)
    expect(text).toMatch(/no separate reaction button/)
    expect(text).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/i)
    for (const section of QUICK_REFERENCE) {
      expect(section.paragraphs.length).toBeGreaterThan(0)
      for (const paragraph of section.paragraphs) expect(paragraph.trim().length).toBeGreaterThan(0)
    }
  })
})
```

Create `tests/game/quick-reference-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("quick reference markup", () => {
  it("opens a 100dvh sheet from the header and the mobile tools tab", () => {
    const modal = read("components/hud/quick-reference-modal.tsx")
    expect(modal).toMatch(/How to play/)
    expect(modal).toMatch(/QUICK_REFERENCE/)
    expect(modal).toMatch(/max-h-\[100dvh\]/)
    expect(modal).toMatch(/overflow-x-hidden/)
    expect(modal).toMatch(/overflow-y-auto/)
    expect(modal).toMatch(/min-h-11/)
    expect(modal).toMatch(/Close/)
    expect(modal).toMatch(/break-words/)
    expect(modal).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|mature|adult|nsfw|18\+|21\+/i)

    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/aria-label="Guide"/)
    expect(header).toMatch(/min-h-11 min-w-11/)
    expect(header).toMatch(/onOpenGuide/)

    const drawer = read("components/game/mobile-drawer-content.tsx")
    expect(drawer).toMatch(/>Guide</)
    expect(drawer).toMatch(/onOpenGuide/)
    expect(drawer).toMatch(/min-h-11/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/QuickReferenceModal/)
    expect(board).toMatch(/onOpenGuide/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/quick-reference.test.ts tests/game/quick-reference-markup.test.ts`

Expected: FAIL because `@/lib/game/quick-reference` does not exist.

- [ ] **Step 3: Write the copy, the sheet, and the buttons**

Create `lib/game/quick-reference.ts` with exactly these paragraphs:

```ts
export interface QuickReferenceSection {
  id: "turn" | "dice" | "journal" | "coop"
  title: string
  paragraphs: readonly string[]
}

export const QUICK_REFERENCE: readonly QuickReferenceSection[] = [
  {
    id: "turn",
    title: "Playing Your Turn",
    paragraphs: [
      "Tap a gold choice under the latest scene, or type what you do and send it. Those choices are how you react. There is no separate reaction button.",
      "The Approach row sets the mood of this beat: Bold, Charming, Cautious, Tender, or Witty. Tap the same pill again to clear it.",
      "In a party, wait until the bar says Your turn before you send.",
    ],
  },
  {
    id: "dice",
    title: "Dice & Skill Checks",
    paragraphs: [
      "You roll when the story asks. On a phone, open the menu, choose Tools, then Dice. On a wider screen, use the Dice button in the side menu.",
      "A banner shows the d20 face. A high face helps. A low face changes the scene. You do not roll for every sentence.",
    ],
  },
  {
    id: "journal",
    title: "Journal, Notes & Rewind",
    paragraphs: [
      "Tap the bookmark on a story page to keep it. Open the menu, then Hero, and find Journal. Saved holds 25 pages. Remove one there when it is full.",
      "Personal notes sit in that journal for the adventure owner. Only you can read them. They are not part of the story the party downloads.",
      "Rewind last turn is for a solo adventure you host. It undoes your last choice and the reply. It does not give a turn back. A party does not show it.",
    ],
  },
  {
    id: "coop",
    title: "Co-op & Exporting",
    paragraphs: [
      "Open the menu, then Party, and copy the join link. It starts with /join/ and your adventure id. Friends join free. The host spends the turns.",
      "On the Hero sheet, Download story book saves a text file. Download HTML Book saves a page you can open in a browser. Share Hero Card saves a picture of your hero. On a story page, Share saves a picture of that moment.",
    ],
  },
]
```

Create `components/hud/quick-reference-modal.tsx` as a client component. Use `Sheet` / `SheetContent` / `SheetHeader` / `SheetTitle` from `@/components/ui/sheet`. `SheetTitle` text is `How to play`. Map `QUICK_REFERENCE` to sections with `h2` `className="font-display text-base text-foreground break-words"` and paragraphs `className="text-base text-muted-foreground break-words"`. The scroll body is `className="min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-4"`. The Close button is a native `<button type="button" className="min-h-11 w-full text-base" onClick={() => onOpenChange(false)}>Close</button>`. `SheetContent` uses `side="bottom"` and `className="max-h-[100dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"`.

`GameHeader`: add `onOpenGuide?: () => void`. When it is set, render the `?` button described in the layout section immediately before the `{onMatureChange && (` settings block. The button's `onClick` is `onOpenGuide`.

`MobileDrawerContent`: add `onOpenGuide?: () => void`. Under the tools grid, when `onOpenGuide` is set, render:

```tsx
<button
  type="button"
  className="min-h-11 w-full text-base"
  onClick={() => {
    setMobileDrawerOpen(false)
    onOpenGuide()
  }}
>
  Guide
</button>
```

`GameBoard`: `const [guideOpen, setGuideOpen] = useState(false)`. Render `<QuickReferenceModal open={guideOpen} onOpenChange={setGuideOpen} />` once, next to the header (still inside the main column). Pass `onOpenGuide={() => setGuideOpen(true)}` to `GameHeader` and to `MobileDrawerContent`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/quick-reference.test.ts tests/game/quick-reference-markup.test.ts tests/game/story-moment-markup.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/quick-reference.ts components/hud/quick-reference-modal.tsx components/game/game-header.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/quick-reference.test.ts tests/game/quick-reference-markup.test.ts
git commit -m "feat: add an in-game how to play sheet"
```

---

### Task 4: Public `/worlds` directory

**Files:**
- Create: `lib/seo/worlds-directory.ts`
- Create: `app/worlds/page.tsx`
- Create: `app/worlds/worlds-directory-client.tsx`
- Modify: `lib/seo/json-ld.ts`
- Modify: `components/marketing/realm-article.tsx`
- Modify: `lib/seo/public-routes.ts`
- Modify: `components/legal/site-footer.tsx`
- Modify: `tests/seo/public-routes.test.ts`
- Modify: `tests/seo/realm-article-markup.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/seo/worlds-directory.test.ts`
- Test: `tests/seo/worlds-directory-markup.test.ts`

**Interfaces:**
- Consumes: `WORLD_REALMS` from `@/lib/seo/world-realms`. `serializeJsonLd`, `breadcrumbJsonLd` from `@/lib/seo/json-ld`. `publicPageMetadata`, `siteOriginFromEnv`, `allPublicSitemapPaths` from `@/lib/seo/public-routes`.
- Produces: `WorldDirectoryCard` `{ slug: string; title: string; kicker: string; summary: string; vibeId: string; vibeLabel: string; chronicleHref: string; playHref: string; playLabel: string }`, `WorldDirectoryFilter` `{ id: string; label: string }`, `worldDirectoryCards(): readonly WorldDirectoryCard[]`, `worldDirectoryFilters(cards?: readonly WorldDirectoryCard[]): readonly WorldDirectoryFilter[]`, `filterWorldDirectory(cards: readonly WorldDirectoryCard[], filterId: string): readonly WorldDirectoryCard[]`, `worldsCollectionJsonLd`, `worldsItemListJsonLd`, `worldsBreadcrumbJsonLd`. `breadcrumbJsonLd` gains optional `hub?: { name: string; path: string }`.

- [ ] **Step 1: Write the failing tests**

Create `tests/seo/worlds-directory.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd, worldsBreadcrumbJsonLd, worldsCollectionJsonLd, worldsItemListJsonLd } from "@/lib/seo/json-ld"
import { filterWorldDirectory, worldDirectoryCards, worldDirectoryFilters } from "@/lib/seo/worlds-directory"

describe("worlds directory", () => {
  it("copies the realm catalog in file order and does not rewrite the summary", () => {
    const cards = worldDirectoryCards()
    expect(cards.map((card) => card.slug)).toEqual(WORLD_REALMS.map((realm) => realm.slug))
    for (const [index, card] of cards.entries()) {
      const realm = WORLD_REALMS[index]!
      expect(card.title).toBe(realm.title)
      expect(card.kicker).toBe(realm.kicker)
      expect(card.summary).toBe(realm.summary)
      expect(card.vibeId).toBe(realm.playSlug)
      expect(card.vibeLabel).toBe(realm.playLabel)
      expect(card.playLabel).toBe(realm.ctaLabel)
      expect(card.chronicleHref).toBe(`/world/${realm.slug}`)
      expect(card.playHref).toBe(`/?scenario=${realm.scenarioId}`)
      expect(card.summary).not.toBe(realm.history[0])
    }
  })

  it("builds All Realms plus one pill per vibe, in first-seen order", () => {
    const filters = worldDirectoryFilters()
    expect(filters[0]).toEqual({ id: "all", label: "All Realms" })
    expect(filters.slice(1).map((filter) => filter.id)).toEqual([
      "gothic-romance",
      "coop-rpg",
      "fantasy-romance",
      "solo-rpg",
      "cozy-fantasy",
      "dark-fantasy",
    ])
    expect(filters.slice(1).map((filter) => filter.label)).toEqual([
      "Gothic romance",
      "Co-op RPG online",
      "Fantasy romance",
      "Solo tabletop RPG",
      "Cozy fantasy",
      "Dark fantasy",
    ])
    const cards = worldDirectoryCards()
    expect(filterWorldDirectory(cards, "all")).toHaveLength(6)
    expect(filterWorldDirectory(cards, "nope")).toHaveLength(6)
    expect(filterWorldDirectory(cards, "cozy-fantasy").map((card) => card.slug)).toEqual(["briarwood-mystery"])
  })

  it("emits collection, item list, and breadcrumb JSON-LD", () => {
    const origin = "https://eldoria.app"
    const cards = worldDirectoryCards()
    const collection = worldsCollectionJsonLd({ origin, name: "Realms of Eldoria", description: "Read a chronicle or start a story." })
    expect(collection["@type"]).toBe("CollectionPage")
    expect(collection.url).toBe(`${origin}/worlds`)
    const list = worldsItemListJsonLd({ origin, cards })
    expect(list["@type"]).toBe("ItemList")
    expect(list.itemListElement).toHaveLength(6)
    expect(list.itemListElement[0]).toMatchObject({ position: 1, name: "The Sunken Court", url: `${origin}/world/sunken-court` })
    const crumb = worldsBreadcrumbJsonLd({ origin })
    expect(crumb.itemListElement.map((item) => item.name)).toEqual(["Eldoria", "Worlds"])
    expect(crumb.itemListElement[1]?.item).toBe(`${origin}/worlds`)
    const lore = breadcrumbJsonLd({ origin, slug: "llerivalen", title: "Llerivalen" })
    expect(lore.itemListElement[1]).toMatchObject({ name: "World", item: `${origin}/world` })
    const realm = breadcrumbJsonLd({
      origin,
      slug: "sunken-court",
      title: "The Sunken Court",
      hub: { name: "Worlds", path: "/worlds" },
    })
    expect(realm.itemListElement[1]).toMatchObject({ name: "Worlds", item: `${origin}/worlds` })
    expect(realm.itemListElement[2]?.item).toBe(`${origin}/world/sunken-court`)
  })
})
```

Create `tests/seo/worlds-directory-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"
import { allPublicSitemapPaths } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("worlds directory markup", () => {
  it("is a static page with filters, both links, and no horizontal scroll", () => {
    const page = read("app/worlds/page.tsx")
    expect(page).toMatch(/publicPageMetadata/)
    expect(page).toMatch(/path:\s*"\/worlds"/)
    expect(page).toMatch(/serializeJsonLd/)
    expect(page).toMatch(/worldsCollectionJsonLd/)
    expect(page).toMatch(/worldsItemListJsonLd/)
    expect(page).toMatch(/worldsBreadcrumbJsonLd/)
    expect(page).toMatch(/dynamic = "force-static"/)
    expect(page).not.toMatch(/use client/)
    const client = read("app/worlds/worlds-directory-client.tsx")
    expect(client).toMatch(/All Realms/)
    expect(client).toMatch(/aria-pressed/)
    expect(client).toMatch(/min-h-11/)
    expect(client).toMatch(/flex flex-wrap/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/chronicleHref/)
    expect(client).toMatch(/Read chronicle/)
    expect(client).toMatch(/playHref/)
    expect(client).toMatch(/href="\/pricing"/)
    expect(client).toMatch(/Questions/)
    expect(client).toMatch(/Pricing/)
    expect(client).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(allPublicSitemapPaths()).toContain("/worlds")
    expect(read("components/legal/site-footer.tsx")).toMatch(/href: "\/worlds", label: "Worlds"/)
    expect(read("components/marketing/realm-article.tsx")).toMatch(/href="\/worlds"/)
  })
})
```

In `tests/seo/public-routes.test.ts`, insert `"/worlds",` immediately after `"/world",` in the expected array.

In `tests/seo/realm-article-markup.test.ts`, inside the first test, add:

```ts
expect(article).toMatch(/href="\/worlds"/)
expect(article).toMatch(/>Worlds</)
```

In `tests/lib/copy-lint.test.ts`, add this test before the closing of the `describe` block:

```ts
it("keeps the worlds directory and the how-to-play copy free of banned wording", () => {
  const files = [
    "app/worlds/page.tsx",
    "app/worlds/worlds-directory-client.tsx",
    "lib/seo/worlds-directory.ts",
    "lib/game/quick-reference.ts",
    "components/hud/quick-reference-modal.tsx",
  ]
  const banned = /mature|adult|nsfw|erotica|18\+|21\+/i
  for (const rel of files) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(banned)
  }
})
```

Do not add `lib/game/story-moment-card.ts` or `components/game/story-moment-share.tsx` to that list. The builder's parameter is named `isMatureSession`, and the board gate compares `content_mode` to the mature string. Those files are covered by `tests/game/story-moment-card.test.ts` instead.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/seo/worlds-directory.test.ts tests/seo/worlds-directory-markup.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts`

Expected: FAIL because `lib/seo/worlds-directory.ts` and `app/worlds/page.tsx` do not exist, and `PUBLIC_SITEMAP_PATHS` does not yet contain `/worlds`.

- [ ] **Step 3: Implement the directory**

Create `lib/seo/worlds-directory.ts`:

```ts
import { WORLD_REALMS } from "@/lib/seo/world-realms"

export interface WorldDirectoryCard {
  slug: string
  title: string
  kicker: string
  summary: string
  vibeId: string
  vibeLabel: string
  chronicleHref: string
  playHref: string
  playLabel: string
}

export interface WorldDirectoryFilter {
  id: string
  label: string
}

export function worldDirectoryCards(): readonly WorldDirectoryCard[] {
  return WORLD_REALMS.map((realm) => ({
    slug: realm.slug,
    title: realm.title,
    kicker: realm.kicker,
    summary: realm.summary,
    vibeId: realm.playSlug,
    vibeLabel: realm.playLabel,
    chronicleHref: `/world/${realm.slug}`,
    playHref: `/?scenario=${realm.scenarioId}`,
    playLabel: realm.ctaLabel,
  }))
}

export function worldDirectoryFilters(cards: readonly WorldDirectoryCard[] = worldDirectoryCards()): readonly WorldDirectoryFilter[] {
  const seen = new Set<string>()
  const filters: WorldDirectoryFilter[] = [{ id: "all", label: "All Realms" }]
  for (const card of cards) {
    if (seen.has(card.vibeId)) continue
    seen.add(card.vibeId)
    filters.push({ id: card.vibeId, label: card.vibeLabel })
  }
  return filters
}

export function filterWorldDirectory(cards: readonly WorldDirectoryCard[], filterId: string): readonly WorldDirectoryCard[] {
  if (filterId === "all" || !cards.some((card) => card.vibeId === filterId)) return [...cards]
  return cards.filter((card) => card.vibeId === filterId)
}
```

In `lib/seo/json-ld.ts`, change `breadcrumbJsonLd` to:

```ts
export function breadcrumbJsonLd(input: {
  origin: string
  slug: string
  title: string
  hub?: { name: string; path: string }
}) {
  const origin = input.origin.replace(/\/$/, "")
  const hub = input.hub ?? { name: "World", path: "/world" }
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem", position: 2, name: hub.name, item: `${origin}${hub.path}` },
      { "@type": "ListItem", position: 3, name: input.title, item: `${origin}/world/${input.slug}` },
    ],
  }
}
```

Add these three functions in the same file. Keep them free of banned substrings. Use `serializeJsonLd` at the call site, not `JSON.stringify`, in the page.

```ts
export function worldsCollectionJsonLd(input: { origin: string; name: string; description: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CollectionPage" as const,
    name: input.name,
    description: input.description,
    url: `${origin}/worlds`,
    isPartOf: { "@type": "WebSite" as const, name: "Eldoria", url: origin },
  }
}

export function worldsItemListJsonLd(input: {
  origin: string
  cards: readonly { title: string; chronicleHref: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "ItemList" as const,
    itemListElement: input.cards.map((card, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: card.title,
      url: `${origin}${card.chronicleHref}`,
    })),
  }
}

export function worldsBreadcrumbJsonLd(input: { origin: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "BreadcrumbList" as const,
    itemListElement: [
      { "@type": "ListItem" as const, position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem" as const, position: 2, name: "Worlds", item: `${origin}/worlds` },
    ],
  }
}
```

Create `app/worlds/page.tsx` as a server component. `export const dynamic = "force-static"`. Metadata:

```ts
export const metadata = publicPageMetadata({
  title: "Realms of Eldoria",
  path: "/worlds",
  description: "Read an Eldoria realm chronicle or start that story in the browser.",
})
```

Render `PublicShell` with `title="Realms"` and `kicker="Places to begin"`. Inside it, three `<script type="application/ld+json">` tags whose `__html` is `serializeJsonLd(...)` for the collection, the item list, and the breadcrumb. Then `<WorldsDirectoryClient cards={worldDirectoryCards()} filters={worldDirectoryFilters()} />`. Collection `name` is `Realms of Eldoria`. Collection `description` is the same sentence as the metadata description.

Create `app/worlds/worlds-directory-client.tsx` with `"use client"`. State is `useState("all")`. The filter row is `role="group"` `aria-label="Realm vibe"` `className="flex flex-wrap gap-2 min-w-0"`. Each filter is a `<button type="button" aria-pressed={active === filter.id} className="min-h-11 px-3 text-base rounded-full border">` with `filter.label`. The active pill adds `border-primary`. Cards come from `filterWorldDirectory(cards, active)`. Each card is an `<article className="min-w-0 max-w-full overflow-x-hidden space-y-1">` with the title (`break-words`), the kicker, and the summary (`break-words`). Two links: `href={card.chronicleHref}` text `Read chronicle`, and `href={card.playHref}` text `{card.playLabel}`. Both `className="inline-flex min-h-11 items-center text-primary break-words"`. If the filtered list is empty, one paragraph: `No realms in this row.` Under the list, two more links, both `min-h-11`: `Questions` → `/pricing`, and `Pricing` → `/pricing`. The client root is `className="min-w-0 max-w-full space-y-4 overflow-x-hidden"`.

In `components/marketing/realm-article.tsx`, pass `hub: { name: "Worlds", path: "/worlds" }` into `breadcrumbJsonLd`. Before the summary paragraph, add:

```tsx
<nav aria-label="Breadcrumb" className="min-w-0">
  <Link href="/worlds" className="inline-flex min-h-11 items-center text-primary hover:underline break-words">
    Worlds
  </Link>
</nav>
```

Leave `LoreArticle` and `app/world/[slug]/page.tsx` lore branch on the default hub.

In `lib/seo/public-routes.ts`, insert `"/worlds",` immediately after `"/world",` in `PUBLIC_SITEMAP_PATHS`.

In `components/legal/site-footer.tsx`, insert `{ href: "/worlds", label: "Worlds" },` immediately after the World entry.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/seo/worlds-directory.test.ts tests/seo/worlds-directory-markup.test.ts tests/seo/public-routes.test.ts tests/seo/realm-article-markup.test.ts tests/lib/copy-lint.test.ts tests/game/story-moment-card.test.ts tests/game/story-moment-markup.test.ts tests/game/quick-reference.test.ts tests/game/quick-reference-markup.test.ts`

Expected: PASS.

Then run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three succeed. If `pnpm typecheck` reports the new `hub` field as a break at a call site, that call site was relying on the old two-level crumb. Only `RealmArticle` should pass `hub`. Lore keeps the default.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/worlds-directory.ts lib/seo/json-ld.ts lib/seo/public-routes.ts app/worlds/page.tsx app/worlds/worlds-directory-client.tsx components/marketing/realm-article.tsx components/legal/site-footer.tsx tests/seo/worlds-directory.test.ts tests/seo/worlds-directory-markup.test.ts tests/seo/public-routes.test.ts tests/seo/realm-article-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add a public worlds directory"
```

---

## Spec coverage

| Requirement | Task |
| --- | --- |
| SVG builder, strip, wrap, escape, 1080×1350, Eldoria colors | Task 1 |
| `isMatureSession` returns null before the excerpt is used | Task 1 |
| PG-13 excerpt filter via `EXPLICIT_SHARE`, banned fragments, and `quoteShareState` | Task 1 |
| Share button hidden on mature sessions, including the first paint | Task 2 |
| Preview sheet, `navigator.share` file, PNG download, AbortError | Task 2 |
| 44px Share on narration turns only | Task 2 |
| Four quick-reference sections tied to live controls | Task 3 |
| Guide control in the header and the mobile tools tab | Task 3 |
| Escape, backdrop, `100dvh`, no horizontal overflow | Task 3 |
| Directory derived from `WORLD_REALMS`, vibe pills, chronicle plus quick-start | Task 4 |
| `CollectionPage`, `ItemList`, `BreadcrumbList`, `serializeJsonLd` | Task 4 |
| `/worlds` in `PUBLIC_SITEMAP_PATHS` so `app/sitemap.ts` picks it up | Task 4 |
| Footer `Worlds` link | Task 4 |
| Realm breadcrumb and visible link back to `/worlds` | Task 4 |
| Copy-lint on the three worlds files, plus the guide copy | Task 4 |
| No SQL, no new LLM call, no new dependency | All tasks |

## Out of scope

- Emoji or persisted reactions, and any `event_reactions` table.
- A new `/faq` page. Questions link to `/pricing`.
- Changing `/world`, lore pages, the hero card, the keepsake share, or Settings → How to Play.
- Uploading the PNG, or putting a session id on it.

## Self-review

- Spec items above each have a task. The mature gate is in the builder and in the button mount, so a mature session cannot export branded art even if a caller builds a card by hand.
- `StoryMomentInput.isMatureSession` is required and is the same name in the builder, the share component, and the narration mount (`false` only inside the `allowStoryShare` branch).
- `worldDirectoryCards` field names match the markup test (`chronicleHref`, `playHref`, `playLabel`) and the JSON-LD item URL uses `chronicleHref`.
- `breadcrumbJsonLd` default hub stays `World` / `/world`. Only the realm article passes `Worlds` / `/worlds`.
- No step says TBD. The `/faq` absence is an explicit decision, not an open question.

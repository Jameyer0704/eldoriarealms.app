# Wave 16 — Story Search, Quick-Glance Prefill, and Pricing FAQ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a player search the loaded story and jump to a turn, prefill the composer from an item or spell without sending a turn, and give `/pricing` a mobile comparison plus a PG-13 turns FAQ with `FAQPage` JSON-LD.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure substring search over the messages already on the board, a journal panel, and a scroll-and-highlight on the existing event node. Batch 2 is a pure selector over `story_memory`, inventory, and the spell names the board already parsed, rendered as a strip that calls Wave 15's `prefillCompanionPrompt`. Batch 3 reads `PLANS`, `FREE_DAILY_AI_TURNS`, `TURN_PACK`, `tierLimits("free")`, and the player-referral constants, then renders a stacked comparison, a `<details>` FAQ, and one sanitized `FAQPage` script. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only), existing `faqPageJsonLd` and `serializeJsonLd` in `lib/seo/json-ld.ts`, existing `PLANS` / `catalog.json` in `lib/billing/plans.ts`, existing `prefillCompanionPrompt` in `components/game-board.tsx`, existing `decodeNarrationMessage` in `lib/game/dm-choices.ts`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `0b5e7c7` (`Wave 15: Companion Codex, PG-13 Hero Card share & iPhone draft/retry recovery (#75)`). The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing `app/pricing/page.tsx`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `app/pricing/page.tsx` stays a server component. Do not add `"use client"` to it. `params` are not involved. `export const dynamic = "force-dynamic"` stays.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` (and `min-w-[44px]` when it is an icon button). New text inputs use `text-base` and do not use `@/components/ui/input`, because that component appends `md:text-sm` (14px), which makes iOS Safari zoom when the phone is wide enough to hit the `md` breakpoint. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. The game shell stays `max-w-[100vw] overflow-x-hidden`. The pricing page root gains `overflow-x-hidden`. Horizontal scrolling is allowed only inside the quick-glance pill scroller and, at `md+`, inside the comparison table wrapper. No `whitespace-nowrap` on a label that must fit at 375px. No `maximumScale`. No `userScalable: false`. No new `position: fixed` bar.
- Mature Mode is never mentioned on `/pricing`, in the new FAQ, in JSON-LD, or in the new source files listed in the copy-lint checklist. The banned substrings for those files are `mature`, `adult`, `nsfw`, `18+`, and `21+` (case-insensitive). Do not add `components/game-board.tsx`, `components/hud/journal-panel.tsx`, `components/hud/narration-panel.tsx`, `components/game/game-sidebar.tsx`, or `components/game/mobile-drawer-content.tsx` to `PUBLIC_MARKETING_SURFACES`.
- Zero new paid services. Zero new SQL files. Search reads the loaded `GameEvent[]`. Quick glance reads memory, inventory, and `playerSpells` already in React state. FAQ numbers come from the billing catalog modules. No `generateText`. No `fetch` from the new modules. No Stripe Price id in the FAQ.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. The verification command is `pnpm typecheck && pnpm test && pnpm build`.
- Do not invent plan names, prices, or turn counts. The live catalog is `lib/billing/catalog.json`, exposed as `PLANS`, `FREE_DAILY_AI_TURNS`, and `TURN_PACK`. Annual price is `plan.annualPriceUsd` (10× monthly via `annualListPriceUsd`). Do not copy the retired design numbers (Basic 500, Medium 1500, Advanced 4000, free 25, unlimited).
- `prefillCompanionPrompt` stays the only composer writer for prefill. Do not rename it. Do not add a dependency to its `[]` array. Do not call `handleSendAction`, `handleCastSpell`, `handleUseItem`, or `consumeInventoryItem` from quick glance.
- The journal tab list stays `grid-cols-4`. Do not add a fifth tab. `tests/game/companion-codex-markup.test.ts` asserts that class and the shape of `prefillCompanionPrompt`.

## Locked decisions

1. **Search is a substring, not a regex.** `query` is trimmed, sliced to 80 characters, and lowercased. The match uses `indexOf` / `slice` comparison. Never pass the query to `RegExp`. A query whose `toLowerCase()` length differs from its original length returns no hits (index safety). Empty and whitespace queries return no hits for every chip, including Bookmarked. The Saved tab already lists bookmarks.
2. **One hit per message, newest window, newest first.** Only the last 400 loaded messages are scanned (`TRANSCRIPT_SCAN_CAP`). At most 40 hits are returned (`TRANSCRIPT_MATCH_CAP`). When either cap drops a hit, `truncated` is true. Display order is newest first. A second match inside one message is ignored.
3. **Narration search text is the visible narration.** `decodeNarrationMessage(message).narration` is the haystack for `event_type === "narration"`. The `__choices__:` suffix is not searchable. Every other event type searches `message` as stored. The hit still points at `event.id`.
4. **Chips filter before the substring.** `all` keeps every scanned message. `narration` keeps `event_type === "narration"`. `actions` ("My Actions") keeps `event_type === "player_action"` whose `playerId === currentPlayerId`. A null `playerId` is not mine. `dice` keeps `event_type === "dice_roll"`. `bookmarked` keeps ids in `bookmarkedIds`. `combat`, `system`, `loot`, and `level_up` appear only under All.
5. **Snippets are three strings, rendered as React text.** `before`, `match`, and `after`. `match` preserves the original casing. Radius is 42 characters on each side. A leading or trailing ellipsis character `…` is included only when that side was cut. Indices are clamped to `[0, text.length]`. Do not use `dangerouslySetInnerHTML` in the search panel, the highlight, or the FAQ JSON-LD path except the existing `serializeJsonLd` script pattern.
6. **Search lives in the journal header, on both shells.** A `Search` button sits beside `Recap` in a two-column grid. Opening it shows `TranscriptSearchPanel` inside the journal card. Desktop sidebar and the mobile drawer both mount `JournalPanel`, so both get search. Do not add a search field to `GameHeader`. The header is already full at 375px.
7. **Jump closes the drawer, scrolls the node, and rings it for 1800ms.** The board handler sets `returnFocusToComposer.current = false` before `setMobileDrawerOpen(false)`, then stores `{ id, token }`. An effect finds `[data-message-id="…"]` and calls `scrollIntoView({ behavior: "smooth", block: "center" })`. `prefers-reduced-motion: reduce` uses `behavior: "auto"`. The ring class is `ring-2 ring-primary/60`. The timer is cleared on cleanup and on unmount. Repeating the same id still jumps because `token` changes. Do not set `returnFocusToComposer` to true on a search jump. That flag belongs to `prefillCompanionPrompt`, and the drawer `onCloseAutoFocus` would steal focus to the composer.
8. **The event node gains `data-message-id` and a DOM id.** On the outer `div` of `EventMessage` in `components/hud/narration-panel.tsx`: `data-message-id={event.id}` and `id={\`story-message-${event.id}\`}`. Optimistic rows already use `id: "optimistic-pending"` inside `displayEvents`. They are searchable. They are not persisted.
9. **Quick glance never sends.** Item template is exactly `I use ${name} to ` (trailing space). Spell template is exactly `I cast ${name} at ` (trailing space). Tapping a pill calls `prefillCompanionPrompt(prefill)`, which already does `setPlayerAction`, closes the drawer, and focuses `inputRef` twice. The existing draft effect at `components/game-board.tsx` (the `useEffect` that calls `saveComposerDraft` on `playerAction`) persists that text. Do not add a second setter. `handleCastSpell` remains `handleSendAction(\`I cast ${spell}!\`)` for the spellbook. Do not point the strip at it. `handleUseItem` remains `consumeInventoryItem`. Do not point the strip at it.
10. **Six pills, quest line separate.** `QUICK_GLANCE_CAP` is 6. The quest line does not consume a slot. Fill slots in this order, skipping anything already added: equipped items with `quantity > 0`, then `item_type` `potion` or `consumable` with `quantity > 0`, then known spells, then every other named item with `quantity > 0`. Spells sit ahead of generic gear so a full pack does not hide magic. Dedupe items by `id`. Dedupe spells by trimmed lower-case name, keeping the first spelling. Skip empty names, `quantity <= 0`, and non-strings. Inserted names are collapsed whitespace, control characters removed, max 48 characters, cut on a space when one exists after index 24. Quest sort matches the journal: active only, `main` before `side`, then `title.localeCompare`. First quest wins. Objective is the first `done !== true` objective, else the last objective. Line is `${title} — ${objective}` collapsed and capped at 96 characters. No active quest means `quest: null`. No quest and no actions means the strip renders `null`.
11. **The strip is one contained scroller above the approach pills.** Inside the composer column `max-w-3xl mx-auto w-full min-w-0 space-y-2`, after the offline/retry status and before `D20RollBanner`. Outer wrapper `min-w-0 max-w-full overflow-x-hidden`. Pill row `flex gap-2 overflow-x-auto min-w-0 max-w-full`. Pills are `min-h-[44px] shrink-0 rounded-full px-3 text-base`. A `Quick glance` toggle (`aria-expanded`, `min-h-[44px]`, `text-base`) defaults open. The quest line is a `<p>`, not a button. Pills are disabled when `isSending || isInitializing || muted || isWaitingForRoll`.
12. **Comparison numbers come from one function.** `pricingComparison()` reads `PLANS`, `FREE_DAILY_AI_TURNS`, and `tierLimits("free")`. The free column is a label, not a Stripe plan. Its price cell is the word `Free`. Its turn cell is `${FREE_DAILY_AI_TURNS}/day`. Paid turn cells are `${plan.aiTurnsPerMonth.toLocaleString()}/mo`. Paid prices are `$${plan.priceUsd}/mo` and `$${plan.annualPriceUsd}/yr`. Booleans stay `Yes` and `—`. Rollover stays `${n}%` or `—`, matching today's `formatCompareCell`. Delete the local `COMPARE_ROWS` / `formatCompareCell` in `pricing-client.tsx` after the shared component replaces that table. Remove `min-w-[640px]`.
13. **Mobile comparison is cards. `md+` is the table.** Cards use `md:hidden`. The table wrapper uses `hidden md:block` and may use `overflow-x-auto` on itself. The page root uses `overflow-x-hidden`. Card rows are definition lists, not a second set of prices.
14. **Five FAQ answers, one array, two renderings.** `pricingFaqs()` is the only copy. `PricingFaq` renders it. `app/pricing/page.tsx` passes the same objects to `faqPageJsonLd` and to `PricingClient`. Do not write a second FAQ sentence in the client. Visible question text and JSON-LD `name` are the same string.
15. **FAQ facts are the ones already shipped.** Free daily turns: `FREE_DAILY_AI_TURNS` (catalog `12`). Friend bonus: `PLAYER_REFERRAL_BONUS_TURNS` (`5`) for each person, capped by `PLAYER_REFERRAL_MONTHLY_CAP` (`3`) friends a month, and a self-invite grants nothing (`decidePlayerReferralGrant`). Guest campaigns stay in the browser until login; an account keeps them on that login (`SaveStoryBanner`, `saveStorySignupHref`). Cancel goes through Account → `Cancel Subscription` → `authClient.subscription.cancel({ returnUrl: "/account" })`, which redirects to the Stripe billing portal. Access lasts through the paid period, then the free daily allowance. Co-op: `billableUserId` bills the owner when `seatedPlayers > 1` and `ownerUserId` is set; otherwise the actor pays. The in-game sentence `PARTY_HOST_OUT_OF_TURNS` is included verbatim. Do not describe age gates, content mode, or refunds.
16. **JSON-LD is the existing helper.** `faqPageJsonLd` already returns `@type: "FAQPage"`. Run it through `serializeJsonLd` (`JSON.stringify(data).replace(/</g, "\\u003c")`). One script on `/pricing`. Do not add `aggregateRating`. Do not add an `offers` block with a made-up price. Do not edit `audienceJsonLd`.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/transcript-search.ts` | Create | Pure search, snippet, caps, filter ids. |
| `components/game/transcript-search-panel.tsx` | Create | Input, chips, count, result buttons. |
| `components/hud/journal-panel.tsx` | Modify | Search toggle beside Recap. Still four tabs. |
| `components/hud/narration-panel.tsx` | Modify | `data-message-id`, highlight ring. |
| `components/game/game-sidebar.tsx` | Modify | Forward search props. Keep `CompanionCodex` after `CompanionsPanel`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Forward search props. Same companion order. |
| `components/game-board.tsx` | Modify | Jump handler, highlight timer, pass `displayEvents`. Mount the strip. Do not edit the body of `prefillCompanionPrompt`. |
| `lib/game/quick-glance.ts` | Create | Pure quest line, item/spell pills, templates. |
| `components/game/quick-glance-strip.tsx` | Create | Collapsible strip and pill scroller. |
| `lib/pricing/faq.ts` | Create | FAQ array and comparison model from live billing exports. |
| `components/marketing/pricing-faq.tsx` | Create | `<details>` accordion. |
| `components/marketing/pricing-compare.tsx` | Create | Cards below `md`, table at `md+`. |
| `app/pricing/page.tsx` | Modify | Build FAQs once, emit JSON-LD, pass them through. |
| `app/pricing/pricing-client.tsx` | Modify | Replace the wide table. Render compare + FAQ. `overflow-x-hidden`. |
| `tests/lib/copy-lint.test.ts` | Modify | New public files must exist and stay clean. |
| `tests/game/transcript-search.test.ts` | Create | Pure search cases. |
| `tests/game/transcript-search-markup.test.ts` | Create | DOM id, tap targets, no HTML injection. |
| `tests/game/quick-glance.test.ts` | Create | Templates, cap, quest order. |
| `tests/game/quick-glance-markup.test.ts` | Create | Prefill reuse, no send. |
| `tests/pricing/faq.test.ts` | Create | Catalog numbers, PG-13, referral and co-op facts. |
| `tests/pricing/pricing-markup.test.ts` | Create | Mobile cards, FAQ trigger, page overflow. |
| `tests/pricing/pricing-jsonld.test.ts` | Create | `FAQPage` + `serializeJsonLd` on `/pricing`. |

## Verified contracts (do not rename)

These symbols exist on `main` at `0b5e7c7`.

```ts
// lib/types.ts
export interface GameEvent {
  id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  player_id: string | null
}
export interface InventoryItem {
  id: string
  item_name: string
  item_type: string
  quantity: number
  is_equipped: boolean
}

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }

// lib/game/story-memory.ts
export interface StoryMemoryQuest {
  id: string
  title: string
  kind: "main" | "side"
  objectives: { id: string; text: string; done: boolean }[]
  status: "active" | "complete"
}
export interface StoryMemory { quests: StoryMemoryQuest[]; bookmarks?: { eventId: string }[] }

// lib/game/story-bookmarks.ts
export interface StoryBookmark { eventId: string; excerpt: string; contentMode: "standard" | "mature" }
// Do not print contentMode. Do not import this module from lib/pricing/faq.ts.

// lib/billing/catalog.json — source of truth for the numbers below
// freeDailyTurns: 12
// Torchlight pack: 35 turns, $6 once
// Adventurer (basic): $22/mo, annual $220, 200 turns, 0 images, 0 portraits, 3 saved, 2 slots, 700 memory, 0% rollover
// Hero (medium, featured): $45/mo, annual $450, 450 turns, 28 images, 4 portraits, 8 saved, 4 slots, 1400 memory, 0% rollover
// Legend (advanced): $72/mo, annual $720, 720 turns, 55 images, 10 portraits, 16 saved, 6 slots, 2200 memory, 10% rollover, premium voices
// Sovereign (max): $120/mo, annual $1200, 1100 turns, 90 images, 20 portraits, 32 saved, 10 slots, 4000 memory, 25% rollover, priority DM, premium voices

// lib/billing/plans.ts
export const FREE_DAILY_AI_TURNS: number
export const PLANS: Plan[] // priceUsd, annualPriceUsd, aiTurnsPerMonth, name, limits
export const TURN_PACK: { name: string; turns: number; priceUsd: number; blurb: string }

// lib/billing/tier-limits.ts
export function tierLimits(tier: Tier): TierLimitProfile
// free: savedAdventures 1, characterSlots 1, storyMemoryChars 500, images 0, portraits 0, rollover 0

// lib/billing/cost.ts
export const ANNUAL_MONTHS_BILLED = 10
export function annualListPriceUsd(monthlyUsd: number): number // monthly * 10
// Do not import lib/billing/cost.ts from lib/pricing/faq.ts. That file's comments name mature narration.

// lib/growth/player-referral-math.ts
export const PLAYER_REFERRAL_BONUS_TURNS = 5
export const PLAYER_REFERRAL_MONTHLY_CAP = 3

// lib/billing/party-quota.ts
export function billableUserId(input: {
  actorUserId: string
  ownerUserId: string | null
  seatedPlayers: number
}): string // seatedPlayers > 1 && ownerUserId ? owner : actor

// lib/game/party-gate.ts
export const PARTY_HOST_OUT_OF_TURNS = "The host is out of party turns for now."
// Import only this constant into the FAQ. Do not quote JOIN_AGE_GATE_MESSAGE.

// lib/seo/json-ld.ts
export function faqPageJsonLd(faqs: readonly { question: string; answer: string }[]): {
  "@context": string
  "@type": "FAQPage"
  mainEntity: { "@type": "Question"; name: string; acceptedAnswer: { "@type": "Answer"; text: string } }[]
}
export function serializeJsonLd(data: unknown): string

// components/game-board.tsx — keep this callback byte-for-byte in spirit.
// tests/game/companion-codex-markup.test.ts matches this shape:
const prefillCompanionPrompt = useCallback((prompt: string) => {
  returnFocusToComposer.current = true
  setPlayerAction(prompt)
  setMobileDrawerOpen(false)
  inputRef.current?.focus()
  requestAnimationFrame(() => {
    inputRef.current?.focus()
  })
}, [])
// The markup test fails if the callback body contains handleSendAction, streamTurn, or fetch(.
// It also requires journal-panel.tsx to keep grid-cols-4,
// and both shells to render CompanionCodex after CompanionsPanel via onSpeak={onSpeakCompanion}.

// components/ui/input.tsx includes `md:text-sm`. Do not use it for the story search field.
```

Catalog perk strings already on `/pricing` ("200 AI story turns each month", "1,100 AI turns") are display copy in `catalog.json`. The FAQ repeats the numeric fields, not a rewritten perk list. Do not edit `catalog.json`.

## Mobile Safari checks

Run these as source assertions in the markup tests, and as a manual pass if a browser is available. Vitest has no jsdom, so the manual pass is the implementation PR's browser check, not a new dependency.

- Search input is a native `<input type="text">` with `text-base`, `min-h-[44px]`, `w-full`, `min-w-0`, `inputMode="search"`, `enterKeyHint="search"`, `autoComplete="off"`, `aria-label="Search story"`. No `md:text-sm`.
- Clear control is `type="button"`, `min-h-[44px]`, `min-w-[44px]`, `aria-label="Clear search"`.
- Filter chips and result buttons are `min-h-[44px]`. Chips use `flex flex-wrap gap-2` inside `min-w-0 max-w-full overflow-x-hidden`. They do not sit in a `whitespace-nowrap` row.
- Result text uses `break-words` and `min-w-0`.
- Quick-glance pills scroll inside `overflow-x-auto` on the pill row only. The composer column keeps `min-w-0 max-w-full`. The page shell keeps `overflow-x-hidden`.
- FAQ `<summary>` is `min-h-[44px] text-base` and `list-none` with the marker hidden (`[&::-webkit-details-marker]:hidden`).
- Pricing root is `min-h-dvh overflow-x-hidden`. Comparison cards are `md:hidden`. The table is `hidden md:block`. There is no `min-w-[640px]`.
- Composer keeps `pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]` and `safe-area-inset-x`. Do not remove them. The new strip sits inside that bar, in normal flow.

## Copy-lint checklist

`tests/lib/copy-lint.test.ts` already walks `app/pricing`, `components/billing`, and `components/marketing` for `/mature|nsfw/i`, and lists `app/pricing/page.tsx` plus `lib/seo/json-ld.ts` in `PUBLIC_MARKETING_SURFACES` for `/mature|nsfw|21\+/i`. That walk will cover `components/marketing/pricing-faq.tsx` and `components/marketing/pricing-compare.tsx` once they exist. It will not cover `lib/pricing/faq.ts`. Add an explicit test (Task 6) so these files exist and stay free of `/mature|adult|nsfw|18\+|21\+/i`:

- `lib/pricing/faq.ts`
- `components/marketing/pricing-faq.tsx`
- `components/marketing/pricing-compare.tsx`
- `app/pricing/page.tsx`
- `app/pricing/pricing-client.tsx`
- `lib/seo/json-ld.ts` (do not add the banned words while touching nothing else in this file; the implementation does not need to edit `json-ld.ts` unless a test import requires it — prefer not to edit it)

Also assert the in-game files below do not contain those banned words, in their own markup tests (they are not public marketing surfaces):

- `lib/game/transcript-search.ts`
- `components/game/transcript-search-panel.tsx`
- `lib/game/quick-glance.ts`
- `components/game/quick-glance-strip.tsx`

Do not put the word `mature` in a comment in any of those files. Bookmark `contentMode` stays inside `lib/game/story-bookmarks.ts`.

---

### Task 1: Transcript search engine

**Files:**
- Create: `lib/game/transcript-search.ts`
- Test: `tests/game/transcript-search.test.ts`

**Interfaces:**
- Consumes: `decodeNarrationMessage` from `lib/game/dm-choices.ts`.
- Produces: the exports below. Task 2 imports them.

```ts
export const TRANSCRIPT_QUERY_MAX = 80
export const TRANSCRIPT_SCAN_CAP = 400
export const TRANSCRIPT_MATCH_CAP = 40
export const TRANSCRIPT_SNIPPET_RADIUS = 42
export const TRANSCRIPT_HIGHLIGHT_MS = 1800

export const TRANSCRIPT_FILTERS = [
  { id: "all", label: "All" },
  { id: "narration", label: "Narration" },
  { id: "actions", label: "My Actions" },
  { id: "dice", label: "Dice Rolls" },
  { id: "bookmarked", label: "Bookmarked" },
] as const

export type TranscriptFilter = (typeof TRANSCRIPT_FILTERS)[number]["id"]

export interface TranscriptSearchMessage {
  id: string
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  playerId: string | null
}

export interface TranscriptSnippet {
  before: string
  match: string
  after: string
  matchStart: number
  matchEnd: number
}

export interface TranscriptSearchHit {
  messageId: string
  eventType: TranscriptSearchMessage["eventType"]
  snippet: TranscriptSnippet
}

export interface TranscriptSearchResult {
  hits: TranscriptSearchHit[]
  truncated: boolean
}

export function transcriptSearchText(message: TranscriptSearchMessage): string
export function transcriptSnippet(text: string, query: string): TranscriptSnippet | null
export function searchTranscript(input: {
  messages: readonly TranscriptSearchMessage[]
  query: string
  filter: TranscriptFilter
  currentPlayerId: string
  bookmarkedIds: readonly string[]
}): TranscriptSearchResult
```

- [ ] **Step 1: Write the failing test**

Create `tests/game/transcript-search.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import {
  TRANSCRIPT_MATCH_CAP,
  TRANSCRIPT_SCAN_CAP,
  searchTranscript,
  transcriptSnippet,
  type TranscriptSearchMessage,
} from "@/lib/game/transcript-search"

function msg(partial: Partial<TranscriptSearchMessage> & Pick<TranscriptSearchMessage, "id" | "message">): TranscriptSearchMessage {
  return {
    eventType: "narration",
    playerId: null,
    ...partial,
  }
}

describe("transcript search", () => {
  it("matches a case-insensitive substring and keeps the original casing", () => {
    const snippet = transcriptSnippet("The Lantern fell.", "lantern")
    expect(snippet).toEqual({
      before: "The ",
      match: "Lantern",
      after: " fell.",
      matchStart: 4,
      matchEnd: 11,
    })
  })

  it("clamps the window and adds ellipses only on the cut sides", () => {
    const text = `${"a".repeat(80)}Lantern${"b".repeat(80)}`
    const snippet = transcriptSnippet(text, "Lantern")
    expect(snippet?.match).toBe("Lantern")
    expect(snippet?.before.startsWith("…")).toBe(true)
    expect(snippet?.after.endsWith("…")).toBe(true)
    expect(snippet && snippet.matchStart >= 0 && snippet.matchEnd <= text.length).toBe(true)
  })

  it("does not treat regex metacharacters as a pattern", () => {
    const snippet = transcriptSnippet("a (b) c", "(b)")
    expect(snippet?.match).toBe("(b)")
    expect(transcriptSnippet("abc", ".*")).toBeNull()
  })

  it("returns null for an empty query and for a query whose lowercase length changes", () => {
    expect(transcriptSnippet("Lantern", "  ")).toBeNull()
    expect(transcriptSnippet("Lantern", "")).toBeNull()
    expect(transcriptSnippet("Lantern", "İ")).toBeNull()
  })

  it("searches decoded narration and ignores the choice suffix", () => {
    const hidden = encodeNarrationMessage("The road is quiet.", ["Search the cellar"])
    const result = searchTranscript({
      messages: [msg({ id: "n1", message: hidden })],
      query: "cellar",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(result.hits).toEqual([])
    const visible = searchTranscript({
      messages: [msg({ id: "n1", message: hidden })],
      query: "quiet",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(visible.hits.map((hit) => hit.messageId)).toEqual(["n1"])
    expect(visible.hits[0]?.snippet.match.toLowerCase()).toBe("quiet")
  })

  it("filters my actions, dice, and bookmarks", () => {
    const messages: TranscriptSearchMessage[] = [
      msg({ id: "a1", eventType: "player_action", playerId: "me", message: "**You:** I open the lantern" }),
      msg({ id: "a2", eventType: "player_action", playerId: "them", message: "**Mira:** I open the lantern" }),
      msg({ id: "d1", eventType: "dice_roll", playerId: "me", message: "Stealth check: 17" }),
      msg({ id: "s1", eventType: "system", playerId: null, message: "The lantern flickers" }),
    ]
    const mine = searchTranscript({
      messages,
      query: "lantern",
      filter: "actions",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(mine.hits.map((hit) => hit.messageId)).toEqual(["a1"])
    const dice = searchTranscript({
      messages,
      query: "17",
      filter: "dice",
      currentPlayerId: "me",
      bookmarkedIds: ["s1"],
    })
    expect(dice.hits.map((hit) => hit.messageId)).toEqual(["d1"])
    const saved = searchTranscript({
      messages,
      query: "lantern",
      filter: "bookmarked",
      currentPlayerId: "me",
      bookmarkedIds: ["s1"],
    })
    expect(saved.hits.map((hit) => hit.messageId)).toEqual(["s1"])
  })

  it("keeps one hit per message, newest first, and flags the cap", () => {
    const messages = Array.from({ length: TRANSCRIPT_SCAN_CAP + 5 }, (_, index) =>
      msg({ id: `m${index}`, message: `note ${index} lantern` }),
    )
    const result = searchTranscript({
      messages,
      query: "lantern",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(result.truncated).toBe(true)
    expect(result.hits).toHaveLength(TRANSCRIPT_MATCH_CAP)
    expect(result.hits[0]?.messageId).toBe(`m${TRANSCRIPT_SCAN_CAP + 4}`)
    const dropped = searchTranscript({
      messages: [msg({ id: "old", message: "lantern" })].concat(messages.slice(1)),
      query: "lantern",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(dropped.hits.some((hit) => hit.messageId === "old")).toBe(false)
  })

  it("returns no hits for a blank query", () => {
    const result = searchTranscript({
      messages: [msg({ id: "n1", message: "Lantern" })],
      query: "   ",
      filter: "bookmarked",
      currentPlayerId: "me",
      bookmarkedIds: ["n1"],
    })
    expect(result).toEqual({ hits: [], truncated: false })
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/transcript-search.test.ts`

Expected: FAIL because `lib/game/transcript-search.ts` does not exist.

- [ ] **Step 3: Write the implementation**

Create `lib/game/transcript-search.ts` with the constants and types from the Interfaces block, plus:

```ts
import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export function transcriptSearchText(message: TranscriptSearchMessage): string {
  if (message.eventType === "narration") return decodeNarrationMessage(message.message).narration
  return message.message
}

function normalizeQuery(query: string): string | null {
  const trimmed = query.trim().slice(0, TRANSCRIPT_QUERY_MAX)
  if (!trimmed) return null
  const lower = trimmed.toLowerCase()
  if (lower.length !== trimmed.length) return null
  return lower
}

export function transcriptSnippet(text: string, query: string): TranscriptSnippet | null {
  const needle = normalizeQuery(query)
  if (!needle) return null
  const lower = text.toLowerCase()
  let start = -1
  if (lower.length === text.length) {
    start = lower.indexOf(needle)
  } else {
    for (let i = 0; i + needle.length <= text.length; i++) {
      if (text.slice(i, i + needle.length).toLowerCase() === needle) {
        start = i
        break
      }
    }
  }
  if (start < 0) return null
  const end = start + needle.length
  const rawStart = Math.max(0, start - TRANSCRIPT_SNIPPET_RADIUS)
  const rawEnd = Math.min(text.length, end + TRANSCRIPT_SNIPPET_RADIUS)
  const beforeCore = text.slice(rawStart, start)
  const afterCore = text.slice(end, rawEnd)
  return {
    before: `${rawStart > 0 ? "…" : ""}${beforeCore}`,
    match: text.slice(start, end),
    after: `${afterCore}${rawEnd < text.length ? "…" : ""}`,
    matchStart: start,
    matchEnd: end,
  }
}

function passesFilter(
  message: TranscriptSearchMessage,
  filter: TranscriptFilter,
  currentPlayerId: string,
  bookmarked: ReadonlySet<string>,
): boolean {
  if (filter === "all") return true
  if (filter === "narration") return message.eventType === "narration"
  if (filter === "actions") return message.eventType === "player_action" && message.playerId === currentPlayerId
  if (filter === "dice") return message.eventType === "dice_roll"
  return bookmarked.has(message.id)
}

export function searchTranscript(input: {
  messages: readonly TranscriptSearchMessage[]
  query: string
  filter: TranscriptFilter
  currentPlayerId: string
  bookmarkedIds: readonly string[]
}): TranscriptSearchResult {
  if (!normalizeQuery(input.query)) return { hits: [], truncated: false }
  const scanned = input.messages.slice(-TRANSCRIPT_SCAN_CAP)
  const windowTruncated = input.messages.length > scanned.length
  const bookmarked = new Set(input.bookmarkedIds)
  const found: TranscriptSearchHit[] = []
  const seen = new Set<string>()
  for (const message of scanned) {
    if (!message.id || seen.has(message.id)) continue
    if (!passesFilter(message, input.filter, input.currentPlayerId, bookmarked)) continue
    const snippet = transcriptSnippet(transcriptSearchText(message), input.query)
    if (!snippet) continue
    seen.add(message.id)
    found.push({ messageId: message.id, eventType: message.eventType, snippet })
  }
  const truncated = windowTruncated || found.length > TRANSCRIPT_MATCH_CAP
  const hits = found.slice(-TRANSCRIPT_MATCH_CAP).reverse()
  return { hits, truncated }
}
```

`encodeNarrationMessage` already exists in `lib/game/dm-choices.ts`. The test imports it. Do not reimplement it.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/transcript-search.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/transcript-search.ts tests/game/transcript-search.test.ts
git commit -m "feat: add in-memory story transcript search"
```

---

### Task 2: Search panel, journal entry, and jump highlight

**Files:**
- Create: `components/game/transcript-search-panel.tsx`
- Create: `tests/game/transcript-search-markup.test.ts`
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/hud/narration-panel.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`

**Interfaces:**
- Consumes: `searchTranscript`, `TRANSCRIPT_FILTERS`, `TRANSCRIPT_HIGHLIGHT_MS`, `TranscriptSearchMessage` from Task 1. `displayEvents` in `components/game-board.tsx`. `prefillCompanionPrompt` is not used here.
- Produces: `TranscriptSearchPanel`. Optional props `transcriptMessages`, `bookmarkedIds`, `onJumpToMessage` on `JournalPanel`, `GameSidebarProps`, and `MobileDrawerContentProps`. `highlightedMessageId` on `NarrationPanel` / `EventMessage`.

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/transcript-search-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("transcript search markup", () => {
  it("keeps search tappable and free of html injection", () => {
    const panel = read("components/game/transcript-search-panel.tsx")
    expect(panel).toMatch(/type="text"/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/aria-label="Search story"/)
    expect(panel).toMatch(/aria-label="Clear search"/)
    expect(panel).toMatch(/All/)
    expect(panel).toMatch(/Narration/)
    expect(panel).toMatch(/My Actions/)
    expect(panel).toMatch(/Dice Rolls/)
    expect(panel).toMatch(/Bookmarked/)
    expect(panel).toMatch(/flex-wrap/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/dangerouslySetInnerHTML|md:text-sm|from "@\/components\/ui\/input"/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("lib/game/transcript-search.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Search/)
    expect(journal).toMatch(/TranscriptSearchPanel/)
    expect(journal).toMatch(/min-h-\[44px\]/)

    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/data-message-id=\{event\.id\}/)
    expect(narration).toMatch(/story-message-\$\{event\.id\}/)
    expect(narration).toMatch(/ring-2 ring-primary\/60/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/scrollIntoView\(\{ behavior: reduce \? "auto" : "smooth", block: "center" \}\)/)
    expect(board).toMatch(/TRANSCRIPT_HIGHLIGHT_MS/)
    expect(board).toMatch(/returnFocusToComposer\.current = false/)
    expect(board).toMatch(/onJumpToMessage=\{jumpToTranscriptMessage\}/)
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setPlayerAction\(prompt\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
  })
})
```

Write the scroll call as one line so the markup test matches it:

```ts
node?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/transcript-search-markup.test.ts`

Expected: FAIL because the panel file does not exist.

- [ ] **Step 3: Implement the panel and the wiring**

`components/game/transcript-search-panel.tsx` is a client component. State: `query` string, `filter` default `"all"`. `useMemo` calls `searchTranscript`. Count line:

- query trimmed empty: `Type to search this story`
- hits length 0: `No matches`
- `truncated`: `${hits.length} recent matches`
- otherwise one hit: `1 match`
- otherwise: `${hits.length} matches`

The count is in a `<p aria-live="polite">`. Each hit is a `<button type="button" className="min-h-[44px] w-full min-w-0 text-left text-base">` whose children are three elements: `<span>{snippet.before}</span>`, `<mark className="bg-primary/20">{snippet.match}</mark>`, `<span>{snippet.after}</span>`. `onClick` calls `onJump(hit.messageId)`. No `dangerouslySetInnerHTML`.

Chip row:

```tsx
<div className="flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden" role="group" aria-label="Filter story search">
  {TRANSCRIPT_FILTERS.map((chip) => (
    <button
      key={chip.id}
      type="button"
      aria-pressed={filter === chip.id}
      className="min-h-[44px] rounded-full border px-3 text-base"
      onClick={() => setFilter(chip.id)}
    >
      {chip.label}
    </button>
  ))}
</div>
```

Search field wrapper is `min-w-0 max-w-full overflow-x-hidden`. Native input classes: `min-h-[44px] w-full min-w-0 text-base`.

`JournalPanel` gains optional props:

```ts
transcriptMessages?: TranscriptSearchMessage[]
bookmarkedIds?: readonly string[]
onJumpToMessage?: (messageId: string) => void
```

Replace the single Recap button's parent so Recap and Search share `grid grid-cols-2 gap-2`. Both buttons: `min-h-[44px] w-full text-base`. Search uses `aria-expanded={searchOpen}` and the accessible name `Search story` (visible label `Search`). When `searchOpen` and `onJumpToMessage` are set, render `TranscriptSearchPanel` under the buttons. Leave the `TabsList` at `grid-cols-4`. Do not remove Recap.

`EventMessage` outer `div` gains `data-message-id={event.id}`, `id={\`story-message-${event.id}\`}`, and `highlighted && "ring-2 ring-primary/60"`. Thread `highlightedMessageId?: string | null` from `NarrationPanel` to `EventMessage` as `highlighted={highlightedMessageId === event.id}`.

`GameSidebarProps` and `MobileDrawerContentProps` gain the same three optional props and pass them to `JournalPanel`. Do not reorder `CompanionsPanel` and `CompanionCodex`.

In `components/game-board.tsx`:

```tsx
const transcriptMessages = useMemo<TranscriptSearchMessage[]>(
  () =>
    displayEvents.map((event) => ({
      id: event.id,
      eventType: event.event_type,
      message: event.message,
      playerId: event.player_id,
    })),
  [displayEvents],
)
const bookmarkedIds = storyMemory?.bookmarks?.map((row) => row.eventId) ?? []

const [transcriptJump, setTranscriptJump] = useState<{ id: string; token: number } | null>(null)

const jumpToTranscriptMessage = useCallback((messageId: string) => {
  returnFocusToComposer.current = false
  setMobileDrawerOpen(false)
  setTranscriptJump((current) => ({ id: messageId, token: (current?.token ?? 0) + 1 }))
}, [])

useEffect(() => {
  if (!transcriptJump) return
  const id = transcriptJump.id
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const frame = window.requestAnimationFrame(() => {
    const node = document.querySelector(`[data-message-id="${CSS.escape(id)}"]`)
    node?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
  })
  const timer = window.setTimeout(() => {
    setTranscriptJump((current) => (current?.id === id ? null : current))
  }, TRANSCRIPT_HIGHLIGHT_MS)
  return () => {
    window.cancelAnimationFrame(frame)
    window.clearTimeout(timer)
  }
}, [transcriptJump])
```

Pass `highlightedMessageId={transcriptJump?.id ?? null}` to `NarrationPanel`. Pass the search props to both `GameSidebar` and `MobileDrawerContent`. Do not modify the body of `prefillCompanionPrompt`.

`displayEvents` is defined later in the component today. Place the `useMemo` after `displayEvents`. Place the state next to the other `useState` calls. The effect can sit next to the other effects. `CSS` is the browser global; the board is a client component.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/transcript-search.test.ts tests/game/transcript-search-markup.test.ts tests/game/companion-codex-markup.test.ts tests/game/journal-panel-markup.test.ts`

Expected: PASS. `tests/game/journal-panel-markup.test.ts` already requires `grid-cols-4`, `Recap`, `aria-expanded`, and the absence of `mature` / `nsfw` in `journal-panel.tsx`. Keep those. Do not edit that test. The Search button is an addition, not a fifth tab.

- [ ] **Step 5: Commit**

```bash
git add components/game/transcript-search-panel.tsx components/hud/journal-panel.tsx components/hud/narration-panel.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/transcript-search-markup.test.ts tests/game/journal-panel-markup.test.ts
git commit -m "feat: jump from journal search to the matching story turn"
```

---

### Task 3: Quick-glance selector

**Files:**
- Create: `lib/game/quick-glance.ts`
- Test: `tests/game/quick-glance.test.ts`

**Interfaces:**
- Consumes: structural fields only. Do not import `lib/ai/content-mode.ts`, `lib/game/character-meta.ts`, or `lib/game/spell-picks.ts`.
- Produces:

```ts
export const QUICK_GLANCE_CAP = 6
export const QUICK_GLANCE_NAME_MAX = 48
export const QUICK_GLANCE_LINE_MAX = 96

export interface QuickGlanceQuest {
  title: string
  objective: string
  line: string
}

export interface QuickGlanceAction {
  id: string
  kind: "item" | "spell"
  label: string
  prefill: string
}

export interface QuickGlanceModel {
  quest: QuickGlanceQuest | null
  actions: QuickGlanceAction[]
}

export interface QuickGlanceItem {
  id: string
  item_name: string
  item_type: string
  quantity: number
  is_equipped: boolean
}

export function itemPrefill(name: string): string // `I use ${name} to `
export function spellPrefill(name: string): string // `I cast ${name} at `
export function buildQuickGlance(input: {
  memory: { quests?: { id?: string; title?: string; kind?: string; status?: string; objectives?: { text?: string; done?: boolean }[] }[] } | null | undefined
  items: readonly QuickGlanceItem[]
  spells: readonly unknown[]
}): QuickGlanceModel
```

- [ ] **Step 1: Write the failing test**

Create `tests/game/quick-glance.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { QUICK_GLANCE_CAP, buildQuickGlance, itemPrefill, spellPrefill } from "@/lib/game/quick-glance"

describe("quick glance", () => {
  it("builds the item and spell templates with a trailing space", () => {
    expect(itemPrefill("Lantern")).toBe("I use Lantern to ")
    expect(spellPrefill("Light")).toBe("I cast Light at ")
  })

  it("prefers the active main quest and skips a completed one", () => {
    const model = buildQuickGlance({
      memory: {
        quests: [
          {
            id: "side",
            title: "Side errand",
            kind: "side",
            status: "active",
            objectives: [{ text: "Deliver the letter", done: false }],
          },
          {
            id: "done",
            title: "Finished",
            kind: "main",
            status: "complete",
            objectives: [{ text: "Done already", done: true }],
          },
          {
            id: "main",
            title: "Hollow Crown",
            kind: "main",
            status: "active",
            objectives: [
              { text: "Learn the names", done: false },
              { text: "Later step", done: false },
            ],
          },
        ],
      },
      items: [],
      spells: [],
    })
    expect(model.quest?.title).toBe("Hollow Crown")
    expect(model.quest?.objective).toBe("Learn the names")
    expect(model.quest?.line).toBe("Hollow Crown — Learn the names")
  })

  it("orders equipped items, then consumables, then spells, and caps at 6", () => {
    const items = [
      { id: "rope", item_name: "Rope", item_type: "gear", quantity: 1, is_equipped: false },
      { id: "potion", item_name: "Healing Draught", item_type: "potion", quantity: 2, is_equipped: false },
      { id: "sword", item_name: "Shortsword", item_type: "weapon", quantity: 1, is_equipped: true },
      { id: "empty", item_name: "Empty Flask", item_type: "potion", quantity: 0, is_equipped: false },
    ]
    const spells = ["Light", " light ", "Shield", ""]
    const extra = Array.from({ length: 8 }, (_, index) => ({
      id: `g${index}`,
      item_name: `Gear ${index}`,
      item_type: "gear",
      quantity: 1,
      is_equipped: false,
    }))
    const model = buildQuickGlance({ memory: null, items: [...items, ...extra], spells })
    expect(model.quest).toBeNull()
    expect(model.actions).toHaveLength(QUICK_GLANCE_CAP)
    expect(model.actions[0]).toMatchObject({ id: "sword", kind: "item", prefill: "I use Shortsword to " })
    expect(model.actions[1]).toMatchObject({ id: "potion", prefill: "I use Healing Draught to " })
    expect(model.actions.map((action) => action.id)).not.toContain("empty")
    expect(model.actions.filter((action) => action.kind === "spell").map((action) => action.label)).toEqual(
      expect.arrayContaining(["Light"]),
    )
    expect(model.actions.filter((action) => action.label.toLowerCase() === "light")).toHaveLength(1)
    expect(model.actions.every((action) => action.prefill.endsWith(" "))).toBe(true)
  })

  it("returns an empty model when nothing is actionable", () => {
    expect(buildQuickGlance({ memory: { quests: [] }, items: [], spells: [42, "   "] })).toEqual({
      quest: null,
      actions: [],
    })
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/quick-glance.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Write the implementation**

`glanceLabel` collapses whitespace, strips control characters `/[\u0000-\u001f\u007f]/g`, trims, and returns null when empty. Over the max, slice and cut on the last space when that space's index is greater than 24.

Quest selection and pill order follow locked decision 10: equipped, then potions and consumables, then spells, then other items. A `Set` of item ids prevents a second pass from repeating an equipped potion. Spell ids are `spell:${label.toLowerCase()}`. Item prefills use `itemPrefill`. Spell prefills use `spellPrefill`. Stop pushing once `actions.length === QUICK_GLANCE_CAP`.

A quantity of 2 still produces one pill. Do not append `x2`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/quick-glance.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/quick-glance.ts tests/game/quick-glance.test.ts
git commit -m "feat: select quick-glance item and spell prefills"
```

---

### Task 4: Quick-glance strip on the composer

**Files:**
- Create: `components/game/quick-glance-strip.tsx`
- Create: `tests/game/quick-glance-markup.test.ts`
- Modify: `components/game-board.tsx`

**Interfaces:**
- Consumes: `buildQuickGlance` from Task 3. `prefillCompanionPrompt` from `components/game-board.tsx`. `inventory` and `playerSpells` already computed on the board (`playerSpells` is the IIFE around the `currentPlayer.spells` JSON parse).
- Produces: `QuickGlanceStrip`.

```tsx
export function QuickGlanceStrip(props: {
  model: QuickGlanceModel
  disabled?: boolean
  onPrefill: (prefill: string) => void
}): JSX.Element | null
```

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/quick-glance-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("quick glance markup", () => {
  it("prefills through the wave 15 handler and does not send", () => {
    const strip = read("components/game/quick-glance-strip.tsx")
    expect(strip).toMatch(/Quick glance/)
    expect(strip).toMatch(/min-h-\[44px\]/)
    expect(strip).toMatch(/text-base/)
    expect(strip).toMatch(/overflow-x-auto/)
    expect(strip).toMatch(/overflow-x-hidden/)
    expect(strip).toMatch(/min-w-0/)
    expect(strip).toMatch(/aria-expanded/)
    expect(strip).toMatch(/break-words/)
    expect(strip).not.toMatch(/handleSendAction|streamTurn|fetch\(|consumeInventoryItem|handleCastSpell|handleUseItem/)
    expect(strip).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("lib/game/quick-glance.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/<QuickGlanceStrip/)
    expect(board).toMatch(/onPrefill=\{prefillCompanionPrompt\}/)
    expect(board).toMatch(/buildQuickGlance/)
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setMobileDrawerOpen\(false\)/)
    expect(fn?.[0]).toMatch(/inputRef\.current\?\.focus\(\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
    expect(board).toMatch(/handleSendAction\(`I cast \$\{spell\}!`\)/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/quick-glance-markup.test.ts`

Expected: FAIL because the strip does not exist.

- [ ] **Step 3: Implement the strip and mount it**

`QuickGlanceStrip` returns `null` when `model.quest` is null and `model.actions.length === 0`. Otherwise a `<section className="min-w-0 max-w-full overflow-x-hidden">`. Toggle button label `Quick glance`, `aria-expanded`, default `useState(true)`. Quest line: `<p className="min-w-0 break-words text-base">{model.quest.line}</p>`. Pill row:

```tsx
<div className="flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1">
  {model.actions.map((action) => (
    <button
      key={action.id}
      type="button"
      disabled={disabled}
      className="min-h-[44px] shrink-0 rounded-full border px-3 text-base"
      onClick={() => onPrefill(action.prefill)}
    >
      {action.label}
    </button>
  ))}
</div>
```

In the board, after `playerSpells` is computed:

```tsx
const quickGlance = useMemo(
  () =>
    buildQuickGlance({
      memory: storyMemory,
      items: inventory,
      spells: playerSpells,
    }),
  [storyMemory, inventory, playerSpells],
)
```

Render, inside the existing `div.max-w-3xl.mx-auto.w-full.min-w-0.space-y-2`, after the offline/retry block and before `rollBannerModel`:

```tsx
<QuickGlanceStrip
  model={quickGlance}
  disabled={isSending || isInitializing || muted || isWaitingForRoll}
  onPrefill={prefillCompanionPrompt}
/>
```

Do not change `handleCastSpell` or `handleUseItem`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/quick-glance.test.ts tests/game/quick-glance-markup.test.ts tests/game/companion-codex-markup.test.ts tests/game/approach-pills-markup.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/quick-glance.ts components/game/quick-glance-strip.tsx components/game-board.tsx tests/game/quick-glance.test.ts tests/game/quick-glance-markup.test.ts
git commit -m "feat: prefill the composer from quick-glance items and spells"
```

---

### Task 5: Pricing FAQ and comparison model

**Files:**
- Create: `lib/pricing/faq.ts`
- Test: `tests/pricing/faq.test.ts`

**Interfaces:**
- Consumes: `FREE_DAILY_AI_TURNS`, `PLANS`, `TURN_PACK` from `lib/billing/plans.ts`. `tierLimits` from `lib/billing/tier-limits.ts`. `PLAYER_REFERRAL_BONUS_TURNS`, `PLAYER_REFERRAL_MONTHLY_CAP` from `lib/growth/player-referral-math.ts`. `PARTY_HOST_OUT_OF_TURNS` from `lib/game/party-gate.ts`. Do not import `lib/billing/cost.ts`. Do not import `lib/billing/catalog.json` directly; tests may import it to compare.
- Produces:

```ts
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

export function pricingFaqs(): PricingFaqItem[]
export function pricingComparison(): PricingComparison
```

Row ids and labels, in order:

| id | label |
| --- | --- |
| `turns` | `AI story turns` |
| `sceneImagesPerMonth` | `Scene illustrations / month` |
| `portraitsPerMonth` | `Portrait previews / month` |
| `savedAdventures` | `Saved adventures` |
| `characterSlots` | `Character slots` |
| `storyMemoryChars` | `Story memory (chars)` |
| `turnRolloverPercent` | `Turn rollover` |
| `priorityDm` | `Priority DM speed` |
| `premiumNarratorVoices` | `Premium narrator voices` |

Columns: `free` first, then each `PLANS` entry in catalog order (`basic`, `medium`, `advanced`, `max`). Free name `Free`. Free price labels both `Free`. Free turns cell `${FREE_DAILY_AI_TURNS}/day`. Free limit cells from `tierLimits("free")`. Paid monthly label `` `$${plan.priceUsd}/mo` ``. Paid annual label `` `$${plan.annualPriceUsd}/yr` ``. Paid turns `` `${plan.aiTurnsPerMonth.toLocaleString()}/mo` ``. Booleans `Yes` or `—`. Rollover `0` renders `—`, otherwise `${n}%`. Other numbers `String(n)`.

Questions, exact:

1. `turns` — `How do turns work?`
2. `free` — `How do free turns and friend invites work?`
3. `devices` — `Can I keep a campaign on another device?`
4. `cancel` — `Can I cancel anytime?`
5. `coop` — `Who pays for turns when we play together?`

Answer builders (interpolate; do not hardcode 12, 22, 200, 5, or 3 as literals — use the imported constants and `PLANS`):

```ts
function shelves(count: number): string {
  return `${count} saved ${count === 1 ? "adventure" : "adventures"}`
}

// turns
`A turn is one action you send. Free play includes ${FREE_DAILY_AI_TURNS} turns each UTC day. ${PLANS.map((plan) => `${plan.name} includes ${plan.aiTurnsPerMonth.toLocaleString()} turns each month ($${plan.priceUsd}/month, or $${plan.annualPriceUsd}/year).`).join(" ")} The yearly price on a plan still refills that plan's monthly turns each calendar month. It does not grant a year of turns at once. ${TURN_PACK.name} adds ${TURN_PACK.turns} banked turns for $${TURN_PACK.priceUsd} once, used after the included allowance.`

// free
`Guests and signed-in players get ${FREE_DAILY_AI_TURNS} turns each UTC day before any paid plan. When a friend signs up from your invite and finishes a first turn, you each get ${PLAYER_REFERRAL_BONUS_TURNS} bonus turns, for up to ${PLAYER_REFERRAL_MONTHLY_CAP} friends each month. An invite to yourself does not add turns.`

// devices
`A guest campaign stays in that browser. Create an account or log in and the campaign is kept on that login, so you can open it on another device. Free play includes ${shelves(tierLimits("free").savedAdventures)}. ${PLANS.map((plan) => `${plan.name} includes ${shelves(plan.limits.savedAdventures)}`).join(". ")}.`

// cancel
`Yes. Open Account and choose Cancel Subscription. Eldoria sends you to Stripe's billing portal to confirm. You keep the plan through the period you already paid for, then play continues with ${FREE_DAILY_AI_TURNS} free turns each UTC day.`

// coop
`A solo adventure spends the seated player's own turns. When two or more characters are seated, turns come from the host's allowance. ${PARTY_HOST_OUT_OF_TURNS} The host can add a plan or the ${TURN_PACK.name} from this page.`
```

- [ ] **Step 1: Write the failing test**

Create `tests/pricing/faq.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import catalog from "@/lib/billing/catalog.json"
import { FREE_DAILY_AI_TURNS, PLANS, TURN_PACK } from "@/lib/billing/plans"
import { tierLimits } from "@/lib/billing/tier-limits"
import { PLAYER_REFERRAL_BONUS_TURNS, PLAYER_REFERRAL_MONTHLY_CAP } from "@/lib/growth/player-referral-math"
import { PARTY_HOST_OUT_OF_TURNS } from "@/lib/game/party-gate"
import { pricingComparison, pricingFaqs } from "@/lib/pricing/faq"

const BANNED = /mature|adult|nsfw|18\+|21\+/i

describe("pricing faq", () => {
  it("uses the live catalog for names, prices, and allowances", () => {
    const faqs = pricingFaqs()
    const blob = faqs.map((item) => `${item.question}\n${item.answer}`).join("\n")
    expect(faqs.map((item) => item.id)).toEqual(["turns", "free", "devices", "cancel", "coop"])
    expect(blob).toContain(`${FREE_DAILY_AI_TURNS} turns`)
    expect(blob).toContain(`${PLAYER_REFERRAL_BONUS_TURNS} bonus turns`)
    expect(blob).toContain(`${PLAYER_REFERRAL_MONTHLY_CAP} friends`)
    expect(blob).toContain(TURN_PACK.name)
    expect(blob).toContain(String(TURN_PACK.turns))
    expect(blob).toContain(String(TURN_PACK.priceUsd))
    expect(blob).toContain(PARTY_HOST_OUT_OF_TURNS)
    expect(blob).toContain("Cancel Subscription")
    expect(blob).toContain("Stripe")
    expect(blob).not.toMatch(BANNED)
    expect(blob).not.toMatch(/\b1,500\b|\b4,000 turns\b|unlimited turns/i)
    for (const plan of catalog.plans) {
      expect(blob).toContain(plan.name)
      expect(blob).toContain(String(plan.priceUsd))
      expect(blob).toContain(plan.aiTurnsPerMonth.toLocaleString())
    }
    expect(FREE_DAILY_AI_TURNS).toBe(catalog.freeDailyTurns)
  })

  it("builds comparison cells from PLANS and the free tier limits", () => {
    const model = pricingComparison()
    expect(model.columns.map((column) => column.id)).toEqual(["free", ...PLANS.map((plan) => plan.id)])
    const free = model.columns[0]
    expect(free?.monthlyPriceLabel).toBe("Free")
    expect(free?.cells.turns).toBe(`${FREE_DAILY_AI_TURNS}/day`)
    expect(free?.cells.savedAdventures).toBe(String(tierLimits("free").savedAdventures))
    for (const plan of PLANS) {
      const column = model.columns.find((item) => item.id === plan.id)
      expect(column?.name).toBe(plan.name)
      expect(column?.monthlyPriceLabel).toBe(`$${plan.priceUsd}/mo`)
      expect(column?.annualPriceLabel).toBe(`$${plan.annualPriceUsd}/yr`)
      expect(column?.cells.turns).toBe(`${plan.aiTurnsPerMonth.toLocaleString()}/mo`)
      expect(column?.cells.savedAdventures).toBe(String(plan.limits.savedAdventures))
    }
    const hero = model.columns.find((column) => column.id === "medium")
    expect(hero?.cells.priorityDm).toBe("—")
    const sovereign = model.columns.find((column) => column.id === "max")
    expect(sovereign?.cells.priorityDm).toBe("Yes")
    expect(sovereign?.cells.turnRolloverPercent).toBe(`${PLANS.find((plan) => plan.id === "max")!.limits.turnRolloverPercent}%`)
    expect(JSON.stringify(model)).not.toMatch(BANNED)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/pricing/faq.test.ts`

Expected: FAIL because `lib/pricing/faq.ts` does not exist.

- [ ] **Step 3: Write `lib/pricing/faq.ts`**

Implement the two functions from the answer builders and the column rules. `pricingFaqs` returns a fresh array each call. Do not memoize into a module-level string that would freeze env overrides — `PLANS` is already evaluated at import, and that is the existing pattern. No `fetch`. No literal prices.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/pricing/faq.test.ts tests/billing/plans.test.ts`

Expected: PASS. `tests/billing/plans.test.ts` must stay green; do not edit it to match a new number.

- [ ] **Step 5: Commit**

```bash
git add lib/pricing/faq.ts tests/pricing/faq.test.ts
git commit -m "feat: build pricing FAQ copy from the live plan catalog"
```

---

### Task 6: Pricing UI, JSON-LD, and copy lint

**Files:**
- Create: `components/marketing/pricing-faq.tsx`
- Create: `components/marketing/pricing-compare.tsx`
- Create: `tests/pricing/pricing-markup.test.ts`
- Create: `tests/pricing/pricing-jsonld.test.ts`
- Modify: `app/pricing/page.tsx`
- Modify: `app/pricing/pricing-client.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `pricingFaqs`, `pricingComparison`, `PricingFaqItem` from Task 5. `faqPageJsonLd` and `serializeJsonLd` from `lib/seo/json-ld.ts`. `BillingInterval` from `lib/billing/plan-ids.ts` (`"month" | "year"`), already used by `PricingClient`.
- Produces: `PricingFaq` and `PricingCompare`. `PricingClient` accepts `faqs: PricingFaqItem[]`.

- [ ] **Step 1: Write the failing tests**

`tests/pricing/pricing-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("pricing mobile markup", () => {
  it("stacks the comparison on small screens and uses a tall FAQ trigger", () => {
    const compare = read("components/marketing/pricing-compare.tsx")
    expect(compare).toMatch(/md:hidden/)
    expect(compare).toMatch(/hidden md:block/)
    expect(compare).toMatch(/overflow-x-auto/)
    expect(compare).not.toMatch(/min-w-\[640px\]/)
    expect(compare).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const faq = read("components/marketing/pricing-faq.tsx")
    expect(faq).toMatch(/<details/)
    expect(faq).toMatch(/<summary/)
    expect(faq).toMatch(/min-h-\[44px\]/)
    expect(faq).toMatch(/text-base/)
    expect(faq).toMatch(/\[&::-webkit-details-marker\]:hidden/)
    expect(faq).not.toMatch(/dangerouslySetInnerHTML/)
    expect(faq).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const client = read("app/pricing/pricing-client.tsx")
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/<PricingCompare/)
    expect(client).toMatch(/<PricingFaq/)
    expect(client).not.toMatch(/min-w-\[640px\]/)

    const page = read("app/pricing/page.tsx")
    expect(page).toMatch(/pricingFaqs\(/)
    expect(page).toMatch(/serializeJsonLd\(faqPageJsonLd/)
    expect(page).not.toMatch(/"use client"/)
  })
})
```

`tests/pricing/pricing-jsonld.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { pricingFaqs } from "@/lib/pricing/faq"

describe("pricing JSON-LD", () => {
  it("emits one sanitized FAQPage whose text matches the visible FAQ", () => {
    const faqs = pricingFaqs()
    const json = faqPageJsonLd(faqs.map((item) => ({ question: item.question, answer: item.answer })))
    expect(json["@type"]).toBe("FAQPage")
    expect(json.mainEntity).toHaveLength(5)
    expect(json.mainEntity.map((entity) => entity.name)).toEqual(faqs.map((item) => item.question))
    expect(json.mainEntity.map((entity) => entity.acceptedAnswer.text)).toEqual(faqs.map((item) => item.answer))
    const raw = serializeJsonLd(json)
    expect(raw).not.toContain("</")
    expect(raw).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(JSON.parse(raw)["@type"]).toBe("FAQPage")
    const page = readFileSync("app/pricing/page.tsx", "utf8")
    expect(page).toMatch(/serializeJsonLd\(faqPageJsonLd/)
    expect(page.match(/application\/ld\+json/g)).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/pricing/pricing-markup.test.ts tests/pricing/pricing-jsonld.test.ts`

Expected: FAIL because the components do not exist and `page.tsx` has no JSON-LD script.

- [ ] **Step 3: Implement the UI**

`PricingFaq` has no `"use client"` directive. It maps `items` to `<details className="min-w-0 border-b border-border/60">` and `<summary className="flex min-h-[44px] cursor-pointer list-none items-center text-base [&::-webkit-details-marker]:hidden">`. The answer is a `<p className="break-words pb-3 text-base text-muted-foreground">`. Section heading `Pricing and turns`, an `<h2>`.

`PricingCompare` is a client component only if it must be; it can stay a server-safe presentational component imported by the client. Props: `{ model: PricingComparison; interval: "month" | "year" }`. Price label is `interval === "year" ? column.annualPriceLabel : column.monthlyPriceLabel`. Cards:

```tsx
<div className="space-y-3 md:hidden">
  {model.columns.map((column) => (
    <section key={column.id} className="panel-ornate min-w-0 p-4">
      <h3 className="font-display text-lg">{column.name}</h3>
      <p className="text-base">{interval === "year" ? column.annualPriceLabel : column.monthlyPriceLabel}</p>
      <dl>
        {model.rows.map((row) => (
          <div key={row.id} className="flex min-h-[44px] items-center justify-between gap-3">
            <dt className="min-w-0 break-words text-base text-muted-foreground">{row.label}</dt>
            <dd className="shrink-0 text-base">{column.cells[row.id]}</dd>
          </div>
        ))}
      </dl>
    </section>
  ))}
</div>
```

Table wrapper: `<div className="hidden md:block overflow-x-auto">` and `<table className="w-full text-base">`. First header cell `Included`. No `min-w-[640px]`.

`app/pricing/page.tsx`:

```tsx
import { faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"
import { pricingFaqs } from "@/lib/pricing/faq"

// inside PricingPage, before return:
const faqs = pricingFaqs()

return (
  <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqPageJsonLd(faqs.map((item) => ({ question: item.question, answer: item.answer })))) }} />
    <PricingClient ... faqs={faqs} />
  </>
)
```

That is the only `dangerouslySetInnerHTML` added in this wave, and it uses `serializeJsonLd`. One `application/ld+json` on the page.

`PricingClient` root: add `overflow-x-hidden` to the `min-h-dvh` div, and `min-w-0` to the `max-w-6xl` container. Delete `COMPARE_ROWS`, `formatCompareCell`, and the existing compare `<table>` block. Render:

```tsx
<PricingCompare model={pricingComparison()} interval={interval} />
<PricingFaq items={faqs} />
```

Place them after the plan cards and before the "Secure payments by Stripe" paragraph. Keep that paragraph. Keep `SiteFooter`. Keep checkout handlers unchanged.

`tests/lib/copy-lint.test.ts`: add a test `keeps the pricing FAQ free of mature wording` that `existsSync`s and reads the five files in the copy-lint checklist (`lib/pricing/faq.ts`, both marketing components, both pricing app files) and expects no `/mature|adult|nsfw|18\+|21\+/i`. Also expect `read("app/pricing/page.tsx")` to match `faqPageJsonLd`. Do not add the game board files to `PUBLIC_MARKETING_SURFACES`.

- [ ] **Step 4: Run the pricing tests and copy lint**

Run: `pnpm exec vitest run tests/pricing/faq.test.ts tests/pricing/pricing-markup.test.ts tests/pricing/pricing-jsonld.test.ts tests/lib/copy-lint.test.ts tests/seo/json-ld.test.ts tests/billing/plans.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/pricing/faq.ts components/marketing/pricing-faq.tsx components/marketing/pricing-compare.tsx app/pricing/page.tsx app/pricing/pricing-client.tsx tests/pricing tests/lib/copy-lint.test.ts
git commit -m "feat: add a mobile pricing comparison and PG-13 turns FAQ"
```

---

### Task 7: Verification

**Files:** none new.

- [ ] **Step 1: Run the wave command**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three exit 0. Do not lower Vitest thresholds. Do not add a SQL file. `git status` shows no `scripts/023_*.sql`.

- [ ] **Step 2: Browser pass on the implementation**

Start the app and, at 375px and 390px width:

- Open a story with narration, a player action, and a dice event. Open the mobile menu, Journal, Search. Type a word. Confirm the input does not zoom the page. Tap a result. The drawer closes, that message sits in the center of the log, and the ring clears in about 1.8 seconds.
- Confirm a quick-glance pill writes `I use … to ` or `I cast … at ` into the composer and does not send. The page does not scroll sideways while the pills scroll.
- Open `/pricing`. Cards stack. No sideways page scroll. Each FAQ summary is a tall tap target. View source contains one `FAQPage` script and none of `mature`, `adult`, `nsfw`, `18+`, `21+`.

- [ ] **Step 3: Commit any test fixes from the full run**

If Step 1 forced a test adjustment, commit it with a message that names the failing assertion. Do not commit a coverage-threshold change.

## Edge cases (do not skip)

- Search query `  Lantern  ` matches `lantern`. Query `(` matches a literal parenthesis. Query longer than 80 characters uses the first 80 trimmed characters.
- Two events with the same id contribute one hit.
- Bookmarked filter with a bookmark whose event is not in the loaded list shows nothing for that id. Do not synthesize a row from `StoryBookmark.excerpt`.
- `player_action` with `player_id: null` is excluded from My Actions and included in All when the text matches.
- Narration whose decoded text is empty produces no hit, even if the raw `__choices__:` payload contains the query.
- Scan cap: message index `0` in a 405-message list is not searched. `truncated` is true when that drop happens, including when the visible window itself has fewer than 40 hits.
- Highlight effect: jumping to id A, then id B before 1800ms, leaves only B highlighted. Unmounting the board clears the timer. A missing DOM node does not throw.
- Quick glance: `quantity: 0` skipped. Duplicate spell `Light` / ` light ` is one pill. Non-string spell entries skipped. Equipped sword ranks before a potion. Cap stops at 6 even if more gear remains.
- Quest with no objectives uses the title as the line and an empty objective. Two active mains sort by `localeCompare` on title. A completed main does not beat an active side.
- Disabled strip still shows the quest line. Disabled pills do not call `onPrefill`.
- Pricing: if `PLANS` order or a price changes in `catalog.json`, `pricingFaqs()` and `pricingComparison()` follow it without an edit. The FAQ must not contain a second hardcoded price. Free column is not passed to `checkoutPlanId`.
- JSON-LD answer text that ever included `<` would be escaped by `serializeJsonLd`. The builders must not insert HTML.

## Self-review

- Spec batch 1 (search, chips, snippet spans, journal + drawer, scroll, 1.8s ring, tests): Tasks 1–2.
- Spec batch 2 (quest line, six prefills, strip, Wave 15 handler, tests): Tasks 3–4.
- Spec batch 3 (live prices, mobile matrix, FAQ topics, FAQPage, copy lint): Tasks 5–6.
- `prefillCompanionPrompt` is reused, not rewritten. `handleCastSpell` still auto-sends and is not the strip's handler.
- No task adds a migration, a paid API, or an LLM call.

## Execution note

Implement Tasks 1–7 in order on a branch that already contains `0b5e7c7`. The verification command is `pnpm typecheck && pnpm test && pnpm build`.

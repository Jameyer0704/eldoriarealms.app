# Wave 22 — Owner Turn Reactions, Adventures Filter, and Public FAQ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an adventure owner mark a DM narration with one of four PG-13 reactions, filter and pin My Adventures in the browser, and publish a public `/faq` page that matches the live product.

**Architecture:** Three batches, one implementation pass. Batch 1 stores `turnReactions` on the existing `game_sessions.story_memory` JSONB, writes it through an owner-only transaction copied from personal notes, and never sends the map to the narrator. Batch 2 is a pure filter over the campaign cards the lobby already loads, plus a `localStorage` pin list, rendered on a new `/adventures` page. Batch 3 is a pure FAQ module, a server-rendered accordion, sitemap and footer links, and `FAQPage` plus `BreadcrumbList` JSON-LD through `serializeJsonLd`. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `sonner` toasts, existing `checkRateLimit`, existing `publicPageMetadata`, existing `faqPageJsonLd` and `serializeJsonLd`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `f97b3ff` (`Wave 21: Personal Notes, HTML Storybook Export, Dice Luck & SEO Cross-Linking (#81)`). There is no `lib/game/turn-reactions.ts`. There is no `app/actions/reaction-actions.ts`. There is no `app/adventures/page.tsx`. There is no `app/faq/page.tsx`. There is no `components/game/story-feed.tsx`. DM narration renders in `EventMessage` inside `components/hud/narration-panel.tsx`. My Adventures is `components/game/campaign-library.tsx` on the lobby, not a route. The chapter timeline is `components/hud/chapter-timeline.tsx` fed by `lib/game/chapter-timeline.ts`. Transcript search is `lib/game/transcript-search.ts` and `components/game/transcript-search-panel.tsx`. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `app/faq/page.tsx` and `app/adventures/page.tsx` stay server components. Do not add `"use client"` to either page. `app/adventures/adventures-client.tsx` is the client child. Dynamic route `params` are not involved.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` (and `min-w-[44px]` when it is an icon-sized or short-label control). New `<input>`, `<textarea>`, and `<select>` elements use `text-base` (`16px`). Do not use `@/components/ui/input` for them. Do not use `@/components/ui/button` for the new reaction pills, filter pills, pin control, sort `<select>`, or FAQ controls: `buttonVariants` sets `text-sm` and `whitespace-nowrap`, and Tailwind source order can let those beat a `className` override. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Do not add `maximumScale` or `userScalable: false`. No new `position: fixed` bar. No `whitespace-nowrap` on a label or template that must fit at 375px. No `min-w-[640px]`. No `md:text-sm` on a new control. New pages and cards use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- The public FAQ, footer label, sitemap path, and adventures toolbar stay PG-13 fantasy adventure. `app/faq/page.tsx`, `lib/seo/faq-data.ts`, and any new FAQ component must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `18+`, `21+`, `erotica`, or `spicy`, including comments. Do not mention a romance toggle, a content mode, or a heat setting. Do not copy plan blurbs from `lib/billing/catalog.json` (the Hero blurb contains the word romance). Tests may contain the banned-word regex. Do not copy a constraint sentence that spells those words into a production file.
- Zero new paid services. Zero new SQL files. Reactions live on `game_sessions.story_memory` (`jsonb`), the same pattern as `playerNotes`. Adventure pins live in `localStorage` only. FAQ copy reads catalog constants already in the repo. No `generateText`. No `fetch` from the new modules. No Stripe Price id in the FAQ.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are covered by `lib/**/*.ts`. Server actions stay thin and call those functions. The verification command is `pnpm typecheck && pnpm test && pnpm build`.
- Do not invent plan names, prices, or turn counts. Live catalog (`lib/billing/catalog.json`): free daily turns `12` via `FREE_DAILY_AI_TURNS`; Torchlight pack 35 turns, $6 once; Adventurer `basic` $22/mo, 200 turns; Hero `medium` $45/mo, 450 turns; Legend `advanced` $72/mo, 720 turns; Sovereign `max` $120/mo, 1100 turns. Annual list price is `plan.annualPriceUsd` (10× monthly). Friend bonus is `PLAYER_REFERRAL_BONUS_TURNS` (5) and `PLAYER_REFERRAL_MONTHLY_CAP` (3). Co-op host line is `PARTY_HOST_OUT_OF_TURNS` exactly. Do not copy the retired design numbers (Basic 500 turns, Medium 1500, free 25, unlimited).
- The journal tab list stays `grid-cols-4`. Do not add a fifth tab. `tests/game/journal-panel-markup.test.ts`, `tests/game/transcript-search-markup.test.ts`, and `tests/game/chapter-timeline-markup.test.ts` assert that class.
- `prepareGameStoryOpening` must not contain the identifier `lastTurn`. `tests/game/starter-opening-source.test.ts` slices that function and asserts `not.toMatch(/lastTurn/)`. Copy reactions with `parseTurnReactions` the same way `playerNotes` is copied. Do not mention `lastTurn` or `bookmarks` in that function.
- Do not edit `savePlayerNotesAction` or `toggleStoryBookmark`. Reactions are a new action.

## Locked decisions

1. **The shared id is `game_events.id`, not a turn index.** `EventMessage` sets `data-message-id={event.id}` and `id={\`story-message-${event.id}\`}`. Transcript hits use `messageId: message.id`. Chapter milestones that can jump use `messageId: message.id`. Bookmarks store that same UUID as `eventId`. `turnReactions` is `Record<string, TurnReactionKey>` keyed by that id. Optimistic rows use `id: "optimistic-pending"` and are not reactable.
2. **Four keys, one per narration, cap 100, reject when full.** `TurnReactionKey` is `"favorite" | "plot_twist" | "hilarious" | "chills"`. Visible labels are `Favorite`, `Plot twist`, `Hilarious`, `Chills`. Tapping the active key removes it. Tapping a different key on the same id replaces it and does not consume a new slot. A new id when `Object.keys(current).length >= 100` returns `{ code: "FULL" }` and does not evict. Evicting would drop a Favorite with no confirmation. Parse drops invalid entries and keeps the first 100 valid keys in insertion order so a corrupt blob cannot grow. Absent or empty maps are `undefined` on `StoryMemory`, not `{}`.
3. **Seated players do not see reactions.** This matches personal notes, not bookmarks and not pinned facts. Notes are owner-written, stripped in `getGameSession` and `getMyGameSessions` unless `owner_user_id === userId`, and the panel returns `null` when `canEdit` is false (`components/hud/player-notes-panel.tsx`). Pinned facts are shown to the party because `formatPinnedFactsForDm` is shared narration. Bookmarks are party-writable. Reactions are the owner's marks and must never enter the narrator, so the read rule is the notes rule: omit the map. `PlayerNotesPanel` copy already says the narrator never sees private notes. Reactions get the same boundary.
4. **Strip reactions everywhere notes are stripped, and nowhere the owner still needs them.** `omitTurnReactionsFromMemory` deletes `turnReactions` on the root object and inside `lastTurn.memory`, then `getGameSession` and `getMyGameSessions` chain it outside `omitPlayerNotesFromMemory(session.story_memory` so the existing notes source test still matches. The owner's `getGameSession` return stays the raw row. Do not strip the owner's account download in `lib/account/export-data.ts`. Story book Markdown and HTML already skip unknown memory keys; add a sentinel test so a future interpolation cannot print the map. Do not add reaction text to `buildStoryBook` or `formatStoryBookHtml`.
5. **The narrator never sees `turnReactions`.** `updateStoryMemoryFromTurn` destructures `turnReactions: _hiddenReactions` next to `playerNotes: _hiddenNotes` before `JSON.stringify(promptMemory)`. `mergeMemory` already returns `{ ...base }`, so the field on `base` survives a successful merge. `lib/ai/dm-context.ts` must not contain the identifier `turnReactions`. `compactMemoryForPrompt` must not print it. Do not add a prompt heading for reactions. `captureTurnSnapshot` and `persistStoryMemoryAfterTurn` re-read the fresh row and call `applyFreshTurnReactions` in the same window as `applyFreshPlayerNotes`, so a tap during the memory-model call is not overwritten. `prepareGameStoryOpening` copies `parseTurnReactions(previous.turnReactions)` onto `base` next to `playerNotes`.
6. **Owner-only mutation, narration rows only.** Inside the transaction, after `.for("update")`, the check is `session.owner_user_id !== userId` → `FORBIDDEN`. Do not select from `players`. A seat does not grant the write. Missing session is `NOT_FOUND`. A bad id is `INVALID` before any read. The event must be `event_type === "narration"` on that `session_id`, else `NOT_NARRATION`. `getUserId()` is the same helper notes use, so a guest who owns the session can react on that guest campaign. Do not call `getGameSession` (it throws). Do not call `grantCredits`, `generateText`, or `buildDmSystemPrompt`. Rate key `turn-reaction:${userId}`, limit 30, window 60 seconds, via `checkRateLimit`. Do not reuse `player-notes:` or `bookmark:`.
7. **The reaction bar is owner-only, optimistic, and only on persisted narration.** Render it under the narration prose, after `ReadAloudButton`, only when `canReact && sessionId && /^[0-9a-f-]{36}$/i.test(event.id)`. Not on the streaming "Now writing…" block, and not on combat, dice, loot, system, or player-action rows. Four wrapping pills. `aria-pressed` is true for the active key. Optimistic update writes `storyMemory.turnReactions` immediately, then calls the action. On `ok: false` or a throw, restore the previous map and toast. `canReact` is `initialSession.owner_user_id === currentPlayer.user_id`, the same boolean already passed as `isHost`.
8. **Search gains a Reacted chip only for the owner.** Add `{ id: "reacted", label: "Reacted" }` to `TRANSCRIPT_FILTERS`. `searchTranscript` takes optional `reactedIds`. The chip still requires a non-empty query, same as Bookmarked: a blank query returns no hits. `TranscriptSearchPanel` takes `showReactedFilter`. When it is false, the chip is not rendered and a `reacted` state resets to `all`. Journal passes `showReactedFilter={Boolean(canReact)}`. Seated players keep the five existing chips.
9. **Timeline badges do not consume `CHAPTER_MILESTONE_CAP`.** `buildChapterTimeline` takes optional `reactions`. While scanning, a `narration` message whose id is in the map appends `{ messageId, label }` on that chapter. Cap badges per chapter at 4. A chapter with badges and zero milestones is still emitted. Existing milestone kinds, the bookmark-wins-over-dice rule, `CHAPTER_TIMELINE_CAP`, and `CHAPTER_SCAN_CAP` stay. Badges are 44px buttons when `messageId` is set, using the same `onJumpToMessage`. Empty input still returns `{ chapters: [] }`.
10. **Solo versus co-op is `max_players`, not a new column.** `createGame` sets `max_players` to 1 for single player and 4 otherwise (`app/actions/game-actions.ts`). `party` on the card is `"solo"` when `max_players <= 1`, otherwise `"coop"`. `createdAt` is `session.created_at` as an ISO string. Both are derived in `toCampaignCard`. Default a missing `maxPlayers` to 1 so the existing unit fixture stays solo without asserting the new fields.
11. **Pins are local, pinned-first, and never a migration.** Storage key `eldoria:adventure-pins`. JSON array of UUID strings, cap 40, oldest dropped on overflow. `readAdventurePins(null)` returns `[]`. Every read and write is in `try/catch`. The client starts at `[]` and loads storage in `useEffect`, so the server render matches the first client render. Filter `pinned` shows only pinned cards. Other filters still sort pinned cards first, then the rest, each group sorted by the selected mode. Clear filters resets query, filter `all`, and sort `recent`. It does not unpin.
12. **`/adventures` reuses the lobby cards and does not replace the lobby.** `app/adventures/page.tsx` calls `listCampaignLibrary()` behind the same `DATABASE_URL` / `SKIP_DATABASE` guard as `app/page.tsx`, with `dynamic = "force-dynamic"`. The lobby heading `My Adventures` becomes a link to `/adventures` and the text stays `My Adventures` so `tests/game/campaign-library-markup.test.ts` still passes. The lobby list stays unfiltered. Do not add `/adventures` to `PUBLIC_SITEMAP_PATHS`. Add `/adventures` to `ROBOTS_DISALLOW`. The page title is `My Adventures — Eldoria` with no Open Graph block, matching `app/account/page.tsx`.
13. **Sort modes.** `recent`: `lastPlayedAt` descending, nulls last, then `sessionId` ascending. `turns`: `turnCount` descending, then `lastPlayedAt` descending, then `sessionId` ascending. `newest`: `createdAt` descending, empty dates last, then `sessionId` ascending. Search trims, slices to 80, and uses `indexOf` on the lowercased haystack of `name`, `characterName`, `location`, and `scenarioLabel`. Never pass the query to `RegExp`. A query whose `toLowerCase()` length differs from its original length returns no cards. An empty query does not filter.
14. **FAQ is one function, two renderings, live numbers.** `faqGuide()` in `lib/seo/faq-data.ts` is the only copy. The page renders it and passes the same question and answer strings to `faqPageJsonLd`. Do not write a second sentence in the client. The page is a server component using native `<details>`, the same accordion as `components/marketing/pricing-faq.tsx`. Do not add a client accordion. Four categories, 16 entries, ids listed in Task 6. Breadcrumb is a new `breadcrumbListJsonLd` helper. Do not change `breadcrumbJsonLd` (world pages pass `slug` and `title` and emit Eldoria / World / article).
15. **Public links.** `PUBLIC_SITEMAP_PATHS` gains `"/faq"` immediately after `"/pricing"`. `FOOTER_LINKS` gains `{ href: "/faq", label: "FAQ" }` immediately after Pricing. `/pricing` gains one text link under `PricingFaq`: `Help and players guide` to `/faq`. Footer links already use `min-h-11` and `flex-wrap`.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/turn-reactions.ts` | Create | Parse, cap, toggle, fresh merge, omit. Pure. |
| `app/actions/reaction-actions.ts` | Create | Owner-only toggle. No AI. No seat grant. |
| `lib/game/story-memory.ts` | Modify | Optional `turnReactions`. Sanitize on parse. |
| `lib/ai/story-memory-updater.ts` | Modify | Hide the key from the memory-model JSON. |
| `app/actions/game-actions.ts` | Modify | Omit the map for non-owners in the two existing returns. |
| `app/actions/game-engine-actions.ts` | Modify | Keep the key across opening, snapshot, and persist. |
| `components/hud/turn-reaction-bar.tsx` | Create | Four 44px pills, optimistic toggle, rollback. |
| `components/hud/narration-panel.tsx` | Modify | Mount the bar on persisted narration only. |
| `components/game-board.tsx` | Modify | Pass `canReact`, the map, and the change handler. |
| `lib/game/transcript-search.ts` | Modify | `reacted` filter. `reactedIds` optional. |
| `components/game/transcript-search-panel.tsx` | Modify | Reacted chip only when `showReactedFilter`. |
| `lib/game/chapter-timeline.ts` | Modify | Reaction badges beside milestones. |
| `components/hud/chapter-timeline.tsx` | Modify | Render badges as 44px jump buttons. |
| `components/hud/journal-panel.tsx` | Modify | Forward reactions and `canReact`. Keep four tabs. |
| `components/game/game-sidebar.tsx` | Modify | Forward `canReact`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Forward `canReact`. |
| `lib/game/adventures-filter.ts` | Create | Search, pills, sort, pins, pinned-first. Pure. |
| `lib/game/campaign-library.ts` | Modify | `party` and `createdAt` on the card. |
| `app/actions/campaign-library-actions.ts` | Modify | Pass `max_players` and `created_at`. |
| `components/game/campaign-library.tsx` | Modify | Heading link. Library variant with toolbar and pin. |
| `components/game/adventures-toolbar.tsx` | Create | Search, pills, sort, clear. |
| `app/adventures/page.tsx` | Create | Server load of `listCampaignLibrary`. |
| `app/adventures/adventures-client.tsx` | Create | Client shell, pin state, safe area. |
| `lib/seo/faq-data.ts` | Create | 4 categories, 16 answers, live catalog numbers. |
| `lib/seo/json-ld.ts` | Modify | Add `breadcrumbListJsonLd`. Do not change `breadcrumbJsonLd`. |
| `app/faq/page.tsx` | Create | Metadata, accordion, JSON-LD, CTAs. |
| `lib/seo/public-routes.ts` | Modify | Sitemap path `/faq`. Robots disallow `/adventures`. |
| `components/legal/site-footer.tsx` | Modify | FAQ link. |
| `app/pricing/pricing-client.tsx` | Modify | Link to `/faq` under the pricing FAQ. |
| `tests/game/turn-reactions.test.ts` | Create | Pure toggle, cap, omit, prompt exclusion. |
| `tests/game/turn-reactions-markup.test.ts` | Create | 44px bar, owner gate, no prompt identifier. |
| `tests/game/turn-reactions-action-source.test.ts` | Create | Owner lock, narration check, no seat, no model. |
| `tests/game/transcript-search.test.ts` | Modify | Reacted filter. |
| `tests/game/chapter-timeline.test.ts` | Modify | Badges do not evict milestones. |
| `tests/game/adventures-filter.test.ts` | Create | Search, sort, pins, pinned-first. |
| `tests/game/adventures-filter-markup.test.ts` | Create | 16px search, 44px controls, no overflow classes. |
| `tests/seo/faq-guide.test.ts` | Create | 16 answers, live numbers, PG-13, JSON-LD. |
| `tests/seo/faq-markup.test.ts` | Create | Accordion, sitemap, footer, pricing link. |
| `tests/lib/copy-lint.test.ts` | Modify | FAQ files exist and stay clean. |

## Verified contracts (do not rename)

These symbols exist on `main` at `f97b3ff`.

```ts
// lib/types.ts
export interface GameEvent {
  id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  player_id: string | null
}

// components/hud/narration-panel.tsx EventMessage
// data-message-id={event.id}
// id={`story-message-${event.id}`}
// StoryBookmarkButton uses event.id
// ReadAloudButton uses turnId={event.id}
// Optimistic player rows use id: "optimistic-pending" (player_action only)

// lib/game/story-bookmarks.ts
export const BOOKMARK_CAP = 25
// event ids must match /^[0-9a-f-]{36}$/i

// lib/game/player-notes.ts
export function parsePlayerNotes(raw: unknown): string | undefined
export function applyFreshPlayerNotes(memory: StoryMemory, notes: string | null | undefined): StoryMemory
export function omitPlayerNotesFromMemory(raw: Record<string, unknown> | null): Record<string, unknown> | null
// Deletes playerNotes on the root and on lastTurn.memory. Returns null for null.

// app/actions/notes-actions.ts
// savePlayerNotesAction: UUID check, checkRateLimit(`player-notes:${userId}`, { limit: 20, windowSeconds: 60 }),
// transaction, .for("update"), owner_user_id !== userId → FORBIDDEN, no players import.

// app/actions/bookmark-actions.ts
// toggleStoryBookmark allows owner OR a players seat. Reactions must not copy the seat branch.
// Narration check: event_type !== "narration" → NOT_NARRATION.

// app/actions/game-actions.ts
// getGameSession returns the raw row when session.owner_user_id === userId.
// Otherwise it returns story_memory: omitPlayerNotesFromMemory(session.story_memory ?? null).
// getMyGameSessions maps the same omit for rows whose owner_user_id !== userId.
// create path sets max_players: input.isSinglePlayer ? 1 : 4.

// lib/ai/story-memory-updater.ts
// updateStoryMemoryFromTurn destructures playerNotes: _hiddenNotes before JSON.stringify(promptMemory).
// mergeMemory returns { ...base, scene, facts, npcs, companions, threads, quests, promises, secrets }.

// lib/ai/dm-context.ts
// buildDmSystemPrompt interpolates compactMemoryForPrompt(memory, memoryBudget).
// It must not gain a turnReactions identifier. Tests already require the file not to match /playerNotes/.

// app/actions/game-engine-actions.ts
// captureTurnSnapshot applies applyFreshPlayerNotes last, from freshMemory.playerNotes.
// persistStoryMemoryAfterTurn does the same after replaceBookmarks.
// prepareGameStoryOpening copies parsePlayerNotes(previous.playerNotes) onto base.
// The sliced function must not contain lastTurn.

// lib/game/transcript-search.ts
export const TRANSCRIPT_FILTERS = [
  { id: "all", label: "All" },
  { id: "narration", label: "Narration" },
  { id: "actions", label: "My Actions" },
  { id: "dice", label: "Dice Rolls" },
  { id: "bookmarked", label: "Bookmarked" },
] as const
// Empty and whitespace queries return { hits: [], truncated: false } for every chip.

// lib/game/chapter-timeline.ts
export const CHAPTER_TURN_SIZE = 10
export const CHAPTER_MILESTONE_CAP = 6
export const CHAPTER_TIMELINE_CAP = 8
export function buildChapterTimeline(input: {
  messages: readonly ChapterTimelineMessage[] | null | undefined
  storyMemory: StoryMemory | null | undefined
  bookmarks: readonly ChapterTimelineBookmark[] | null | undefined
}): ChapterTimeline
// A bookmarked dice row is one bookmark milestone, not a dice milestone.
// Chapters with zero milestones are omitted. Empty input returns { chapters: [] }.

// lib/game/campaign-library.ts
export interface CampaignLibraryCard {
  sessionId: string
  name: string
  status: "waiting" | "playing" | "paused" | "finished"
  archivedAt: string | null
  isOwner: boolean
  characterName: string | null
  portraitUrl: string | null
  portraitAssetKey: string | null
  location: string
  scenarioLabel: string | null
  turnCount: number
  lastPlayedAt: string | null
  lastPlayedLabel: string
}
export function toCampaignCard(input: { /* fields above plus ownerUserId, viewerUserId, memory, nowMs */ }): CampaignLibraryCard

// app/actions/campaign-library-actions.ts
export async function listCampaignLibrary(): Promise<CampaignLibraryCard[]>
// scenarioLabel = starterScenario.title ?? customWorld.settingLabel ?? null
// characterName and location come from the viewer's player row.

// lib/game/composer-draft.ts
// Storage helpers take Storage | null | undefined and swallow throws. Copy that shape. Do not import the draft module.

// lib/seo/json-ld.ts
export function faqPageJsonLd(faqs: readonly { question: string; answer: string }[]): {
  "@context": string
  "@type": "FAQPage"
  mainEntity: { "@type": "Question"; name: string; acceptedAnswer: { "@type": "Answer"; text: string } }[]
}
export function serializeJsonLd(data: unknown): string
// JSON.stringify(data).replace(/</g, "\\u003c")
export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }): /* World crumbs */

// lib/seo/public-routes.ts
export const PUBLIC_SITEMAP_PATHS: readonly string[]
export const ROBOTS_DISALLOW: readonly ["/api/", "/admin/", "/game/", "/account/", "/dev/", "/join/", "/invite/"]
export function publicPageMetadata(input: { title: string; path: string; description?: string }): Metadata
export function siteOriginFromEnv(): string

// lib/billing/plans.ts
export const FREE_DAILY_AI_TURNS: number
export const PLANS: { id: string; name: string; priceUsd: number; annualPriceUsd: number; aiTurnsPerMonth: number }[]
export const TURN_PACK: { name: string; turns: number; priceUsd: number }

// lib/growth/player-referral-math.ts
export const PLAYER_REFERRAL_BONUS_TURNS = 5
export const PLAYER_REFERRAL_MONTHLY_CAP = 3

// lib/game/party-gate.ts
export const PARTY_HOST_OUT_OF_TURNS = "The host is out of party turns for now."

// components/legal/site-footer.tsx
const FOOTER_LINKS = [ /* ... Pricing, Account */ ]
// Each link is min-h-11, the nav is flex-wrap.

// app/pricing/page.tsx
// One serializeJsonLd(faqPageJsonLd(...)) script. Do not add a second FAQPage script there.
```

---

### Task 1: Turn-reaction helper

**Files:**
- Create: `lib/game/turn-reactions.ts`
- Modify: `lib/game/story-memory.ts` (interface near `playerNotes`, and `parseStoryMemory` beside the `playerNotes` omit)
- Test: `tests/game/turn-reactions.test.ts`

**Interfaces:**
- Consumes: `StoryMemory` from `@/lib/game/story-memory`
- Produces:
  - `TURN_REACTION_KEYS`, `TURN_REACTION_CAP` (100), `TurnReactionKey`, `TurnReactions`
  - `TURN_REACTION_LABELS: Record<TurnReactionKey, string>`
  - `isTurnReactionKey(value: unknown): value is TurnReactionKey`
  - `parseTurnReactions(raw: unknown): TurnReactions | undefined`
  - `toggleTurnReaction(current: TurnReactions | undefined, eventId: string, key: TurnReactionKey): { reactions: TurnReactions | undefined; active: TurnReactionKey | null; code?: "FULL" | "INVALID" }`
  - `applyFreshTurnReactions(memory: StoryMemory, raw: unknown): StoryMemory`
  - `omitTurnReactionsFromMemory(raw: Record<string, unknown> | null): Record<string, unknown> | null`
  - `reactionIds(reactions: TurnReactions | undefined): string[]`

- [ ] **Step 1: Write the failing test**

Create `tests/game/turn-reactions.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  TURN_REACTION_CAP,
  applyFreshTurnReactions,
  omitTurnReactionsFromMemory,
  parseTurnReactions,
  toggleTurnReaction,
} from "@/lib/game/turn-reactions"

const EVENT_A = "11111111-1111-4111-8111-111111111111"
const EVENT_B = "22222222-2222-4222-8222-222222222222"
const SENTINEL = "REACTION-SENTINEL-ZEPHYR"

describe("turn reactions", () => {
  it("toggles one key per narration and replaces without growing", () => {
    const on = toggleTurnReaction(undefined, EVENT_A, "favorite")
    expect(on.active).toBe("favorite")
    expect(on.reactions).toEqual({ [EVENT_A]: "favorite" })
    const swapped = toggleTurnReaction(on.reactions, EVENT_A, "chills")
    expect(swapped.active).toBe("chills")
    expect(Object.keys(swapped.reactions ?? {})).toEqual([EVENT_A])
    const off = toggleTurnReaction(swapped.reactions, EVENT_A, "chills")
    expect(off.active).toBeNull()
    expect(off.reactions).toBeUndefined()
  })

  it("rejects a new id when 100 reactions are stored and still allows removal", () => {
    const full: Record<string, "favorite"> = {}
    for (let i = 0; i < TURN_REACTION_CAP; i++) {
      full[`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`] = "favorite"
    }
    const blocked = toggleTurnReaction(full, EVENT_B, "plot_twist")
    expect(blocked.code).toBe("FULL")
    expect(blocked.reactions).toBe(full)
    const firstId = Object.keys(full)[0]!
    const removed = toggleTurnReaction(full, firstId, "favorite")
    expect(removed.code).toBeUndefined()
    expect(removed.reactions?.[firstId]).toBeUndefined()
  })

  it("drops bad keys and keeps the first 100 on parse", () => {
    const raw: Record<string, unknown> = { "not-a-uuid": "favorite", [EVENT_A]: "hilarious", [EVENT_B]: "nope" }
    expect(parseTurnReactions(raw)).toEqual({ [EVENT_A]: "hilarious" })
    expect(parseTurnReactions(null)).toBeUndefined()
    expect(toggleTurnReaction(undefined, "optimistic-pending", "favorite").code).toBe("INVALID")
  })

  it("round-trips on story memory and strips a non-owner copy including lastTurn", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const saved = parseStoryMemory({ ...base, turnReactions: { [EVENT_A]: "plot_twist", junk: "favorite" } })
    expect(saved?.turnReactions).toEqual({ [EVENT_A]: "plot_twist" })
    const cleared = applyFreshTurnReactions(saved!, null)
    expect(cleared.turnReactions).toBeUndefined()
    const hidden = omitTurnReactionsFromMemory({
      turnReactions: { [EVENT_A]: SENTINEL },
      lastTurn: { memory: { turnReactions: { [EVENT_A]: SENTINEL }, facts: ["kept"] } },
    })
    expect(JSON.stringify(hidden)).not.toContain(SENTINEL)
    expect(JSON.stringify(hidden)).toContain("kept")
    expect(omitTurnReactionsFromMemory(null)).toBeNull()
  })
})
```

Prompt exclusion is asserted in Task 2. This file does not read `dm-context.ts` or call `compactMemoryForPrompt`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/turn-reactions.test.ts`

Expected: FAIL because `lib/game/turn-reactions.ts` does not exist.

- [ ] **Step 3: Write the helper and the memory field**

`lib/game/turn-reactions.ts`:

```ts
import type { StoryMemory } from "@/lib/game/story-memory"

export const TURN_REACTION_KEYS = ["favorite", "plot_twist", "hilarious", "chills"] as const
export type TurnReactionKey = (typeof TURN_REACTION_KEYS)[number]
export type TurnReactions = Record<string, TurnReactionKey>
export const TURN_REACTION_CAP = 100
export const TURN_REACTION_LABELS: Record<TurnReactionKey, string> = {
  favorite: "Favorite",
  plot_twist: "Plot twist",
  hilarious: "Hilarious",
  chills: "Chills",
}

const EVENT_ID = /^[0-9a-f-]{36}$/i
const KEYS = new Set<string>(TURN_REACTION_KEYS)

export function isTurnReactionKey(value: unknown): value is TurnReactionKey {
  return typeof value === "string" && KEYS.has(value)
}

export function parseTurnReactions(raw: unknown): TurnReactions | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined
  const out: TurnReactions = {}
  for (const [id, key] of Object.entries(raw)) {
    if (!EVENT_ID.test(id) || !isTurnReactionKey(key) || out[id]) continue
    out[id] = key
    if (Object.keys(out).length >= TURN_REACTION_CAP) break
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export function reactionIds(reactions: TurnReactions | undefined): string[] {
  return reactions ? Object.keys(reactions) : []
}

export function toggleTurnReaction(
  current: TurnReactions | undefined,
  eventId: string,
  key: TurnReactionKey,
): { reactions: TurnReactions | undefined; active: TurnReactionKey | null; code?: "FULL" | "INVALID" } {
  if (!EVENT_ID.test(eventId) || !isTurnReactionKey(key)) {
    return { reactions: current, active: current?.[eventId] ?? null, code: "INVALID" }
  }
  const map: TurnReactions = { ...(current ?? {}) }
  if (map[eventId] === key) {
    delete map[eventId]
    return { reactions: Object.keys(map).length > 0 ? map : undefined, active: null }
  }
  if (!map[eventId] && Object.keys(map).length >= TURN_REACTION_CAP) {
    return { reactions: current, active: null, code: "FULL" }
  }
  map[eventId] = key
  return { reactions: map, active: key }
}

export function applyFreshTurnReactions(memory: StoryMemory, raw: unknown): StoryMemory {
  const parsed = parseTurnReactions(raw)
  if (parsed) return { ...memory, turnReactions: parsed }
  if (!memory.turnReactions) return memory
  const { turnReactions: _drop, ...rest } = memory
  return rest
}

export function omitTurnReactionsFromMemory(
  raw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw
  const next: Record<string, unknown> = { ...raw }
  delete next.turnReactions
  const lastTurn = next.lastTurn
  if (lastTurn && typeof lastTurn === "object" && !Array.isArray(lastTurn)) {
    const turn: Record<string, unknown> = { ...(lastTurn as Record<string, unknown>) }
    const nested = turn.memory
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const memory: Record<string, unknown> = { ...(nested as Record<string, unknown>) }
      delete memory.turnReactions
      turn.memory = memory
    }
    next.lastTurn = turn
  }
  return next
}
```

On `StoryMemory`, after `playerNotes?: string`, add:

```ts
  /** Owner marks on narration event ids. Absent when none are set. Omitted for seated players. */
  turnReactions?: TurnReactions
```

Import `TurnReactions` as a type from `@/lib/game/turn-reactions`. `turn-reactions.ts` already imports `StoryMemory`. That cycle is type-only if the story-memory import is `import type`. Use `import type` in `story-memory.ts`. Do not import `turn-reactions.ts` from `dm-context.ts`.

In `parseStoryMemory`, next to `playerNotes`:

```ts
  const turnReactions = parseTurnReactions((o as { turnReactions?: unknown }).turnReactions)
```

Add `turnReactions: _omitReactions` to the destructure that already omits `playerNotes`, and re-add `...(turnReactions ? { turnReactions } : {})` on the returned object. Do not leave the raw key in the rest spread.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/turn-reactions.test.ts`

Expected: PASS (without the source-file `it`, if you moved it).

- [ ] **Step 5: Commit**

```bash
git add lib/game/turn-reactions.ts lib/game/story-memory.ts tests/game/turn-reactions.test.ts
git commit -m "feat: add owner turn-reaction helper on story memory"
```

---

### Task 2: Owner action and prompt exclusion

**Files:**
- Create: `app/actions/reaction-actions.ts`
- Modify: `lib/ai/story-memory-updater.ts` (destructure around `playerNotes: _hiddenNotes`)
- Modify: `app/actions/game-actions.ts` (the two `omitPlayerNotesFromMemory(session.story_memory` returns)
- Modify: `app/actions/game-engine-actions.ts` (`prepareGameStoryOpening` copy, `captureTurnSnapshot` fresh apply, `persistStoryMemoryAfterTurn` fresh apply)
- Test: `tests/game/turn-reactions-action-source.test.ts`

**Interfaces:**
- Consumes: `toggleTurnReaction`, `applyFreshTurnReactions`, `parseTurnReactions`, `omitTurnReactionsFromMemory`
- Produces: `toggleTurnReactionAction(sessionId: string, eventId: string, key: TurnReactionKey): Promise<{ ok: true; turnReactions: TurnReactions | null; active: TurnReactionKey | null } | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "RATE" }>`

- [ ] **Step 1: Write the failing source test**

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, compactMemoryForPrompt } from "@/lib/game/story-memory"

const EVENT_A = "11111111-1111-4111-8111-111111111111"

describe("toggleTurnReactionAction source", () => {
  it("locks the row for the owner, checks narration, and does not call a model or a seat", () => {
    const action = fs.readFileSync("app/actions/reaction-actions.ts", "utf8")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/export async function toggleTurnReactionAction/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id !== userId/)
    expect(action).not.toMatch(/from "@\/lib\/db\/schema"[\s\S]*\bplayers\b/)
    expect(action).not.toMatch(/\bplayers\b/)
    expect(action).toMatch(/event_type !== "narration"/)
    expect(action).toMatch(/toggleTurnReaction/)
    expect(action).toMatch(/checkRateLimit\(`turn-reaction:\$\{userId\}`/)
    expect(action).toMatch(/limit: 30/)
    expect(action).toMatch(/windowSeconds: 60/)
    expect(action).not.toMatch(/generateText|buildDmSystemPrompt|grantCredits/)
  })

  it("omits reactions for non-owners and keeps them out of the narrator", () => {
    const games = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const start = games.indexOf("export async function getGameSession")
    const end = games.indexOf("export async function getSessionStoryMemory")
    expect(games.slice(start, end)).toMatch(/omitTurnReactionsFromMemory/)
    const listStart = games.indexOf("export async function getMyGameSessions")
    const listEnd = games.indexOf("export async function pauseGameSession")
    expect(games.slice(listStart, listEnd)).toMatch(/omitTurnReactionsFromMemory/)
    const updater = fs.readFileSync("lib/ai/story-memory-updater.ts", "utf8")
    expect(updater).toMatch(/turnReactions:\s*_hiddenReactions/)
    expect(fs.readFileSync("lib/ai/dm-context.ts", "utf8")).not.toMatch(/turnReactions/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/applyFreshTurnReactions/)
    expect(engine).toMatch(/parseTurnReactions/)
    const opening = engine.slice(
      engine.indexOf("export async function prepareGameStoryOpening"),
      engine.indexOf("export async function streamGameStoryOpening"),
    )
    expect(opening).toMatch(/parseTurnReactions/)
    expect(opening).not.toMatch(/lastTurn/)
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.turnReactions = { [EVENT_A]: "favorite" }
    expect(compactMemoryForPrompt(memory)).not.toContain("turnReactions")
    expect(compactMemoryForPrompt(memory)).not.toContain(EVENT_A)
  })
})
```

The `players` word ban is on the action file only. `game-engine-actions.ts` already mentions `players`. Do not apply that assertion to the engine file.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/turn-reactions-action-source.test.ts`

Expected: FAIL because the action file does not exist.

- [ ] **Step 3: Write the action and the four call sites**

`app/actions/reaction-actions.ts` follows `notes-actions.ts` for the lock and `bookmark-actions.ts` for the narration lookup, without the seat query:

```ts
"use server"

import { revalidatePath } from "next/cache"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import {
  isTurnReactionKey,
  toggleTurnReaction,
  type TurnReactionKey,
  type TurnReactions,
} from "@/lib/game/turn-reactions"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function toggleTurnReactionAction(
  sessionId: string,
  eventId: string,
  key: TurnReactionKey,
): Promise<
  | { ok: true; turnReactions: TurnReactions | null; active: TurnReactionKey | null }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "RATE" }
> {
  if (!UUID_RE.test(sessionId) || !UUID_RE.test(eventId) || !isTurnReactionKey(key)) {
    return { ok: false, code: "INVALID" }
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`turn-reaction:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  const result = await db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "FORBIDDEN" as const }

    const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const removing = memory.turnReactions?.[eventId] === key
    if (!removing && !memory.turnReactions?.[eventId]) {
      const [event] = await tx
        .select({ id: gameEvents.id, event_type: gameEvents.event_type })
        .from(gameEvents)
        .where(and(eq(gameEvents.id, eventId), eq(gameEvents.session_id, sessionId)))
        .limit(1)
      if (!event || event.event_type !== "narration") {
        return { ok: false as const, code: "NOT_NARRATION" as const }
      }
    }

    const toggled = toggleTurnReaction(memory.turnReactions, eventId, key)
    if (toggled.code === "FULL") return { ok: false as const, code: "FULL" as const }
    if (toggled.code === "INVALID") return { ok: false as const, code: "INVALID" as const }
    const next = { ...memory, turnReactions: toggled.reactions }
    if (!toggled.reactions) delete next.turnReactions
    await tx
      .update(gameSessions)
      .set({ story_memory: next as unknown as Record<string, unknown>, updated_at: new Date() })
      .where(eq(gameSessions.id, sessionId))
    return {
      ok: true as const,
      turnReactions: toggled.reactions ?? null,
      active: toggled.active,
    }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}
```

Removing an existing key does not require the event row to still exist. Adding or replacing does.

In both non-owner returns in `game-actions.ts`:

```ts
story_memory: omitTurnReactionsFromMemory(
  omitPlayerNotesFromMemory(session.story_memory ?? null),
),
```

Keep the inner call written as `omitPlayerNotesFromMemory(session.story_memory` so `tests/game/player-notes.test.ts` still matches.

In `updateStoryMemoryFromTurn`, add `turnReactions: _hiddenReactions` to the destructure and `turnReactions?: unknown` to the type, beside `playerNotes`.

In `captureTurnSnapshot` and `persistStoryMemoryAfterTurn`, wrap the existing `applyFreshPlayerNotes(...)` result:

```ts
applyFreshTurnReactions(
  applyFreshPlayerNotes(/* existing arguments */),
  freshMemory.turnReactions,
)
```

In `prepareGameStoryOpening`, next to `const playerNotes = parsePlayerNotes(previous.playerNotes)`:

```ts
const turnReactions = parseTurnReactions(previous.turnReactions)
```

and on `base`:

```ts
...(turnReactions ? { turnReactions } : {}),
```

Do not type the word `lastTurn` in that function.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/turn-reactions.test.ts tests/game/turn-reactions-action-source.test.ts tests/game/player-notes.test.ts tests/game/starter-opening-source.test.ts tests/ai/dm-context.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/actions/reaction-actions.ts app/actions/game-actions.ts app/actions/game-engine-actions.ts lib/ai/story-memory-updater.ts tests/game/turn-reactions-action-source.test.ts
git commit -m "feat: toggle owner turn reactions without telling the narrator"
```

---

### Task 3: Reaction bar, Reacted search, timeline badges

**Files:**
- Create: `components/hud/turn-reaction-bar.tsx`
- Modify: `components/hud/narration-panel.tsx`, `components/game-board.tsx`, `components/hud/journal-panel.tsx`, `components/game/game-sidebar.tsx`, `components/game/mobile-drawer-content.tsx`
- Modify: `lib/game/transcript-search.ts`, `components/game/transcript-search-panel.tsx`
- Modify: `lib/game/chapter-timeline.ts`, `components/hud/chapter-timeline.tsx`
- Test: `tests/game/turn-reactions-markup.test.ts`, plus the existing transcript and chapter tests

**Interfaces:**
- Consumes: `toggleTurnReactionAction`, `TURN_REACTION_KEYS`, `TURN_REACTION_LABELS`, `applyFreshTurnReactions`, `reactionIds`
- Produces: `TurnReactionBar` props `{ sessionId: string; eventId: string; active: TurnReactionKey | null; onChange: (next: TurnReactions | undefined) => void; reactions: TurnReactions | undefined }`. Journal props gain `canReact?: boolean`. `searchTranscript` input gains optional `reactedIds?: readonly string[]`. `ChapterBucket` gains `reactions: { messageId: string; label: string }[]`. `buildChapterTimeline` input gains optional `reactions?: TurnReactions | null`.

- [ ] **Step 1: Extend the pure tests**

In `tests/game/transcript-search.test.ts`, add a case: messages `n1` narration "The lantern held" and `n2` narration "The road held". Query `held`, filter `reacted`, `reactedIds: ["n1"]`. Expect only `n1`. Query blank with `reactedIds: ["n1"]` still returns no hits. A missing `reactedIds` with filter `reacted` returns no hits.

In `tests/game/chapter-timeline.test.ts`, add a case: one player action, then narration id `EVENT_A` with message "A hush fell", reactions `{ [EVENT_A]: "chills" }`. Expect that chapter's `milestones` unchanged in length versus the same call without reactions, and `reactions` equal to `[{ messageId: EVENT_A, label: "Chills" }]`. A fifth narration reaction in one chapter yields four badges. A chapter whose only new data is a reaction still appears when milestones would have been empty. The existing empty-input `toEqual({ chapters: [] })` stays passing. Do not require callers to pass `reactions`.

- [ ] **Step 2: Run those tests to verify the new cases fail**

Run: `pnpm exec vitest run tests/game/transcript-search.test.ts tests/game/chapter-timeline.test.ts`

Expected: FAIL on the new cases only.

- [ ] **Step 3: Implement filter, badges, and UI**

`passesFilter` in `transcript-search.ts`: when `filter === "reacted"`, return `reacted.has(message.id)` where `reacted` is a `Set` built from `input.reactedIds ?? []`. Add the chip after Bookmarked. Keep every existing chip id and label.

`TranscriptSearchPanel` props gain `reactedIds?: readonly string[]` and `showReactedFilter?: boolean`. Chip list is `TRANSCRIPT_FILTERS.filter((chip) => chip.id !== "reacted" || showReactedFilter)`. Pass `reactedIds` into `searchTranscript`. If `!showReactedFilter && filter === "reacted"`, call `setFilter("all")` during render by deriving the effective filter (`const effective = !showReactedFilter && filter === "reacted" ? "all" : filter`) instead of an effect.

`ChapterBucket`:

```ts
reactions: { messageId: string; label: string }[]
```

Always set `reactions` to an array. Default `[]` when the input omits the map. Import `TURN_REACTION_LABELS` and `isTurnReactionKey`. Only `eventType === "narration"` messages receive badges. Cap 4 per chapter with a local constant `CHAPTER_REACTION_BADGE_CAP = 4`. Include a chapter when `milestones.length > 0 || reactions.length > 0`. Apply the existing chapter-window cap before that filter, so reaction-only chapters still obey `CHAPTER_TIMELINE_CAP`.

`chapter-timeline.tsx`: under the chapter `h3`, if `chapter.reactions.length > 0`, render a `flex flex-wrap gap-2` row. Each badge is a `button type="button"` with `min-h-[44px] min-w-[44px] rounded-full border border-primary/25 bg-primary/10 px-3 text-base text-primary`, `onClick={() => onJumpToMessage?.(badge.messageId)}`. Label is `badge.label`. No `whitespace-nowrap`.

`turn-reaction-bar.tsx`:

```tsx
"use client"

import { useState } from "react"
import { toast } from "sonner"
import { toggleTurnReactionAction } from "@/app/actions/reaction-actions"
import {
  TURN_REACTION_KEYS,
  TURN_REACTION_LABELS,
  type TurnReactionKey,
  type TurnReactions,
} from "@/lib/game/turn-reactions"

export function TurnReactionBar({
  sessionId,
  eventId,
  active,
  reactions,
  onChange,
}: {
  sessionId: string
  eventId: string
  active: TurnReactionKey | null
  reactions: TurnReactions | undefined
  onChange: (next: TurnReactions | undefined) => void
}) {
  const [pending, setPending] = useState(false)

  const tap = (key: TurnReactionKey) => {
    if (pending) return
    const previous = reactions
    const optimistic = { ...(reactions ?? {}) }
    if (optimistic[eventId] === key) delete optimistic[eventId]
    else optimistic[eventId] = key
    const next = Object.keys(optimistic).length > 0 ? optimistic : undefined
    onChange(next)
    setPending(true)
    void toggleTurnReactionAction(sessionId, eventId, key)
      .then((result) => {
        if (!result.ok) {
          onChange(previous)
          const copy =
            result.code === "FULL"
              ? "You can mark 100 turns. Remove one first."
              : result.code === "FORBIDDEN"
                ? "Only the adventure owner can mark a turn."
                : result.code === "RATE"
                  ? "Too many changes. Try again in a minute."
                  : result.code === "NOT_NARRATION"
                    ? "Only story pages can be marked."
                    : result.code === "NOT_FOUND"
                      ? "This adventure is no longer available."
                      : "Could not mark that turn."
          toast.error(copy)
          return
        }
        onChange(result.turnReactions ?? undefined)
      })
      .catch(() => {
        onChange(previous)
        toast.error("Could not mark that turn.")
      })
      .finally(() => setPending(false))
  }

  return (
    <div className="mt-3 flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden" role="group" aria-label="Mark this turn">
      {TURN_REACTION_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={active === key}
          disabled={pending}
          onClick={() => tap(key)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-primary/25 bg-primary/5 px-3 text-base text-muted-foreground aria-pressed:border-primary/50 aria-pressed:bg-primary/15 aria-pressed:text-primary"
        >
          {TURN_REACTION_LABELS[key]}
        </button>
      ))}
    </div>
  )
}
```

Mount it in `EventMessage` only inside the narration branch, after `ReadAloudButton`, when `canReact && sessionId && /^[0-9a-f-]{36}$/i.test(event.id)`. Pass `active={reactions?.[event.id] ?? null}`. Thread `canReact`, `reactions`, and `onReactionsChange` from `NarrationPanel` props. Do not mount it in the loading or streaming blocks.

`game-board.tsx` handler:

```ts
const handleTurnReactionsChange = useCallback((turnReactions: TurnReactions | undefined) => {
  setStoryMemory((prev) => (prev ? applyFreshTurnReactions(prev, turnReactions ?? null) : prev))
}, [])
```

Pass `canReact={initialSession.owner_user_id === currentPlayer.user_id}` into `NarrationPanel`, `GameSidebar`, and `MobileDrawerContent`. Pass `reactions={storyMemory?.turnReactions}` and `onReactionsChange={handleTurnReactionsChange}` into `NarrationPanel`.

Journal builds the timeline with `reactions: canReact ? memory?.turnReactions : undefined`. Pass `reactedIds={canReact ? reactionIds(memory?.turnReactions) : []}` and `showReactedFilter={Boolean(canReact)}` into `TranscriptSearchPanel`. Sidebar and drawer forward `canReact` the same way they forward `canEditPlayerNotes`. Do not render a read-only badge for seated players.

Markup test `tests/game/turn-reactions-markup.test.ts` reads source and expects:
- `turn-reaction-bar.tsx` contains `min-h-[44px]`, `min-w-[44px]`, `text-base`, `aria-pressed`, `flex-wrap`, `overflow-x-hidden`, `Favorite`, `Plot twist`, `Hilarious`, `Chills`, and `onChange(previous)` (rollback).
- It does not contain `dangerouslySetInnerHTML`, `@/components/ui/button`, or `@/components/ui/input`.
- `narration-panel.tsx` still contains `data-message-id={event.id}` and contains `TurnReactionBar`.
- `journal-panel.tsx` still contains `grid-cols-4` and contains `showReactedFilter`.
- `transcript-search-panel.tsx` contains `Reacted`.
- `chapter-timeline.tsx` contains `chapter.reactions` and `min-h-[44px]`.
- `dm-context.ts` does not match `/turnReactions/`.
- The new bar file does not match `/mature|adult|nsfw|18\+|21\+|erotica|spicy/i`.

Also extend `tests/game/story-export-html.test.ts`: set `memory.turnReactions = { "11111111-1111-4111-8111-111111111111": "favorite" }` and expect the HTML not to contain `Favorite` from that map and not to contain `turnReactions`. The existing `SECRET-NOTE-ZEPHYR` assertion stays. If the word Favorite appears from some other fixture, use a unique label assertion on the event id instead: `expect(html).not.toContain("11111111-1111-4111-8111-111111111111")`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/turn-reactions-markup.test.ts tests/game/transcript-search.test.ts tests/game/transcript-search-markup.test.ts tests/game/chapter-timeline.test.ts tests/game/chapter-timeline-markup.test.ts tests/game/story-export-html.test.ts tests/game/journal-panel-markup.test.ts`

Expected: PASS. `transcript-search-markup.test.ts` looks for the string `Bookmarked`, which remains.

- [ ] **Step 5: Commit**

```bash
git add components/hud/turn-reaction-bar.tsx components/hud/narration-panel.tsx components/hud/journal-panel.tsx components/hud/chapter-timeline.tsx components/game/transcript-search-panel.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx lib/game/transcript-search.ts lib/game/chapter-timeline.ts tests/game/turn-reactions-markup.test.ts tests/game/transcript-search.test.ts tests/game/chapter-timeline.test.ts tests/game/story-export-html.test.ts
git commit -m "feat: show owner turn reactions in the story, search, and chapters"
```

---

### Task 4: Adventures search, filters, sort, and local pins

**Files:**
- Create: `lib/game/adventures-filter.ts`
- Create: `components/game/adventures-toolbar.tsx`
- Create: `app/adventures/page.tsx`
- Create: `app/adventures/adventures-client.tsx`
- Modify: `lib/game/campaign-library.ts`, `app/actions/campaign-library-actions.ts`, `components/game/campaign-library.tsx`, `lib/seo/public-routes.ts`
- Test: `tests/game/adventures-filter.test.ts`, `tests/game/adventures-filter-markup.test.ts`

**Interfaces:**
- Consumes: `CampaignLibraryCard`
- Produces:
  - `AdventureFilter = "all" | "solo" | "coop" | "pinned"`
  - `AdventureSort = "recent" | "turns" | "newest"`
  - `ADVENTURE_FILTERS`, `ADVENTURE_SORTS`
  - `filterAdventures(input: { cards: readonly CampaignLibraryCard[]; query: string; filter: AdventureFilter; sort: AdventureSort; pinnedIds: readonly string[] }): CampaignLibraryCard[]`
  - `ADVENTURE_PINS_KEY = "eldoria:adventure-pins"`
  - `readAdventurePins(storage: Storage | null | undefined): string[]`
  - `toggleAdventurePin(storage: Storage | null | undefined, sessionId: string): string[]`
  - `CampaignLibraryCard.party: "solo" | "coop"`
  - `CampaignLibraryCard.createdAt: string`

- [ ] **Step 1: Write the failing filter test**

Cover these cases in `tests/game/adventures-filter.test.ts` with small card fixtures (`party`, `createdAt`, `lastPlayedAt`, `turnCount`, `name`, `characterName`, `location`, `scenarioLabel`, `sessionId`):

- Query `mira` matches hero name, not an unrelated title. Query `sunken` matches `scenarioLabel`. Query `rivervale` matches `location`. Query is case-insensitive. Query `.*` does not match a card whose name is `abc`. Query `İ` returns `[]`. Query longer than 80 characters is sliced before match.
- Filter `solo` drops `party: "coop"`. Filter `coop` drops solo. Filter `pinned` returns only ids in `pinnedIds`.
- Sort `turns` orders 10 before 2. Sort `newest` orders a later `createdAt` first. Sort `recent` orders a later `lastPlayedAt` first and puts null `lastPlayedAt` last. Ties break on `sessionId` ascending.
- Pinned ids sort ahead of unpinned ids inside `recent`. A pin that is not in `cards` does not throw.
- `readAdventurePins(null)` is `[]`. `toggleAdventurePin` on a fake storage that throws returns the previous list (seed the fake to throw on `setItem`). A non-UUID is dropped on read. The 41st pin drops the oldest.

Do not import React in this test.

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm exec vitest run tests/game/adventures-filter.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the helper, card fields, page, and toolbar**

`filterAdventures` implements locked decisions 11 and 13. Haystack is `[card.name, card.characterName ?? "", card.location, card.scenarioLabel ?? ""].join("\n")`. Compare with `haystack.toLowerCase().indexOf(needle)`.

`toCampaignCard` input gains optional `maxPlayers?: number` and `createdAt?: Date | string | null`. `party` is `"solo"` when `(maxPlayers ?? 1) <= 1`, else `"coop"`. `createdAt` is a valid ISO string or `""`. `listCampaignLibrary` passes `maxPlayers: session.max_players` and `createdAt: session.created_at`. The existing fixture in `tests/game/campaign-library.test.ts` does not pass `maxPlayers`, so that card's `party` is `"solo"`. Do not change that test unless it starts failing because the return object is compared with `toEqual` on the whole card. It currently uses `toBe` on individual fields. Leave it.

`CampaignLibrary` gains `variant?: "lobby" | "library"`. Default `"lobby"`. The heading becomes:

```tsx
<Link href="/adventures" className="inline-flex min-h-11 items-center font-display text-sm tracking-wide">
  My Adventures
</Link>
```

on both variants. `variant="library"` renders `AdventuresToolbar` and a pin button on each card (`aria-pressed`, `aria-label` `Pin adventure` or `Unpin adventure`, `min-h-[44px] min-w-[44px] text-base`). It filters with `filterAdventures` before the existing active / completed / archived split, preserving pinned-first order within each group by filtering the already-sorted array rather than sorting again. When `variant` is `lobby`, do not render the toolbar or the pin button.

`AdventuresToolbar` props: `query`, `filter`, `sort`, `onQuery`, `onFilter`, `onSort`, `onClear`, `showClear`. Search input: `type="search"`, `inputMode="search"`, `enterKeyHint="search"`, `autoComplete="off"`, `maxLength={80}`, `aria-label="Search adventures"`, `placeholder="Search adventures"`, `className="min-h-[44px] w-full min-w-0 rounded-md border border-border bg-background px-3 text-base"`. Pills: `role="group"` `aria-label="Filter adventures"`, `flex flex-wrap gap-2`, each button `min-h-[44px] rounded-full border px-3 text-base` `aria-pressed`. Sort: native `<select aria-label="Sort adventures" className="min-h-[44px] w-full rounded-md border border-border bg-background px-3 text-base">` with options Recent, Turns, Newest. Clear button, when `showClear`, text `Clear filters`, `min-h-[44px] text-base`. `showClear` is true when the query is non-empty or the filter is not `all` or the sort is not `recent`.

Empty library variant: if the unfiltered non-archived list is empty, keep `No adventures yet. Start one below.` When the unfiltered list is non-empty and the filtered list is empty, render `No adventures match these filters.` and rely on the toolbar Clear button. Do not use that sentence on the lobby variant.

`app/adventures/page.tsx`:

```tsx
import { listCampaignLibrary } from "@/app/actions/campaign-library-actions"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import { AdventuresClient } from "./adventures-client"

export const dynamic = "force-dynamic"
export const metadata = { title: "My Adventures — Eldoria" }

export default async function AdventuresPage() {
  let campaigns: CampaignLibraryCard[] = []
  if (process.env.DATABASE_URL && process.env.SKIP_DATABASE !== "1") {
    try {
      campaigns = await listCampaignLibrary()
    } catch (error) {
      console.error("Failed to load adventures:", error)
    }
  }
  return <AdventuresClient initialCards={campaigns} />
}
```

`adventures-client.tsx` is `"use client"`. Outer shell: `min-h-dvh overflow-x-hidden bg-background px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Inner: `mx-auto max-w-lg min-w-0`. A `min-h-[44px] text-base` link back to `/` with label `Lobby`. Pin state: `useState<string[]>([])`, then `useEffect` that calls `readAdventurePins(window.localStorage)`. Pin toggle calls `toggleAdventurePin(window.localStorage, sessionId)` and stores the return value. Render `<CampaignLibrary variant="library" initialCards={initialCards} pinnedIds={pins} onTogglePin={toggle} />`. Add those two optional props to `CampaignLibrary`. Lobby callers omit them.

`ROBOTS_DISALLOW` becomes the existing tuple plus `"/adventures"`. Do not add `/adventures` to `PUBLIC_SITEMAP_PATHS`.

Markup test expects the toolbar source to contain `text-base`, `min-h-[44px]`, `Search adventures`, `Clear filters`, `overflow-x-hidden`, `flex-wrap`, and not `md:text-sm`, `@/components/ui/input`, `whitespace-nowrap`, or `min-w-[640px]`. It expects `app/adventures/page.tsx` to contain `force-dynamic` and not `"use client"`. It expects `public-routes.ts` to contain `"/adventures"` inside `ROBOTS_DISALLOW` and not inside `PUBLIC_SITEMAP_PATHS`. It expects `campaign-library.tsx` to contain `href="/adventures"` and `My Adventures`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/adventures-filter.test.ts tests/game/adventures-filter-markup.test.ts tests/game/campaign-library.test.ts tests/game/campaign-library-markup.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/adventures-filter.ts lib/game/campaign-library.ts app/actions/campaign-library-actions.ts components/game/adventures-toolbar.tsx components/game/campaign-library.tsx app/adventures/page.tsx app/adventures/adventures-client.tsx lib/seo/public-routes.ts tests/game/adventures-filter.test.ts tests/game/adventures-filter-markup.test.ts
git commit -m "feat: filter and pin My Adventures in the browser"
```

---

### Task 5: Public FAQ, JSON-LD, sitemap, and footer

**Files:**
- Create: `lib/seo/faq-data.ts`
- Create: `app/faq/page.tsx`
- Modify: `lib/seo/json-ld.ts`, `lib/seo/public-routes.ts`, `components/legal/site-footer.tsx`, `app/pricing/pricing-client.tsx`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/seo/faq-guide.test.ts`, `tests/seo/faq-markup.test.ts`

**Interfaces:**
- Consumes: `FREE_DAILY_AI_TURNS`, `PLANS`, `TURN_PACK`, `PLAYER_REFERRAL_BONUS_TURNS`, `PLAYER_REFERRAL_MONTHLY_CAP`, `PARTY_HOST_OUT_OF_TURNS`, `faqPageJsonLd`, `serializeJsonLd`, `publicPageMetadata`, `siteOriginFromEnv`
- Produces:
  - `FaqCategoryId = "getting-started" | "iphone" | "coop" | "plans"`
  - `faqGuide(): { id: FaqCategoryId; title: string; entries: { id: string; question: string; answer: string }[] }[]`
  - `breadcrumbListJsonLd(input: { origin: string; crumbs: readonly { name: string; path: string }[] })`

- [ ] **Step 1: Write the failing FAQ test**

`tests/seo/faq-guide.test.ts`:
- `faqGuide()` has length 4 and titles `Getting Started`, `Playing on iPhone and Mobile`, `Co-op and Sharing Stories`, `Plans and Free Turns`.
- Flat entries length is 16. Every question and answer is a non-empty string shorter than 600 characters. Questions are unique.
- The joined answers include `String(FREE_DAILY_AI_TURNS)`, `TURN_PACK.name`, `String(TURN_PACK.turns)`, each `PLANS` name, each `plan.priceUsd`, each `plan.aiTurnsPerMonth`, `String(PLAYER_REFERRAL_BONUS_TURNS)`, `PARTY_HOST_OUT_OF_TURNS`, `Continue with Google`, `Download story book`, `Download HTML Book`, `/join/`, `Custom world`, and `Cancel Subscription`.
- Joined text does not match `/mature|adult|nsfw|18\+|21\+|erotica|spicy/i`.
- `faqPageJsonLd` over the flat entries has `@type` `FAQPage` and `mainEntity` length 16. `serializeJsonLd` of that object does not contain `</`.
- `breadcrumbListJsonLd({ origin: "https://eldoria.app", crumbs: [{ name: "Eldoria", path: "/" }, { name: "FAQ", path: "/faq" }] })` has `@type` `BreadcrumbList`, position 1 item `https://eldoria.app`, position 2 item `https://eldoria.app/faq`. It does not contain `World`.

`tests/seo/faq-markup.test.ts` reads source:
- `app/faq/page.tsx` contains `publicPageMetadata`, `faqPageJsonLd`, `breadcrumbListJsonLd`, `serializeJsonLd`, `faqGuide`, `<details`, `min-h-[44px]`, `text-base`, `overflow-x-hidden`, `href="/"`, `href="/pricing"`, and not `"use client"`.
- `lib/seo/public-routes.ts` `PUBLIC_SITEMAP_PATHS` contains `"/faq"`.
- `components/legal/site-footer.tsx` contains `href: "/faq"` and `label: "FAQ"`.
- `app/pricing/pricing-client.tsx` contains `href="/faq"` and `Help and players guide`.
- None of `app/faq/page.tsx` or `lib/seo/faq-data.ts` match the banned regex.

`tests/lib/copy-lint.test.ts`: add `"app/faq/page.tsx"` and `"lib/seo/faq-data.ts"` to `PUBLIC_MARKETING_SURFACES`. Add a dedicated `it` that those two files exist and do not match `/mature|adult|nsfw|18\+|21\+|erotica|spicy/i`, and that `app/sitemap.ts` source contains `allPublicSitemapPaths` (already true) and `lib/seo/public-routes.ts` contains `"/faq"`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/seo/faq-guide.test.ts tests/seo/faq-markup.test.ts`

Expected: FAIL because `lib/seo/faq-data.ts` does not exist.

- [ ] **Step 3: Write the data, the breadcrumb helper, and the page**

`breadcrumbListJsonLd` in `lib/seo/json-ld.ts`:

```ts
export function breadcrumbListJsonLd(input: {
  origin: string
  crumbs: readonly { name: string; path: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: input.crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.path === "/" ? origin : `${origin}${crumb.path}`,
    })),
  }
}
```

Do not edit `breadcrumbJsonLd`.

`faqGuide()` builds answers with the live constants. Use these questions and answer facts, in this order. Wording can wrap the facts into full sentences. Do not add a seventeenth entry. Do not mention content settings.

Getting Started (`getting-started`):
1. `what-is-eldoria` — What is Eldoria? A free fantasy story in the browser. You are the hero. You make a choice, roll the dice, and the story continues.
2. `start` — How do I start? Open the lobby, name the hero, and begin. There is no download.
3. `sign-in` — How do I sign in? Create an account with email. When the sign-in screen shows Continue with Google, you can use that too. A guest story stays in that browser until you sign in, and the account then keeps it.
4. `first-turns` — How many free turns do I start with? Guests and signed-in players with no plan get `${FREE_DAILY_AI_TURNS}` turns each UTC day. That daily allowance is the free start. It refills the next UTC day.

Playing on iPhone and Mobile (`iphone`):
5. `iphone-safari` — Can I play on iPhone Safari? Yes. Eldoria runs in Safari. There is no app to install.
6. `tap-targets` — Why does the page stay put when I tap a field? Story and search fields use 16px type, and the main controls are at least 44px tall, so Safari does not zoom the page when you tap them.
7. `read` — How do I move through a long chapter? Open Journal. Search jumps to a line. Chapters lists the beats. Read aloud uses the phone's own speech and does not spend a turn.
8. `resume-phone` — Can I leave and come back? A signed-in adventure stays on the account. Open My Adventures or the lobby and choose Resume. A guest adventure stays in that browser until you sign in.

Co-op and Sharing Stories (`coop`):
9. `invite` — How do I play with a friend? The host copies an invite link. A friend opens that `/join/` link and sits at the table. When two or more characters are seated, turns come from the host's allowance. Include `PARTY_HOST_OUT_OF_TURNS` verbatim.
10. `export` — Can I save a copy of the story? On the character sheet, Download story book saves Markdown. Download HTML Book saves a page you can open or print.
11. `notes` — Who can read my notes? Your notes in the Journal are only for the adventure owner. The narrator does not read them. They are left out of the story book.
12. `worlds` — Can I make my own world? Custom world on the lobby asks for a setting, a starting companion, and an optional opening hook. You can also start from a one-chapter scenario.

Plans and Free Turns (`plans`):
13. `daily-and-pack` — What are the free turns and the turn pack? Repeat the daily count. `${TURN_PACK.name}` adds `${TURN_PACK.turns}` banked turns for `$${TURN_PACK.priceUsd}` once, used after the included allowance. A friend who signs up from your invite and finishes a first turn grants `${PLAYER_REFERRAL_BONUS_TURNS}` bonus turns to each of you, for up to `${PLAYER_REFERRAL_MONTHLY_CAP}` friends a month. An invite to yourself adds nothing.
14. `plans` — What do the plans include? One sentence per plan from `PLANS`: `${name} is $${priceUsd}/month or $${annualPriceUsd}/year and includes ${aiTurnsPerMonth.toLocaleString()} turns each month.` Say the yearly price still refills that plan's monthly turns each calendar month. Do not paste `blurb` or `perks`.
15. `cancel` — Can I cancel anytime? Yes. Open Account and choose Cancel Subscription. Eldoria sends you to Stripe's billing portal to confirm. You keep the plan through the period you already paid for, then play continues with `${FREE_DAILY_AI_TURNS}` free turns each UTC day.
16. `who-pays` — Who pays when we play together? A solo adventure spends the seated player's own turns. When two or more characters are seated, turns come from the host's allowance. Include `PARTY_HOST_OUT_OF_TURNS` verbatim. Point the reader to `/pricing` for the plan list.

`app/faq/page.tsx` is a server component. Metadata:

```ts
export const metadata = publicPageMetadata({
  title: "FAQ — Eldoria",
  path: "/faq",
  description: "How to play Eldoria on iPhone, share a co-op story, and use free daily turns.",
})
```

Body: `min-h-dvh overflow-x-hidden bg-background`. Inner `mx-auto max-w-2xl min-w-0 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Two scripts, each `type="application/ld+json"` and `dangerouslySetInnerHTML={{ __html: serializeJsonLd(...) }}`, one for `faqPageJsonLd` of every entry, one for `breadcrumbListJsonLd` with crumbs Eldoria `/` and FAQ `/faq`. Use `siteOriginFromEnv()` as `origin`. Jump row: `nav` with `aria-label="FAQ sections"`, `flex flex-wrap gap-2`, each `Link` `min-h-[44px] inline-flex items-center rounded-full border px-3 text-base` to `#getting-started`, `#iphone`, `#coop`, `#plans`. Each category is a `section` with that id and an `h2` of `category.title`. Each entry is `<details className="border-b border-border/60"><summary className="flex min-h-[44px] cursor-pointer list-none items-center text-base [&::-webkit-details-marker]:hidden">{question}</summary><p className="break-words pb-3 text-base text-muted-foreground">{answer}</p></details>`. CTAs: `Play free` to `/` and `See plans` to `/pricing`, each `inline-flex min-h-[44px] w-full items-center justify-center rounded-md px-4 text-base sm:w-auto`. Render `SiteFooter` at the bottom. Do not use `PublicShell` if that forces a single play label and a world-shaped header. A plain page is the right shell here.

Footer entry after Pricing: `{ href: "/faq", label: "FAQ" }`.

In `pricing-client.tsx`, immediately after `<PricingFaq items={faqs} />`:

```tsx
<Link href="/faq" className="inline-flex min-h-[44px] items-center text-base text-primary">
  Help and players guide
</Link>
```

`PUBLIC_SITEMAP_PATHS`: insert `"/faq"` after `"/pricing"`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/seo/faq-guide.test.ts tests/seo/faq-markup.test.ts tests/seo/json-ld.test.ts tests/lib/copy-lint.test.ts tests/pricing/pricing-markup.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/faq-data.ts lib/seo/json-ld.ts lib/seo/public-routes.ts app/faq/page.tsx components/legal/site-footer.tsx app/pricing/pricing-client.tsx tests/seo/faq-guide.test.ts tests/seo/faq-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add a public FAQ page to the sitemap and footer"
```

---

### Task 6: Verify

**Files:** none new.

- [ ] **Step 1: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three exit 0. Do not lower coverage thresholds if a new `lib/` file drops a percentage. Add the missing pure-function cases instead.

- [ ] **Step 2: iPhone layout check**

At 375, 390, and 430 CSS pixels, confirm:
- The reaction row wraps and does not scroll sideways. Each pill is at least 44px tall.
- Transcript chips, including Reacted for the owner, wrap. The search input is 16px.
- Chapter badges wrap under the chapter title.
- `/adventures` search is 16px, pills and the sort `<select>` are at least 44px, and the document does not scroll sideways. Clear filters is visible when a query excludes every card.
- `/faq` jump pills and summaries are at least 44px, and the document does not scroll sideways.
- The footer still wraps on the lobby, `/pricing`, and `/faq`.

There is no jsdom in this repo. Check with the browser tools against `pnpm dev`, or record that the markup tests were the substitute if a browser is unavailable. Do not add Playwright.

- [ ] **Step 3: Privacy spot check**

As a seated non-owner, the narration row has no reaction bar, the Reacted chip is absent, and chapter badges are absent. `getGameSession` for that user does not include `turnReactions` or a nested `lastTurn.memory.turnReactions`. A DM turn's system prompt builder file still has no `turnReactions` identifier. The story book HTML does not contain a reaction event id.

## Spec coverage

| Requirement | Task |
| --- | --- |
| Pure `lib/game/turn-reactions.ts`, four keys, cap 100, reject when full | Task 1 |
| Store on `story_memory.turnReactions` keyed by `game_events.id` | Tasks 1–3 |
| Owner-only action, auth, rate limit, narration check | Task 2 |
| Seated players omitted, matching notes | Tasks 2–3 |
| Never inject into `dm-context`, `compactMemoryForPrompt`, or the memory updater prompt | Task 2 |
| 44px reaction bar, optimistic toggle, rollback | Task 3 |
| Reacted filter and timeline badges | Task 3 |
| Pure `lib/game/adventures-filter.ts`, search, pills, sort, pinned-first | Task 4 |
| `localStorage` pins, SSR and private-mode safe | Task 4 |
| `/adventures` toolbar, 16px search, 44px controls, clear filters, no 375px overflow | Task 4 |
| `lib/seo/faq-data.ts`, 4 categories, 16 accurate answers | Task 5 |
| PG-13 copy lint including `/faq` and `lib/seo/faq-data.ts` | Task 5 |
| `/faq` metadata, FAQPage, BreadcrumbList, `serializeJsonLd`, accordion, CTAs | Task 5 |
| Sitemap and footer, plus a pricing link | Task 5 |
| No SQL, no new LLM call, no new dependency | All tasks |

## Out of scope

- No fifth journal tab.
- No reaction on player actions, dice, combat, loot, system rows, or the streaming ink block.
- No party-visible or read-only reaction badges.
- No eviction of an old reaction when the cap is hit.
- No database column, pin table, or shared pin across devices.
- No change to bookmark, notes, pinned-fact, or pacing actions.
- No second FAQPage script on `/pricing`.
- No `aggregateRating` and no `offers` block on the FAQ JSON-LD.

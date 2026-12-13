# Wave 20 — Chapter Timeline, Co-op Invite OG Card, and Reading Progress / Shortcuts

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a player jump through a campaign as numbered chapters, share a co-op invite whose social card stays generic and PG-13, and see reading progress plus desktop keyboard shortcuts that never steal iPhone typing.

**Architecture:** Three batches, one implementation pass, after this docs-only landing. Batch 1 is a pure chapter builder over messages already on the client, plus a journal section whose tappable rows call the existing jump-to-turn handler. Batch 2 is a constant social-card payload and a Satori image route that never reads the database, plus tap-target polish on the join screen. Batch 3 is a pure scroll-fraction helper, a 2px progress bar on the narration viewport, and a pure key matcher wired to story search, the action composer, and the mobile drawer. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6` in `package.json`), React 19, `ImageResponse` from `next/og` (already used by `app/opengraph-image.tsx`, `app/world/[slug]/opengraph-image.tsx`, and `app/play/[slug]/opengraph-image.tsx`), Vitest node environment (`tests/**/*.test.ts` only), existing `d20BannerModel` in `lib/game/dice-summary.ts`, existing `jumpToTranscriptMessage` in `components/game-board.tsx`, existing `onStoryLogScroll` viewport lookup in `lib/client/scroll-story-log.ts`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `c19aae6` (`Wave 19: Dynamic OG Social Cards, Affiliate Promo Kit & $0 Browser Read-Aloud (#79)`). Full SHA `c19aae61ff1c9985b4d0c0f72549d2dcbd789268`. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` on this repo's dynamic pages are already a Promise. `app/join/[sessionId]/page.tsx` uses `params: Promise<{ sessionId: string }>`. Keep that shape. Do not revert it to a synchronous `{ sessionId: string }` argument.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` (and `min-w-[44px]` when it is an icon-only control). New `<input>`, `<textarea>`, and `<select>` elements use `text-base` and do not use `@/components/ui/input` (that component hardcodes `md:text-sm` in `components/ui/input.tsx`, which `text-base` does not remove). Do not use `@/components/ui/button` for a control whose label must wrap: `buttonVariants` sets `text-sm` and `whitespace-nowrap`. Existing join `Button`s may stay if the `className` passed through `cn(buttonVariants(...))` includes `text-base`, `min-h-[44px]`, `h-auto`, and `whitespace-normal` so `twMerge` drops the conflicting utilities. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Do not add `maximumScale` or `userScalable: false`. No new `position: fixed` bar. No `whitespace-nowrap` on a label that must fit at 375px. No `min-w-[640px]`. No `md:text-sm` on a new control. New cards use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- The join shells already use `safe-area-body` (`padding-left/right: env(safe-area-inset-*)` in `app/globals.css`) and `overflow-x-hidden`. Keep both. Add top and bottom safe-area padding on those shells so the home indicator does not cover the join button. The story scroller already has `overflow-x-hidden` (`game-story-scroll` on `NarrationPanel`). Leave it. The progress bar is `absolute` inside the narration wrapper, `pointer-events-none`, 2px tall (`h-0.5`). It is not a fixed bar and it is not a control.
- Public join copy and the new OG files stay PG-13 fantasy adventure. The new source files in the copy-lint checklist must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `18+`, or `21+`, including comments. Do not copy a constraint sentence that spells those words into a production file. Do not put a private campaign title, a player name, or a room-status flag on the OG image. The image route performs zero database lookups.
- Zero new paid services. Zero new SQL files. Zero new LLM calls. Do not call `fetch`, `generateText`, an external font host, or an external image host from any new file. Do not import `@/lib/db` from the OG route or from `lib/seo/join-og.ts`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are covered by `lib/**/*.ts`. The verification command is `pnpm typecheck && pnpm test && pnpm build`.

## Locked decisions

1. **`StoryMemory` has no `events` array.** Verified in `lib/game/story-memory.ts` (`StoryMemory` fields are `threads`, `quests`, `companions`, `npcs`, `facts`, `places`, `scene`, `promises`, `journal`, `bookmarks`, and the other keys listed in the interface). Do not add `events`. Do not change `parseStoryMemory`. Do not change `lib/ai/story-memory-updater.ts`. Do not add a migration. "Major story events" in this wave means existing `threads` (title + status) and `facts` (strings), read defensively. Promises, secrets, `lookVibe`, relationship `journal`, and quests stay out of the timeline. Quests already render on the Quests tab. Promises already feed `buildChapterRecap`.
2. **Chapters are every 10 loaded player turns.** A chapter is `Math.max(1, Math.ceil(playerActionCount / 10))` after walking the loaded messages in order. The message that is the 10th `player_action` is still Chapter 1. The 11th starts Chapter 2. Messages before the first `player_action` are Chapter 1. This is not an LLM chapter break. Titles are exactly `Chapter ${number}`.
3. **Milestones are three kinds, deduped, capped, and null-safe.** Memory beats (no `messageId`). Bookmarks whose `excerpt` is non-empty. Standout d20 rolls whose natural face is 20 or 1, detected with `d20BannerModel` (the same natural-face rule as `rollIsNatural20` in `lib/game/milestones.ts`). One row per loaded `messageId`. A bookmark wins over a dice row on the same id. Rows whose id is in the loaded message list are buttons. Rows without a loaded id are read-only. Empty labels are dropped. Malformed entries are skipped. The builder never throws.
4. **Jump uses Wave 16's handler unchanged.** `jumpToTranscriptMessage` in `components/game-board.tsx` already sets `mobileDrawerOpen` to false, stores `{ id, token }`, and the effect calls `scrollTranscriptMessage`, which `scrollIntoView`s `[data-message-id="..."]`. `NarrationPanel` already rings the row with `ring-2 ring-primary/60` when `highlightedMessageId` matches, for `TRANSCRIPT_HIGHLIGHT_MS` (1800). The timeline button calls `onJumpToMessage(messageId)` and does nothing else. Do not write a second scroller.
5. **The co-op card is a constant.** `JOIN_OG_CARD` is the only text painted into `app/join/[sessionId]/opengraph-image.tsx`. Badge `CO-OP INVITE`. Title `Join an Adventure in Eldoria`. Subtitle `Step into a shared fantasy campaign — host covers turns, free to join.` The route awaits `params` because Next.js 16 dynamic APIs are Promises, then discards `sessionId`. It does not call `notFound()`, does not read `gameSessions`, and does not export `generateStaticParams` (session ids are unbounded). Static `alt` is `Join an Eldoria adventure`.
6. **The invite page may keep the campaign name for the person who opened the link.** `JoinPreview.name` stays on the in-page description in `app/join/[sessionId]/client.tsx`. That name must not appear in the image module. `generateMetadata` stays the generic title `Join an adventure — Eldoria` and the generic description already in `page.tsx`. Do not add `openGraph.images` to `publicPageMetadata`. `/join/` stays in `ROBOTS_DISALLOW`. Server-side `joinBlock({ contentMode, adult, kicked })` stays in `page.tsx` and is not moved to the client. Do not add `content_mode` to `JoinPreview`. Do not reword `JOIN_AGE_GATE_MESSAGE` (it lives in `lib/game/party-gate.ts` and already says "18 or older" without the banned substrings).
7. **Reading progress is a fraction of overflow, or zero.** `computeReadingProgress(scrollTop, scrollHeight, clientHeight)` returns `0` when any argument is non-finite or when `scrollHeight - clientHeight <= 0`. Otherwise it returns `scrollTop / (scrollHeight - clientHeight) * 100`, clamped to `0..100`. The bar listens to the Radix viewport (`[data-slot="scroll-area-viewport"]`) with `{ passive: true }`. The forwarded ref on `NarrationPanel` stays the `ScrollArea` root so `scrollStoryLogToEnd` / `onStoryLogScroll` keep working.
8. **Shortcuts are a pure match, then a thin listener.** `matchGameShortcut` returns `null` or `{ id, preventDefault: true }`. It returns `null` while `isComposing` is true, while `repeat` is true, and for any unmodified key (so typing `k` or confirming an IME composition is untouched). `Cmd/Ctrl+K` asks the board to open story search. `Cmd/Ctrl+Enter` submits only when the action composer is focused and no send is in flight. Plain `Enter` in the composer stays the existing send path and is not a shortcut id. `Escape` closes search first, then the mobile drawer, and does nothing when neither is open.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/chapter-timeline.ts` | Create | Pure `buildChapterTimeline`. Never throws. |
| `components/hud/chapter-timeline.tsx` | Create | Chapter list. Buttons only when a loaded `messageId` exists. |
| `components/hud/journal-panel.tsx` | Modify | Chapters disclosure on desktop and mobile (same component). Later, search-request focus and Escape. |
| `components/game-board.tsx` | Modify | Pass timeline messages. Later, shortcut listener, search request, hint badge. |
| `tests/game/chapter-timeline.test.ts` | Create | Buckets, dedupe, dice, null safety. |
| `tests/game/chapter-timeline-markup.test.ts` | Create | Tap targets, jump wiring, no new tab column. |
| `lib/seo/join-og.ts` | Create | `JOIN_OG_CARD` constant. No I/O. |
| `app/join/[sessionId]/opengraph-image.tsx` | Create | 1200×630 generic card. |
| `app/join/[sessionId]/client.tsx` | Modify | 44px controls, `text-base` field, host-covers badge. |
| `app/join/[sessionId]/page.tsx` | Modify | Safe-area padding on the empty states only. Gate logic untouched. |
| `tests/seo/join-og.test.ts` | Create | Constant, Satori source, join markup. |
| `tests/lib/copy-lint.test.ts` | Modify | Stricter lint on the two new OG files only. |
| `lib/game/reading-progress.ts` | Create | `computeReadingProgress`. |
| `lib/game/keyboard-shortcuts.ts` | Create | `matchGameShortcut`. |
| `components/game/reading-progress-bar.tsx` | Create | 2px `aria-hidden` bar. |
| `components/hud/narration-panel.tsx` | Modify | Wrapper, viewport listener, bar. Ref stays on `ScrollArea`. |
| `components/game/transcript-search-panel.tsx` | Modify | `data-story-search` on the existing input. |
| `components/game/game-sidebar.tsx` | Modify | Pass `searchRequest` through to `JournalPanel`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Pass `searchRequest` through to `JournalPanel`. |
| `tests/game/keyboard-shortcuts.test.ts` | Create | Progress clamp and shortcut matrix. |
| `tests/game/keyboard-shortcuts-markup.test.ts` | Create | Bar, hint, listener, IME guard. |

## Verified contracts (do not rename)

These symbols exist on `main` at `c19aae6`.

```ts
// lib/game/story-memory.ts
export interface StoryMemoryThread { id: string; title: string; stakes: string; status: "open" | "resolved" }
export interface StoryMemory {
  version: 1
  threads: StoryMemoryThread[]
  facts: string[]
  bookmarks?: StoryBookmark[]
  // no `events` field
}
export function parseStoryMemory(raw: unknown): StoryMemory | null

// lib/game/story-bookmarks.ts
export interface StoryBookmark {
  id: string
  eventId: string
  excerpt: string
  scene: string
  savedAt: string
  contentMode: "standard" | "mature"
}
export const BOOKMARK_CAP = 25

// lib/game/transcript-search.ts
export const TRANSCRIPT_SCAN_CAP = 400
export const TRANSCRIPT_HIGHLIGHT_MS = 1800
export interface TranscriptSearchMessage {
  id: string
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  playerId: string | null
}

// lib/game/dice-summary.ts
export function d20BannerModel(roll: DiceRoll): D20BannerModel | null
// Returns null unless dice matches /^d20$/i or /^1d20$/i.
// `natural` is results[0] when that value is finite, otherwise `total`.

// lib/types.ts
export interface DiceRoll { dice: string; results: number[]; modifier?: number; total: number; purpose?: string; success?: boolean; dc?: number; advantage?: boolean; disadvantage?: boolean; dropped?: number[] }
export interface GameEvent { id: string; event_type: TranscriptSearchMessage["eventType"]; message: string; dice_data?: DiceRoll | null; created_at: string; player_id: string | null }

// components/game-board.tsx
const jumpToTranscriptMessage = (messageId: string) => { setMobileDrawerOpen(false); setTranscriptJump(...) }
const scrollTranscriptMessage = (id: string) => { node?.scrollIntoView({ behavior, block: "center" }) }
// displayEvents includes an optimistic player_action with id "optimistic-pending" while a send is in flight.
// transcriptMessages today drops dice_data. The timeline needs dice_data, so build a separate array.
// Journal is mounted from GameSidebar (desktop, only when `open`) and MobileDrawerContent (drawer, character tab).

// components/hud/journal-panel.tsx
export function JournalPanel({ memory, recap, sessionId, onBookmarksChange, transcriptMessages, bookmarkedIds, currentPlayerId, onJumpToMessage, canEditPinnedFacts, onPinnedFactsChange }: {...})
// Header buttons: Recap, Search. Both are native <button type="button"> with min-h-[44px] text-base.
// Search renders TranscriptSearchPanel only when searchOpen && transcriptMessages && onJumpToMessage && currentPlayerId.
// Tabs stay grid-cols-4: Quests, People, World, Saved. Do not add a fifth tab.

// components/hud/narration-panel.tsx
export const NarrationPanel = forwardRef<HTMLDivElement, NarrationPanelProps>(...)
// Root is <ScrollArea ref={ref} className="game-story-scroll h-full overflow-x-hidden">.
// Event row: data-message-id={event.id} id={`story-message-${event.id}`} and ring-2 ring-primary/60 when highlighted.

// lib/client/scroll-story-log.ts
// getViewport(root) = root.querySelector('[data-slot="scroll-area-viewport"]') ?? root
export function onStoryLogScroll(root: HTMLDivElement | null, cb: () => void): () => void // passive: true

// app/world/[slug]/opengraph-image.tsx — copy this Satori shape
import { ImageResponse } from "next/og"
export const alt = "Eldoria world"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export default async function WorldOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return new ImageResponse(<OgCard card={getWorldOgCardData(slug)} />, { ...size })
}
// Every <div> sets display: "flex". No className, no fonts array, no fetch, no <img>.

// app/join/[sessionId]/page.tsx
export async function generateMetadata({ params }: { params: Promise<{ sessionId: string }> }): Promise<Metadata>
// title: "Join an adventure — Eldoria"
// description: "A friend invited you to a fantasy adventure in Eldoria. Name your hero and take a seat."
// Gate: joinBlock({ contentMode: dbSession.content_mode, adult, kicked }). preview.name = dbSession.name. Not rendered on the image.

// app/join/[sessionId]/client.tsx
export interface JoinPreview { sessionId: string; name: string; gate: "open" | "age" | "kicked" | "full" | "missing" }
// Open gate uses <Input className="h-11 text-base"> from @/components/ui/input and <Button className="w-full min-h-11">.
// Shell: min-h-dvh overflow-x-hidden safe-area-body, px-4 py-6. Card: w-full max-w-sm min-w-0.

// components/ui/input.tsx base class includes `text-base` AND `md:text-sm`.
// components/ui/button.tsx: className={cn(buttonVariants({ variant, size, className }))} with text-sm whitespace-nowrap h-9.

// tests/lib/copy-lint.test.ts
// PUBLIC_MARKETING_SURFACES already includes app/join/[sessionId]/page.tsx and client.tsx.
// That loop uses /mature|nsfw|21\+/i and skips missing files.
// page.tsx imports isAdultAccount and isAdultUserId. A stricter /adult/i test on page.tsx fails on those identifiers.
// Do not add page.tsx or client.tsx to a regex that includes `adult`. Lint the two new OG files instead.
```

## Satori flex checklist

Apply this to `app/join/[sessionId]/opengraph-image.tsx`. Copy the tree from `app/world/[slug]/opengraph-image.tsx` and pass `JOIN_OG_CARD` instead of a lookup.

- Root `div`: `display: "flex"`, `flexDirection: "column"`, `justifyContent: "center"`, `width: "100%"`, `height: "100%"`, `padding: "72px"`, `background: "linear-gradient(160deg, #0d0d14 0%, #1a1428 52%, #0d0d14 100%)"`.
- Mark `div`: `display: "flex"`, `fontSize: 28`, `letterSpacing: 8`, `color: "#e4c27a"`, text `ELDORIA`.
- Badge row `div`: `display: "flex"`, `marginTop: 28`. Its only child is the pill, which also sets `display: "flex"` (Satori rejects a parent that lays out children without flex, including a one-child row).
- Pill: `display: "flex"`, `fontSize: 22`, `letterSpacing: 2`, `color: "#e4c27a"`, `border: "2px solid #e4c27a"`, `padding: "8px 16px"`, `borderRadius: 999`, text `card.badge`.
- Title `div`: `display: "flex"`, `fontSize: 64`, `color: "#f4efe4"`, `marginTop: 28`, `lineHeight: 1.15`.
- Subtitle `div`: `display: "flex"`, `fontSize: 28`, `color: "#f4efe4"`, `marginTop: 24`, `maxWidth: 900`, `lineHeight: 1.35`.
- No `<img>`, no `<span>` that wraps a sibling, no Tailwind, no `className`, no `fonts` prop, no `fetch`, no `https:` URL, no `next/font`.
- `export const size = { width: 1200, height: 630 }`. `export const contentType = "image/png"`. `new ImageResponse(<OgCard card={JOIN_OG_CARD} />, { ...size })`.
- Do not export `generateImageMetadata`, `runtime`, or `dynamic`. Do not call `notFound()`.

## Mobile Safari checks

Run these as source assertions. Vitest has no jsdom.

- Chapter rows that jump use `<button type="button">` with `min-h-[44px]`, `w-full`, `min-w-0`, `text-base`, and `break-words`. Read-only rows are `<div>` / `<p>`, not buttons.
- The Chapters toggle matches the existing Recap and Search buttons: native `<button type="button" className="... min-h-[44px] ... text-base">`. The three toggles sit in `flex flex-wrap gap-2`, not a nowrap row. The Quests/People/World/Saved `grid-cols-4` tab list stays.
- The chapter list uses `max-h-72 overflow-y-auto overscroll-contain min-w-0 max-w-full overflow-x-hidden`.
- Join name field is a native `<input>` with `text-base` and `min-h-[44px]`, and `client.tsx` does not import `@/components/ui/input`. Join primary buttons include `min-h-[44px]`, `text-base`, and `h-auto`.
- Join shells keep `overflow-x-hidden` and `safe-area-body`, and use `pt-[max(1.5rem,env(safe-area-inset-top))]` plus `pb-[max(1.5rem,env(safe-area-inset-bottom))]`.
- The progress bar is `aria-hidden="true"`, `pointer-events-none`, `h-0.5`, and not `fixed`.
- The shortcut hint is `hidden md:inline-flex` and contains `⌘K Search`. It is absent from the iPhone layout because `md` starts at 768px.
- The story-search input keeps `min-h-[44px]` and `text-base` and gains `data-story-search="true"`.

## Copy-lint checklist

Add one new `it` in `tests/lib/copy-lint.test.ts`. Require the files to exist. Use `/mature|adult|nsfw|18\+|21\+/i`.

- `lib/seo/join-og.ts`
- `app/join/[sessionId]/opengraph-image.tsx`

Do not put `app/join/[sessionId]/page.tsx` or `client.tsx` in that stricter `it`. They already sit on `PUBLIC_MARKETING_SURFACES`, whose regex is `/mature|nsfw|21\+/i`. `page.tsx` must keep importing `isAdultAccount` and `isAdultUserId` for the server gate. Do not add `components/hud/journal-panel.tsx`, `components/game-board.tsx`, `lib/game/chapter-timeline.ts`, or `lib/game/story-bookmarks.ts` to a public-surface list. Bookmark data can carry a content-mode flag; the timeline builder must not spell that flag's non-standard value in source. Read `excerpt`, `scene`, and `eventId` only.

Also assert in `tests/seo/join-og.test.ts` that the image route source does not contain `from "@/lib/db`, `story_memory`, `content_mode`, `players`, `generateStaticParams`, `fetch(`, or `fonts:`.

---

### Task 1: Adventure journal chapter timeline

**Files:**
- Create: `lib/game/chapter-timeline.ts`
- Create: `components/hud/chapter-timeline.tsx`
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/game-board.tsx` (pass `timelineMessages` only; shortcut work is Task 3)
- Modify: `components/game/game-sidebar.tsx` (pass the new prop)
- Modify: `components/game/mobile-drawer-content.tsx` (pass the new prop)
- Test: `tests/game/chapter-timeline.test.ts`
- Test: `tests/game/chapter-timeline-markup.test.ts`

**Interfaces:**
- Consumes: `StoryMemory.threads`, `StoryMemory.facts`, `StoryBookmark`, `d20BannerModel`, `DiceRoll`, `onJumpToMessage` already on `JournalPanel`.
- Produces: `buildChapterTimeline`, `ChapterTimeline`, `ChapterMilestone`, `ChapterTimelineMessage` for the component and the tests.

- [ ] **Step 1: Write the failing test**

Create `tests/game/chapter-timeline.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  CHAPTER_TIMELINE_CAP,
  buildChapterTimeline,
  type ChapterTimelineMessage,
} from "@/lib/game/chapter-timeline"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import type { StoryMemory } from "@/lib/game/story-memory"

function action(n: number): ChapterTimelineMessage {
  return { id: `p${n}`, eventType: "player_action", message: `action ${n}` }
}

function dice(id: string, natural: number): ChapterTimelineMessage {
  return {
    id,
    eventType: "dice_roll",
    message: `d20 ${natural}`,
    diceData: { dice: "d20", results: [natural], total: natural },
  }
}

const bookmark = (eventId: string, excerpt: string): StoryBookmark => ({
  id: eventId,
  eventId,
  excerpt,
  scene: "Rivervale",
  savedAt: "2026-01-01T00:00:00.000Z",
  contentMode: "standard",
})

describe("buildChapterTimeline", () => {
  it("returns no chapters for empty input", () => {
    expect(buildChapterTimeline({ messages: [], storyMemory: null, bookmarks: [] })).toEqual({ chapters: [] })
    expect(buildChapterTimeline({ messages: null, storyMemory: undefined, bookmarks: null })).toEqual({ chapters: [] })
  })

  it("puts the 10th player turn in Chapter 1 and the 11th in Chapter 2", () => {
    const messages = [
      ...Array.from({ length: 10 }, (_, i) => action(i + 1)),
      dice("d20", 20),
      action(11),
      dice("d1", 1),
    ]
    const timeline = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [] })
    expect(timeline.chapters.map((chapter) => chapter.title)).toEqual(["Chapter 1", "Chapter 2"])
    expect(timeline.chapters[0]?.milestones.map((row) => row.messageId)).toEqual(["d20"])
    expect(timeline.chapters[0]?.milestones[0]).toMatchObject({ kind: "natural-20", label: "Natural 20" })
    expect(timeline.chapters[1]?.milestones[0]).toMatchObject({ kind: "natural-1", messageId: "d1", label: "Natural 1" })
  })

  it("keeps a bookmarked standout roll as one bookmark row", () => {
    const messages = [action(1), dice("d20", 20)]
    const timeline = buildChapterTimeline({
      messages,
      storyMemory: null,
      bookmarks: [bookmark("d20", "The lantern caught")],
    })
    expect(timeline.chapters[0]?.milestones).toHaveLength(1)
    expect(timeline.chapters[0]?.milestones[0]).toMatchObject({
      kind: "bookmark",
      messageId: "d20",
      label: "The lantern caught",
    })
  })

  it("renders a bookmark with no loaded message as a row without messageId", () => {
    const timeline = buildChapterTimeline({
      messages: [action(1)],
      storyMemory: null,
      bookmarks: [bookmark("11111111-1111-1111-1111-111111111111", "A page from earlier")],
    })
    expect(timeline.chapters[0]?.milestones[0]?.messageId).toBeUndefined()
    expect(timeline.chapters[0]?.milestones[0]?.kind).toBe("bookmark")
  })

  it("reads threads and facts and skips a missing events field", () => {
    const memory = {
      threads: [
        { id: "hollow_crown", title: "The Hollow Crown", stakes: "Names vanish", status: "open" },
        { id: "bad", title: "   ", stakes: "", status: "open" },
      ],
      facts: ["The ferry sinks at dusk", ""],
    } as unknown as StoryMemory
    const timeline = buildChapterTimeline({ messages: [], storyMemory: memory, bookmarks: [] })
    expect(timeline.chapters[0]?.title).toBe("Chapter 1")
    expect(timeline.chapters[0]?.milestones.map((row) => row.label)).toEqual([
      "The Hollow Crown",
      "The ferry sinks at dusk",
    ])
    expect(timeline.chapters[0]?.milestones.every((row) => row.messageId === undefined && row.kind === "memory")).toBe(true)
    expect(timeline.chapters[0]?.milestones[0]?.detail).toBe("Still open")
  })

  it("drops nulls, duplicate ids, and non-d20 rolls", () => {
    const messages = [
      null,
      { id: "", eventType: "dice_roll", message: "nope" },
      dice("d20", 20),
      dice("d20", 14),
      { id: "coin", eventType: "dice_roll", message: "coin", diceData: { dice: "1d6", results: [6], total: 6 } },
      { id: "bad-dice", eventType: "dice_roll", message: "bad", diceData: { dice: 20 } },
      action(1),
    ] as unknown as ChapterTimelineMessage[]
    const timeline = buildChapterTimeline({ messages, storyMemory: null, bookmarks: [] })
    const ids = timeline.chapters.flatMap((chapter) => chapter.milestones.map((row) => row.messageId))
    expect(ids).toEqual(["d20"])
  })

  it("keeps Chapter 1 and never more than CHAPTER_TIMELINE_CAP chapters", () => {
    const messages: ChapterTimelineMessage[] = []
    for (let n = 1; n <= 90; n += 1) {
      messages.push(action(n))
      if (n % 10 === 0) messages.push(dice(`d${n}`, 20))
    }
    const memory = {
      threads: [{ id: "t", title: "Opening thread", stakes: "", status: "open" }],
      facts: [],
    } as unknown as StoryMemory
    const timeline = buildChapterTimeline({ messages, storyMemory: memory, bookmarks: [] })
    expect(timeline.chapters.length).toBeLessThanOrEqual(CHAPTER_TIMELINE_CAP)
    expect(timeline.chapters.length).toBeGreaterThan(1)
    expect(timeline.chapters[0]?.title).toBe("Chapter 1")
    expect(timeline.chapters[0]?.milestones.some((row) => row.kind === "memory")).toBe(true)
    expect(timeline.chapters.at(-1)?.title).toBe("Chapter 9")
  })

  it("does not throw when bookmarks and memory are malformed", () => {
    expect(() =>
      buildChapterTimeline({
        messages: [{ id: "ok", eventType: "player_action", message: "go" }, { id: "ok", eventType: "dice_roll", message: "again", diceData: { dice: "d20", results: [1], total: 1 } }] as ChapterTimelineMessage[],
        storyMemory: { threads: "nope", facts: [12, "  A real note  "] } as unknown as StoryMemory,
        bookmarks: [{ eventId: "", excerpt: "nope" }, null, bookmark("missing", "Saved line")] as unknown as StoryBookmark[],
      }),
    ).not.toThrow()
  })
})
```

Create `tests/game/chapter-timeline-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("chapter timeline markup", () => {
  it("keeps chapter jumps on 44px buttons wired to the existing handler", () => {
    const view = read("components/hud/chapter-timeline.tsx")
    expect(view).toMatch(/min-h-\[44px\]/)
    expect(view).toMatch(/text-base/)
    expect(view).toMatch(/type="button"/)
    expect(view).toMatch(/onJumpToMessage\?\.\(messageId\)/)
    expect(view).toMatch(/break-words/)
    expect(view).toMatch(/overflow-x-hidden/)
    expect(view).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/ChapterTimeline/)
    expect(journal).toMatch(/buildChapterTimeline/)
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Chapters/)
    expect(journal).toMatch(/min-h-\[44px\]/)
    expect(journal).not.toMatch(/whitespace-nowrap/)

    const board = read("components/game-board.tsx")
    expect(board).toMatch(/timelineMessages/)
    expect(board).toMatch(/onJumpToMessage=\{jumpToTranscriptMessage\}/)
    expect(read("lib/game/chapter-timeline.ts")).not.toMatch(/generateText|from "@\/lib\/db"|story_memory/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/chapter-timeline.test.ts tests/game/chapter-timeline-markup.test.ts`

Expected: FAIL because `lib/game/chapter-timeline.ts` does not exist.

- [ ] **Step 3: Write the builder**

Create `lib/game/chapter-timeline.ts` with this contract and behavior. Do not import `story-bookmarks.ts` if that pulls the content-mode word into this file: duplicate the two fields the builder reads (`eventId`, `excerpt`, `scene`) in a local structural type, or import `StoryBookmark` only as a type (`import type`). A type-only import is erased and does not copy the string. Do not compare `contentMode` in this file.

```ts
import { d20BannerModel } from "@/lib/game/dice-summary"
import type { DiceRoll } from "@/lib/types"
import type { StoryMemory } from "@/lib/game/story-memory"

export const CHAPTER_TURN_SIZE = 10
export const CHAPTER_SCAN_CAP = 400
export const CHAPTER_TIMELINE_CAP = 8
export const CHAPTER_MILESTONE_CAP = 6
export const CHAPTER_MEMORY_CAP = 6
export const CHAPTER_LABEL_MAX = 72

export type ChapterMilestoneKind = "memory" | "bookmark" | "natural-20" | "natural-1"

export interface ChapterMilestone {
  id: string
  kind: ChapterMilestoneKind
  label: string
  detail: string
  messageId?: string
}

export interface ChapterBucket {
  number: number
  title: string
  milestones: ChapterMilestone[]
}

export interface ChapterTimeline {
  chapters: ChapterBucket[]
}

export interface ChapterTimelineMessage {
  id: string
  eventType: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  diceData?: unknown
}

export interface ChapterTimelineBookmark {
  eventId: string
  excerpt: string
  scene?: string
}

const EVENT_TYPES = new Set<ChapterTimelineMessage["eventType"]>([
  "narration",
  "combat",
  "player_action",
  "system",
  "dice_roll",
  "loot",
  "level_up",
])

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (!text) return ""
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trimEnd()}…`
}

function asMessages(raw: readonly ChapterTimelineMessage[] | null | undefined): ChapterTimelineMessage[] {
  if (!Array.isArray(raw)) return []
  const out: ChapterTimelineMessage[] = []
  const seen = new Set<string>()
  const windowed = raw.slice(-CHAPTER_SCAN_CAP)
  for (const item of windowed) {
    if (!item || typeof item !== "object") continue
    if (typeof item.id !== "string" || !item.id || seen.has(item.id)) continue
    if (!EVENT_TYPES.has(item.eventType)) continue
    seen.add(item.id)
    out.push(item)
  }
  return out
}

function standoutNatural(diceData: unknown): 20 | 1 | null {
  if (!diceData || typeof diceData !== "object") return null
  const dice = (diceData as { dice?: unknown }).dice
  if (typeof dice !== "string") return null
  try {
    const model = d20BannerModel(diceData as DiceRoll)
    if (!model) return null
    if (model.natural === 20) return 20
    if (model.natural === 1) return 1
    return null
  } catch {
    return null
  }
}

function memoryBeats(memory: StoryMemory | null | undefined): ChapterMilestone[] {
  if (!memory || typeof memory !== "object") return []
  const beats: ChapterMilestone[] = []
  const seen = new Set<string>()
  const push = (label: string, detail: string) => {
    const text = clip(label, CHAPTER_LABEL_MAX)
    const key = text.toLowerCase()
    if (!text || seen.has(key) || beats.length >= CHAPTER_MEMORY_CAP) return
    seen.add(key)
    beats.push({ id: `memory:${beats.length}:${key.slice(0, 24)}`, kind: "memory", label: text, detail })
  }
  const threads = Array.isArray(memory.threads) ? memory.threads : []
  for (const thread of threads) {
    if (!thread || typeof thread.title !== "string") continue
    push(thread.title, thread.status === "resolved" ? "Settled" : "Still open")
  }
  const facts = Array.isArray(memory.facts) ? memory.facts : []
  for (const fact of facts) {
    if (typeof fact !== "string") continue
    push(fact, "Story note")
  }
  return beats
}

function asBookmarks(raw: readonly ChapterTimelineBookmark[] | null | undefined): ChapterTimelineBookmark[] {
  if (!Array.isArray(raw)) return []
  const out: ChapterTimelineBookmark[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    if (typeof item.eventId !== "string" || !item.eventId || seen.has(item.eventId)) continue
    if (typeof item.excerpt !== "string" || !clip(item.excerpt, CHAPTER_LABEL_MAX)) continue
    seen.add(item.eventId)
    out.push(item)
  }
  return out
}

export function buildChapterTimeline(input: {
  messages: readonly ChapterTimelineMessage[] | null | undefined
  storyMemory: StoryMemory | null | undefined
  bookmarks: readonly ChapterTimelineBookmark[] | null | undefined
}): ChapterTimeline {
  const messages = asMessages(input?.messages)
  const loaded = new Set(messages.map((message) => message.id))
  const bookmarks = asBookmarks(input?.bookmarks)
  const bookmarkById = new Map(bookmarks.map((row) => [row.eventId, row]))
  const buckets = new Map<number, ChapterMilestone[]>()
  const ensure = (chapterNumber: number) => {
    const existing = buckets.get(chapterNumber)
    if (existing) return existing
    const created: ChapterMilestone[] = []
    buckets.set(chapterNumber, created)
    return created
  }

  const opening = memoryBeats(input?.storyMemory)
  if (opening.length > 0) ensure(1).push(...opening)

  let turns = 0
  for (const message of messages) {
    if (message.eventType === "player_action") turns += 1
    const chapterNumber = Math.max(1, Math.ceil(turns / CHAPTER_TURN_SIZE))
    const saved = bookmarkById.get(message.id)
    if (saved) {
      ensure(chapterNumber).push({
        id: `bookmark:${message.id}`,
        kind: "bookmark",
        label: clip(saved.excerpt, CHAPTER_LABEL_MAX),
        detail: clip(typeof saved.scene === "string" ? saved.scene : "", 80) || "Saved page",
        messageId: message.id,
      })
      continue
    }
    if (message.eventType !== "dice_roll") continue
    const natural = standoutNatural(message.diceData)
    if (!natural) continue
    ensure(chapterNumber).push({
      id: `dice:${message.id}`,
      kind: natural === 20 ? "natural-20" : "natural-1",
      label: natural === 20 ? "Natural 20" : "Natural 1",
      detail: natural === 20 ? "A d20 showed 20." : "A d20 showed 1.",
      messageId: message.id,
    })
  }

  const lastChapter = buckets.size > 0 ? Math.max(...buckets.keys()) : 1
  for (const saved of bookmarks) {
    if (loaded.has(saved.eventId)) continue
    ensure(lastChapter).push({
      id: `bookmark:${saved.eventId}`,
      kind: "bookmark",
      label: clip(saved.excerpt, CHAPTER_LABEL_MAX),
      detail: clip(typeof saved.scene === "string" ? saved.scene : "", 80) || "Saved page",
    })
  }

  const sorted = [...buckets.keys()].sort((a, b) => a - b)
  let bounded = sorted
  if (sorted.length > CHAPTER_TIMELINE_CAP) {
    const tail = sorted.slice(-(CHAPTER_TIMELINE_CAP - 1))
    bounded = sorted[0] === 1 && !tail.includes(1) ? [1, ...tail] : sorted.slice(-CHAPTER_TIMELINE_CAP)
  }

  const chapters: ChapterBucket[] = []
  for (const number of bounded) {
    const milestones = (buckets.get(number) ?? []).slice(0, CHAPTER_MILESTONE_CAP)
    if (milestones.length === 0) continue
    chapters.push({ number, title: `Chapter ${number}`, milestones })
  }
  return { chapters }
}
```

The cap test (90 player turns, a natural 20 on every 10th turn, plus one opening thread) expects Chapter 1, Chapter 9, more than one chapter, and at most `CHAPTER_TIMELINE_CAP` chapters. Chapter 2 is the one dropped when nine chapters exist. Do not change the cap to keep every chapter.

Bookmark fallback: `JournalPanel` passes `memory?.bookmarks ?? []`. The builder does not read `storyMemory.bookmarks` itself, so a caller cannot forget and double-count. Empty array means no bookmarks.

`CHAPTER_MILESTONE_CAP` is 6. The Chapter 1 test has one dice row, so the cap does not change it. Memory beats are included in that cap because they are pushed first. Six threads fill the chapter and a later dice row in Chapter 1 is sliced off. That is acceptable. Do not raise the cap to make a test pass.

- [ ] **Step 4: Write the component and wire it**

Create `components/hud/chapter-timeline.tsx` (`"use client"`):

```tsx
import type { ChapterTimeline as ChapterTimelineModel } from "@/lib/game/chapter-timeline"

export function ChapterTimeline({
  timeline,
  onJumpToMessage,
}: {
  timeline: ChapterTimelineModel
  onJumpToMessage?: (messageId: string) => void
}) {
  if (timeline.chapters.length === 0) {
    return <p className="text-xs text-muted-foreground">Chapters appear as you play.</p>
  }
  return (
    <div className="min-w-0 max-w-full space-y-3 overflow-x-hidden">
      {timeline.chapters.map((chapter) => (
        <section key={chapter.number} className="min-w-0 max-w-full">
          <h3 className="text-sm font-medium break-words">{chapter.title}</h3>
          <ul className="mt-1 max-h-72 space-y-1 overflow-y-auto overflow-x-hidden overscroll-contain">
            {chapter.milestones.map((milestone) => {
              const canJump = Boolean(milestone.messageId && onJumpToMessage)
              if (!canJump || !milestone.messageId) {
                return (
                  <li key={milestone.id} className="min-w-0 rounded-md px-2 py-2">
                    <p className="text-sm break-words">{milestone.label}</p>
                    <p className="text-xs text-muted-foreground break-words">{milestone.detail}</p>
                  </li>
                )
              }
              const messageId = milestone.messageId
              return (
                <li key={milestone.id} className="min-w-0">
                  <button
                    type="button"
                    className="flex min-h-[44px] w-full min-w-0 items-center rounded-md px-2 text-left text-base break-words"
                    onClick={() => onJumpToMessage?.(messageId)}
                  >
                    <span className="min-w-0">
                      <span className="block break-words">{milestone.label}</span>
                      <span className="block text-xs text-muted-foreground break-words">{milestone.detail}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
```

In `JournalPanel`, add `timelineMessages?: readonly ChapterTimelineMessage[]` to the props. Compute:

```tsx
const timeline = buildChapterTimeline({
  messages: timelineMessages ?? [],
  storyMemory: memory,
  bookmarks: memory?.bookmarks ?? [],
})
```

`StoryBookmark` is structurally a `ChapterTimelineBookmark`. Passing `memory?.bookmarks ?? []` typechecks.

Replace the `grid grid-cols-2 gap-2` wrapper around Recap and Search with `flex flex-wrap gap-2`. Add a third native button, `type="button"`, `className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"`, `aria-expanded={chaptersOpen}`, label `Chapters`. State: `const [chaptersOpen, setChaptersOpen] = useState(false)`. When open, render `<ChapterTimeline timeline={timeline} onJumpToMessage={onJumpToMessage} />` under the buttons, inside the same header `div` as Recap and Search. Do not put it inside a tab. Do not change `grid-cols-4`.

Give each of the three toggle buttons `flex-1` and `min-w-[44px]` so three of them wrap instead of overflowing at 375px. Remove `w-full` from the old two if it fights `flex-1`. Keep `min-h-[44px]` and `text-base`.

In `components/game-board.tsx`, next to `transcriptMessages`, build:

```tsx
const timelineMessages: ChapterTimelineMessage[] = displayEvents.map((event) => ({
  id: event.id,
  eventType: event.event_type,
  message: event.message,
  diceData: event.dice_data,
}))
```

Pass `timelineMessages={timelineMessages}` on both `<JournalPanel>` call sites by adding the prop to `GameSidebar` and `MobileDrawerContent` and forwarding it. Do not pass dice through `TranscriptSearchMessage` (that type has no dice field). Do not change `jumpToTranscriptMessage`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm exec vitest run tests/game/chapter-timeline.test.ts tests/game/chapter-timeline-markup.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/game/chapter-timeline.ts components/hud/chapter-timeline.tsx components/hud/journal-panel.tsx components/game-board.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx tests/game/chapter-timeline.test.ts tests/game/chapter-timeline-markup.test.ts
git commit -m "feat: add a chapter timeline that jumps to loaded turns"
```

---

### Task 2: Privacy-safe co-op invite card and join tap targets

**Files:**
- Create: `lib/seo/join-og.ts`
- Create: `app/join/[sessionId]/opengraph-image.tsx`
- Modify: `app/join/[sessionId]/client.tsx`
- Modify: `app/join/[sessionId]/page.tsx` (shell padding on the not-found and full states only)
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/seo/join-og.test.ts`

**Interfaces:**
- Consumes: the Satori tree in `app/world/[slug]/opengraph-image.tsx`. `JoinPreview` stays as it is.
- Produces: `JOIN_OG_CARD` with `badge`, `title`, and `subtitle`. The image route paints that object and nothing else.

- [ ] **Step 1: Write the failing test**

Create `tests/seo/join-og.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { JOIN_OG_CARD } from "@/lib/seo/join-og"

const banned = /mature|adult|nsfw|18\+|21\+/i

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("join og card", () => {
  it("paints a fixed PG-13 invite and nothing from a session", () => {
    expect(JOIN_OG_CARD).toEqual({
      badge: "CO-OP INVITE",
      title: "Join an Adventure in Eldoria",
      subtitle: "Step into a shared fantasy campaign — host covers turns, free to join.",
    })
    expect(`${JOIN_OG_CARD.badge}\n${JOIN_OG_CARD.title}\n${JOIN_OG_CARD.subtitle}`).not.toMatch(banned)
    const source = read("lib/seo/join-og.ts")
    expect(source).not.toMatch(/from "@\/lib\/db"|story_memory|content_mode|fetch\(|generateText/)
    expect(source).not.toMatch(banned)
  })

  it("follows the static Satori card and ignores the session id", () => {
    const source = read("app/join/[sessionId]/opengraph-image.tsx")
    expect(source).toMatch(/from "next\/og"/)
    expect(source).toMatch(/export const alt = "Join an Eldoria adventure"/)
    expect(source).toMatch(/width: 1200/)
    expect(source).toMatch(/height: 630/)
    expect(source).toMatch(/image\/png/)
    expect(source).toMatch(/params: Promise<\{ sessionId: string \}>/)
    expect(source).toMatch(/await params/)
    expect(source).toMatch(/JOIN_OG_CARD/)
    expect(source).toMatch(/display: "flex"/)
    expect(source).toMatch(/ELDORIA/)
    expect(source).toMatch(/linear-gradient\(160deg, #0d0d14/)
    expect(source).toMatch(/#e4c27a/)
    expect(source).toMatch(/#f4efe4/)
    expect(source).not.toMatch(/fetch\(|fonts:|https?:\/\/|generateStaticParams|generateImageMetadata|notFound\(|from "@\/lib\/db"|story_memory|content_mode/)
    expect(source).not.toMatch(banned)
    expect(source).toMatch(/\{card\.title\}/)
    expect(source).not.toMatch(/preview\.name|dbSession/)
  })

  it("keeps the join screen tappable and the server gate in place", () => {
    const client = read("app/join/[sessionId]/client.tsx")
    expect(client).toMatch(/min-h-\[44px\]/)
    expect(client).toMatch(/text-base/)
    expect(client).toMatch(/Host covers turns — free to join/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/safe-area-body/)
    expect(client).toMatch(/env\(safe-area-inset-top\)/)
    expect(client).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(client).not.toMatch(/from "@\/components\/ui\/input"|md:text-sm/)
    expect(client).not.toMatch(banned)

    const page = read("app/join/[sessionId]/page.tsx")
    expect(page).toMatch(/joinBlock\(/)
    expect(page).toMatch(/Join an adventure — Eldoria/)
    expect(page).toMatch(/params: Promise<\{ sessionId: string \}>/)
    expect(page).not.toMatch(/opengraph-image|JOIN_OG_CARD/)
  })
})
```

Add this `it` to `tests/lib/copy-lint.test.ts` after the wave 19 OG `it`:

```ts
  it("keeps the co-op invite card free of banned wording", () => {
    const files = ["lib/seo/join-og.ts", "app/join/[sessionId]/opengraph-image.tsx"]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("app/join/[sessionId]/opengraph-image.tsx")).not.toMatch(/from "@\/lib\/db"|story_memory|content_mode/)
  })
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/seo/join-og.test.ts tests/lib/copy-lint.test.ts`

Expected: FAIL because `lib/seo/join-og.ts` is missing. The existing copy-lint cases still pass.

- [ ] **Step 3: Write the constant and the image route**

Create `lib/seo/join-og.ts`:

```ts
export const JOIN_OG_CARD = {
  badge: "CO-OP INVITE",
  title: "Join an Adventure in Eldoria",
  subtitle: "Step into a shared fantasy campaign — host covers turns, free to join.",
} as const

export type JoinOgCard = typeof JOIN_OG_CARD
```

Create `app/join/[sessionId]/opengraph-image.tsx` by copying `OgCard` from `app/world/[slug]/opengraph-image.tsx`. Import `JOIN_OG_CARD` instead of `getWorldOgCardData`. Use the Satori checklist above. The default export:

```tsx
export const alt = "Join an Eldoria adventure"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function JoinOpenGraphImage({
  params,
}: {
  params: Promise<{ sessionId: string }>
}) {
  await params
  return new ImageResponse(<OgCard card={JOIN_OG_CARD} />, { ...size })
}
```

`OgCard` accepts `{ card: JoinOgCard }`. Do not interpolate `sessionId`. Awaiting `params` without binding `sessionId` satisfies the dynamic API and keeps the id out of the tree. Do not add `generateStaticParams`.

- [ ] **Step 4: Polish the join client and the empty-state shells**

In `app/join/[sessionId]/client.tsx`:

- Remove the `Input` import. Render a native input:

```tsx
<input
  type="text"
  value={playerName}
  onChange={(e) => setPlayerName(e.target.value)}
  onKeyDown={(e) => {
    if (e.key === "Enter" && playerName.trim() && !isJoining) void handleJoin()
  }}
  disabled={isJoining}
  placeholder="Enter your adventurer name..."
  autoComplete="nickname"
  enterKeyHint="done"
  aria-label="Your name"
  autoFocus
  className="min-h-[44px] w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base"
/>
```

- On every `Button` in this file, set `className` to include `w-full min-h-[44px] h-auto text-base whitespace-normal`. Keep `variant="outline"` where it is already set. Do not add `whitespace-nowrap`.
- On the open gate only (the branch that is not `age` and not `kicked`), under the `CardDescription`, add:

```tsx
<p className="text-sm text-center text-muted-foreground break-words">
  Host covers turns — free to join
</p>
```

Do not show that line on the age or kicked branches. Do not mention the server gate in new copy.

- Replace the shell `py-6` with `pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Keep `min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4`.

In `app/join/[sessionId]/page.tsx`, apply that same padding swap on the "Game Not Found" shell and the "Game full" shell. Change those two `Link` class strings from `min-h-11 text-sm` to `min-h-[44px] text-base`. Do not edit `generateMetadata`, `joinBlock`, `preview`, or the redirect.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm exec vitest run tests/seo/join-og.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/seo/join-og.ts "app/join/[sessionId]/opengraph-image.tsx" "app/join/[sessionId]/client.tsx" "app/join/[sessionId]/page.tsx" tests/seo/join-og.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add a generic co-op invite card and larger join controls"
```

---

### Task 3: Reading progress bar and keyboard shortcuts

**Files:**
- Create: `lib/game/reading-progress.ts`
- Create: `lib/game/keyboard-shortcuts.ts`
- Create: `components/game/reading-progress-bar.tsx`
- Modify: `components/hud/narration-panel.tsx`
- Modify: `components/game-board.tsx`
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/game/transcript-search-panel.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Test: `tests/game/keyboard-shortcuts.test.ts`
- Test: `tests/game/keyboard-shortcuts-markup.test.ts`

**Interfaces:**
- Consumes: `NarrationPanel`'s forwarded `ScrollArea` ref, `handleSendAction`, `inputRef`, `setMobileDrawerOpen`, `setLeftSidebarOpen`, `setMobileDrawerTab`, `TranscriptSearchPanel`'s input (`aria-label="Search story"`).
- Produces: `computeReadingProgress(scrollTop: number, scrollHeight: number, clientHeight: number): number` and `matchGameShortcut(event: GameShortcutInput): GameShortcut | null`.

`GameShortcutInput` fields, all optional except `key`:

```ts
export interface GameShortcutInput {
  key: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  isComposing?: boolean
  repeat?: boolean
  composerFocused?: boolean
  submitInFlight?: boolean
  searchOpen?: boolean
  drawerOpen?: boolean
}

export type GameShortcutId = "search" | "submit" | "dismiss"

export interface GameShortcut {
  id: GameShortcutId
  preventDefault: true
}
```

Match rules, in order. The first hit returns. Anything else returns `null`.

| Condition | Result |
| --- | --- |
| `isComposing` or `repeat` | `null` |
| (`metaKey` or `ctrlKey`) and not `altKey` and not `shiftKey` and `key` is `k` or `K` | `{ id: "search", preventDefault: true }` |
| (`metaKey` or `ctrlKey`) and not `altKey` and not `shiftKey` and `key` is `Enter` and `composerFocused` and not `submitInFlight` | `{ id: "submit", preventDefault: true }` |
| `key` is `Escape` and not `metaKey` and not `ctrlKey` and not `altKey` and not `shiftKey` and (`searchOpen` or `drawerOpen`) | `{ id: "dismiss", preventDefault: true }` |
| Unmodified `k`, unmodified `Enter`, `Escape` when nothing is open, `Alt+Cmd+K`, `Shift+Cmd+K` | `null` |

`search` does not look at `composerFocused`. It must still match when the composer is focused, so the letter `k` is not the thing being matched — the chord is. Unmodified `k` stays `null` so a story-search field and the composer keep the character.

- [ ] **Step 1: Write the failing unit test**

Create `tests/game/keyboard-shortcuts.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { computeReadingProgress } from "@/lib/game/reading-progress"
import { matchGameShortcut } from "@/lib/game/keyboard-shortcuts"

describe("computeReadingProgress", () => {
  it("returns 0 when the content does not overflow", () => {
    expect(computeReadingProgress(0, 400, 400)).toBe(0)
    expect(computeReadingProgress(0, 100, 400)).toBe(0)
    expect(computeReadingProgress(0, 0, 0)).toBe(0)
  })

  it("clamps and rejects non-finite numbers", () => {
    expect(computeReadingProgress(50, 200, 100)).toBe(50)
    expect(computeReadingProgress(-10, 200, 100)).toBe(0)
    expect(computeReadingProgress(500, 200, 100)).toBe(100)
    expect(computeReadingProgress(Number.NaN, 200, 100)).toBe(0)
    expect(computeReadingProgress(0, Number.POSITIVE_INFINITY, 100)).toBe(0)
  })
})

describe("matchGameShortcut", () => {
  it("opens search on cmd or ctrl K and ignores composing, repeat, and plain typing", () => {
    expect(matchGameShortcut({ key: "k", metaKey: true })).toEqual({ id: "search", preventDefault: true })
    expect(matchGameShortcut({ key: "K", ctrlKey: true })).toEqual({ id: "search", preventDefault: true })
    expect(matchGameShortcut({ key: "k", metaKey: true, isComposing: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, repeat: true })).toBeNull()
    expect(matchGameShortcut({ key: "k" })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, altKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, shiftKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "k", metaKey: true, composerFocused: true })).toEqual({
      id: "search",
      preventDefault: true,
    })
  })

  it("submits on cmd or ctrl enter only from the composer when idle", () => {
    expect(matchGameShortcut({ key: "Enter", metaKey: true, composerFocused: true })).toEqual({
      id: "submit",
      preventDefault: true,
    })
    expect(matchGameShortcut({ key: "Enter", ctrlKey: true, composerFocused: true, submitInFlight: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", metaKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", composerFocused: true })).toBeNull()
    expect(matchGameShortcut({ key: "Enter", metaKey: true, composerFocused: true, isComposing: true })).toBeNull()
  })

  it("closes search or the drawer on escape and ignores a bare escape", () => {
    expect(matchGameShortcut({ key: "Escape", searchOpen: true })).toEqual({ id: "dismiss", preventDefault: true })
    expect(matchGameShortcut({ key: "Escape", drawerOpen: true })).toEqual({ id: "dismiss", preventDefault: true })
    expect(matchGameShortcut({ key: "Escape" })).toBeNull()
    expect(matchGameShortcut({ key: "Escape", searchOpen: true, metaKey: true })).toBeNull()
    expect(matchGameShortcut({ key: "Escape", searchOpen: true, isComposing: true })).toBeNull()
  })
})
```

Create `tests/game/keyboard-shortcuts-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

function read(rel: string): string {
  return readFileSync(rel, "utf8")
}

describe("reading progress and shortcut markup", () => {
  it("pins the progress bar to the narration viewport and keeps the scroll ref", () => {
    const bar = read("components/game/reading-progress-bar.tsx")
    expect(bar).toMatch(/aria-hidden="true"/)
    expect(bar).toMatch(/h-0\.5/)
    expect(bar).toMatch(/pointer-events-none/)
    expect(bar).not.toMatch(/fixed/)

    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/ReadingProgressBar/)
    expect(narration).toMatch(/computeReadingProgress/)
    expect(narration).toMatch(/data-slot="scroll-area-viewport"/)
    expect(narration).toMatch(/passive: true/)
    expect(narration).toMatch(/ScrollArea/)
    expect(narration).toMatch(/overflow-x-hidden/)
  })

  it("wires shortcuts without taking over ordinary typing", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/matchGameShortcut/)
    expect(board).toMatch(/⌘K Search/)
    expect(board).toMatch(/hidden md:inline-flex/)
    expect(board).toMatch(/isComposing/)
    expect(board).toMatch(/storySearchRequest/)

    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/searchRequest/)
    expect(journal).toMatch(/data-story-search/)

    const search = read("components/game/transcript-search-panel.tsx")
    expect(search).toMatch(/data-story-search="true"/)
    expect(search).toMatch(/min-h-\[44px\]/)
    expect(search).toMatch(/text-base/)
    expect(read("lib/game/keyboard-shortcuts.ts")).not.toMatch(/addEventListener|preventDefault/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/keyboard-shortcuts.test.ts tests/game/keyboard-shortcuts-markup.test.ts`

Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Write the pure helpers and the bar**

`lib/game/reading-progress.ts`:

```ts
export function computeReadingProgress(scrollTop: number, scrollHeight: number, clientHeight: number): number {
  if (!Number.isFinite(scrollTop) || !Number.isFinite(scrollHeight) || !Number.isFinite(clientHeight)) return 0
  const max = scrollHeight - clientHeight
  if (max <= 0) return 0
  const ratio = scrollTop / max
  if (!Number.isFinite(ratio)) return 0
  return Math.min(100, Math.max(0, ratio * 100))
}
```

`lib/game/keyboard-shortcuts.ts` implements the table above. Treat missing booleans as false. Do not import React. Do not call `preventDefault` inside the helper. The returned object is the signal that the caller should call it.

```ts
export function matchGameShortcut(event: GameShortcutInput): GameShortcut | null {
  if (!event || event.isComposing || event.repeat) return null
  const key = event.key
  const command = Boolean(event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey
  if (command && (key === "k" || key === "K")) return { id: "search", preventDefault: true }
  if (command && key === "Enter" && event.composerFocused && !event.submitInFlight) {
    return { id: "submit", preventDefault: true }
  }
  if (
    key === "Escape" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    (event.searchOpen || event.drawerOpen)
  ) {
    return { id: "dismiss", preventDefault: true }
  }
  return null
}
```

`components/game/reading-progress-bar.tsx`:

```tsx
export function ReadingProgressBar({ value }: { value: number }) {
  const width = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5">
      <div className="h-full bg-primary/60" style={{ width: `${width}%` }} />
    </div>
  )
}
```

- [ ] **Step 4: Mount the bar without moving the scroll ref**

`NarrationPanel` currently returns `<ScrollArea ref={ref} ...>`. Change the return to a wrapper and keep the ref on `ScrollArea`:

```tsx
const scrollRootRef = useRef<HTMLDivElement>(null)
const [progress, setProgress] = useState(0)

function setScrollRoot(node: HTMLDivElement | null) {
  scrollRootRef.current = node
  if (typeof ref === "function") ref(node)
  else if (ref) ref.current = node
}

useEffect(() => {
  const root = scrollRootRef.current
  const viewport = root?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? root
  if (!viewport) return
  const update = () => {
    setProgress(computeReadingProgress(viewport.scrollTop, viewport.scrollHeight, viewport.clientHeight))
  }
  update()
  viewport.addEventListener("scroll", update, { passive: true })
  return () => viewport.removeEventListener("scroll", update)
}, [events.length, streamingText])
```

Render:

```tsx
<div className="relative h-full min-h-0 min-w-0 max-w-full overflow-hidden">
  <ReadingProgressBar value={progress} />
  <ScrollArea ref={setScrollRoot} className={cn("game-story-scroll h-full overflow-x-hidden", className)}>
    {/* existing children, unchanged */}
  </ScrollArea>
</div>
```

Do not move `data-message-id`, the highlight ring, or `ReadAloudButton`. `scrollRef` in `game-board.tsx` must still be the `ScrollArea` root. `onStoryLogScroll(scrollRef.current, ...)` keeps finding the viewport.

- [ ] **Step 5: Wire shortcuts**

`TranscriptSearchPanel`: add `data-story-search="true"` on the existing `<input>`. Do not change its classes.

`JournalPanel` gains `searchRequest?: number`. Hold a root ref on the outer `div`. When `searchOpen` becomes true, focus this panel's own input:

```tsx
useEffect(() => {
  if (!searchRequest) return
  setSearchOpen(true)
}, [searchRequest])

useEffect(() => {
  if (!searchOpen) return
  const frame = window.requestAnimationFrame(() => {
    rootRef.current?.querySelector<HTMLInputElement>("[data-story-search='true']")?.focus()
  })
  return () => window.cancelAnimationFrame(frame)
}, [searchOpen])
```

Escape is handled inside `JournalPanel` in the capture phase so it closes search before the board closes the drawer:

```tsx
useEffect(() => {
  if (!searchOpen) return
  const onKey = (event: KeyboardEvent) => {
    const shortcut = matchGameShortcut({
      key: event.key,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      isComposing: event.isComposing,
      repeat: event.repeat,
      searchOpen: true,
    })
    if (shortcut?.id !== "dismiss") return
    event.preventDefault()
    event.stopPropagation()
    setSearchOpen(false)
  }
  window.addEventListener("keydown", onKey, true)
  return () => window.removeEventListener("keydown", onKey, true)
}, [searchOpen])
```

Pass `searchRequest` through `GameSidebar` and `MobileDrawerContent` the same way `onJumpToMessage` is forwarded. Both journal instances receive the same number. Each focuses only its own input.

In `game-board.tsx`:

- `const [storySearchRequest, setStorySearchRequest] = useState(0)`.
- Pass `searchRequest={storySearchRequest}` to the sidebar and the drawer.
- In the Story `CardTitle` (`components/game-board.tsx` around the `Sparkles` + `Story` row), add:

```tsx
<span className="ml-auto hidden md:inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground" aria-hidden="true">
  ⌘K Search
</span>
```

The title row needs `w-full`. The badge stays `hidden` below the `md` breakpoint, so a 375px phone does not show it. Do not put this badge inside the journal. The desktop sidebar is unmounted while `leftSidebarOpen` is false (`{open && (` in `game-sidebar.tsx`), and the story header is on screen.

- Composer `onKeyDown` becomes:

```tsx
onKeyDown={(e) => {
  if (e.nativeEvent.isComposing || e.isComposing) return
  const shortcut = matchGameShortcut({
    key: e.key,
    metaKey: e.metaKey,
    ctrlKey: e.ctrlKey,
    altKey: e.altKey,
    shiftKey: e.shiftKey,
    isComposing: e.isComposing,
    repeat: e.repeat,
    composerFocused: true,
    submitInFlight: isSending || sendInFlightRef.current,
  })
  if (shortcut?.id === "submit") {
    e.preventDefault()
    void handleSendAction()
    return
  }
  if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
    e.preventDefault()
    void handleSendAction()
  }
}}
```

The early return is required so confirming an IME composition does not send the turn. Plain Enter still sends. `matchGameShortcut` returns `null` for plain Enter, so the second branch remains the mobile Send path. `handleSendAction` already returns when `sendInFlightRef` is set.

- One window listener, bubble phase, not passive (it must be able to `preventDefault`):

```tsx
useEffect(() => {
  const onKey = (event: KeyboardEvent) => {
    const shortcut = matchGameShortcut({
      key: event.key,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      isComposing: event.isComposing,
      repeat: event.repeat,
      composerFocused: document.activeElement === inputRef.current,
      submitInFlight: isSendingRef.current || sendInFlightRef.current,
      drawerOpen: mobileDrawerOpen,
    })
    if (!shortcut) return
    if (shortcut.id === "search") {
      event.preventDefault()
      const desktop = window.matchMedia("(min-width: 768px)").matches
      if (desktop) setLeftSidebarOpen(true)
      else {
        setMobileDrawerTab("character")
        setMobileDrawerOpen(true)
      }
      setStorySearchRequest((current) => current + 1)
      return
    }
    if (shortcut.id === "dismiss" && mobileDrawerOpen) {
      event.preventDefault()
      setMobileDrawerOpen(false)
    }
  }
  window.addEventListener("keydown", onKey)
  return () => window.removeEventListener("keydown", onKey)
}, [mobileDrawerOpen])
```

Do not handle `submit` in this window listener. The composer handler already did, and a second call is a double send. Do not pass `searchOpen` here. Search Escape is the capture listener in the journal, which runs first and `stopPropagation` so this bubble listener does not also close the drawer on the same key. A second Escape, with search already closed, closes the drawer.

`Cmd/Ctrl+K` while the sidebar is closed on desktop sets `leftSidebarOpen` true, which mounts `JournalPanel`, then increments `storySearchRequest`. The journal effect opens search and focuses `[data-story-search]`. On a phone, the sidebar is `hidden md:flex`, so the listener opens the drawer on the character tab instead. Do not show the `⌘K Search` badge on that phone layout.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `pnpm exec vitest run tests/game/keyboard-shortcuts.test.ts tests/game/keyboard-shortcuts-markup.test.ts tests/game/chapter-timeline-markup.test.ts tests/game/transcript-search-markup.test.ts`

Expected: PASS. The transcript-search markup test still requires `data-message-id`, `grid-cols-4`, and `onJumpToMessage={jumpToTranscriptMessage}`.

- [ ] **Step 7: Commit**

```bash
git add lib/game/reading-progress.ts lib/game/keyboard-shortcuts.ts components/game/reading-progress-bar.tsx components/hud/narration-panel.tsx components/game-board.tsx components/hud/journal-panel.tsx components/game/transcript-search-panel.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx tests/game/keyboard-shortcuts.test.ts tests/game/keyboard-shortcuts-markup.test.ts
git commit -m "feat: add narration reading progress and desktop story shortcuts"
```

---

### Task 4: Verify the whole wave

**Files:** none new.

- [ ] **Step 1: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three exit 0. Do not lower `vitest.config.ts` thresholds. Do not add a SQL file. Do not add a dependency.

- [ ] **Step 2: Source sweep before pushing**

Confirm with search, not by memory:

- `app/join/[sessionId]/opengraph-image.tsx` contains `JOIN_OG_CARD` and does not contain `from "@/lib/db"`.
- `lib/game/chapter-timeline.ts` does not contain `generateText`.
- `components/game/reading-progress-bar.tsx` contains `aria-hidden="true"`.
- `components/game-board.tsx` contains `hidden md:inline-flex` and `⌘K Search`.
- No file under `scripts/` was added.

## Edge cases

- `buildChapterTimeline` receives `null` messages, a memory object without `threads`, a fact that is not a string, a bookmark with an empty excerpt, or two messages with the same id. It returns a timeline and does not throw. Duplicate ids keep the first. The scan window is the last 400 messages, matching `TRANSCRIPT_SCAN_CAP`.
- A natural 20 that is also bookmarked produces one bookmark row, with `messageId` set, so the button jumps to that turn. A bookmark whose id is not in the loaded list has no `messageId` and renders as text. The optimistic id `optimistic-pending` can count as a player turn while a send is in flight. It has no dice. That shift disappears when the real event replaces it.
- `d20BannerModel` returns null for `1d6` and for a missing `dice` string. A thrown or non-object `diceData` is not a standout roll. Natural face uses `results[0]` when that number is finite, so a d20 that shows 15 and totals 20 with a modifier is not a natural 20.
- Chapter titles stay `Chapter N` for the loaded window. They are not absolute campaign chapters if older turns were not loaded. Empty chapters are omitted. The visible list never grows past `CHAPTER_TIMELINE_CAP` (8). Chapter 1 is kept when it holds memory beats and the tail would have dropped it.
- The join image is the same PNG for every session id, including a missing session. `generateMetadata` does not read the campaign name. The on-page invite still shows `preview.name` to the person who opened the link. Age and kicked gates stay server-decided. The new badge is only on the open gate.
- Reading progress is 0 when the story fits on screen, when the viewport is missing, and when a value is `NaN`. The listener is passive and cleaned up. The bar does not receive pointer events.
- `Cmd+K` during IME composition does nothing. A bare `k` in the composer or the search field does nothing. `Cmd+Enter` outside the composer does nothing. `Cmd+Enter` while `sendInFlightRef` or `isSending` is set does nothing. `Escape` with search closed and the drawer closed does nothing. `Escape` with search open does not close the drawer on the same key.

## Self-review

Spec coverage: Batch 1 is Task 1 (builder, journal, both parents, jump handler, tests). Batch 2 is Task 2 (constant, image route, client, page shells, copy-lint). Batch 3 is Task 3 (progress math, bar, matcher, narration ref, search focus, hint). The verification command is Task 4. `StoryMemory.events` is explicitly not added. OG text is the three required strings. Shortcuts match the four rules including IME and plain typing.

Placeholder scan: every new export, the Satori tree, the shortcut table, and the test assertions are written out. No step says "handle edge cases" without the branch.

Type consistency: `buildChapterTimeline({ messages, storyMemory, bookmarks })`, `ChapterTimelineMessage.diceData`, `ChapterMilestone.messageId`, `JOIN_OG_CARD`, `computeReadingProgress(scrollTop, scrollHeight, clientHeight)`, and `matchGameShortcut` returning `{ id: "search" | "submit" | "dismiss", preventDefault: true }` are the same names in the tests and the implementations. `onJumpToMessage` stays the Wave 16 prop.

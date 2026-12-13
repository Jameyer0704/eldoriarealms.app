# Wave 10 — iPhone Reading Comfort, Story Bookmarks, and iOS PWA Polish

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an iPhone player enlarge story prose, hear a short opt-in chime, save up to 25 DM pages into the campaign they already have, and share a PG-13 quote card — without a new table, a new audio file, or a Mature Mode mention on any public surface.

**Architecture:** Three batches, one implementation pass. Batch 1 is a localStorage reader hook, a Web Audio recipe module, a settings section, and a jump pill over the existing narration scroll. Batch 2 stores bookmarks on `game_sessions.story_memory` (jsonb) through a pure applier and one owner-or-seat server action, then lists them on a fourth journal tab and shares them from an in-game sheet. Batch 3 locks the PWA metadata that already exists, adds the missing accessible names and 44px hits on the mobile controls this wave touches, and lazy-loads images that are not the lobby hero. No migration. No new paid service. No new npm dependency. No audio asset.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `sonner` toasts, existing Web Share / clipboard fallback used by `components/growth/invite-friend-card.tsx` and `components/game/share-keepsake-button.tsx`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `4a6dff4` (`feat: Wave 9 starter scenarios, character sheet, and turn refill (#69)`). There is no `components/game/story-log.tsx`. The narration feed is `NarrationPanel` (`components/hud/narration-panel.tsx`), mounted from `components/game-board.tsx` inside the card titled "Story". Scroll helpers already live in `lib/client/scroll-story-log.ts`. Before editing `app/layout.tsx` or `app/manifest.ts`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `Metadata.formatDetection` is part of `import type { Metadata } from "next"`. If the installed `Metadata` type does not include `formatDetection`, skip that one field. Do not hand-write a `<head>` tag.

There is no `hooks/useReaderPreferences.ts`, no `lib/audio/sfx.ts`, no `lib/game/reader-preferences.ts`, no `lib/game/story-bookmarks.ts`, no `lib/game/quote-share.ts`, no `app/actions/bookmark-actions.ts`, no `components/hud/reading-comfort.tsx`, no `components/hud/story-bookmark-button.tsx`, no `components/game/jump-to-latest.tsx`, and no `components/growth/quote-share-card.tsx`. Create those. Do not add `scripts/023_*.sql`. The newest migration file on `main` is `scripts/022_affiliate_profit_share.sql`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets `min-h-11 min-w-11` (44px). Text inputs stay at least 16px. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Do not put reader font classes on `body`, on `.game-composer`, or on the action `Input` (`text-base` at `components/game-board.tsx` around the composer). Page roots this wave touches stay `min-h-[100dvh]` / `h-[var(--app-height,100dvh)]` and `overflow-x-hidden`. The game shell is already `max-w-[100vw] overflow-x-hidden`. Respect `env(safe-area-inset-*)` via the existing `safe-area-body`, `safe-area-inset-x`, `safe-area-top` classes. Sheet footers and the settings sheet keep `pb-[max(1rem,env(safe-area-inset-bottom))]`. No `maximumScale`. No `userScalable: false`. The jump control is absolutely positioned inside the story card, not a new `position: fixed` bar.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`. Do not call that helper from any new file. Do not change it.
- Mature Mode is never mentioned on `/`, `/pricing`, `/world`, `/world/[slug]`, `/play/*`, `/invite/*`, shareable quote cards, `/sitemap.xml`, or any public marketing or billing surface. `tests/lib/copy-lint.test.ts` must stay green. The quote card, the reading-comfort controls, and the jump pill are added to `PUBLIC_MARKETING_SURFACES`. Their source files cannot contain the substring `mature`, `nsfw`, or `21+`, including comments and comparisons. The in-game settings sheet (`components/hud/settings-panel.tsx`) already says "Mature Mode" and "18+". Do not add that file to `PUBLIC_MARKETING_SURFACES`. Do not add `lib/game/story-bookmarks.ts` or `lib/game/quote-share.ts` to that list: they are allowed to store the existing `content_mode` value `"mature"` so the public card can refuse the passage without the card's source saying so.
- Zero new paid services. Zero new SQL files. Do not add columns. Do not add tables. Reader preferences live in `localStorage` under `eldoria_reader` (not inside `eldoria_settings`). Sound is synthesized with `AudioContext`. Bookmarks live on `game_sessions.story_memory.bookmarks`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. The hook and the server action stay thin and call those functions.
- Never render art-prompt text on, under, or as the `alt` of an image. Do not pass narration, `lookVibe`, `formatAppearanceForPrompt`, or a generate-scene prompt as `alt`, as a caption, or as children of `CachedArtImage` / `Image`. Existing alts stay character names, archetype titles, location labels, "Scene illustration", and "Eldoria — fantasy realm". `SceneHeaderArt` may keep the one-line `hero.lookLine` beside the portrait. Do not move that line onto the scene image.
- Do not invent player counts, star ratings, testimonials, countdown timers, or "only N left" scarcity.
- Do not edit `prepareGameStoryOpening`. It returns before rewriting `story_memory` once a narration row exists (`app/actions/game-engine-actions.ts`, the `storedNarrationHasContent` early return). A bookmark requires a narration row, so that rewrite cannot delete one.

## Locked decisions

1. **No migration.** `game_sessions.story_memory` is `jsonb` (`lib/db/schema.ts` line 114, `$type<Record<string, unknown>>()`). `content_mode` is `varchar(50)` nullable. The live values are `"standard"` and `"mature"`. `game_events.event_type` is `varchar(50)`. Narration rows use `"narration"`. Bookmark rows are not events.
2. **Reader settings are a separate localStorage key.** `contexts/game-settings.tsx` reads and rewrites `eldoria_settings` and drops unknown keys. Do not store font size, line comfort, or `sfxEnabled` there. Key is `eldoria_reader`. Defaults: `fontSize: "base"`, `lineComfort: "normal"`, `sfxEnabled: false`. Sound is muted until the player taps On.
3. **One hook, shared across the open sheet.** Radix `Sheet` portals to `document.body`, but React state still has to reach both the sheet and `NarrationPanel`. Do not use a context provider. `hooks/useReaderPreferences.ts` keeps a module-level listener set, writes `localStorage`, and notifies every mounted hook in the tab. Also listen for the `storage` event so another tab stays in sync. Initial state is the default object so the server render matches the first client render. Read storage in `useEffect`. Do not write storage until that read has finished (`ready`). Setters no-op while `ready` is false.
4. **Narration size never lands on inputs.** Apply `data-reader-size` and `data-reader-leading` only on elements that already have `className` containing `story-prose` (the streaming block and the DM page in `formatNarration`'s parent). CSS lives on `.story-prose[...]` in `app/globals.css`. Smallest size is `1rem` (16px). Default size stays the current `1.0625rem` / line-height `1.82` so a missing attribute matches "base" / "normal" and there is no hydration flash. Remove the `leading-[1.75]` class from the `<p>` inside `formatNarration` so the prose rule wins. Leave player-action chips at `text-[15px]`.
5. **Web Audio, no files.** `lib/audio/sfx.ts` exports recipes and `playSfx`. It does not `fetch`, does not construct `Audio`, and does not reference `.mp3`, `.wav`, or `.ogg`. Gain per tone is at most `0.05`. Each chime is under half a second. `playSfx` returns without throwing when `enabled` is false, when `window` is missing, when `AudioContext` is missing, or when `resume()` / `start()` throws. Create and `resume()` the context only from a click: the Sound On control, `handleSendAction`, `executePendingRoll`, and a successful bookmark save. Do not create it in an effect on mount. Historical events already on screen when the board mounts do not chime.
6. **Bookmarks are server-authored.** The client sends `sessionId` and `eventId` only. The action reads the narration row, builds the excerpt with `decodeNarrationMessage`, and stores `contentMode` from `game_sessions.content_mode` (`"mature"` only when the column is exactly `"mature"`, otherwise `"standard"`). Cap 25 bookmarks. Excerpt cap 280 characters, collapsed whitespace, ellipsis on a word boundary when the cut still leaves more than 180 characters. Empty excerpt after decode is `NOT_NARRATION`. One bookmark per `eventId` (`id` equals `eventId`).
7. **Who may write.** The caller from `getUserId()` must be `game_sessions.owner_user_id` or have a `players` row with that `user_id` and this `session_id`. Anyone else gets `{ ok: false, code: "FORBIDDEN" }`. Missing session is `NOT_FOUND`. Do not call `getGameSession`: it throws `"You don't have access to this game session"`. Copy the boolean check in `app/api/game/[sessionId]/export/route.ts`. Guests who own the campaign (anonymous cookie user) may bookmark. Do not call `grantCredits`, `maybeGrantPlayerReferralOnFirstTurn`, or any AI function.
8. **Toggle, including after the event is gone.** If a bookmark with that `eventId` is already stored, remove it and return `saved: false` even when the event row was rewound away. If it is not stored, require a `narration` event in this session. At the cap, adding returns `FULL` and does not evict. Removing still works at the cap.
9. **Do not clobber bookmarks when the DM memory write lands.** `mergeMemory` already returns `{ ...base, ... }`, so a bookmark present on the object passed into `updateStoryMemoryFromTurn` survives the model merge. The JSON prompt must omit `bookmarks` the same way it already omits `partyGate` and `lastTurn`. Immediately before `persistStoryMemoryAfterTurn` writes, and immediately before `captureTurnSnapshot` writes, re-read the row and call `replaceBookmarks` so a save that landed during the model call is kept and a removal is not resurrected. `lastTurn.memory` stays the pre-turn snapshot. A bookmark saved after that snapshot was taken is undone by rewind, same as other memory from that turn. Do not special-case rewind.
10. **`compactMemoryForPrompt` does not print bookmarks.** It already builds a custom string. Do not add a bookmarks section. A sentinel excerpt must not appear in the prompt.
11. **Public shares stay story-safe.** `quoteShareState` returns `"private"` when `contentMode === "mature"` or the excerpt matches the explicit-word regex in Task 6. Otherwise `"public"`. The React card only branches on `"public" | "private"`. Private passages still open the sheet so the player can read what they saved. The sheet does not call `navigator.share` or `clipboard.writeText` for a private passage. Warning copy, exact: `This page stays in your journal. Public cards are for scenes you would read aloud.` No age number. No image. No canvas. No art prompt.
12. **Share link order.** When the sheet opens, call `getMyPlayerInvite()` from `app/actions/growth-actions.ts`. If it returns `{ code }`, the URL is `${window.location.origin}/invite/${code}`. If it returns null (guest, anonymous email, or signed out), call `getKeepsakeShareTarget()` from `app/actions/keepsake-actions.ts`, which is already `/r/${code}` only for an active affiliate whose code matches `CODE_RE`, otherwise the site origin with a trailing slash. Do not send player invites through `/r/`. Do not add a route. Do not add sitemap entries.
13. **Journal gains a Saved tab, not a fifth drawer tab.** `JournalPanel` is mounted in `components/game/mobile-drawer-content.tsx` (Hero tab) and `components/game/game-sidebar.tsx`. The drawer tabs stay Hero / Items / Party / Tools. Change the journal's `grid-cols-3` to `grid-cols-4` with labels Quests, People, World, Saved. Short labels, `text-xs`, `min-h-11`, `min-w-0`.
14. **Jump pill uses the scroll helpers that already exist.** `stickToEndRef` in `GameBoard` stays the source for auto-scroll. Add React state `pinnedToEnd` (initial `true`) updated from the existing `onStoryLogScroll` callback and when `isSending` forces stick-to-end. The pill renders only when `pinnedToEnd` is false and the narration panel is on screen. Click sets the ref and the state to pinned and calls `scrollStoryLogToEnd`.
15. **PWA metadata is already mostly correct.** `app/layout.tsx` already exports `appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Eldoria" }`, and `viewport` already has `themeColor: "#0d0d14"`, `width: "device-width"`, `initialScale: 1`, `viewportFit: "cover"`, and the comment that forbids `maximumScale`. `app/manifest.ts` already has `display: "standalone"`, `background_color` and `theme_color` `#0d0d14`, and the apple icon. Do not duplicate those. Add `formatDetection` on `metadata` (telephone, email, and address all false) so iOS does not turn HP numbers and dates into links. Add `lang: "en-US"` and `categories: ["games", "entertainment"]` on the manifest. Do not add new PNG files. Do not claim a 512 icon. The 180×180 file is `/apple-icon.png`.
16. **Image loading.** The lobby hero (`components/game-lobby.tsx`, `assetKey="landing.hero"`, `priority`, `sizes="100vw"`) is the LCP image. `SceneHeaderArt`'s location `CachedArtImage` is the large in-view image inside the story card: pass `priority` there only. Every other `Image` / `CachedArtImage` this wave touches gets `loading="lazy"` and an explicit `sizes` (or the existing `width`/`height` plus a sized wrapper). `CachedArtImage` must not pass `loading` and `priority` together.
17. **Toasts because sound is off by default.** Save success toast is `Saved`. Remove toast is `Removed`. Full: `You can keep 25 pages. Remove one in Journal → Saved.` Rate limit: `Too many saves. Try again in a minute.` Forbidden: `Only people in this adventure can save a page.` Not narration: `Only story pages can be saved.` Use `toast` from `sonner`. Play the bookmark chime only after `saved: true`, and only when `sfxEnabled` is true.

## Verified contracts (do not rename)

These symbols exist on `main` at `4a6dff4`. Call them. Do not invent parallel helpers with different names.

```ts
// lib/game/story-memory.ts
export interface StoryMemory {
  version: 1
  threads: StoryMemoryThread[]
  quests: StoryMemoryQuest[]
  companions: StoryMemoryCompanion[]
  npcs: StoryMemoryNpc[]
  facts: string[]
  places: string[]
  scene: StoryMemoryScene // { where, present, timeOfDay, tension, beat }
  hook?: CampaignHook
  starterScenarioId?: string
  recentOpeners: string[]
  promises?: StoryPromise[]
  secrets?: string[]
  lookVibe?: string
  avoidPhrases?: string[]
  journal?: RelationshipJournalEntry[]
  player: {
    pronouns: string
    loveInterest: LoveInterestPreference
    craft?: MatureCraft
    difficulty?: DifficultyMode
    rescuesUsed?: number
  }
  partyGate?: PartyGateState
  lastTurn?: TurnSnapshot
  // bookmarks?: StoryBookmark[] is added by this wave
}
export function createEmptyStoryMemory(input: { pronouns: string; loveInterest: LoveInterestPreference; lookVibe?: string; companion?: CustomCompanion }): StoryMemory
export function parseStoryMemory(raw: unknown): StoryMemory | null
export function compactMemoryForPrompt(memory: StoryMemory, budgetChars?: number): string

// lib/ai/story-memory-updater.ts
export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory
// updateStoryMemoryFromTurn prompt destructure today:
// const { partyGate: _hiddenGate, lastTurn: _hiddenTurn, rewindSpent: _spent, ...promptMemory } = ...
// mergeMemory returns { ...base, scene, facts, npcs, companions, threads, quests, promises, secrets }

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }

// lib/game/turn-snapshot.ts
export function memoryWithoutTurnSnapshot(memory: StoryMemory): StoryMemory
export function nestTurnSnapshot(current: StoryMemory, snapshot: Omit<TurnSnapshot, "memory"> & { memory: StoryMemory }): StoryMemory

// lib/client/scroll-story-log.ts
export function scrollStoryLogToEnd(root: HTMLDivElement | null): void
export function isStoryLogNearEnd(root: HTMLDivElement | null, threshold = 120): boolean
export function onStoryLogScroll(root: HTMLDivElement | null, cb: () => void): () => void
// Viewport is [data-slot="scroll-area-viewport"] inside the ScrollArea, else the root.

// lib/types.ts
export interface GameEvent {
  id: string
  session_id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  player_id: string | null
  created_at: string
  dice_data?: DiceRoll | null
}
export interface GameSession {
  id: string
  owner_user_id: string | null
  content_mode: string | null
  story_memory: Record<string, unknown> | null
  // ...
}

// app/actions/growth-actions.ts
export async function getMyPlayerInvite(): Promise<{ code: string } | null>
// null when there is no Better Auth session or the email is @anonymous.eldoria

// app/actions/keepsake-actions.ts
export async function getKeepsakeShareTarget(): Promise<{ url: string; kind: "referral" | "home" }>

// lib/game/keepsake-card.ts
export function keepsakeShareUrl(input: { origin: string; affiliateCode: string | null; affiliateStatus: string | null }): { url: string; kind: "referral" | "home" }

// lib/growth/player-referral-math.ts
export const INVITE_SHARE_TEXT: string
export function signPlayerInviteCode(userId: string, pepper: string): string

// components/growth/invite-friend-card.tsx
// Builds `${window.location.origin}/invite/${code}` after getMyPlayerInvite().

// lib/security/rate-limit.ts
export async function checkRateLimit(key: string, opts: { limit: number; windowSeconds?: number }): Promise<{ allowed: boolean; used: number; limit: number }>

// lib/auth.ts
export async function getUserId(): Promise<string> // session user, else anonymous cookie user
export async function getAuthSession(): Promise<{ user: { id: string; email?: string | null } } | null>

// components/hud/journal-panel.tsx
export function JournalPanel({ memory }: { memory: StoryMemory | null }): JSX.Element
// Tabs defaultValue="quests". TabsList is grid-cols-3. Mounted from the drawer and the sidebar.

// components/hud/narration-panel.tsx
export const NarrationPanel: React.ForwardRefExoticComponent<NarrationPanelProps & React.RefAttributes<HTMLDivElement>>
// Props today: events, isLoading, streamingText, className, enableVoice, enableImages,
// characterLook, currentPlayer, sceneLocation, sessionId, onChoiceSelect, onStreamingReveal.
// DM pages use class "story-narration-page" and inner "story-prose".
// Streaming block also uses "story-prose".

// components/hud/settings-panel.tsx
export function GameSettingsPanel(props: GameSettingsPanelProps): JSX.Element
// Trigger is min-h-11 min-w-11 with <span className="sr-only">Game Settings</span>.
// SheetContent class includes max-h-[var(--app-height,100dvh)] and pb-[max(1rem,env(safe-area-inset-bottom))].
// CraftChipRow already uses aria-pressed and min-h-11. Copy that shape for reading controls.
// Help buttons "How to Play" and "D&D Rules Reference" are h-9. Raise those two to min-h-11 while editing the file.

// components/game-board.tsx
// scrollRef on NarrationPanel. stickToEndRef starts true.
// useEffect on onStoryLogScroll updates stickToEndRef from isStoryLogNearEnd.
// isSending sets stickToEndRef true.
// A later effect calls scrollStoryLogToEnd when stickToEndRef is true.
// Story card: CardContent class "flex-1 min-h-0 p-0" wraps NarrationPanel.
// Mobile tool sheet close button (the one next to the bottom Sheet, not the desktop aside) is className "size-7" with aria-label "Close panel".
// executePendingRoll and handleSendAction are the user gestures for dice and turns.
// Level-up detection effect keys off event_type === "level_up" OR system message includes "reached Level".
// storyMemory state is useState(() => parseStoryMemory(initialSession.story_memory) ?? null).
// JournalPanel receives memory={storyMemory} from MobileDrawerContent and GameSidebar. Neither passes a bookmark callback today.

// app/globals.css
// .story-prose { font-size: 1.0625rem; line-height: 1.82; letter-spacing: 0.012em; ... }
// .game-story-scroll [data-slot="scroll-area-viewport"] { -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }
// .game-media-frame { aspect-ratio: 16 / 9; }

// app/layout.tsx metadata and viewport — see Locked decision 15. Do not remove viewportFit or themeColor.

// app/manifest.ts — name "Eldoria: Living Realms", short_name "Eldoria", display "standalone",
// theme_color and background_color "#0d0d14", icons 32, 180, and svg.

// components/ui/sheet.tsx SheetContent close control:
// <SheetPrimitive.Close className="... absolute top-4 right-4 ...">
//   <XIcon className="size-4" />
//   <span className="sr-only">Close</span>
// </SheetPrimitive.Close>
```

`GameBoard` passes `sessionId={initialSession.id}` into `MobileDrawerContent` and `GameSidebar` already. Thread the new callback through those two props. Do not add a fifth drawer tab.

### Columns this wave reads or writes

No new columns.

| Table | Column | Type on `main` | This wave |
| --- | --- | --- | --- |
| `game_sessions` | `id` | `text` pk | Action argument. |
| `game_sessions` | `owner_user_id` | `text` not null | Owner is allowed. |
| `game_sessions` | `content_mode` | `varchar(50)` null | Copied onto the bookmark as `"mature"` or `"standard"`. Never rendered on the card. |
| `game_sessions` | `story_memory` | `jsonb` | Read/write `bookmarks` only, preserving every other key. |
| `game_sessions` | `status` | `waiting \| playing \| paused \| finished` | Not filtered. A seated player may bookmark a paused session. |
| `players` | `user_id` | `text` null | Seat check. |
| `players` | `session_id` | `text` not null | Seat check. |
| `game_events` | `id` | `text` pk | Bookmark `eventId`. |
| `game_events` | `session_id` | `text` not null | Event must belong to the session. |
| `game_events` | `event_type` | `varchar(50)` | Must be `narration` to add. Ignored when removing an existing bookmark. |
| `game_events` | `message` | `text` | Decoded to the excerpt. Not rewritten. |
| `game_events` | `dice_data` | `json` | Do not select it. |
| `user` | `id`, `email` | text | `getMyPlayerInvite` already rejects `@anonymous.eldoria`. Do not write this table. |

## File map

| File | Responsibility |
| --- | --- |
| Create `lib/game/reader-preferences.ts` | Defaults, storage key, `parseReaderPreferences`. No React. |
| Create `hooks/useReaderPreferences.ts` | SSR-safe hook. Subscribes in-tab. `"use client"`. |
| Create `lib/audio/sfx.ts` | Recipes, `unlockSfx`, `playSfx`. No React. |
| Create `components/hud/reading-comfort.tsx` | Segmented controls. No mature wording. |
| Create `components/game/jump-to-latest.tsx` | The pill. |
| Modify `components/hud/settings-panel.tsx` | Mount reading comfort. 44px help buttons. `aria-label` on the gear. |
| Modify `components/hud/narration-panel.tsx` | Data attributes on `.story-prose`. Bookmark button. |
| Modify `components/game-board.tsx` | Pill, chimes, bookmark state, 44px mobile close. |
| Modify `app/globals.css` | Reader size and leading on `.story-prose` only. |
| Create `lib/game/story-bookmarks.ts` | Types, parse, excerpt, toggle, `replaceBookmarks`. |
| Create `lib/game/quote-share.ts` | `quoteShareState`, `quoteShareText`. |
| Create `app/actions/bookmark-actions.ts` | `toggleStoryBookmark`. |
| Create `components/hud/story-bookmark-button.tsx` | 44px toggle. |
| Create `components/growth/quote-share-card.tsx` | Sheet. Public share or private warning. |
| Modify `lib/game/story-memory.ts` | Optional `bookmarks` on the type and in `parseStoryMemory`. |
| Modify `lib/ai/story-memory-updater.ts` | Omit `bookmarks` from the model JSON. |
| Modify `app/actions/game-engine-actions.ts` | `replaceBookmarks` before the two writes named in decision 9. |
| Modify `components/hud/journal-panel.tsx` | Saved tab. |
| Modify `components/game/mobile-drawer-content.tsx` | Pass `onBookmarksChange`. |
| Modify `components/game/game-sidebar.tsx` | Pass `onBookmarksChange`. |
| Modify `app/layout.tsx` | `formatDetection` only. |
| Modify `app/manifest.ts` | `lang` and `categories` only. |
| Modify `components/ui/sheet.tsx` | 44px close control. |
| Modify `components/art/cached-art-image.tsx` | `priority` xor `loading="lazy"`. |
| Modify `components/game/scene-header-art.tsx` | `priority` on the location image. `sizes` on the portrait. |
| Modify `components/game/hero-portrait.tsx` | `sizes` and lazy. |
| Modify `components/scene-image.tsx` | Lazy image, 44px regenerate, `aria-expanded` on the collapse toggle. |
| Modify `components/game/continue-adventure-card.tsx` | `sizes` and lazy. |
| Modify `components/world-map.tsx` | 44px Map/List, close, region chips, marker hit area. Lazy map image. |
| Modify `components/hud/inventory-panel.tsx` | `aria-expanded` on the expand control. |
| Modify `components/hud/character-panel.tsx` | 44px hit area on the Vitality info button. |
| Modify `components/game/game-header.tsx` | `role="meter"` on the HP bar. |
| Modify `components/character-creator.tsx` | `sizes="56px"` on the archetype `CachedArtImage` only. Do not restyle the stat steppers. |
| Modify `tests/lib/copy-lint.test.ts` | New public files. |
| Modify `tests/game/journal-panel-markup.test.ts` | Expect Saved. |
| Create the Vitest files named in each task. | Node unit tests and source markup checks. |

## Batch 1 — Reading comfort, jump pill, and chimes

### Task 1: Reader preference parser and hook

**Files:**
- Create: `lib/game/reader-preferences.ts`
- Create: `hooks/useReaderPreferences.ts`
- Test: `tests/game/reader-preferences.test.ts`

**Interfaces:**
- Consumes: nothing from later tasks.
- Produces:
  - `export const READER_PREFS_KEY = "eldoria_reader"`
  - `export type ReaderFontSize = "sm" | "base" | "lg" | "xl"`
  - `export type ReaderLineComfort = "normal" | "relaxed"`
  - `export interface ReaderPreferences { fontSize: ReaderFontSize; lineComfort: ReaderLineComfort; sfxEnabled: boolean }`
  - `export const DEFAULT_READER_PREFERENCES: ReaderPreferences`
  - `export function parseReaderPreferences(raw: string | null): ReaderPreferences`
  - `export function useReaderPreferences(): { prefs: ReaderPreferences; ready: boolean; setFontSize: (size: ReaderFontSize) => void; setLineComfort: (comfort: ReaderLineComfort) => void; setSfxEnabled: (enabled: boolean) => void }`

- [ ] **Step 1: Write the failing test**

Create `tests/game/reader-preferences.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFS_KEY,
  parseReaderPreferences,
} from "@/lib/game/reader-preferences"

describe("reader preferences", () => {
  it("defaults to base type, normal leading, and sound off", () => {
    expect(READER_PREFS_KEY).toBe("eldoria_reader")
    expect(DEFAULT_READER_PREFERENCES).toEqual({
      fontSize: "base",
      lineComfort: "normal",
      sfxEnabled: false,
    })
    expect(parseReaderPreferences(null)).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences("")).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences("{")).toEqual(DEFAULT_READER_PREFERENCES)
  })

  it("keeps only known values and treats missing sound as off", () => {
    expect(
      parseReaderPreferences(JSON.stringify({ fontSize: "xl", lineComfort: "relaxed", sfxEnabled: true })),
    ).toEqual({ fontSize: "xl", lineComfort: "relaxed", sfxEnabled: true })
    expect(
      parseReaderPreferences(JSON.stringify({ fontSize: "tiny", lineComfort: "loose", sfxEnabled: "yes" })),
    ).toEqual(DEFAULT_READER_PREFERENCES)
    expect(parseReaderPreferences(JSON.stringify({ fontSize: "sm" })).sfxEnabled).toBe(false)
  })

  it("does not mention mature mode", () => {
    const src = JSON.stringify(DEFAULT_READER_PREFERENCES)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/reader-preferences.test.ts`

Expected: FAIL because `@/lib/game/reader-preferences` does not exist.

- [ ] **Step 3: Write the parser and the hook**

`lib/game/reader-preferences.ts`:

```ts
export const READER_PREFS_KEY = "eldoria_reader"

export type ReaderFontSize = "sm" | "base" | "lg" | "xl"
export type ReaderLineComfort = "normal" | "relaxed"

export interface ReaderPreferences {
  fontSize: ReaderFontSize
  lineComfort: ReaderLineComfort
  sfxEnabled: boolean
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  fontSize: "base",
  lineComfort: "normal",
  sfxEnabled: false,
}

const FONT_SIZES = new Set<ReaderFontSize>(["sm", "base", "lg", "xl"])
const LINE_COMFORT = new Set<ReaderLineComfort>(["normal", "relaxed"])

export function parseReaderPreferences(raw: string | null): ReaderPreferences {
  if (!raw) return { ...DEFAULT_READER_PREFERENCES }
  try {
    const parsed = JSON.parse(raw) as Partial<ReaderPreferences>
    const fontSize = FONT_SIZES.has(parsed.fontSize as ReaderFontSize)
      ? (parsed.fontSize as ReaderFontSize)
      : DEFAULT_READER_PREFERENCES.fontSize
    const lineComfort = LINE_COMFORT.has(parsed.lineComfort as ReaderLineComfort)
      ? (parsed.lineComfort as ReaderLineComfort)
      : DEFAULT_READER_PREFERENCES.lineComfort
    return {
      fontSize,
      lineComfort,
      sfxEnabled: parsed.sfxEnabled === true,
    }
  } catch {
    return { ...DEFAULT_READER_PREFERENCES }
  }
}
```

`hooks/useReaderPreferences.ts` (entire file):

```ts
"use client"

import { useCallback, useEffect, useState } from "react"
import {
  DEFAULT_READER_PREFERENCES,
  READER_PREFS_KEY,
  parseReaderPreferences,
  type ReaderFontSize,
  type ReaderLineComfort,
  type ReaderPreferences,
} from "@/lib/game/reader-preferences"

const listeners = new Set<(prefs: ReaderPreferences) => void>()

function persist(next: ReaderPreferences) {
  try {
    localStorage.setItem(READER_PREFS_KEY, JSON.stringify(next))
  } catch {
    /* private mode or a full disk — keep the in-memory value */
  }
  for (const listener of listeners) listener(next)
}

export function useReaderPreferences() {
  const [prefs, setPrefs] = useState<ReaderPreferences>(DEFAULT_READER_PREFERENCES)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setPrefs(parseReaderPreferences(localStorage.getItem(READER_PREFS_KEY)))
    setReady(true)
    const onChange = (next: ReaderPreferences) => setPrefs(next)
    listeners.add(onChange)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== READER_PREFS_KEY) return
      setPrefs(parseReaderPreferences(event.newValue))
    }
    window.addEventListener("storage", onStorage)
    return () => {
      listeners.delete(onChange)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  const setFontSize = useCallback(
    (fontSize: ReaderFontSize) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, fontSize }
        persist(next)
        return next
      })
    },
    [ready],
  )

  const setLineComfort = useCallback(
    (lineComfort: ReaderLineComfort) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, lineComfort }
        persist(next)
        return next
      })
    },
    [ready],
  )

  const setSfxEnabled = useCallback(
    (sfxEnabled: boolean) => {
      if (!ready) return
      setPrefs((prev) => {
        const next = { ...prev, sfxEnabled }
        persist(next)
        return next
      })
    },
    [ready],
  )

  return { prefs, ready, setFontSize, setLineComfort, setSfxEnabled }
}
```

Do not write `localStorage` inside the load effect. The three setters are the public API. `persist` notifies every mounted hook, including the caller.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/reader-preferences.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/game/reader-preferences.ts hooks/useReaderPreferences.ts tests/game/reader-preferences.test.ts
git commit -m "feat: store iPhone reader preferences in localStorage"
```

### Task 2: Web Audio recipes

**Files:**
- Create: `lib/audio/sfx.ts`
- Test: `tests/audio/sfx.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `export type SfxKind = "dice" | "level_up" | "bookmark"`
  - `export interface ToneStep { freq: number; start: number; dur: number; type: OscillatorType; gain: number }`
  - `export function sfxRecipe(kind: SfxKind): readonly ToneStep[]`
  - `export function unlockSfx(): void`
  - `export function playSfx(kind: SfxKind, enabled: boolean): "played" | "muted" | "unavailable"`

- [ ] **Step 1: Write the failing test**

Create `tests/audio/sfx.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { playSfx, sfxRecipe, type SfxKind } from "@/lib/audio/sfx"

const KINDS: SfxKind[] = ["dice", "level_up", "bookmark"]

describe("sfx recipes", () => {
  it("keeps every chime short and quiet", () => {
    for (const kind of KINDS) {
      const steps = sfxRecipe(kind)
      expect(steps.length).toBeGreaterThan(0)
      expect(steps.length).toBeLessThanOrEqual(4)
      for (const step of steps) {
        expect(step.gain).toBeLessThanOrEqual(0.05)
        expect(step.gain).toBeGreaterThan(0)
        expect(step.dur).toBeLessThanOrEqual(0.2)
        expect(step.freq).toBeGreaterThan(200)
        expect(step.freq).toBeLessThan(2000)
      }
      const end = Math.max(...steps.map((step) => step.start + step.dur))
      expect(end).toBeLessThan(0.5)
    }
  })

  it("no-ops when sound is off or there is no window", () => {
    expect(playSfx("dice", false)).toBe("muted")
    expect(playSfx("bookmark", true)).toBe("unavailable")
  })

  it("does not fetch an audio file", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/audio/sfx.ts"), "utf8")
    expect(src).not.toMatch(/\.mp3|\.wav|\.ogg|fetch\(|new Audio\(/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/audio/sfx.test.ts`

Expected: FAIL because the module does not exist. In Vitest's node environment `window` is undefined, so the enabled call returns `"unavailable"` once the guard exists.

- [ ] **Step 3: Write the synthesizer**

`lib/audio/sfx.ts`:

```ts
export type SfxKind = "dice" | "level_up" | "bookmark"

export interface ToneStep {
  freq: number
  start: number
  dur: number
  type: OscillatorType
  gain: number
}

const RECIPES: Record<SfxKind, readonly ToneStep[]> = {
  dice: [
    { freq: 523.25, start: 0, dur: 0.07, type: "sine", gain: 0.04 },
    { freq: 659.25, start: 0.06, dur: 0.09, type: "sine", gain: 0.035 },
  ],
  level_up: [
    { freq: 523.25, start: 0, dur: 0.08, type: "triangle", gain: 0.045 },
    { freq: 659.25, start: 0.08, dur: 0.08, type: "triangle", gain: 0.04 },
    { freq: 783.99, start: 0.16, dur: 0.14, type: "sine", gain: 0.035 },
  ],
  bookmark: [
    { freq: 698.46, start: 0, dur: 0.06, type: "sine", gain: 0.03 },
    { freq: 880, start: 0.05, dur: 0.1, type: "sine", gain: 0.025 },
  ],
}

let ctx: AudioContext | null = null

export function sfxRecipe(kind: SfxKind): readonly ToneStep[] {
  return RECIPES[kind]
}

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  const webkit = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return window.AudioContext ?? webkit ?? null
}

export function unlockSfx(): void {
  const Ctor = audioCtor()
  if (!Ctor) return
  try {
    if (!ctx) ctx = new Ctor()
    if (ctx.state === "suspended") void ctx.resume().catch(() => {})
  } catch {
    ctx = null
  }
}

export function playSfx(kind: SfxKind, enabled: boolean): "played" | "muted" | "unavailable" {
  if (!enabled) return "muted"
  if (!ctx || ctx.state === "closed") return "unavailable"
  try {
    const now = ctx.currentTime
    for (const step of RECIPES[kind]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = step.type
      osc.frequency.value = step.freq
      gain.gain.setValueAtTime(0.0001, now + step.start)
      gain.gain.exponentialRampToValueAtTime(step.gain, now + step.start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + step.start + step.dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + step.start)
      osc.stop(now + step.start + step.dur + 0.02)
    }
    return "played"
  } catch {
    return "unavailable"
  }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/audio/sfx.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/audio/sfx.ts tests/audio/sfx.test.ts
git commit -m "feat: add opt-in Web Audio chimes"
```

### Task 3: Reading Comfort controls and prose CSS

**Files:**
- Create: `components/hud/reading-comfort.tsx`
- Modify: `components/hud/settings-panel.tsx` (insert the section after the Scene Images hint, before the `<Separator />` that precedes "Content Settings", around lines 120–126)
- Modify: `components/hud/narration-panel.tsx` (both `story-prose` nodes, and the `<p className="text-foreground leading-[1.75]">` inside `formatNarration`)
- Modify: `app/globals.css` (the `.story-prose` block around line 802)
- Test: `tests/game/reading-comfort-markup.test.ts`

**Interfaces:**
- Consumes: `useReaderPreferences`, `unlockSfx` from Task 1 and Task 2.
- Produces: `export function ReadingComfort(): JSX.Element`

- [ ] **Step 1: Write the failing test**

Create `tests/game/reading-comfort-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("reading comfort markup", () => {
  it("uses 44px segmented buttons and does not shrink inputs", () => {
    const comfort = read("components/hud/reading-comfort.tsx")
    expect(comfort).toMatch(/Reading comfort/)
    expect(comfort).toMatch(/min-h-11/)
    expect(comfort).toMatch(/aria-pressed/)
    expect(comfort).toMatch(/aria-label="Small narration text"/)
    expect(comfort).toMatch(/aria-label="Largest narration text"/)
    expect(comfort).toMatch(/Sound effects/)
    expect(comfort).toMatch(/unlockSfx/)
    expect(comfort).toMatch(/text-base/)
    expect(comfort).not.toMatch(/<input|<textarea|<select/)
    expect(comfort).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("mounts inside the settings sheet and styles only story prose", () => {
    const settings = read("components/hud/settings-panel.tsx")
    expect(settings).toMatch(/ReadingComfort/)
    expect(settings).toMatch(/aria-label="Game settings"/)
    const css = read("app/globals.css")
    expect(css).toMatch(/\.story-prose\[data-reader-size="sm"\][\s\S]*font-size:\s*1rem/)
    expect(css).toMatch(/\.story-prose\[data-reader-size="xl"\][\s\S]*font-size:\s*1\.3125rem/)
    expect(css).toMatch(/data-reader-leading="relaxed"/)
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/data-reader-size=\{prefs\.fontSize\}/)
    expect(narration).toMatch(/data-reader-leading=\{prefs\.lineComfort\}/)
    expect(narration).not.toMatch(/leading-\[1\.75\]/)
  })
})
```

The relaxed rule is `.story-prose[data-reader-leading="relaxed"]`. The test above looks for that attribute selector. Write the CSS selector exactly as `.story-prose[data-reader-leading="relaxed"]`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/reading-comfort-markup.test.ts`

Expected: FAIL because the component file does not exist.

- [ ] **Step 3: Implement the controls, the attributes, and the CSS**

`components/hud/reading-comfort.tsx`:

```tsx
"use client"

import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { unlockSfx } from "@/lib/audio/sfx"
import type { ReaderFontSize, ReaderLineComfort } from "@/lib/game/reader-preferences"
import { cn } from "@/lib/utils"

const FONT_OPTIONS: { id: ReaderFontSize; label: string; name: string }[] = [
  { id: "sm", label: "S", name: "Small narration text" },
  { id: "base", label: "M", name: "Default narration text" },
  { id: "lg", label: "L", name: "Large narration text" },
  { id: "xl", label: "XL", name: "Largest narration text" },
]

const LINE_OPTIONS: { id: ReaderLineComfort; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "relaxed", label: "Relaxed" },
]

export function ReadingComfort() {
  const { prefs, setFontSize, setLineComfort, setSfxEnabled } = useReaderPreferences()

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
        Reading comfort
      </h3>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-font-label">
          Narration size
        </span>
        <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="reader-font-label">
          {FONT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={prefs.fontSize === opt.id}
              aria-label={opt.name}
              onClick={() => setFontSize(opt.id)}
              className={cn(
                "min-h-11 min-w-11 rounded-lg border text-base",
                prefs.fontSize === opt.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-leading-label">
          Line spacing
        </span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="reader-leading-label">
          {LINE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={prefs.lineComfort === opt.id}
              onClick={() => setLineComfort(opt.id)}
              className={cn(
                "min-h-11 rounded-lg border text-base",
                prefs.lineComfort === opt.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-sfx-label">
          Sound effects
        </span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="reader-sfx-label">
          <button
            type="button"
            aria-pressed={!prefs.sfxEnabled}
            onClick={() => setSfxEnabled(false)}
            className={cn(
              "min-h-11 rounded-lg border text-base",
              !prefs.sfxEnabled ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
          >
            Off
          </button>
          <button
            type="button"
            aria-pressed={prefs.sfxEnabled}
            onClick={() => {
              unlockSfx()
              setSfxEnabled(true)
            }}
            className={cn(
              "min-h-11 rounded-lg border text-base",
              prefs.sfxEnabled ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
          >
            On
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Soft chimes when you roll dice, level up, or save a page. Off until you turn it on.
        </p>
      </div>
    </div>
  )
}
```

The section title in the test is `Reading comfort` (sentence case in the heading text). The `<h3>` text is `Reading comfort`.

In `settings-panel.tsx`:

- Import `ReadingComfort`.
- On the gear `Button`, add `aria-label="Game settings"` and delete the `<span className="sr-only">Game Settings</span>` so the name is not announced twice.
- After the Scene Images hint paragraph (`Generate AI artwork...`) and before the `<Separator />` that introduces Content Settings, render `<ReadingComfort />` then a `<Separator />`.
- Change both Help `Button` class strings from `w-full justify-start h-9 px-3` to `w-full justify-start min-h-11 px-3 text-base`.

In `narration-panel.tsx`, call `useReaderPreferences()` inside `NarrationPanel` (the inner function that already uses hooks). Pass `fontSize` and `lineComfort` into `EventMessage`. On both prose nodes:

```tsx
<div
  className="story-prose whitespace-pre-wrap break-words"
  data-reader-size={fontSize}
  data-reader-leading={lineComfort}
>
```

and

```tsx
<div className="story-prose break-words" data-reader-size={fontSize} data-reader-leading={lineComfort}>
```

Streaming block gets the same attributes. `EventMessage` needs the two strings as props because it is not the hook owner — call the hook once in `NarrationPanel` and pass the values down. Do not call the hook in `formatNarration`.

Change the paragraph class from `text-foreground leading-[1.75]` to `text-foreground`.

Append to `.story-prose` in `app/globals.css`:

```css
.story-prose[data-reader-size="sm"] { font-size: 1rem; }
.story-prose[data-reader-size="base"] { font-size: 1.0625rem; }
.story-prose[data-reader-size="lg"] { font-size: 1.1875rem; }
.story-prose[data-reader-size="xl"] { font-size: 1.3125rem; }
.story-prose[data-reader-leading="normal"] { line-height: 1.82; }
.story-prose[data-reader-leading="relaxed"] { line-height: 2.05; }
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/reading-comfort-markup.test.ts tests/game/reader-preferences.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/hud/reading-comfort.tsx components/hud/settings-panel.tsx components/hud/narration-panel.tsx app/globals.css tests/game/reading-comfort-markup.test.ts
git commit -m "feat: add iPhone narration size and line spacing"
```

### Task 4: Jump to latest and chime on new dice and level-up

**Files:**
- Create: `components/game/jump-to-latest.tsx`
- Modify: `components/game-board.tsx` (the scroll effects around lines 389–405, the `CardContent` that wraps `NarrationPanel` around line 1105, `handleSendAction`, `executePendingRoll`, and the mobile sheet close around line 1340)
- Test: `tests/game/jump-to-latest-markup.test.ts`

**Interfaces:**
- Consumes: `scrollStoryLogToEnd`, `isStoryLogNearEnd`, `onStoryLogScroll`, `playSfx`, `unlockSfx`, `useReaderPreferences`.
- Produces: `export function JumpToLatestPill({ visible, onJump }: { visible: boolean; onJump: () => void }): JSX.Element | null`

- [ ] **Step 1: Write the failing test**

Create `tests/game/jump-to-latest-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("jump pill and chimes", () => {
  it("renders a 44px pill inside the story card", () => {
    const pill = read("components/game/jump-to-latest.tsx")
    expect(pill).toMatch(/Jump to latest/)
    expect(pill).toMatch(/min-h-11/)
    expect(pill).toMatch(/absolute/)
    expect(pill).not.toMatch(/fixed/)
    expect(pill).not.toMatch(/mature|nsfw|21\+/i)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/JumpToLatestPill/)
    expect(board).toMatch(/scrollStoryLogToEnd/)
    expect(board).not.toMatch(/position:\s*fixed/)
  })

  it("plays dice and level-up only for events that arrive after mount", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/playSfx\("dice"/)
    expect(board).toMatch(/playSfx\("level_up"/)
    expect(board).toMatch(/unlockSfx\(\)/)
    expect(board).toMatch(/seenSfxIds/)
    const close = board.slice(board.indexOf("MOBILE TOOL SHEET"))
    expect(close).toMatch(/min-h-11 min-w-11/)
    expect(close).toMatch(/aria-label="Close panel"/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/jump-to-latest-markup.test.ts`

Expected: FAIL because the pill file does not exist.

- [ ] **Step 3: Implement the pill and the board wiring**

`components/game/jump-to-latest.tsx`:

```tsx
"use client"

export function JumpToLatestPill({ visible, onJump }: { visible: boolean; onJump: () => void }) {
  if (!visible) return null
  return (
    <button
      type="button"
      onClick={onJump}
      className="absolute bottom-3 left-1/2 z-10 min-h-11 max-w-[calc(100%-1.5rem)] -translate-x-1/2 truncate rounded-full border border-primary/40 bg-card/95 px-4 text-sm font-medium text-primary shadow-md"
    >
      Jump to latest
    </button>
  )
}
```

In `GameBoard`:

- Import `JumpToLatestPill`, `playSfx`, `unlockSfx`, and `useReaderPreferences`.
- `const { prefs } = useReaderPreferences()`
- `const [pinnedToEnd, setPinnedToEnd] = useState(true)`
- `const seenSfxIds = useRef<Set<string> | null>(null)`
- In the existing scroll effect, after `stickToEndRef.current = isStoryLogNearEnd(...)`, call `setPinnedToEnd` with the same boolean.
- In the `isSending` effect, also `setPinnedToEnd(true)`.
- Add `jumpToLatest`:

```tsx
const jumpToLatest = useCallback(() => {
  stickToEndRef.current = true
  setPinnedToEnd(true)
  scrollStoryLogToEnd(scrollRef.current)
  requestAnimationFrame(() => scrollStoryLogToEnd(scrollRef.current))
}, [])
```

- Change the story `CardContent` class to `flex-1 min-h-0 p-0 relative`. Inside it, after `NarrationPanel`, render:

```tsx
<JumpToLatestPill visible={!pinnedToEnd} onJump={jumpToLatest} />
```

Do not render the pill in the initializing or "opening scene didn't load" branches.

- At the start of `handleSendAction` and `executePendingRoll`, if `prefs.sfxEnabled` then `unlockSfx()`. Add `prefs.sfxEnabled` to those callback dependency arrays.
- New effect:

```tsx
useEffect(() => {
  if (seenSfxIds.current === null) {
    seenSfxIds.current = new Set(events.map((event) => event.id))
    return
  }
  for (const event of events) {
    if (seenSfxIds.current.has(event.id)) continue
    seenSfxIds.current.add(event.id)
    if (event.event_type === "dice_roll") playSfx("dice", prefs.sfxEnabled)
    if (
      event.event_type === "level_up" ||
      (event.event_type === "system" && event.message.includes("reached Level"))
    ) {
      playSfx("level_up", prefs.sfxEnabled)
    }
  }
}, [events, prefs.sfxEnabled])
```

The first run seeds the set and returns, so opening the board does not chime for old dice.

- The mobile tool sheet close `Button` (the one inside the bottom `Sheet`, after the comment `MOBILE TOOL SHEET`) changes from `className="size-7"` to `className="min-h-11 min-w-11 size-11"`. Keep `aria-label="Close panel"`. Leave the desktop aside close button (`hidden md:flex` parent) at `size-7`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/jump-to-latest-markup.test.ts tests/audio/sfx.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/game/jump-to-latest.tsx components/game-board.tsx tests/game/jump-to-latest-markup.test.ts
git commit -m "feat: add jump-to-latest and opt-in dice chimes"
```

## Batch 2 — Bookmarks and PG-13 quote cards

### Task 5: Bookmark type, parser, and toggle

**Files:**
- Create: `lib/game/story-bookmarks.ts`
- Modify: `lib/game/story-memory.ts` (interface after `lastTurn?`, and `parseStoryMemory` where `starterScenarioId` is omitted from the spread)
- Test: `tests/game/story-bookmarks.test.ts`

**Interfaces:**
- Consumes: `StoryMemory`, `parseStoryMemory`, `createEmptyStoryMemory`, `decodeNarrationMessage`, `compactMemoryForPrompt`.
- Produces:
  - `export const BOOKMARK_CAP = 25`
  - `export const BOOKMARK_EXCERPT_MAX = 280`
  - `export type BookmarkContentMode = "standard" | "mature"`
  - `export interface StoryBookmark { id: string; eventId: string; excerpt: string; scene: string; savedAt: string; contentMode: BookmarkContentMode }`
  - `export function bookmarkContentMode(raw: string | null | undefined): BookmarkContentMode`
  - `export function bookmarkExcerpt(message: string): string`
  - `export function parseBookmarks(raw: unknown): StoryBookmark[] | undefined`
  - `export function applyBookmarkToggle(memory: StoryMemory, bookmark: StoryBookmark): { memory: StoryMemory; saved: boolean; code?: "FULL" }`
  - `export function replaceBookmarks(memory: StoryMemory, bookmarks: StoryBookmark[] | undefined): StoryMemory`

`StoryMemory.bookmarks` is optional. `parseStoryMemory` must omit the raw `bookmarks` key from the spread and then assign `parseBookmarks(...)`.

- [ ] **Step 1: Write the failing test**

Create `tests/game/story-bookmarks.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { compactMemoryForPrompt, createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  BOOKMARK_CAP,
  applyBookmarkToggle,
  bookmarkExcerpt,
  parseBookmarks,
  replaceBookmarks,
  type StoryBookmark,
} from "@/lib/game/story-bookmarks"

const EVENT_A = "11111111-1111-4111-8111-111111111111"
const EVENT_B = "22222222-2222-4222-8222-222222222222"

function bookmark(eventId: string, excerpt = "The lantern caught the rain."): StoryBookmark {
  return {
    id: eventId,
    eventId,
    excerpt,
    scene: "Rivervale",
    savedAt: "2026-01-01T00:00:00.000Z",
    contentMode: "standard",
  }
}

describe("story bookmarks", () => {
  it("caps the excerpt and strips the choice block", () => {
    const long = `${"word ".repeat(200)}[CHOICES]["Go"]`
    const excerpt = bookmarkExcerpt(`Once upon a dusk. ${long}`)
    expect(excerpt.length).toBeLessThanOrEqual(280)
    expect(excerpt.endsWith("…")).toBe(true)
    expect(excerpt).not.toMatch(/CHOICES/)
    expect(bookmarkExcerpt("   ")).toBe("")
  })

  it("drops junk, dedupes, and keeps at most 25", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({
      eventId: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
      excerpt: `Page ${i}`,
      scene: "x".repeat(200),
      savedAt: "not-a-date",
      contentMode: "standard",
    }))
    many.push({ eventId: EVENT_A, excerpt: "  hi  ", scene: "Rivervale", savedAt: "2026-01-02T00:00:00.000Z", contentMode: "nope" })
    const parsed = parseBookmarks([
      bookmark(EVENT_A),
      { ...bookmark(EVENT_A), excerpt: "second" },
      ...many,
    ])
    expect(parsed).toHaveLength(BOOKMARK_CAP)
    expect(parsed?.filter((row) => row.eventId === EVENT_A)).toHaveLength(1)
    expect(parsed?.every((row) => row.scene.length <= 80)).toBe(true)
    expect(parseBookmarks("nope")).toBeUndefined()
  })

  it("round-trips through story memory and stays out of the model prompt", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.bookmarks = [bookmark(EVENT_A, "ZEPHYR-BOOKMARK-SENTINEL")]
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.bookmarks?.[0]?.excerpt).toBe("ZEPHYR-BOOKMARK-SENTINEL")
    expect(parsed?.bookmarks?.[0]?.contentMode).toBe("standard")
    const junk = parseStoryMemory({ ...memory, bookmarks: "evil" })
    expect(junk?.bookmarks).toBeUndefined()
    expect(compactMemoryForPrompt(parsed!)).not.toContain("ZEPHYR-BOOKMARK-SENTINEL")
  })

  it("toggles off, refuses a 26th add, and still removes at the cap", () => {
    let memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const added = applyBookmarkToggle(memory, bookmark(EVENT_A))
    expect(added.saved).toBe(true)
    expect(added.memory.bookmarks).toHaveLength(1)
    const removed = applyBookmarkToggle(added.memory, bookmark(EVENT_A))
    expect(removed.saved).toBe(false)
    expect(removed.memory.bookmarks).toBeUndefined()

    memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.bookmarks = Array.from({ length: BOOKMARK_CAP }, (_, i) =>
      bookmark(`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`),
    )
    const full = applyBookmarkToggle(memory, bookmark(EVENT_B))
    expect(full.code).toBe("FULL")
    expect(full.memory.bookmarks).toHaveLength(BOOKMARK_CAP)
    const gone = applyBookmarkToggle(memory, memory.bookmarks[0]!)
    expect(gone.saved).toBe(false)
    expect(gone.memory.bookmarks).toHaveLength(BOOKMARK_CAP - 1)
  })

  it("replaces bookmarks from the fresh row", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.bookmarks = [bookmark(EVENT_A, "old")]
    const fresh = [bookmark(EVENT_B, "new")]
    expect(replaceBookmarks(base, fresh).bookmarks?.[0]?.excerpt).toBe("new")
    const stripped = replaceBookmarks(base, undefined)
    expect(stripped.bookmarks).toBeUndefined()
    expect(stripped.version).toBe(1)
  })
})
```

`applyBookmarkToggle` on a full list returns the same bookmark array (do not copy-mutate the input array; return a new object whose `bookmarks` is the previous list). When the last bookmark is removed, omit the key (`bookmarks: undefined` by destructuring it off).

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/story-bookmarks.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the pure module and the parser hookup**

`lib/game/story-bookmarks.ts` exports the symbols in the Interfaces block.

`bookmarkContentMode`:

```ts
export function bookmarkContentMode(raw: string | null | undefined): BookmarkContentMode {
  return raw === "mature" ? "mature" : "standard"
}
```

`bookmarkExcerpt` uses `decodeNarrationMessage`, collapses whitespace, returns `""` when empty, and when longer than 280 slices to 279 characters, then back to the last space if that space is after index 180, then appends `…`.

`parseBookmarks` implements decision 6's caps. `contentMode` must be exactly `"standard"` or `"mature"` or the row is dropped. `id` is always set to `eventId`. Invalid `savedAt` becomes `"1970-01-01T00:00:00.000Z"`. Dedupe keeps the first row. `slice(0, 25)`. Return `undefined` when the list is empty.

`applyBookmarkToggle`:

```ts
export function applyBookmarkToggle(
  memory: StoryMemory,
  bookmark: StoryBookmark,
): { memory: StoryMemory; saved: boolean; code?: "FULL" } {
  const current = memory.bookmarks ?? []
  const existing = current.find((row) => row.eventId === bookmark.eventId)
  if (existing) {
    const next = current.filter((row) => row.eventId !== bookmark.eventId)
    return { memory: replaceBookmarks(memory, next.length > 0 ? next : undefined), saved: false }
  }
  if (current.length >= BOOKMARK_CAP) {
    return { memory, saved: false, code: "FULL" }
  }
  return {
    memory: { ...memory, bookmarks: [bookmark, ...current] },
    saved: true,
  }
}
```

`replaceBookmarks` as in decision 9: when `bookmarks` is a non-empty array, return `{ ...memory, bookmarks }`. Otherwise destructure `bookmarks` off and return the rest.

In `story-memory.ts`:

- Import `parseBookmarks` and `StoryBookmark` (type-only for the interface).
- Add `bookmarks?: StoryBookmark[]` on `StoryMemory` after `lastTurn?`.
- In `parseStoryMemory`, read `rawBookmarks` before the omit, add `bookmarks: _omitBookmarks` to the destructure that already omits `starterScenarioId`, and spread `...(parsedBookmarks ? { bookmarks: parsedBookmarks } : {})` on the returned object.

Do not add bookmarks to `compactMemoryForPrompt`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/story-bookmarks.test.ts tests/game/story-memory-sections.test.ts`

Expected: PASS. The existing story-memory tests do not set `bookmarks` and must stay green.

- [ ] **Step 5: Commit**

```bash
git add lib/game/story-bookmarks.ts lib/game/story-memory.ts tests/game/story-bookmarks.test.ts
git commit -m "feat: parse story bookmarks on the campaign jsonb"
```

### Task 6: Quote share decision

**Files:**
- Create: `lib/game/quote-share.ts`
- Test: `tests/game/quote-share.test.ts`

**Interfaces:**
- Consumes: `StoryBookmark` from Task 5.
- Produces:
  - `export function quoteShareState(input: { contentMode: BookmarkContentMode; excerpt: string }): "public" | "private"`
  - `export function quoteShareText(input: { excerpt: string; scene: string; url: string }): string`
  - `export const QUOTE_PRIVATE_NOTE = "This page stays in your journal. Public cards are for scenes you would read aloud."`

- [ ] **Step 1: Write the failing test**

Create `tests/game/quote-share.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { QUOTE_PRIVATE_NOTE, quoteShareState, quoteShareText } from "@/lib/game/quote-share"

describe("quote share", () => {
  it("shares a story-safe page and refuses an explicit campaign page", () => {
    expect(
      quoteShareState({ contentMode: "standard", excerpt: "She kissed his hand by the river." }),
    ).toBe("public")
    expect(quoteShareState({ contentMode: "mature", excerpt: "The road was quiet." })).toBe("private")
    expect(quoteShareState({ contentMode: "standard", excerpt: "A peacock crossed the courtyard." })).toBe("public")
    expect(quoteShareState({ contentMode: "standard", excerpt: "He whispered cock into her ear." })).toBe("private")
  })

  it("builds share text without a private note leaking into the public string", () => {
    expect(
      quoteShareText({
        excerpt: "The lantern caught the rain.",
        scene: "Rivervale",
        url: "https://eldoria.app/invite/pi_example",
      }),
    ).toBe('"The lantern caught the rain."\n— Rivervale\nhttps://eldoria.app/invite/pi_example')
    expect(quoteShareText({ excerpt: "Hello", scene: "  ", url: "https://eldoria.app/" })).toContain("— Eldoria")
    expect(QUOTE_PRIVATE_NOTE).toBe(
      "This page stays in your journal. Public cards are for scenes you would read aloud.",
    )
    expect(QUOTE_PRIVATE_NOTE).not.toMatch(/mature|nsfw|21\+|18\+/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/quote-share.test.ts`

Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the decision**

```ts
import type { BookmarkContentMode } from "@/lib/game/story-bookmarks"

const EXPLICIT_SHARE =
  /\b(orgasm|erection|penis|vagina|clitoris|blowjob|handjob|cumshot)\b|\b(cock|pussy|cunt)\b/i

export const QUOTE_PRIVATE_NOTE =
  "This page stays in your journal. Public cards are for scenes you would read aloud."

export function quoteShareState(input: {
  contentMode: BookmarkContentMode
  excerpt: string
}): "public" | "private" {
  if (input.contentMode === "mature") return "private"
  if (EXPLICIT_SHARE.test(input.excerpt)) return "private"
  return "public"
}

export function quoteShareText(input: { excerpt: string; scene: string; url: string }): string {
  const where = input.scene.trim() || "Eldoria"
  return `"${input.excerpt}"\n— ${where}\n${input.url}`
}
```

Word boundaries keep "peacock" public. Do not add `sex` or `fuck` to the regex. Romantasy lines such as "She kissed his hand by the river." stay public when `contentMode` is `"standard"`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/quote-share.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add lib/game/quote-share.ts tests/game/quote-share.test.ts
git commit -m "feat: keep public quote cards story-safe"
```

### Task 7: Bookmark server action and memory-write preservation

**Files:**
- Create: `app/actions/bookmark-actions.ts`
- Modify: `lib/ai/story-memory-updater.ts` (the prompt destructure around line 223)
- Modify: `app/actions/game-engine-actions.ts` (`captureTurnSnapshot` just before its `db.update`, and `persistStoryMemoryAfterTurn` just before its `db.update`)
- Test: `tests/game/bookmark-action-source.test.ts`

**Interfaces:**
- Consumes: `applyBookmarkToggle`, `bookmarkExcerpt`, `bookmarkContentMode`, `replaceBookmarks`, `parseStoryMemory`, `storyMemoryFromDb`, `createEmptyStoryMemory`, `checkRateLimit`, `getUserId`, `decodeNarrationMessage` (via `bookmarkExcerpt`).
- Produces:

```ts
export async function toggleStoryBookmark(
  sessionId: string,
  eventId: string,
): Promise<
  | { ok: true; bookmarks: StoryBookmark[]; saved: boolean }
  | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "INVALID" | "RATE" }
>
```

- [ ] **Step 1: Write the failing test**

Create `tests/game/bookmark-action-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

function sliceFn(source: string, name: string): string {
  const start = source.indexOf(`async function ${name}`)
  const next = source.indexOf("\nasync function ", start + 10)
  return source.slice(start, next === -1 ? undefined : next)
}

describe("bookmark action source", () => {
  it("checks the seat, locks the row, and does not trust a client excerpt", () => {
    const action = read("app/actions/bookmark-actions.ts")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id/)
    expect(action).toMatch(/players\.user_id/)
    expect(action).toMatch(/event_type/)
    expect(action).toMatch(/bookmarkExcerpt/)
    expect(action).toMatch(/checkRateLimit\(`bookmark:\$\{userId\}`/)
    expect(action).toMatch(/limit: 30/)
    expect(action).not.toMatch(/grantCredits|maybeGrantPlayerReferralOnFirstTurn|generateText/)
    expect(action).not.toMatch(/excerpt:\s*[^b\n]/)
  })

  it("hides bookmarks from the model and restores them before the memory write", () => {
    const updater = read("lib/ai/story-memory-updater.ts")
    expect(updater).toMatch(/bookmarks:\s*_hiddenBookmarks/)
    const engine = read("app/actions/game-engine-actions.ts")
    const capture = sliceFn(engine, "captureTurnSnapshot")
    const persist = sliceFn(engine, "persistStoryMemoryAfterTurn")
    expect(capture).toMatch(/replaceBookmarks/)
    expect(persist).toMatch(/replaceBookmarks/)
    const opening = sliceFn(engine, "prepareGameStoryOpening")
    expect(opening).not.toMatch(/bookmarks/)
  })
})
```

The action must not take an excerpt argument. The regex `excerpt:\s*[^b\n]` fails the test if the action builds a bookmark with a client field. Build the object as `excerpt: bookmarkExcerpt(event.message)` so the character after `excerpt: ` is `b`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/bookmark-action-source.test.ts`

Expected: FAIL because `app/actions/bookmark-actions.ts` does not exist.

- [ ] **Step 3: Implement the action and the two preservation writes**

`app/actions/bookmark-actions.ts`:

```ts
"use server"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { createEmptyStoryMemory, parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import {
  applyBookmarkToggle,
  bookmarkContentMode,
  bookmarkExcerpt,
  type StoryBookmark,
} from "@/lib/game/story-bookmarks"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function toggleStoryBookmark(
  sessionId: string,
  eventId: string,
): Promise<
  | { ok: true; bookmarks: StoryBookmark[]; saved: boolean }
  | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" | "NOT_NARRATION" | "FULL" | "INVALID" | "RATE" }
> {
  if (!UUID_RE.test(sessionId) || !UUID_RE.test(eventId)) {
    return { ok: false, code: "INVALID" }
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`bookmark:${userId}`, { limit: 30, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  return db.transaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
      .for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }

    const isOwner = session.owner_user_id === userId
    const [seat] = await tx
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
      .limit(1)
    if (!isOwner && !seat) return { ok: false as const, code: "FORBIDDEN" as const }

    const fallback = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const memory = storyMemoryFromDb(session.story_memory, fallback)
    const existing = memory.bookmarks?.find((row) => row.eventId === eventId)
    if (existing) {
      const toggled = applyBookmarkToggle(memory, existing)
      await writeMemory(tx, sessionId, toggled.memory)
      return { ok: true as const, bookmarks: toggled.memory.bookmarks ?? [], saved: false }
    }

    const [event] = await tx
      .select({
        id: gameEvents.id,
        event_type: gameEvents.event_type,
        message: gameEvents.message,
        session_id: gameEvents.session_id,
      })
      .from(gameEvents)
      .where(and(eq(gameEvents.id, eventId), eq(gameEvents.session_id, sessionId)))
      .limit(1)
    if (!event || event.event_type !== "narration") {
      return { ok: false as const, code: "NOT_NARRATION" as const }
    }
    const excerpt = bookmarkExcerpt(event.message)
    if (!excerpt) return { ok: false as const, code: "NOT_NARRATION" as const }

    const scene = typeof memory.scene?.where === "string" ? memory.scene.where.slice(0, 80) : ""
    const bookmark: StoryBookmark = {
      id: eventId,
      eventId,
      excerpt,
      scene,
      savedAt: new Date().toISOString(),
      contentMode: bookmarkContentMode(session.content_mode),
    }
    const toggled = applyBookmarkToggle(memory, bookmark)
    if (toggled.code === "FULL") return { ok: false as const, code: "FULL" as const }
    await writeMemory(tx, sessionId, toggled.memory)
    return { ok: true as const, bookmarks: toggled.memory.bookmarks ?? [], saved: true }
  })
}

async function writeMemory(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  sessionId: string,
  memory: StoryMemory,
) {
  await tx
    .update(gameSessions)
    .set({
      story_memory: memory as unknown as Record<string, unknown>,
      updated_at: new Date(),
    })
    .where(eq(gameSessions.id, sessionId))
}
```

If the `tx` parameter type is awkward under the installed Drizzle types, type `tx` as the transaction callback argument inline the same way `app/actions/rewind-actions.ts` uses `tx` without annotating it: make `writeMemory` a nested function inside the transaction so it closes over `tx`. Do not import `parseStoryMemory` if `storyMemoryFromDb` already calls it. The action file may import `parseStoryMemory` only if you use it. The source test does not require that import.

In `lib/ai/story-memory-updater.ts`, change the destructure to:

```ts
const {
  partyGate: _hiddenGate,
  lastTurn: _hiddenTurn,
  rewindSpent: _spent,
  bookmarks: _hiddenBookmarks,
  ...promptMemory
} = memoryForPrompt as StoryMemory & {
  lastTurn?: unknown
  rewindSpent?: unknown
  bookmarks?: unknown
}
```

Leave `mergeMemory`'s `return { ...base, ... }` in place.

In `captureTurnSnapshot`, you already have `fallback` and `base`. Just before `db.update`, re-select `story_memory` for this `session_id` and:

```ts
const fresh = storyMemoryFromDb(freshRow?.story_memory, fallback)
const next = replaceBookmarks(nestTurnSnapshot(memory, { /* existing snapshot fields */ }), fresh.bookmarks)
```

Replace the current `const next = nestTurnSnapshot(...)` so the top-level bookmarks are the fresh ones. Do not rebuild `lastTurn.memory` from `fresh`.

In `persistStoryMemoryAfterTurn`, after `updated = consumePresentedCues(...)` and before `db.update`:

```ts
const [freshRow] = await db
  .select({ story_memory: gameSessions.story_memory })
  .from(gameSessions)
  .where(eq(gameSessions.id, session_id))
updated = replaceBookmarks(updated, storyMemoryFromDb(freshRow?.story_memory, fallback).bookmarks)
```

`fallback` already exists in that function. Do not add `bookmarks` inside `prepareGameStoryOpening`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/bookmark-action-source.test.ts tests/game/rewind-action-source.test.ts tests/game/story-bookmarks.test.ts`

Expected: PASS. `tests/game/rewind-action-source.test.ts` still requires `prepareGameStoryOpening` not to contain `lastTurn`. This task does not edit that function.

- [ ] **Step 5: Commit**

```bash
git add app/actions/bookmark-actions.ts lib/ai/story-memory-updater.ts app/actions/game-engine-actions.ts tests/game/bookmark-action-source.test.ts
git commit -m "feat: save story bookmarks on the campaign jsonb"
```

### Task 8: Bookmark button, Saved tab, and quote sheet

**Files:**
- Create: `components/hud/story-bookmark-button.tsx`
- Create: `components/growth/quote-share-card.tsx`
- Modify: `components/hud/narration-panel.tsx` (narration header, around the time stamp at lines 401–423)
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/game/mobile-drawer-content.tsx` (the `JournalPanel` mount)
- Modify: `components/game/game-sidebar.tsx` (the `JournalPanel` mount)
- Modify: `components/game-board.tsx` (pass `onBookmarksChange`, pass bookmarks into `NarrationPanel`)
- Modify: `tests/game/journal-panel-markup.test.ts`
- Test: `tests/game/quote-share-card-markup.test.ts`
- Test: `tests/game/narration-bookmark-markup.test.ts`

**Interfaces:**
- Consumes: `toggleStoryBookmark`, `quoteShareState`, `quoteShareText`, `QUOTE_PRIVATE_NOTE`, `getMyPlayerInvite`, `getKeepsakeShareTarget`, `playSfx`, `unlockSfx`, `useReaderPreferences`, `StoryBookmark`.
- Produces:
  - `StoryBookmarkButton` props: `{ sessionId: string; eventId: string; saved: boolean; onBookmarksChange: (bookmarks: StoryBookmark[]) => void }`
  - `QuoteShareCard` props: `{ bookmark: StoryBookmark | null; open: boolean; onOpenChange: (open: boolean) => void }`
  - `JournalPanel` props become `{ memory: StoryMemory | null; sessionId?: string; onBookmarksChange?: (bookmarks: StoryBookmark[]) => void }`
  - `NarrationPanel` gains `bookmarks?: StoryBookmark[]` and `onBookmarksChange?: (bookmarks: StoryBookmark[]) => void`
  - `MobileDrawerContent` and `GameSidebar` gain `onBookmarksChange?: (bookmarks: StoryBookmark[]) => void` and pass it to `JournalPanel` with the `sessionId` they already have.

- [ ] **Step 1: Write the failing tests**

Create `tests/game/narration-bookmark-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("narration bookmark button", () => {
  it("is a 44px pressed toggle on story pages only", () => {
    const button = read("components/hud/story-bookmark-button.tsx")
    expect(button).toMatch(/min-h-11 min-w-11/)
    expect(button).toMatch(/aria-pressed=\{saved\}/)
    expect(button).toMatch(/aria-label=\{saved \? "Remove bookmark" : "Save bookmark"\}/)
    expect(button).toMatch(/toggleStoryBookmark/)
    expect(button).toMatch(/playSfx\("bookmark"/)
    expect(button).not.toMatch(/mature|nsfw|21\+/i)
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/StoryBookmarkButton/)
    const narrationBlock = narration.slice(narration.indexOf("event_type === \"narration\"") === -1
      ? narration.indexOf("isNarration &&")
      : narration.indexOf("{isNarration && ("))
    expect(narrationBlock).toMatch(/StoryBookmarkButton/)
  })
})
```

Create `tests/game/quote-share-card-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("quote share card", () => {
  it("shares text or keeps the page private, with no image and no mature wording", () => {
    const card = read("components/growth/quote-share-card.tsx")
    expect(card).toMatch(/quoteShareState/)
    expect(card).toMatch(/QUOTE_PRIVATE_NOTE/)
    expect(card).toMatch(/getMyPlayerInvite/)
    expect(card).toMatch(/getKeepsakeShareTarget/)
    expect(card).toMatch(/navigator\.share/)
    expect(card).toMatch(/navigator\.clipboard\.writeText/)
    expect(card).toMatch(/min-h-11/)
    expect(card).toMatch(/pb-\[max\(1rem,env\(safe-area-inset-bottom\)\)\]/)
    expect(card).not.toMatch(/<img|<Image|canvas|lookVibe|formatGenderForPortrait|formatAppearance/)
    expect(card).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("adds a Saved tab without a fifth drawer tab", () => {
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/Saved/)
    expect(journal).toMatch(/QuoteShareCard/)
    const drawer = read("components/game/mobile-drawer-content.tsx")
    expect(drawer).toMatch(/onBookmarksChange/)
    expect(drawer).not.toMatch(/value="saved"|TabsTrigger value="bookmarks"/)
    expect(read("components/game/game-sidebar.tsx")).toMatch(/onBookmarksChange/)
  })
})
```

Replace the first test in `tests/game/journal-panel-markup.test.ts` with:

```ts
  it("uses 44px tabs and does not scroll sideways", () => {
    const text = read("components/hud/journal-panel.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/grid-cols-4/)
    expect(text).toMatch(/Quests/)
    expect(text).toMatch(/People/)
    expect(text).toMatch(/World/)
    expect(text).toMatch(/Saved/)
    expect(text).not.toMatch(/formatGenderForPortrait|lookVibe|clearly 21\+|mature|nsfw/i)
  })
```

Leave the second test in that file unchanged.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/narration-bookmark-markup.test.ts tests/game/quote-share-card-markup.test.ts tests/game/journal-panel-markup.test.ts`

Expected: FAIL on the new files.

- [ ] **Step 3: Implement the button, the tab, and the sheet**

`components/hud/story-bookmark-button.tsx`:

```tsx
"use client"

import { useState } from "react"
import { Bookmark } from "lucide-react"
import { toast } from "sonner"
import { toggleStoryBookmark } from "@/app/actions/bookmark-actions"
import { playSfx, unlockSfx } from "@/lib/audio/sfx"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import type { StoryBookmark } from "@/lib/game/story-bookmarks"
import { cn } from "@/lib/utils"

export function StoryBookmarkButton({
  sessionId,
  eventId,
  saved,
  onBookmarksChange,
}: {
  sessionId: string
  eventId: string
  saved: boolean
  onBookmarksChange: (bookmarks: StoryBookmark[]) => void
}) {
  const { prefs } = useReaderPreferences()
  const [pending, setPending] = useState(false)

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove bookmark" : "Save bookmark"}
      disabled={pending}
      onClick={() => {
        if (pending) return
        setPending(true)
        void toggleStoryBookmark(sessionId, eventId)
          .then((result) => {
            if (!result.ok) {
              if (result.code === "FULL") toast.message("You can keep 25 pages. Remove one in Journal → Saved.")
              else if (result.code === "RATE") toast.message("Too many saves. Try again in a minute.")
              else if (result.code === "FORBIDDEN") toast.message("Only people in this adventure can save a page.")
              else if (result.code === "NOT_NARRATION") toast.message("Only story pages can be saved.")
              else toast.message("Could not save that page.")
              return
            }
            onBookmarksChange(result.bookmarks)
            if (result.saved) {
              toast.success("Saved")
              if (prefs.sfxEnabled) {
                unlockSfx()
                playSfx("bookmark", true)
              }
            } else {
              toast.success("Removed")
            }
          })
          .catch(() => {
            toast.message("Could not save that page.")
          })
          .finally(() => setPending(false))
      }}
      className={cn(
        "min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg shrink-0",
        saved ? "text-primary" : "text-muted-foreground",
      )}
    >
      <Bookmark className={cn("size-4", saved && "fill-current")} />
    </button>
  )
}
```

Render it only inside the `{isNarration && (` block, in the header row, before the time `<span>`. Pass `sessionId` (already a prop of `EventMessage`), `eventId={event.id}`, `saved={bookmarks.some((row) => row.eventId === event.id)}`, and `onBookmarksChange`. If `sessionId` or `onBookmarksChange` is missing, do not render the button.

`NarrationPanel` receives `bookmarks = []` and `onBookmarksChange` and passes them to `EventMessage`.

`GameBoard` passes:

```tsx
bookmarks={storyMemory?.bookmarks ?? []}
onBookmarksChange={(bookmarks) =>
  setStoryMemory((prev) => (prev ? { ...prev, bookmarks: bookmarks.length > 0 ? bookmarks : undefined } : prev))
}
```

The same callback goes to `MobileDrawerContent` and `GameSidebar`. When `bookmarks` is empty, omit the key so it matches `replaceBookmarks`.

`JournalPanel` Saved tab (`TabsTrigger value="saved"`, class `min-h-11 min-w-0 px-1 text-xs`):

- Empty: `Tap the bookmark on a story page to keep it here.`
- Each row: excerpt (`text-sm break-words`), scene if non-empty (`text-xs text-muted-foreground break-words`), a date from `savedAt` when `Date.parse` works (`text-xs`).
- Buttons in a `grid grid-cols-2 gap-2`: Share or View, and Remove. Both `min-h-11 w-full text-base`.
- Label is `View` when `quoteShareState(row) === "private"`, otherwise `Share`. Both open `QuoteShareCard` with that bookmark.
- Remove calls `toggleStoryBookmark(sessionId, row.eventId)` and on `ok` calls `onBookmarksChange` and `toast.success("Removed")`. Same error toasts as the narration button. Do not play a chime on remove.
- If `sessionId` or `onBookmarksChange` is missing, still list excerpts, and do not render Share or Remove.
- Keep `min-w-0 max-w-full overflow-x-hidden` on the panel root. Saved `TabsContent` uses the same `max-h-72 overflow-y-auto overscroll-contain` classes as Quests.

`components/growth/quote-share-card.tsx`:

- `"use client"`.
- `Sheet` from `@/components/ui/sheet`, `side="bottom"`.
- `SheetContent` className: `max-h-[85dvh] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]`.
- `SheetTitle`: `A page from your adventure`.
- `SheetDescription`: the excerpt, `text-base break-words`, or nothing when `bookmark` is null.
- Scene line under the excerpt when `bookmark.scene` is non-empty.
- Wordmark `Eldoria` in `font-display text-primary`.
- No `<img>`, no `next/image`, no `<canvas>`.
- On `open`, if `quoteShareState(bookmark) === "public"`, resolve the URL: `getMyPlayerInvite()` first; when `code` is present set `` `${window.location.origin}/invite/${code}` ``; otherwise `const target = await getKeepsakeShareTarget(); setUrl(target.url)`. Guard with a cancelled flag the way `InviteFriendCard` does.
- When the state is `"private"`, do not call either action, do not set a public URL, and render `QUOTE_PRIVATE_NOTE` plus a Close button (`min-h-11 w-full`) that calls `onOpenChange(false)`. Do not render Share or Copy.
- When the state is `"public"`, render Copy and Share, both `min-h-11`. Copy writes `quoteShareText({ excerpt, scene, url })` and toasts `Copied`. Share calls `navigator.share({ title: "Eldoria", text, url })` when `typeof navigator.share === "function"`. On `AbortError`, return. On any other failure, fall through to copy. If `url` is still empty, disable both buttons.
- The card component source must not contain the letters `mature`, `nsfw`, or `21+`. Branch on `quoteShareState(bookmark) === "private"`.

Wire `onBookmarksChange` through the drawer and sidebar prop types. `GameBoard` already has both JSX mounts (`storyMemory={storyMemory}` near the sidebar and again inside `MobileDrawerContent`).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm exec vitest run tests/game/narration-bookmark-markup.test.ts tests/game/quote-share-card-markup.test.ts tests/game/journal-panel-markup.test.ts tests/game/quote-share.test.ts tests/game/story-bookmarks.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/hud/story-bookmark-button.tsx components/growth/quote-share-card.tsx components/hud/narration-panel.tsx components/hud/journal-panel.tsx components/game/mobile-drawer-content.tsx components/game/game-sidebar.tsx components/game-board.tsx tests/game/narration-bookmark-markup.test.ts tests/game/quote-share-card-markup.test.ts tests/game/journal-panel-markup.test.ts
git commit -m "feat: save story pages and share a story-safe card"
```

## Batch 3 — PWA metadata, image CLS, and mobile accessibility

### Task 9: Lock iOS metadata

**Files:**
- Modify: `app/layout.tsx` (the `metadata` object only)
- Modify: `app/manifest.ts`
- Test: `tests/pwa/ios-metadata.test.ts`

**Interfaces:**
- Consumes: the existing `metadata` and `viewport` exports and the existing manifest.
- Produces: `formatDetection` on metadata; `lang` and `categories` on the manifest.

- [ ] **Step 1: Write the failing test**

Create `tests/pwa/ios-metadata.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("iOS PWA metadata", () => {
  it("keeps the Safari viewport and standalone manifest in agreement", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/viewportFit:\s*"cover"/)
    expect(layout).toMatch(/themeColor:\s*"#0d0d14"/)
    expect(layout).toMatch(/capable:\s*true/)
    expect(layout).toMatch(/statusBarStyle:\s*"black-translucent"/)
    expect(layout).toMatch(/title:\s*"Eldoria"/)
    expect(layout).not.toMatch(/maximumScale|userScalable/)
    expect(layout).toMatch(/telephone:\s*false/)
    expect(layout).toMatch(/min-h-\[100dvh\]/)
    expect(layout).toMatch(/overflow-x-hidden/)

    const manifest = read("app/manifest.ts")
    expect(manifest).toMatch(/display:\s*"standalone"/)
    expect(manifest).toMatch(/theme_color:\s*"#0d0d14"/)
    expect(manifest).toMatch(/background_color:\s*"#0d0d14"/)
    expect(manifest).toMatch(/lang:\s*"en-US"/)
    expect(manifest).toMatch(/"games"/)
    expect(manifest).toMatch(/"entertainment"/)
    expect(manifest).not.toMatch(/512x512/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/pwa/ios-metadata.test.ts`

Expected: FAIL on `telephone: false` and `lang: "en-US"` (those strings are not on `main`). The viewport and theme assertions already pass; do not delete them to force a failure.

- [ ] **Step 3: Add only the missing fields**

In `app/layout.tsx`, add to the existing `metadata` object:

```ts
formatDetection: {
  telephone: false,
  email: false,
  address: false,
},
```

Leave `appleWebApp`, `icons`, and `viewport` as they are. Do not set `maximumScale`.

In `app/manifest.ts`, add:

```ts
lang: "en-US",
categories: ["games", "entertainment"],
```

Leave `icons`, `display`, `theme_color`, and `background_color` as they are. Do not add an icon file.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/pwa/ios-metadata.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx app/manifest.ts tests/pwa/ios-metadata.test.ts
git commit -m "feat: lock iOS Safari PWA metadata"
```

### Task 10: Accessible names, 44px hits, and lazy non-LCP images

**Files:**
- Modify: `components/ui/sheet.tsx` (the `SheetPrimitive.Close` inside `SheetContent`)
- Modify: `components/ui/sheet.tsx` `SheetHeader` class to include `pr-14` so the larger close control does not cover the title
- Modify: `components/art/cached-art-image.tsx`
- Modify: `components/game/scene-header-art.tsx`
- Modify: `components/game/hero-portrait.tsx`
- Modify: `components/scene-image.tsx`
- Modify: `components/game/continue-adventure-card.tsx`
- Modify: `components/world-map.tsx`
- Modify: `components/hud/inventory-panel.tsx` (the expand `<button>` around line 193)
- Modify: `components/hud/character-panel.tsx` (the Vitality info `<button>` around line 380)
- Modify: `components/game/game-header.tsx` (the HP track `div` around line 101)
- Modify: `components/character-creator.tsx` (the archetype `CachedArtImage` only)
- Modify: `components/hud/narration-panel.tsx` (the NPC `CachedArtImage` around line 408)
- Test: `tests/pwa/mobile-a11y-source.test.ts`

**Interfaces:**
- Consumes: `CachedArtImage` props `priority`, `fill`, `sizes`, `alt`. Lobby hero already passes `priority` and `sizes="100vw"`. Do not remove those.
- Produces: no new exports.

- [ ] **Step 1: Write the failing test**

Create `tests/pwa/mobile-a11y-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("mobile accessibility and image loading", () => {
  it("gives icon controls a name and a 44px hit area", () => {
    const sheet = read("components/ui/sheet.tsx")
    expect(sheet).toMatch(/aria-label="Close"/)
    expect(sheet).toMatch(/size-11/)
    expect(sheet).toMatch(/pr-14/)

    const map = read("components/world-map.tsx")
    expect(map).toMatch(/aria-pressed=\{mapView === "map"\}/)
    expect(map).toMatch(/min-h-11/)
    expect(map).not.toMatch(/min-h-8/)
    expect(map).not.toMatch(/className="h-7 w-7 p-0"/)
    expect(map).toMatch(/loading="lazy"/)
    expect(map).toMatch(/sizes=/)

    const inventory = read("components/hud/inventory-panel.tsx")
    expect(inventory).toMatch(/aria-expanded=\{expanded\}/)
    const vitality = read("components/hud/character-panel.tsx")
    expect(vitality).toMatch(/aria-label="What is Vitality\?"/)
    expect(vitality).toMatch(/min-h-11 min-w-11/)

    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/role="meter"/)
    expect(header).toMatch(/aria-label="Hit points"/)
    expect(header).toMatch(/aria-valuenow/)

    const scene = read("components/scene-image.tsx")
    expect(scene).toMatch(/aria-label="Regenerate scene art"/)
    expect(scene).toMatch(/aria-expanded=\{!collapsed\}/)
    expect(scene).toMatch(/loading="lazy"/)
    expect(scene).not.toMatch(/prompt/)
  })

  it("lazy-loads every fill image except the ones marked priority", () => {
    const art = read("components/art/cached-art-image.tsx")
    expect(art).toMatch(/loading="lazy"/)
    expect(art).toMatch(/priority/)
    const headerArt = read("components/game/scene-header-art.tsx")
    expect(headerArt).toMatch(/priority/)
    expect(headerArt).toMatch(/sizes="36px"/)
    expect(headerArt).not.toMatch(/formatAppearanceForPrompt|lookVibe/)
    expect(read("components/game/hero-portrait.tsx")).toMatch(/sizes=\{`\$\{size\}px`\}/)
    expect(read("components/game/continue-adventure-card.tsx")).toMatch(/sizes="48px"/)
    expect(read("components/hud/narration-panel.tsx")).toMatch(/sizes="36px"/)
    expect(read("components/character-creator.tsx")).toMatch(/sizes="56px"/)
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/priority/)
    expect(lobby).toMatch(/sizes="100vw"/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/pwa/mobile-a11y-source.test.ts`

Expected: FAIL. Several strings (`aria-expanded`, `role="meter"`, `sizes="36px"`) are absent on `main`. `aria-label="What is Vitality?"` and the lobby `priority` already exist; the new assertions are what fail.

- [ ] **Step 3: Apply the listed edits**

Sheet close, replace the current close control with:

```tsx
<SheetPrimitive.Close
  aria-label="Close"
  className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-md opacity-80 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:outline-hidden"
>
  <XIcon className="size-4" />
</SheetPrimitive.Close>
```

Delete the inner `<span className="sr-only">Close</span>`. Add `pr-14` to the `SheetHeader` `cn(...)` string.

`CachedArtImage`: pass the image props as `priority ? { priority: true } : { loading: "lazy" as const }`. Do not pass both. Do not change `alt`. Do not render children.

`SceneHeaderArt` location `CachedArtImage`: add `priority`. The portrait `CachedArtImage` and the `Image` for `portraitUrl` get `sizes="36px"`. Do not add `priority` to the 36px portrait. Do not change `alt={hero.name}` or `alt={`${locationLabel} — Eldoria`}`.

`HeroPortrait` `Image` and `CachedArtImage`: `sizes={`${size}px`}`. The shared component supplies `loading="lazy"` when `priority` is omitted.

`continue-adventure-card.tsx`: on both the `Image` and the `CachedArtImage`, add `sizes="48px"`. On the `Image`, add `loading="lazy"`.

`narration-panel.tsx` NPC `CachedArtImage`: add `sizes="36px"`. `alt` stays `speaker ?? "NPC"`.

`character-creator.tsx` archetype `CachedArtImage`: add `sizes="56px"`. Do not change the `h-8 w-8` stat buttons in this wave.

`scene-image.tsx`:

- The collapse `<button>` gets `aria-expanded={!collapsed}` and `className` includes `min-h-11`.
- The regenerate `Button` changes from `size-6 p-0` to `min-h-11 min-w-11` and `aria-label="Regenerate scene art"`. Remove the `title` if the aria-label replaces it.
- The illustration `Image` gets `loading="lazy"`. It already has `sizes` and sits in `.game-media-frame` (`aspect-ratio: 16 / 9`). Keep `alt="Scene illustration"`.

`world-map.tsx`:

- Map and List buttons: replace `h-7` with `min-h-11`. Keep `aria-pressed`.
- Close button: replace `h-7 w-7 p-0` with `min-h-11 min-w-11`. Keep `aria-label="Close world map"`.
- Region chips: replace `min-h-8` with `min-h-11`. Keep the row's `overflow-x-auto` so the chips scroll inside the card.
- Location markers: outer button becomes `absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center`. Move the colored `w-4 h-4 rounded-full` classes onto an inner `<span className="size-4 rounded-full ..." />`. Keep `aria-label`. Keep `left` / `top` percentages.
- The map `Image` gets `loading="lazy"` and `sizes="(max-width: 768px) 100vw, 720px"`. The parent is already `aspect-[3/2]`. `alt` stays `World Map of Eldoria`.

`inventory-panel.tsx` expand button: add `aria-expanded={expanded}`. It already has `min-h-11 min-w-11` and `aria-label`.

`character-panel.tsx` Vitality button: add `min-h-11 min-w-11 inline-flex items-center justify-center` to the className. Keep the existing `aria-label`.

`game-header.tsx` HP track:

```tsx
<div
  className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden"
  role="meter"
  aria-label="Hit points"
  aria-valuemin={0}
  aria-valuemax={Math.max(1, currentPlayer.max_hit_points)}
  aria-valuenow={Math.max(0, Math.min(currentPlayer.max_hit_points, currentPlayer.hit_points))}
>
```

Remove the `title` attribute so the name is not duplicated. Keep the inner width style.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/pwa/mobile-a11y-source.test.ts tests/pwa/ios-metadata.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/ui/sheet.tsx components/art/cached-art-image.tsx components/game/scene-header-art.tsx components/game/hero-portrait.tsx components/scene-image.tsx components/game/continue-adventure-card.tsx components/world-map.tsx components/hud/inventory-panel.tsx components/hud/character-panel.tsx components/game/game-header.tsx components/character-creator.tsx components/hud/narration-panel.tsx tests/pwa/mobile-a11y-source.test.ts
git commit -m "feat: enlarge mobile hits and lazy-load non-hero images"
```

### Task 11: Copy lint

**Files:**
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: the new files from Tasks 3, 4, and 8.
- Produces: a green `tests/lib/copy-lint.test.ts`.

- [ ] **Step 1: Extend the public surface list and add a focused test**

Add these paths to `PUBLIC_MARKETING_SURFACES`:

```ts
"components/growth/quote-share-card.tsx",
"components/hud/reading-comfort.tsx",
"components/game/jump-to-latest.tsx",
"hooks/useReaderPreferences.ts",
"lib/audio/sfx.ts",
"lib/game/reader-preferences.ts",
```

Add this test inside the existing `describe("launch copy")` block:

```ts
it("keeps quote cards and reader controls free of mature wording", () => {
  const files = [
    "components/growth/quote-share-card.tsx",
    "components/hud/reading-comfort.tsx",
    "components/game/jump-to-latest.tsx",
    "components/hud/story-bookmark-button.tsx",
    "hooks/useReaderPreferences.ts",
    "lib/audio/sfx.ts",
    "lib/game/reader-preferences.ts",
  ]
  for (const rel of files) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
  }
  expect(read("components/growth/quote-share-card.tsx")).toMatch(/QUOTE_PRIVATE_NOTE/)
  expect(read("components/hud/reading-comfort.tsx")).toMatch(/Sound effects/)
  expect(read("app/sitemap.ts")).not.toMatch(/quote-share|bookmark/)
})
```

Do not add `components/hud/settings-panel.tsx`, `components/hud/journal-panel.tsx`, `lib/game/quote-share.ts`, or `lib/game/story-bookmarks.ts` to `PUBLIC_MARKETING_SURFACES`. The journal markup test already rejects `mature` in `journal-panel.tsx`. The quote-share library is allowed to compare `contentMode === "mature"`.

Do not add `/invite/` handling. `ROBOTS_DISALLOW` already includes `/invite/`.

- [ ] **Step 2: Run copy lint**

Run: `pnpm exec vitest run tests/lib/copy-lint.test.ts tests/game/journal-panel-markup.test.ts tests/seo/public-routes.test.ts`

Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add tests/lib/copy-lint.test.ts
git commit -m "test: lint quote cards and reader controls"
```

### Task 12: Verification

**Files:** none new.

- [ ] **Step 1: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three exit 0. Do not lower coverage thresholds if a new `lib/` file drops a percentage; the new modules are pure and should raise it. If `pnpm test` fails, fix the failure. Do not skip the suite.

- [ ] **Step 2: Confirm the out-of-scope list is untouched**

```bash
git diff --name-only main | grep -E 'scripts/.*\.sql$' && echo "UNEXPECTED SQL" || echo "no sql"
```

Expected: `no sql`.

`prepareGameStoryOpening` does not contain `bookmarks`. `package.json` has no new dependency. No file under `public/` was added.

- [ ] **Step 3: Manual iPhone checklist**

This environment has no iPhone. On a 375, 390, and 430 CSS-pixel viewport (browser device mode is enough for layout; a real phone is required for the audio gesture):

- Story prose grows through S / M / L / XL and line spacing switches to relaxed. The action field stays 16px and does not zoom on focus.
- With sound Off, a dice result and a level-up add no audio. With sound On, a new dice event and a new level-up each play one short chime. Reloading the board does not replay old events.
- Scroll up in the story card. "Jump to latest" appears over the card, does not cover the composer, and returns to the bottom. The page does not scroll sideways.
- Bookmark a DM page. Journal → Saved lists it. Bookmark again removes it. The 26th distinct page toasts the cap message and does not drop an older one.
- A standard-mode page shares via the share sheet or copies text that includes `/invite/...` when signed in, or `/r/...` only when `getKeepsakeShareTarget` says the viewer is an active affiliate, otherwise the site origin.
- A page saved while `content_mode` is `mature` opens the sheet, shows the private note, and does not call share or copy.
- The quote card shows no image and no prompt.
- Settings, the sheet close control, map markers, and the bookmark button are at least 44px.

- [ ] **Step 4: Commit only if Step 1 required a fix**

If the gate failed and you changed code, commit that fix with a message that names the failure. If the gate passed on the first run, do not make an empty commit.

## Out of scope

- Character-creator stat steppers stay `h-8 w-8` with the labels `-` and `+`. Do not resize them in this wave.
- Do not rewrite `ShareKeepsakeButton` or `CaptureKeepsakeButton`. The quote card is a separate sheet. Do not write `player_keepsakes`.
- Do not add a public `/quote` page, an Open Graph image route, or a sitemap entry.
- Do not add 192 or 512 PNG icons.
- Do not change plan names, Stripe, referral grant amounts, or `INVITE_CARD_TITLE`.
- Do not call `formatGenderForPortrait`.

## Self-review

Spec coverage:

- Reader font, line comfort, and default-off sound are Tasks 1 and 3.
- Web Audio dice, level-up, and bookmark chimes are Tasks 2, 4, and 8.
- Jump pill is Task 4.
- Bookmark action, cap, excerpt cap, and seat check are Tasks 5 and 7.
- Saved tab is Task 8.
- Quote card, invite link, affiliate fallback, and private gate are Tasks 6 and 8.
- PWA metadata, aria, 44px hits, and lazy images are Tasks 9 and 10.
- Copy lint is Task 11.
- `pnpm typecheck && pnpm test && pnpm build` is Task 12.

Placeholder scan: no TBD, no TODO, no "implement later". Every new export is named in the task that creates it.

Type consistency: `StoryBookmark`, `quoteShareState` returns `"public" | "private"`, `playSfx` kinds are `"dice" | "level_up" | "bookmark"`, `toggleStoryBookmark` codes are `NOT_FOUND | FORBIDDEN | NOT_NARRATION | FULL | INVALID | RATE`, and `READER_PREFS_KEY` is `eldoria_reader` in Task 1 and nowhere else.

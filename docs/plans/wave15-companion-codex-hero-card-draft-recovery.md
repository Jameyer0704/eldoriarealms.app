# Wave 15 — Companion Codex, PG-13 Hero Card, and iPhone Draft Recovery

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A player on iPhone can open a companion's remembered bond, drop a safe "I turn to {name} and ask…" line into the composer without spending a turn, export a PG-13 1080×1350 hero card through the system share sheet, and keep an unsent action on the device when the network drops.

**Architecture:** Three batches, one implementation pass. Each batch is a pure module plus a presentational component plus wiring in the shells that already exist. Batch 1 reads `story_memory` and `syncRelationshipJournal` and prefills the composer. Batch 2 builds a share card from the player row, the session name, milestones, and public realm titles, then rasterizes an SVG to a PNG on the device. Batch 3 stores the composer draft in `localStorage` and arms a retry banner only when a turn fails in transit. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only), existing `milestoneForScore` and `StoryMemory` in `lib/game/story-memory.ts`, existing `syncRelationshipJournal` in `lib/game/relationship-arcs.ts`, existing `evaluateMilestones` / `milestoneInputFromSession` in `lib/game/milestones.ts`, existing `countPlayerActions` in `lib/game/save-story.ts`, existing `EXPLICIT_SHARE` in `lib/game/quote-share.ts`, existing Canvas PNG share in `components/game/share-keepsake-button.tsx`, existing `sendInFlightRef` in `components/game-board.tsx`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `18f0df6` (`docs: Wave 14 plan for realm lore, chapter recap, and security headers (#74)`). `GameSidebar` and `MobileDrawerContent` already require `recap: ChapterRecap` and already render `CharacterSheet`, `JournalPanel`, and `CompanionsPanel` on the character surface. Do not add a fifth mobile tab. `JournalPanel` already has four tabs plus a `Recap` button. The composer is the `Input` at `components/game-board.tsx` (`inputRef`, `playerAction`, `handleSendAction`, `streamTurn`, `sendInFlightRef`). `applyTurnError` already puts `restore` back into the input when a turn throws. `pendingTurnRef` is already cleared only after `readDmStream` and `loadGameData` succeed. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. This wave does not add a route, a server component, or a `"use client"` file under `app/`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` and is at least 44px tall. New buttons also use `text-base`. The composer `Input` already has `text-base` and `min-h-12`. Do not shrink it. Do not add a new `input`, `textarea`, or `select`. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. The game shell is already `h-[var(--app-height,100dvh)] max-w-[100vw] overflow-x-hidden`. The composer bar already has `pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]`. Do not add a new `position: fixed` bar. New cards, banners, and buttons use `min-w-0 max-w-full overflow-x-hidden` and `break-words`. No `whitespace-nowrap` on a label that must fit at 375px. No `maximumScale`. No `userScalable: false`.
- Shareable and public copy stays PG-13 fantasy adventure. Never mention mature mode, adult content, NSFW, 18+, or 21+ on the hero card, the companion codex, the speak prompt, the retry banner, or any new public file. `tests/lib/copy-lint.test.ts` must stay green. The new files listed in Task 2 and Task 4 must not contain the contiguous substrings `mature`, `nsfw`, `21+`, `18+`, or `adult`, including comments. Build the banned-word list by joining fragments, as in Task 2, so the source file itself stays clean. Do not add `components/game-board.tsx`, `components/game/game-sidebar.tsx`, or `components/game/mobile-drawer-content.tsx` to `PUBLIC_MARKETING_SURFACES`.
- `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`. Do not call it. Do not import `@/lib/game/character-meta` from any new file. Do not render `lookVibe`, `formatAppearanceForPrompt`, `formatAppearanceSummary`, `formatGenderForPortrait`, `__char_meta`, a journal `cue`, an NPC `secret`, narration, or a player email on the codex or the card.
- Zero new paid services. Zero new SQL files. Do not add columns. Do not add tables. Do not add an LLM call. Do not call `generateText`, `/api/dm/stream` from the codex or the hero card, or `getKeepsakeShareTarget`. The speak button prefills text. It never calls `handleSendAction`. The hero card is drawn on the device. The draft lives in `localStorage`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and take `Storage` as an argument instead of reading `window`. The verification command for this wave is `pnpm typecheck && pnpm test && pnpm build`. `package.json` already defines `typecheck`, `test`, and `build`.
- Do not invent player counts, star ratings, testimonials, countdown timers, or "only N left" scarcity. Companion count and turn count come from the open session only.
- Do not delete `game_events` rows, `story_memory`, or drafts belonging to a different `sessionId`.

## Locked decisions

1. **The codex is companions only.** `buildCompanionCodex` reads `memory.companions`. It does not list `memory.npcs`. NPCs stay in the existing `CompanionsPanel`. A `null` or `undefined` memory returns `[]`.
2. **Journal lines come from a derived view, not a write.** Call `syncRelationshipJournal(memory)` inside the selector and read `journal[].memory`. Do not persist that result. Do not render `journal[].cue`. Cues are model instructions. The confession cue on `main` contains a content-mode word that must never reach the screen.
3. **Bond badge uses affection tiers, with PG-13 labels.** `milestoneForScore(affection)` is the tier. Labels: `none` → `New`, `warm` → `Warm`, `trust` → `Trusted`, `intimacy` → `Close`. Do not display the tier id `intimacy`. Trust is a separate meter. Affection and trust are clamped to `0..10` (the existing `clampBond` cap) and the meter value is `Math.round((clamped / 10) * 100)`. Non-finite numbers become `0`.
4. **Moments are four short lines, newest first, deduped.** Sources, in order: journal `memory` for that companion (array is append-only, so walk it from the end), then promises, then `memory.facts`. A journal row matches when `subjectId === companion.id` or `subjectName` equals the companion name after trim and lower-case. A promise matches when `who` equals the name or the id the same way. Include `open` promises as their text and `kept` promises as `Kept: {text}`. Skip `broken`. A fact matches when the companion name appears as a whole phrase (escape regex metacharacters; do not let `Ash` match `Ashfang`). Run every line through `publicCardLine`. Drop empties and duplicates (collapse whitespace, lower-case). Clip each kept line to 120 characters. Cap at 4.
5. **Speak prompt never auto-sends and never pastes a private sentence.** Priority: if `scene.present` contains the name (trim, lower-case) and `scene.where` survives `publicCardLine`, the prompt is `I turn to {name} in {where} and ask...`. Else if the companion has an open promise that survived the filter, `I turn to {name} and ask about our promise...`. Else `I turn to {name} and ask...`. Cap the prompt at 180 characters. The button label is `Speak with {name}`. `GameBoard` writes that string into `playerAction`, calls `setMobileDrawerOpen(false)`, and focuses `inputRef` on the next frame. It does not call `handleSendAction`, `streamTurn`, or `fetch`.
6. **Who is listed, and in what order.** Skip a companion whose name fails `publicCardLine` or is empty. Sort the rest by recruited first, then `primary`, then affection descending, then trust descending, then name. Cap at 6. Unrecruited companions stay in the list so Ashfang and Miri Vale are visible on a new Hollow Crown memory (`createEmptyStoryMemory` starts both `recruited: false`). The hero card's companion count is different: `companions.filter(c => c.recruited).length` only.
7. **Where the codex sits.** Render `CompanionCodex` under `CompanionsPanel` in `GameSidebar` and in the `character` tab of `MobileDrawerContent`. Do not add a tab. Do not change the journal's `grid-cols-4` or the `Recap` button. Pass the existing `recap` prop through unchanged.
8. **Hero card fields, and nothing else.** `buildHeroCardData` returns hero name, race, class, level, campaign title, realm title, turns played, recruited companion count, and the top unlocked milestone. It does not return narration, bookmarks, facts, promises, appearance, conditions, email, user id, portrait URL, or `pacingNote`.
9. **Public line filter.** `publicCardLine` collapses whitespace, strips control characters and `<>`, strips a trailing `[CHOICES]` or `__choices__` block, returns `null` when `EXPLICIT_SHARE` matches, returns `null` when the lower-cased line contains a banned share word, and returns `null` when it contains `lookvibe`, `formatgender`, `formatappearance`, or `__char_meta`. Banned share words are assembled from fragments inside `lib/game/hero-card.ts` so that file does not contain those words as contiguous source text. Tests in `tests/game/` may contain the words. Clip with an ellipsis to the `max` argument (default 120).
10. **Campaign title and realm title.** Campaign title is `publicCardLine(session.name, 80)`, else `Adventure` (the fallback already used by `lib/game/continue-adventure.ts` and `lib/ai/dm-context.ts`). Realm title, first hit that survives `publicCardLine` with max 80: `WORLD_REALMS` entry whose `scenarioId` equals `memory.starterScenarioId`, else `starterScenarioById(memory.starterScenarioId)?.title`, else `WORLD_REALMS` entry whose `scenarioId` equals `memory.customWorld.settingId`, else `CUSTOM_SETTINGS` label for that setting id, else `Eldoria`. Do not use `customWorld.premise`, thread titles, or quest text. Those are free text.
11. **Top badge.** Walk `HERO_BADGE_RANK` and take the first id that `evaluateMilestones` marks unlocked. Rank order is `deep-legend`, `flame-keeper`, `world-wanderer`, `devoted-reader`, `heartbound`, `chronicler`, `natural-20`, `first-steps`. The card shows that row's `title` only. When none are unlocked, `badgeTitle` is `null` and the card draws `The tale is just beginning.` Turns are `countPlayerActions(events)`. Pass `streakDays: playStreak` into `milestoneInputFromSession` so Flame Keeper can unlock. Level is a finite integer clamped to `1..20`. Missing race or class is omitted from the identity line rather than replaced with a second copy of the name. Missing hero name becomes `Adventurer`.
12. **Card pixels and branding.** SVG is exactly `1080` by `1350`. Colors match the keepsake card: background `#0d0d14`, gold `#e4c27a`, body `#f4efe4`, muted `#c8b89a`. Wordmark is `ELDORIA`. The footer string is exactly `v0-dungeons-and-dragons-game-silk.vercel.app`. Share URL is `https://v0-dungeons-and-dragons-game-silk.vercel.app`. File name is always `eldoria-hero-card.png`. No portrait, no `<img>`, no remote image, no webfont fetch.
13. **Share sheet, then download.** `HeroCardShare` rasterizes `heroCardSvg` through an `Image` onto a canvas and calls `canvas.toBlob(..., "image/png")`. If `navigator.canShare({ files: [file] })` is true, call `navigator.share({ files: [file], title: "Eldoria", text: heroCardShareText(data), url: HERO_CARD_PUBLIC_URL })`. `AbortError` returns without a download. Any other share failure, or `canShare` false, downloads the PNG and toasts `Hero card saved`. A decode failure toasts `Couldn't build the card` and shares nothing. The button label is `Share Hero Card`. It lives in `CharacterSheet`, which both shells already render, under the existing `Download story book` link.
14. **Draft key, cap, and cleanup.** Keys are `eldoria:composer-draft:{sessionId}` plus the index `eldoria:composer-draft-index`. `sessionId` must match `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i` (`game_sessions.id` is `crypto.randomUUID()`). Other ids are a no-op. Text is trimmed and sliced to 2000 characters with no ellipsis (it is the player's own draft). A blank string clears that session's key. The index keeps at most 12 entries and drops entries whose `updatedAt` is older than 30 days. `QuotaExceededError` (name or code `22`) prunes to the current key and retries `setItem` once, then swallows. Any other throw is swallowed. `storage` null or undefined returns null / no-ops. These functions do not touch `window`.
15. **When the draft is written and cleared.** Hydrate with a lazy `useState` and again when `initialSession.id` changes. Save 400ms after `playerAction` changes, unless `isSending` or `sendInFlightRef.current` is true. Do not let the empty string written at the start of `handleSendAction` replace a pending draft. Call `clearComposerDraft` only in the `streamTurn` success path, immediately after `pendingTurnRef.current = null`, and only when that call had an action (`restore` is a string or `body.action` is non-empty). A dice-only success (`streamTurn({ roll: true })`) must not clear the draft. The `catch` path must not call `clearComposerDraft`. `AbortError` restores `restore` into the input when present, does not set `failedAction`, and does not clear the draft.
16. **Retry is for transport failure, and it shares the existing mutex.** `isTransportTurnFailure` is false for `CHARACTER_DEATH`, `AI_QUOTA_EXCEEDED`, `PARTY_MUTED`, `PARTY_AGE_REQUIRED`, `AI_SPEND_BREAKER_FREE`, `AI_SPEND_BREAKER_GLOBAL`, `NOT_YOUR_TURN`, `RATE_LIMITED`, `AI_NOT_CONFIGURED`, `NO_PENDING_ROLL`, and `ROLL_ALREADY_RESOLVED`. It is true for an empty message, `DM_UNAVAILABLE`, `Failed to fetch`, Safari's `Load failed`, and any other message. On a true result, and only when `restore` is non-empty, set `failedAction` to that text and leave the draft in place. `applyTurnError` still runs, so the input is also restored. The quota sheet's existing `pendingTurnRef` replay stays as it is.
17. **Offline banner.** `isOffline` is `navigator.onLine === false`, seeded on mount and updated from `online` and `offline` listeners. The banner is in normal flow inside `.game-composer`, above the `Input`, not fixed. Copy when offline: `You're offline. This device still has your words.` Copy when online with a failed action: `That turn didn't land. Your words are still here.` When `failedAction` is set, show `Retry Last Action` and `Restore to Input`, both `min-h-[44px] w-full text-base`. Retry is disabled while `isSending` or `isOffline`. Restore is disabled only while `isSending`. Retry calls `handleSendAction(failedAction)` and therefore the existing `sendInFlightRef` guard. Restore only does `setPlayerAction(failedAction)` and focuses the input. Coming back online enables the button. It does not send. Clear `failedAction` on the same success path that clears the draft.
18. **Copy that ships.** Codex heading `Companions`. Empty codex `Companions you meet will be remembered here.` Meter labels `Affection` and `Trust`. Speak button `Speak with {name}`. Share button `Share Hero Card`. Download toast `Hero card saved`. Build failure toast `Couldn't build the card`. Card wordmark `ELDORIA`. No-badge line `The tale is just beginning.` Retry `Retry Last Action`. Restore `Restore to Input`. Offline sentence and failure sentence as in decision 17. Share text is the lines from `heroCardShareText`, which are the same strings drawn on the card plus the public URL. No other marketing sentence.

## File map

| File | Responsibility |
| --- | --- |
| Create `lib/game/hero-card.ts` | `publicCardLine`, `buildHeroCardData`, `heroCardSvg`, `heroCardShareText`. Pure. |
| Create `lib/game/companion-codex.ts` | `buildCompanionCodex`, `companionSpeakPrompt`. Pure. |
| Create `lib/game/composer-draft.ts` | Load, save, clear, transport-failure predicate. Pure. |
| Create `components/game/companion-codex.tsx` | Codex list and speak button. |
| Create `components/game/hero-card-share.tsx` | SVG-to-PNG share and download. |
| Modify `components/hud/character-sheet.tsx` | Mount `HeroCardShare`. |
| Modify `components/game/game-sidebar.tsx` | Mount `CompanionCodex`. Pass `onSpeakCompanion`. |
| Modify `components/game/mobile-drawer-content.tsx` | Same, on the character tab. |
| Modify `components/game-board.tsx` | Prefill, hero-card memo, draft, offline, retry banner. |
| Create `tests/game/companion-codex.test.ts` | Selector tests. |
| Create `tests/game/companion-codex-markup.test.ts` | Markup and wiring. |
| Create `tests/game/hero-card.test.ts` | Data, filter, SVG. |
| Create `tests/game/hero-card-markup.test.ts` | Share button and canvas size. |
| Create `tests/game/composer-draft.test.ts` | Storage behavior. |
| Create `tests/game/composer-draft-markup.test.ts` | Offline and retry hooks. |
| Modify `tests/lib/copy-lint.test.ts` | New files exist and stay free of banned substrings. |

Do not modify `lib/game/relationship-arcs.ts`, `lib/game/story-memory.ts`, `lib/game/milestones.ts`, `lib/game/quote-share.ts`, `lib/game/keepsake-card.ts`, `lib/game/character-meta.ts`, `components/hud/companions-panel.tsx`, or `components/hud/journal-panel.tsx`.

## Verified contracts (do not rename)

These symbols exist on `main` at `18f0df6`. Call them. Do not invent a second bond function or a second milestone list.

```ts
// lib/game/story-memory.ts
export interface StoryMemoryCompanion {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  romanceable: boolean
  trust?: number
  tension?: number
  primary?: boolean
  voice?: string
  traits?: string[]
}
export interface StoryPromise {
  id: string
  who: string
  text: string
  status: "open" | "kept" | "broken"
}
export interface StoryMemory {
  companions: StoryMemoryCompanion[]
  facts: string[]
  promises?: StoryPromise[]
  scene: { where: string; present: string[]; timeOfDay: string; tension: 1 | 2 | 3 | 4 | 5; beat: string }
  journal?: RelationshipJournalEntry[]
  starterScenarioId?: string
  customWorld?: CustomWorldSeed
  pacingNote?: string
  // also threads, quests, npcs, places, player, bookmarks, ...
}
export function milestoneForScore(score: number): BondMilestone
// "intimacy" >= 8, "trust" >= 5, "warm" >= 2, else "none"
export function createEmptyStoryMemory(input: {
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
}): StoryMemory

// lib/game/relationship-arcs.ts
export interface RelationshipJournalEntry {
  id: string
  subjectId: string
  subjectName: string
  kind: "loyalty" | "jealousy" | "rivalry" | "confession"
  title: string
  memory: string
  cue: string
  consumed: boolean
}
export function syncRelationshipJournal(memory: StoryMemory): StoryMemory
// pure: returns a new StoryMemory, does not persist

// lib/game/milestones.ts
export function evaluateMilestones(input: MilestoneInput): MilestoneStatus[]
export function milestoneInputFromSession(input: {
  events: { event_type: string; dice_data?: unknown }[]
  memory: StoryMemory | null
  streakDays: number
}): MilestoneInput
export interface MilestoneStatus {
  id: MilestoneId
  title: string
  detail: string
  unlocked: boolean
}

// lib/game/save-story.ts
export function countPlayerActions(events: { event_type: string }[]): number

// lib/game/quote-share.ts
export function quoteShareState(input: { contentMode: BookmarkContentMode; excerpt: string }): "public" | "private"
// EXPLICIT_SHARE is not exported. Task 2 exports a twin from hero-card via the same shape,
// OR exports nothing new from quote-share and duplicates the regex in the test only.
// Locked: export the existing const. Add `export` to `const EXPLICIT_SHARE` in lib/game/quote-share.ts.
// Do not change the regex. Tests in tests/game/quote-share.test.ts must stay green.

// lib/game/starter-scenarios.ts
export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined
// StarterScenario.title is the in-game tale name. "sunken-court" → "The Sunken Court".

// lib/seo/world-realms.ts
export const WORLD_REALMS: readonly WorldRealm[]
// WorldRealm.scenarioId, WorldRealm.title. "sunken-court" → "The Sunken Court".

// lib/game/custom-world.ts
export const CUSTOM_SETTINGS: readonly CustomSetting[]
// CustomSetting.id, CustomSetting.label. customWorld.settingId matches CustomSettingId.

// lib/types.ts
export interface Player {
  character_name: string | null
  character_class: string | null
  character_race: string | null
  level: number
  conditions: string[]
}
export interface GameSession {
  id: string
  name: string
  story_memory: Record<string, unknown> | null
  content_mode: string | null
}

// components/game-board.tsx (already present; extend, do not replace)
// const inputRef = useRef<HTMLInputElement>(null)
// const sendInFlightRef = useRef(false)
// const pendingTurnRef = useRef<{ body: { action?: string; roll?: boolean }; restore?: string } | null>(null)
// handleSendAction sets sendInFlightRef, clears playerAction, then streamTurn({ action, approach }, action)
// streamTurn success: pendingTurnRef.current = null, after readDmStream + loadGameData
// streamTurn catch: AbortError returns; otherwise applyTurnError(err, restore) which does setPlayerAction(restore)
// GameBoard props: session, currentPlayer, allPlayers, isGuest?, playStreak?
// milestoneStatuses = evaluateMilestones(milestoneInputFromSession({ events, memory: storyMemory, streakDays: playStreak }))
// GameSidebar and MobileDrawerContent already receive recap={chapterRecap}
```

`CompanionsPanel` already shows a badge `Intimacy` for an in-game delta. Leave that component alone. The new codex uses `Close` instead.

`components/game/share-keepsake-button.tsx` draws a 1200×630 canvas, then `navigator.share({ files })` when `canShare` allows, and ignores `AbortError`. Follow that control flow. The hero card size is 1080×1350, and the fallback is a PNG download rather than a clipboard copy.

---

### Task 1: Public line filter and hero-card data

**Files:**
- Modify: `lib/game/quote-share.ts` (add `export` to the existing `EXPLICIT_SHARE` const only)
- Create: `lib/game/hero-card.ts`
- Test: `tests/game/hero-card.test.ts`

**Interfaces:**
- Consumes: `EXPLICIT_SHARE`, `evaluateMilestones`, `milestoneInputFromSession`, `countPlayerActions`, `WORLD_REALMS`, `starterScenarioById`, `CUSTOM_SETTINGS`, `StoryMemory`.
- Produces: `publicCardLine(raw: string, max?: number): string | null`, `HeroCardInput`, `HeroCardData`, `buildHeroCardData(input: HeroCardInput): HeroCardData`, `heroCardShareText(data: HeroCardData): string`, `heroCardSvg(data: HeroCardData): string`, `HERO_CARD_WIDTH`, `HERO_CARD_HEIGHT`, `HERO_CARD_PUBLIC_HOST`, `HERO_CARD_PUBLIC_URL`, `HERO_BADGE_RANK`.

- [ ] **Step 1: Write the failing test**

Create `tests/game/hero-card.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { MILESTONE_IDS } from "@/lib/game/milestones"
import {
  HERO_BADGE_RANK,
  HERO_CARD_HEIGHT,
  HERO_CARD_PUBLIC_HOST,
  HERO_CARD_PUBLIC_URL,
  HERO_CARD_WIDTH,
  buildHeroCardData,
  heroCardShareText,
  heroCardSvg,
  publicCardLine,
} from "@/lib/game/hero-card"

describe("publicCardLine", () => {
  it("keeps a short fantasy line and clips with an ellipsis", () => {
    expect(publicCardLine("  Miri   Vale ")).toBe("Miri Vale")
    expect(publicCardLine("Rain on the square.\n[CHOICES]\nRun")).toBe("Rain on the square.")
    expect(publicCardLine("word ".repeat(40), 40)?.endsWith("…")).toBe(true)
  })

  it("drops lines that are not safe to share", () => {
    expect(publicCardLine("a mature tale")).toBeNull()
    expect(publicCardLine("NSFW scene")).toBeNull()
    expect(publicCardLine("clearly 21+ hero")).toBeNull()
    expect(publicCardLine("18+ only")).toBeNull()
    expect(publicCardLine("an adult vow")).toBeNull()
    expect(publicCardLine("lookVibe: velvet")).toBeNull()
    expect(publicCardLine("She smiled.")).toBe("She smiled.")
  })
})

describe("buildHeroCardData", () => {
  it("ranks every milestone id once and picks the highest unlocked badge", () => {
    expect(new Set(HERO_BADGE_RANK)).toEqual(new Set(MILESTONE_IDS))
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.starterScenarioId = "sunken-court"
    const events = Array.from({ length: 10 }, () => ({ event_type: "player_action" as const }))
    const data = buildHeroCardData({
      characterName: "Mira",
      race: "Elf",
      className: "Wizard",
      level: 3,
      sessionName: "Tide Ledger",
      memory,
      events,
      streakDays: 0,
    })
    expect(data.heroName).toBe("Mira")
    expect(data.race).toBe("Elf")
    expect(data.className).toBe("Wizard")
    expect(data.level).toBe(3)
    expect(data.campaignTitle).toBe("Tide Ledger")
    expect(data.realmTitle).toBe("The Sunken Court")
    expect(data.turnsPlayed).toBe(10)
    expect(data.companionCount).toBe(0)
    expect(data.badgeTitle).toBe("Chronicler")
    expect(data.footerUrl).toBe(HERO_CARD_PUBLIC_URL)
    expect(heroCardShareText(data)).toContain("Chronicler")
    expect(heroCardShareText(data)).toContain(HERO_CARD_PUBLIC_HOST)
    expect(heroCardShareText(data)).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
  })

  it("falls back when names are empty and ignores a spicy session title", () => {
    const data = buildHeroCardData({
      characterName: "  ",
      race: null,
      className: null,
      level: Number.NaN,
      sessionName: "a mature tale",
      memory: null,
      events: [],
      streakDays: 0,
    })
    expect(data.heroName).toBe("Adventurer")
    expect(data.campaignTitle).toBe("Adventure")
    expect(data.realmTitle).toBe("Eldoria")
    expect(data.level).toBe(1)
    expect(data.turnsPlayed).toBe(0)
    expect(data.badgeTitle).toBeNull()
    expect(data.companionCount).toBe(0)
  })

  it("counts only recruited companions and uses a custom setting label", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "story-first" })
    memory.companions = memory.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true } : c,
    )
    memory.customWorld = { settingId: "cozy-village", companionId: "warm-innkeeper" }
    const data = buildHeroCardData({
      characterName: "Rowan",
      race: "Human",
      className: "Bard",
      level: 99,
      sessionName: "Supper",
      memory,
      events: [{ event_type: "player_action" }],
      streakDays: 3,
    })
    expect(data.level).toBe(20)
    expect(data.companionCount).toBe(1)
    expect(data.realmTitle).toBe("Cozy Village")
    expect(data.badgeTitle).toBe("Flame Keeper")
    expect(data.turnsPlayed).toBe(1)
  })
})

describe("heroCardSvg", () => {
  it("is a 1080 by 1350 document with the wordmark and no foreign art", () => {
    const data = buildHeroCardData({
      characterName: "Mira",
      race: "Elf",
      className: "Wizard",
      level: 1,
      sessionName: "Tide",
      memory: null,
      events: [],
      streakDays: 0,
    })
    const svg = heroCardSvg(data)
    expect(HERO_CARD_WIDTH).toBe(1080)
    expect(HERO_CARD_HEIGHT).toBe(1350)
    expect(svg).toContain(`width="${HERO_CARD_WIDTH}"`)
    expect(svg).toContain(`height="${HERO_CARD_HEIGHT}"`)
    expect(svg).toContain("ELDORIA")
    expect(svg).toContain(HERO_CARD_PUBLIC_HOST)
    expect(svg).toContain("The tale is just beginning.")
    expect(svg).not.toMatch(/<img|foreignObject|lookVibe|formatGender|formatAppearance/i)
    expect(svg).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    const escaped = heroCardSvg({ ...data, heroName: `Tom & <Jen>` })
    expect(escaped).toContain("Tom &amp; &lt;Jen&gt;")
    expect(escaped).not.toContain("<Jen>")
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/hero-card.test.ts`

Expected: FAIL because `@/lib/game/hero-card` does not exist.

- [ ] **Step 3: Write the implementation**

In `lib/game/quote-share.ts`, change `const EXPLICIT_SHARE` to `export const EXPLICIT_SHARE`. Do not edit the pattern.

Create `lib/game/hero-card.ts` with this module. Do not add a comment that contains a banned substring.

```ts
import { CUSTOM_SETTINGS } from "@/lib/game/custom-world"
import { evaluateMilestones, milestoneInputFromSession, type MilestoneId } from "@/lib/game/milestones"
import { EXPLICIT_SHARE } from "@/lib/game/quote-share"
import { countPlayerActions } from "@/lib/game/save-story"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import type { StoryMemory } from "@/lib/game/story-memory"
import { WORLD_REALMS } from "@/lib/seo/world-realms"

export const HERO_CARD_WIDTH = 1080
export const HERO_CARD_HEIGHT = 1350
export const HERO_CARD_PUBLIC_HOST = "v0-dungeons-and-dragons-game-silk.vercel.app"
export const HERO_CARD_PUBLIC_URL = `https://${HERO_CARD_PUBLIC_HOST}`

export const HERO_BADGE_RANK = [
  "deep-legend",
  "flame-keeper",
  "world-wanderer",
  "devoted-reader",
  "heartbound",
  "chronicler",
  "natural-20",
  "first-steps",
] as const satisfies readonly MilestoneId[]

export interface HeroCardInput {
  characterName: string | null
  race: string | null
  className: string | null
  level: number
  sessionName: string | null
  memory: StoryMemory | null
  events: { event_type: string; dice_data?: unknown }[]
  streakDays: number
}

export interface HeroCardData {
  heroName: string
  race: string | null
  className: string | null
  level: number
  campaignTitle: string
  realmTitle: string
  turnsPlayed: number
  companionCount: number
  badgeTitle: string | null
  footerUrl: string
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

export function publicCardLine(raw: string, max = 120): string | null {
  const stripped = raw.replace(/\[CHOICES\][\s\S]*$/i, "").replace(/__choices__[\s\S]*$/i, "")
  const collapsed = stripped
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!collapsed) return null
  if (EXPLICIT_SHARE.test(collapsed)) return null
  const lower = collapsed.toLowerCase()
  if (shareBannedWords().some((word) => lower.includes(word))) return null
  if (ART_LEAK.some((word) => lower.includes(word))) return null
  if (collapsed.length <= max) return collapsed
  return `${collapsed.slice(0, max - 1).trim()}…`
}

function finiteInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(value)))
}

function realmTitle(memory: StoryMemory | null): string {
  const scenarioId = memory?.starterScenarioId
  const settingId = memory?.customWorld?.settingId
  const candidates = [
    scenarioId ? WORLD_REALMS.find((realm) => realm.scenarioId === scenarioId)?.title : undefined,
    starterScenarioById(scenarioId)?.title,
    settingId ? WORLD_REALMS.find((realm) => realm.scenarioId === settingId)?.title : undefined,
    settingId ? CUSTOM_SETTINGS.find((setting) => setting.id === settingId)?.label : undefined,
  ]
  for (const candidate of candidates) {
    if (!candidate) continue
    const line = publicCardLine(candidate, 80)
    if (line) return line
  }
  return "Eldoria"
}

export function buildHeroCardData(input: HeroCardInput): HeroCardData {
  const statuses = evaluateMilestones(
    milestoneInputFromSession({
      events: input.events,
      memory: input.memory,
      streakDays: input.streakDays,
    }),
  )
  const byId = new Map(statuses.map((row) => [row.id, row]))
  const badge = HERO_BADGE_RANK.map((id) => byId.get(id)).find((row) => row?.unlocked)
  const companionCount = input.memory?.companions.filter((companion) => companion.recruited).length ?? 0
  return {
    heroName: publicCardLine(input.characterName ?? "", 42) ?? "Adventurer",
    race: publicCardLine(input.race ?? "", 24),
    className: publicCardLine(input.className ?? "", 24),
    level: finiteInt(input.level, 1, 20, 1),
    campaignTitle: publicCardLine(input.sessionName ?? "", 80) ?? "Adventure",
    realmTitle: realmTitle(input.memory),
    turnsPlayed: countPlayerActions(input.events),
    companionCount: finiteInt(companionCount, 0, 99, 0),
    badgeTitle: badge?.title ?? null,
    footerUrl: HERO_CARD_PUBLIC_URL,
  }
}

function identityLine(data: HeroCardData): string {
  const parts = [data.race, data.className].filter((part): part is string => Boolean(part))
  const who = parts.join(" · ")
  return who ? `${who} · Level ${data.level}` : `Level ${data.level}`
}

function turnLine(data: HeroCardData): string {
  const turns = data.turnsPlayed === 1 ? "1 turn" : `${data.turnsPlayed} turns`
  const companions = data.companionCount === 1 ? "1 companion" : `${data.companionCount} companions`
  return `${turns} · ${companions}`
}

export function heroCardShareText(data: HeroCardData): string {
  const lines = [
    data.heroName,
    identityLine(data),
    data.campaignTitle,
    data.realmTitle,
    turnLine(data),
    data.badgeTitle ?? "The tale is just beginning.",
    HERO_CARD_PUBLIC_URL,
  ]
  return lines.join("\n")
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function heroCardSvg(data: HeroCardData): string {
  const badge = xmlEscape(data.badgeTitle ?? "The tale is just beginning.")
  const campaign =
    data.campaignTitle.toLowerCase() === data.realmTitle.toLowerCase() ? "" : xmlEscape(data.campaignTitle)
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${HERO_CARD_WIDTH}" height="${HERO_CARD_HEIGHT}" viewBox="0 0 ${HERO_CARD_WIDTH} ${HERO_CARD_HEIGHT}">
  <rect width="${HERO_CARD_WIDTH}" height="${HERO_CARD_HEIGHT}" fill="#0d0d14"/>
  <rect x="48" y="48" width="984" height="1254" fill="none" stroke="#e4c27a" stroke-width="4"/>
  <text x="540" y="180" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="72" font-weight="700">ELDORIA</text>
  <text x="540" y="320" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="64">${xmlEscape(data.heroName)}</text>
  <text x="540" y="400" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(identityLine(data))}</text>
  <text x="540" y="520" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="36">${campaign}</text>
  <text x="540" y="580" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="36">${xmlEscape(data.realmTitle)}</text>
  <text x="540" y="700" text-anchor="middle" fill="#f4efe4" font-family="Georgia, 'Times New Roman', serif" font-size="32">${xmlEscape(turnLine(data))}</text>
  <text x="540" y="820" text-anchor="middle" fill="#e4c27a" font-family="Georgia, 'Times New Roman', serif" font-size="40">${badge}</text>
  <text x="540" y="1240" text-anchor="middle" fill="#c8b89a" font-family="Georgia, 'Times New Roman', serif" font-size="28">${HERO_CARD_PUBLIC_HOST}</text>
</svg>`
}
```

The cozy-village test expects realm title `Cozy Village` because that setting id is not a `WORLD_REALMS` scenario id. `CUSTOM_SETTINGS` label for `cozy-village` is `Cozy Village`. Flame Keeper unlocks because `streakDays` is 3 and it outranks First Steps. Confirm `DEFINITIONS["flame-keeper"].title` is `Flame Keeper` before changing the assertion. It is, on `main`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/hero-card.test.ts tests/game/quote-share.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/quote-share.ts lib/game/hero-card.ts tests/game/hero-card.test.ts
git commit -m "feat: add a PG-13 hero card data builder"
```

---

### Task 2: Hero card share button on the character sheet

**Files:**
- Create: `components/game/hero-card-share.tsx`
- Modify: `components/hud/character-sheet.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Test: `tests/game/hero-card-markup.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Modify: `tests/game/character-sheet-markup.test.ts` only if an existing assertion rejects the new button. Keep its current expectations true.

**Interfaces:**
- Consumes: `HeroCardData`, `heroCardSvg`, `heroCardShareText`, `HERO_CARD_WIDTH`, `HERO_CARD_HEIGHT`, `HERO_CARD_PUBLIC_URL` from Task 1.
- Produces: `HeroCardShare({ data }: { data: HeroCardData })`. `GameSidebarProps` and `MobileDrawerContentProps` gain `heroCard: HeroCardData`. `CharacterSheet` gains `heroCard: HeroCardData`.

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/hero-card-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("hero card share markup", () => {
  it("shares a 1080 by 1350 png from the character sheet", () => {
    const share = read("components/game/hero-card-share.tsx")
    expect(share).toMatch(/Share Hero Card/)
    expect(share).toMatch(/min-h-\[44px\]/)
    expect(share).toMatch(/text-base/)
    expect(share).toMatch(/HERO_CARD_WIDTH/)
    expect(share).toMatch(/HERO_CARD_HEIGHT/)
    expect(share).toMatch(/heroCardSvg/)
    expect(share).toMatch(/navigator\.share/)
    expect(share).toMatch(/canShare/)
    expect(share).toMatch(/files:/)
    expect(share).toMatch(/eldoria-hero-card\.png/)
    expect(share).toMatch(/AbortError/)
    expect(share).toMatch(/Hero card saved/)
    expect(share).toMatch(/Couldn't build the card/)
    expect(share).not.toMatch(/<img|foreignObject|lookVibe|formatGender|formatAppearance|character-meta/i)
    expect(share).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    const sheet = read("components/hud/character-sheet.tsx")
    expect(sheet).toMatch(/HeroCardShare/)
    expect(sheet).toMatch(/heroCard/)
    expect(sheet.indexOf("Download story book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      const src = read(rel)
      expect(src).toMatch(/heroCard=\{heroCard\}/)
    }
    expect(read("components/game-board.tsx")).toMatch(/buildHeroCardData/)
  })
})
```

Add this `it` to `tests/lib/copy-lint.test.ts` after the chapter-recap test:

```ts
  it("keeps the hero card and companion codex free of banned share words", () => {
    const files = [
      "lib/game/hero-card.ts",
      "components/game/hero-card-share.tsx",
      "lib/game/companion-codex.ts",
      "components/game/companion-codex.tsx",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    }
  })
```

The companion files do not exist until Task 3. Until then, this assertion fails. Land Task 2 and Task 3 in the same implementation pass before running the full suite, or add the companion paths in Task 3 and keep Task 2's copy-lint assertion to the two hero-card files only. Do the latter. Task 3 extends the same test with the companion paths. Task 2's assertion lists only:

```ts
"lib/game/hero-card.ts",
"components/game/hero-card-share.tsx",
```

- [ ] **Step 2: Run the markup test to verify it fails**

Run: `pnpm exec vitest run tests/game/hero-card-markup.test.ts`

Expected: FAIL because `components/game/hero-card-share.tsx` is missing.

- [ ] **Step 3: Wire the button**

Create `components/game/hero-card-share.tsx`:

```tsx
"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  HERO_CARD_HEIGHT,
  HERO_CARD_PUBLIC_URL,
  HERO_CARD_WIDTH,
  heroCardShareText,
  heroCardSvg,
  type HeroCardData,
} from "@/lib/game/hero-card"

async function pngBlob(svg: string): Promise<Blob | null> {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error("decode"))
      img.src = url
    })
    const canvas = document.createElement("canvas")
    canvas.width = HERO_CARD_WIDTH
    canvas.height = HERO_CARD_HEIGHT
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.drawImage(image, 0, 0, HERO_CARD_WIDTH, HERO_CARD_HEIGHT)
    return await new Promise((resolve) => canvas.toBlob((next) => resolve(next), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function downloadPng(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = "eldoria-hero-card.png"
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function HeroCardShare({ data }: { data: HeroCardData }) {
  const [busy, setBusy] = useState(false)

  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-[44px] h-auto w-full min-w-0 text-base"
      disabled={busy}
      onClick={() => {
        if (busy) return
        setBusy(true)
        void (async () => {
          try {
            const blob = await pngBlob(heroCardSvg(data))
            if (!blob) {
              toast.message("Couldn't build the card")
              return
            }
            const file = new File([blob], "eldoria-hero-card.png", { type: "image/png" })
            if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
              try {
                await navigator.share({
                  files: [file],
                  title: "Eldoria",
                  text: heroCardShareText(data),
                  url: HERO_CARD_PUBLIC_URL,
                })
                return
              } catch (err) {
                if (err instanceof Error && err.name === "AbortError") return
              }
            }
            downloadPng(blob)
            toast.success("Hero card saved")
          } catch {
            toast.message("Couldn't build the card")
          } finally {
            setBusy(false)
          }
        })()
      }}
    >
      Share Hero Card
    </Button>
  )
}
```

`CharacterSheet` gains `heroCard: HeroCardData` and renders, after the story-book anchor:

```tsx
<HeroCardShare data={heroCard} />
```

`GameSidebar` and `MobileDrawerContent` gain `heroCard: HeroCardData` and pass `heroCard={heroCard}` into `CharacterSheet`. Keep every existing prop, including `recap`.

In `GameBoard`, next to `milestoneStatuses`:

```tsx
const heroCard = useMemo(
  () =>
    buildHeroCardData({
      characterName: currentPlayer.character_name,
      race: currentPlayer.character_race,
      className: currentPlayer.character_class,
      level: currentPlayer.level,
      sessionName: initialSession.name,
      memory: storyMemory,
      events,
      streakDays: playStreak,
    }),
  [currentPlayer, initialSession.name, storyMemory, events, playStreak],
)
```

Pass `heroCard={heroCard}` to both shells.

Do not import `character-meta`. Do not draw the portrait into the SVG. The on-screen `HeroPortrait` in the sheet stays.

- [ ] **Step 4: Run the markup test**

Run: `pnpm exec vitest run tests/game/hero-card-markup.test.ts tests/game/character-sheet-markup.test.ts tests/game/hero-card.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/game/hero-card-share.tsx components/hud/character-sheet.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/hero-card-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: share a PG-13 hero card from the character sheet"
```

---

### Task 3: Companion codex and the speak button

**Files:**
- Create: `lib/game/companion-codex.ts`
- Create: `components/game/companion-codex.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Test: `tests/game/companion-codex.test.ts`
- Test: `tests/game/companion-codex-markup.test.ts`
- Modify: `tests/lib/copy-lint.test.ts` (add the two companion paths to the test from Task 2)

**Interfaces:**
- Consumes: `publicCardLine` from Task 1, `syncRelationshipJournal`, `milestoneForScore`, `StoryMemory`.
- Produces:

```ts
export interface CompanionCodexEntry {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  trust: number
  bondTier: BondMilestone
  bondLabel: string
  affectionPercent: number
  trustPercent: number
  moments: string[]
  speakPrompt: string
}

export function companionSpeakPrompt(name: string, memory: StoryMemory): string
export function buildCompanionCodex(memory: StoryMemory | null | undefined): CompanionCodexEntry[]
```

`CompanionCodex({ memory, onSpeak }: { memory: StoryMemory | null; onSpeak: (prompt: string) => void })`.

Shells gain `onSpeakCompanion: (prompt: string) => void`.

- [ ] **Step 1: Write the failing test**

Create `tests/game/companion-codex.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"
import { buildCompanionCodex } from "@/lib/game/companion-codex"

describe("companion codex", () => {
  it("returns an empty list when there is no memory", () => {
    expect(buildCompanionCodex(null)).toEqual([])
    expect(buildCompanionCodex(undefined)).toEqual([])
  })

  it("lists Hollow Crown companions with a speak prompt and no model cue", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const rows = buildCompanionCodex(memory)
    const miri = rows.find((row) => row.id === "companion_squire")
    expect(miri?.name).toBe("Miri Vale")
    expect(miri?.role).toBe("Brave squire")
    expect(miri?.bondLabel).toBe("New")
    expect(miri?.speakPrompt).toBe("I turn to Miri Vale and ask...")
    expect(rows.some((row) => row.id.startsWith("sera_"))).toBe(false)
    expect(JSON.stringify(rows)).not.toMatch(/LOYALTY|CONFESSION|JEALOUSY|RIVALRY/)
    expect(JSON.stringify(rows)).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
  })

  it("badges Close at affection 8 and remembers a journal line without the cue", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.scene = { ...memory.scene, where: "Rivervale", present: ["Miri Vale"] }
    memory.companions = memory.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true, affection: 8, trust: 6 } : c,
    )
    memory.promises = [{ id: "p1", who: "Miri Vale", text: "Meet at the gate", status: "open" }]
    memory.facts = ["Miri Vale keeps a dented tin whistle.", "Ashfang hates fire."]
    const viewed = syncRelationshipJournal(memory)
    const row = buildCompanionCodex(viewed).find((entry) => entry.id === "companion_squire")
    expect(row?.bondTier).toBe("intimacy")
    expect(row?.bondLabel).toBe("Close")
    expect(row?.affectionPercent).toBe(80)
    expect(row?.trustPercent).toBe(60)
    expect(row?.speakPrompt).toBe("I turn to Miri Vale in Rivervale and ask...")
    expect(row?.moments.some((moment) => moment.includes("steps between you"))).toBe(true)
    expect(row?.moments.some((moment) => moment.includes("tin whistle"))).toBe(true)
    expect(row?.moments.join("\n")).not.toMatch(/craft settings|Do not force/)
    expect(row?.moments.length).toBeLessThanOrEqual(4)
  })

  it("drops a moment that is not safe to show and dedupes facts", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = ["Miri Vale waits.", "Miri Vale waits.", "Miri Vale is in a mature tale."]
    const row = buildCompanionCodex(memory).find((entry) => entry.id === "companion_squire")
    expect(row?.moments.filter((moment) => moment === "Miri Vale waits.")).toHaveLength(1)
    expect(row?.moments.join("\n")).not.toMatch(/mature/)
  })

  it("puts recruited companions first and caps the list at 6", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.companions = [
      ...memory.companions,
      ...Array.from({ length: 6 }, (_, index) => ({
        id: `extra_${index}`,
        name: `Extra ${index}`,
        role: "Scout",
        recruited: index === 0,
        affection: index,
        trust: 0,
        romanceable: false,
      })),
    ]
    const rows = buildCompanionCodex(memory)
    expect(rows).toHaveLength(6)
    expect(rows[0]?.recruited).toBe(true)
  })
})
```

Create `tests/game/companion-codex-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("companion codex markup", () => {
  it("speaks from both shells without sending a turn", () => {
    const panel = read("components/game/companion-codex.tsx")
    expect(panel).toMatch(/Companions you meet will be remembered here/)
    expect(panel).toMatch(/Speak with /)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/min-w-0/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).toMatch(/Affection/)
    expect(panel).toMatch(/Trust/)
    expect(panel).not.toMatch(/\.cue|handleSendAction|streamTurn|fetch\(|character-meta|lookVibe/)
    expect(panel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      const src = read(rel)
      expect(src).toMatch(/CompanionCodex/)
      expect(src).toMatch(/onSpeak=\{onSpeakCompanion\}/)
      expect(src.indexOf("<CompanionsPanel")).toBeLessThan(src.indexOf("<CompanionCodex"))
    }
    const board = read("components/game-board.tsx")
    const fn = board.match(
      /const prefillCompanionPrompt = useCallback\(\(prompt: string\) => \{[\s\S]*?\}, \[\]\)/,
    )
    expect(fn?.[0]).toMatch(/setPlayerAction\(prompt\)/)
    expect(fn?.[0]).toMatch(/setMobileDrawerOpen\(false\)/)
    expect(fn?.[0]).toMatch(/inputRef\.current\?\.focus\(\)/)
    expect(fn?.[0]).not.toMatch(/handleSendAction|streamTurn|fetch\(/)
    expect(read("components/hud/journal-panel.tsx")).toMatch(/grid-cols-4/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/companion-codex.test.ts tests/game/companion-codex-markup.test.ts`

Expected: FAIL because the module and component do not exist.

- [ ] **Step 3: Implement the selector and the panel**

Create `lib/game/companion-codex.ts`:

```ts
import { publicCardLine } from "@/lib/game/hero-card"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"
import {
  milestoneForScore,
  type BondMilestone,
  type StoryMemory,
  type StoryMemoryCompanion,
} from "@/lib/game/story-memory"

export interface CompanionCodexEntry {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  trust: number
  bondTier: BondMilestone
  bondLabel: string
  affectionPercent: number
  trustPercent: number
  moments: string[]
  speakPrompt: string
}

const BOND_LABEL: Record<BondMilestone, string> = {
  none: "New",
  warm: "Warm",
  trust: "Trusted",
  intimacy: "Close",
}

function clampScore(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0
  return Math.min(10, Math.max(0, value))
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

function mentionsName(text: string, name: string): boolean {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  if (!escaped) return false
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, "iu").test(text)
}

export function companionSpeakPrompt(name: string, memory: StoryMemory): string {
  const where = publicCardLine(memory.scene?.where ?? "", 60)
  const present = (memory.scene?.present ?? []).some((person) => sameName(person, name))
  if (present && where) {
    const line = `I turn to ${name} in ${where} and ask...`
    if (line.length <= 180) return line
  }
  const companion = memory.companions.find((entry) => sameName(entry.name, name))
  const promised = (memory.promises ?? []).some((promise) => {
    if (promise.status !== "open") return false
    const who = sameName(promise.who, name) || (companion ? sameName(promise.who, companion.id) : false)
    return who && publicCardLine(promise.text, 80)
  })
  if (promised) {
    const line = `I turn to ${name} and ask about our promise...`
    return line.length <= 180 ? line : `I turn to ${name} and ask...`
  }
  return `I turn to ${name} and ask...`
}

function pushMoment(out: string[], seen: Set<string>, raw: string) {
  if (out.length >= 4) return
  const line = publicCardLine(raw, 120)
  if (!line) return
  const key = line.toLowerCase()
  if (seen.has(key)) return
  seen.add(key)
  out.push(line)
}

function momentsFor(memory: StoryMemory, companion: StoryMemoryCompanion): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const journal = [...(memory.journal ?? [])].reverse()
  for (const entry of journal) {
    const match = entry.subjectId === companion.id || sameName(entry.subjectName, companion.name)
    if (!match) continue
    pushMoment(out, seen, entry.memory)
  }
  for (const promise of memory.promises ?? []) {
    const who = sameName(promise.who, companion.name) || sameName(promise.who, companion.id)
    if (!who) continue
    if (promise.status === "open") pushMoment(out, seen, promise.text)
    if (promise.status === "kept") pushMoment(out, seen, `Kept: ${promise.text}`)
  }
  for (const fact of [...memory.facts].reverse()) {
    if (!mentionsName(fact, companion.name)) continue
    pushMoment(out, seen, fact)
  }
  return out
}

export function buildCompanionCodex(memory: StoryMemory | null | undefined): CompanionCodexEntry[] {
  if (!memory) return []
  const viewed = syncRelationshipJournal(memory)
  const rows = viewed.companions
    .map((companion) => {
      const name = publicCardLine(companion.name, 40)
      if (!name) return null
      const affection = clampScore(companion.affection)
      const trust = clampScore(companion.trust)
      const bondTier = milestoneForScore(affection)
      return {
        id: companion.id,
        name,
        role: publicCardLine(companion.role, 60) ?? "Companion",
        recruited: companion.recruited,
        affection,
        trust,
        bondTier,
        bondLabel: BOND_LABEL[bondTier],
        affectionPercent: Math.round((affection / 10) * 100),
        trustPercent: Math.round((trust / 10) * 100),
        moments: momentsFor(viewed, { ...companion, name }),
        speakPrompt: companionSpeakPrompt(name, viewed),
        primary: companion.primary === true,
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)

  rows.sort((a, b) => {
    if (a.recruited !== b.recruited) return a.recruited ? -1 : 1
    if (a.primary !== b.primary) return a.primary ? -1 : 1
    if (a.affection !== b.affection) return b.affection - a.affection
    if (a.trust !== b.trust) return b.trust - a.trust
    return a.name.localeCompare(b.name)
  })

  return rows.slice(0, 6).map(({ primary: _primary, ...entry }) => entry)
}
```

`momentsFor` must run against `viewed` so a loyalty line that `syncRelationshipJournal` just derived is visible. `companionSpeakPrompt` reads `viewed` too, because promises and scene are unchanged by the sync.

Create `components/game/companion-codex.tsx`. Use `Progress` from `@/components/ui/progress` and `Button` from `@/components/ui/button`. Heading `Companions`. For each entry show the name, `bondLabel` as text (not a color that implies a content mode), the role, both meters with labels `Affection` and `Trust`, the moment strings, and:

```tsx
<Button
  type="button"
  className="min-h-[44px] h-auto w-full min-w-0 whitespace-normal text-center text-base"
  onClick={() => onSpeak(entry.speakPrompt)}
>
  {`Speak with ${entry.name}`}
</Button>
```

The root element is `section` with `min-w-0 max-w-full overflow-x-hidden`. Moment text uses `break-words`. When `buildCompanionCodex(memory)` is empty, render only `Companions you meet will be remembered here.` and no button.

In `GameBoard`:

```tsx
const prefillCompanionPrompt = useCallback((prompt: string) => {
  setPlayerAction(prompt)
  setMobileDrawerOpen(false)
  requestAnimationFrame(() => {
    inputRef.current?.focus()
  })
}, [])
```

Pass `onSpeakCompanion={prefillCompanionPrompt}` to `GameSidebar` and `MobileDrawerContent`. Each shell passes `onSpeak={onSpeakCompanion}` to `CompanionCodex` placed immediately after `CompanionsPanel`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/companion-codex.test.ts tests/game/companion-codex-markup.test.ts tests/game/relationship-arcs.test.ts`

Expected: PASS. If the loyalty moment is missing, the selector is reading `memory.journal` before `syncRelationshipJournal`. It must read the derived view.

Extend the copy-lint `it` from Task 2 so the file list also contains `lib/game/companion-codex.ts` and `components/game/companion-codex.tsx`.

- [ ] **Step 5: Commit**

```bash
git add lib/game/companion-codex.ts components/game/companion-codex.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/companion-codex.test.ts tests/game/companion-codex-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add a companion codex that prefills the composer"
```

---

### Task 4: Composer draft, offline state, and retry

**Files:**
- Create: `lib/game/composer-draft.ts`
- Modify: `components/game-board.tsx`
- Test: `tests/game/composer-draft.test.ts`
- Test: `tests/game/composer-draft-markup.test.ts`

**Interfaces:**
- Consumes: `handleSendAction`, `streamTurn`, `sendInFlightRef`, `pendingTurnRef`, `applyTurnError`, `inputRef`, `playerAction`.
- Produces:

```ts
export const COMPOSER_DRAFT_PREFIX: "eldoria:composer-draft:"
export const COMPOSER_DRAFT_INDEX_KEY: "eldoria:composer-draft-index"
export const COMPOSER_DRAFT_MAX_CHARS: 2000
export const COMPOSER_DRAFT_MAX_ENTRIES: 12
export const COMPOSER_DRAFT_MAX_AGE_MS: number
export const COMPOSER_DRAFT_DEBOUNCE_MS: 400

export function loadComposerDraft(storage: Storage | null | undefined, sessionId: string): string | null
export function saveComposerDraft(storage: Storage | null | undefined, sessionId: string, text: string): void
export function clearComposerDraft(storage: Storage | null | undefined, sessionId: string): void
export function isTransportTurnFailure(message: string): boolean
```

- [ ] **Step 1: Write the failing test**

Create `tests/game/composer-draft.test.ts` with an in-memory `Storage`:

```ts
import { describe, expect, it } from "vitest"
import {
  COMPOSER_DRAFT_INDEX_KEY,
  COMPOSER_DRAFT_MAX_CHARS,
  COMPOSER_DRAFT_PREFIX,
  clearComposerDraft,
  isTransportTurnFailure,
  loadComposerDraft,
  saveComposerDraft,
} from "@/lib/game/composer-draft"

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  failTimes = 0
  get length() {
    return this.map.size
  }
  clear() {
    this.map.clear()
  }
  getItem(key: string) {
    return this.map.get(key) ?? null
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
  setItem(key: string, value: string) {
    if (this.failTimes > 0) {
      this.failTimes -= 1
      const error = new DOMException("quota", "QuotaExceededError")
      throw error
    }
    this.map.set(key, value)
  }
}

const A = "11111111-1111-4111-8111-111111111111"
const B = "22222222-2222-4222-8222-222222222222"

describe("composer draft", () => {
  it("stores and loads a trimmed draft per session", () => {
    const storage = new MemoryStorage()
    saveComposerDraft(storage, A, "  hello  ")
    expect(loadComposerDraft(storage, A)).toBe("hello")
    expect(loadComposerDraft(storage, B)).toBeNull()
    saveComposerDraft(storage, B, "other")
    clearComposerDraft(storage, A)
    expect(loadComposerDraft(storage, A)).toBeNull()
    expect(loadComposerDraft(storage, B)).toBe("other")
  })

  it("caps at 2000 characters and ignores a blank or a bad id", () => {
    const storage = new MemoryStorage()
    saveComposerDraft(storage, A, "x".repeat(5000))
    expect(loadComposerDraft(storage, A)?.length).toBe(COMPOSER_DRAFT_MAX_CHARS)
    saveComposerDraft(storage, A, "   ")
    expect(loadComposerDraft(storage, A)).toBeNull()
    saveComposerDraft(storage, "not-a-uuid", "nope")
    expect(storage.length).toBe(0)
    expect(loadComposerDraft(null, A)).toBeNull()
  })

  it("drops stale index entries and retries once when the quota is full", () => {
    const storage = new MemoryStorage()
    const old = "33333333-3333-4333-8333-333333333333"
    storage.setItem(`${COMPOSER_DRAFT_PREFIX}${old}`, "stale")
    storage.setItem(
      COMPOSER_DRAFT_INDEX_KEY,
      JSON.stringify([{ sessionId: old, updatedAt: Date.now() - 31 * 24 * 60 * 60 * 1000 }]),
    )
    storage.failTimes = 1
    saveComposerDraft(storage, A, "kept")
    expect(loadComposerDraft(storage, A)).toBe("kept")
    expect(storage.getItem(`${COMPOSER_DRAFT_PREFIX}${old}`)).toBeNull()
  })

  it("treats a network failure as transport and a game code as not", () => {
    expect(isTransportTurnFailure("")).toBe(true)
    expect(isTransportTurnFailure("DM_UNAVAILABLE")).toBe(true)
    expect(isTransportTurnFailure("Failed to fetch")).toBe(true)
    expect(isTransportTurnFailure("Load failed")).toBe(true)
    expect(isTransportTurnFailure("NOT_YOUR_TURN")).toBe(false)
    expect(isTransportTurnFailure("AI_QUOTA_EXCEEDED")).toBe(false)
    expect(isTransportTurnFailure("PARTY_MUTED")).toBe(false)
    expect(isTransportTurnFailure("CHARACTER_DEATH")).toBe(false)
  })
})
```

Create `tests/game/composer-draft-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("composer draft wiring", () => {
  it("hydrates, saves, and clears only after a successful action", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/loadComposerDraft/)
    expect(board).toMatch(/saveComposerDraft/)
    expect(board).toMatch(/clearComposerDraft/)
    expect(board).toMatch(/COMPOSER_DRAFT_DEBOUNCE_MS/)
    expect(board).toMatch(/navigator\.onLine/)
    expect(board).toMatch(/addEventListener\("online"/)
    expect(board).toMatch(/addEventListener\("offline"/)
    expect(board).toMatch(/You're offline\. This device still has your words\./)
    expect(board).toMatch(/That turn didn't land\. Your words are still here\./)
    expect(board).toMatch(/Retry Last Action/)
    expect(board).toMatch(/Restore to Input/)
    expect(board).toMatch(/min-h-\[44px\]/)
    expect(board).toMatch(/isTransportTurnFailure/)
    expect(board).toMatch(/sendInFlightRef/)
    const stream = board.slice(board.indexOf("const streamTurn = useCallback"))
    const success = stream.indexOf("pendingTurnRef.current = null")
    const catchAt = stream.indexOf("} catch (err) {")
    expect(success).toBeGreaterThan(-1)
    expect(catchAt).toBeGreaterThan(success)
    expect(stream.slice(success, catchAt)).toMatch(/clearComposerDraft/)
    expect(stream.slice(catchAt, catchAt + 800)).not.toMatch(/clearComposerDraft/)
    expect(stream.slice(catchAt, catchAt + 900)).toMatch(/isTransportTurnFailure/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/composer-draft.test.ts tests/game/composer-draft-markup.test.ts`

Expected: FAIL because `lib/game/composer-draft.ts` does not exist and `game-board.tsx` has none of the new strings.

- [ ] **Step 3: Implement the helper and wire the board**

Create `lib/game/composer-draft.ts`:

```ts
export const COMPOSER_DRAFT_PREFIX = "eldoria:composer-draft:"
export const COMPOSER_DRAFT_INDEX_KEY = "eldoria:composer-draft-index"
export const COMPOSER_DRAFT_MAX_CHARS = 2000
export const COMPOSER_DRAFT_MAX_ENTRIES = 12
export const COMPOSER_DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000
export const COMPOSER_DRAFT_DEBOUNCE_MS = 400

const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const GAME_ERRORS = new Set([
  "CHARACTER_DEATH",
  "AI_QUOTA_EXCEEDED",
  "PARTY_MUTED",
  "PARTY_AGE_REQUIRED",
  "AI_SPEND_BREAKER_FREE",
  "AI_SPEND_BREAKER_GLOBAL",
  "NOT_YOUR_TURN",
  "RATE_LIMITED",
  "AI_NOT_CONFIGURED",
  "NO_PENDING_ROLL",
  "ROLL_ALREADY_RESOLVED",
])

export function isTransportTurnFailure(message: string): boolean {
  const code = message.trim()
  if (!code) return true
  return !GAME_ERRORS.has(code)
}

interface DraftIndexEntry {
  sessionId: string
  updatedAt: number
}

function readIndex(storage: Storage): DraftIndexEntry[] {
  try {
    const raw = storage.getItem(COMPOSER_DRAFT_INDEX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((row): row is DraftIndexEntry => {
      if (!row || typeof row !== "object") return false
      const entry = row as DraftIndexEntry
      return typeof entry.sessionId === "string" && typeof entry.updatedAt === "number"
    })
  } catch {
    return []
  }
}

function writeIndex(storage: Storage, entries: DraftIndexEntry[]) {
  storage.setItem(COMPOSER_DRAFT_INDEX_KEY, JSON.stringify(entries))
}

function prune(storage: Storage, keepSessionId: string | null): DraftIndexEntry[] {
  const now = Date.now()
  let entries = readIndex(storage).filter((entry) => {
    if (!SESSION_ID.test(entry.sessionId)) return false
    if (now - entry.updatedAt > COMPOSER_DRAFT_MAX_AGE_MS && entry.sessionId !== keepSessionId) return false
    return true
  })
  entries.sort((a, b) => b.updatedAt - a.updatedAt)
  const dropped = entries.slice(COMPOSER_DRAFT_MAX_ENTRIES)
  entries = entries.slice(0, COMPOSER_DRAFT_MAX_ENTRIES)
  for (const entry of dropped) {
    if (entry.sessionId === keepSessionId) continue
    storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${entry.sessionId}`)
  }
  const live = new Set(entries.map((entry) => entry.sessionId))
  for (const old of readIndex(storage)) {
    if (!live.has(old.sessionId) && old.sessionId !== keepSessionId) {
      storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${old.sessionId}`)
    }
  }
  return entries
}

function isQuota(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const row = error as { name?: string; code?: number }
  return row.name === "QuotaExceededError" || row.code === 22
}

export function loadComposerDraft(storage: Storage | null | undefined, sessionId: string): string | null {
  if (!storage || !SESSION_ID.test(sessionId)) return null
  try {
    prune(storage, sessionId)
    const raw = storage.getItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`)
    if (!raw) return null
    const text = raw.trim().slice(0, COMPOSER_DRAFT_MAX_CHARS)
    return text ? text : null
  } catch {
    return null
  }
}

export function clearComposerDraft(storage: Storage | null | undefined, sessionId: string): void {
  if (!storage || !SESSION_ID.test(sessionId)) return
  try {
    storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`)
    const next = readIndex(storage).filter((entry) => entry.sessionId !== sessionId)
    writeIndex(storage, next)
  } catch {
    /* ignore */
  }
}

export function saveComposerDraft(storage: Storage | null | undefined, sessionId: string, text: string): void {
  if (!storage || !SESSION_ID.test(sessionId)) return
  const trimmed = text.trim().slice(0, COMPOSER_DRAFT_MAX_CHARS)
  if (!trimmed) {
    clearComposerDraft(storage, sessionId)
    return
  }
  const write = () => {
    const entries = prune(storage, sessionId).filter((entry) => entry.sessionId !== sessionId)
    entries.unshift({ sessionId, updatedAt: Date.now() })
    storage.setItem(`${COMPOSER_DRAFT_PREFIX}${sessionId}`, trimmed)
    writeIndex(storage, entries.slice(0, COMPOSER_DRAFT_MAX_ENTRIES))
  }
  try {
    write()
  } catch (error) {
    if (!isQuota(error)) return
    try {
      for (const entry of readIndex(storage)) {
        if (entry.sessionId !== sessionId) {
          storage.removeItem(`${COMPOSER_DRAFT_PREFIX}${entry.sessionId}`)
        }
      }
      write()
    } catch {
      /* ignore */
    }
  }
}
```

The quota test throws on the first `setItem` inside `write()`, which is the draft key, then `failTimes` hits 0 and the retry `write()` succeeds. `prune` also calls `removeItem` only. That matches `failTimes = 1`. If a future edit makes `writeIndex` the first `setItem`, set `failTimes` so the first failing call is still recovered by one retry. The test's expectation is the draft `kept` is readable and the 31-day key is gone.

Wire `components/game-board.tsx`:

1. Lazy state:

```tsx
const [playerAction, setPlayerAction] = useState(() => {
  if (typeof window === "undefined") return ""
  return loadComposerDraft(window.localStorage, initialSession.id) ?? ""
})
const [isOffline, setIsOffline] = useState(false)
const [failedAction, setFailedAction] = useState<string | null>(null)
```

Replace the existing `useState("")` for `playerAction`. Do not add a second state.

2. Session switch:

```tsx
useEffect(() => {
  if (typeof window === "undefined") return
  setPlayerAction(loadComposerDraft(window.localStorage, initialSession.id) ?? "")
  setFailedAction(null)
}, [initialSession.id])
```

3. Debounced save:

```tsx
useEffect(() => {
  if (typeof window === "undefined") return
  const handle = window.setTimeout(() => {
    if (sendInFlightRef.current || isSending) return
    saveComposerDraft(window.localStorage, initialSession.id, playerAction)
  }, COMPOSER_DRAFT_DEBOUNCE_MS)
  return () => window.clearTimeout(handle)
}, [playerAction, isSending, initialSession.id])
```

4. Online listeners:

```tsx
useEffect(() => {
  if (typeof window === "undefined") return
  const sync = () => setIsOffline(navigator.onLine === false)
  sync()
  window.addEventListener("online", sync)
  window.addEventListener("offline", sync)
  return () => {
    window.removeEventListener("online", sync)
    window.removeEventListener("offline", sync)
  }
}, [])
```

5. In `streamTurn`, immediately after the existing `pendingTurnRef.current = null` on the success path:

```tsx
if (typeof restore === "string" || body.action) {
  clearComposerDraft(window.localStorage, initialSession.id)
  setFailedAction(null)
}
```

Guard `window` with `typeof window !== "undefined"`.

6. In the `AbortError` branch, before `return`:

```tsx
if (restore) setPlayerAction(restore)
```

Do not set `failedAction`. Do not clear the draft.

7. In the other `catch` branch, after `applyTurnError(err, restore)`:

```tsx
const message = err instanceof Error ? err.message : ""
if (restore && isTransportTurnFailure(message)) setFailedAction(restore)
```

8. Banner, as the first child inside the `max-w-3xl` composer column, above `ApproachPills` when `rollBannerModel` is absent and above the input row:

```tsx
{(isOffline || failedAction) && (
  <div className="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-border bg-card/80 px-3 py-2 space-y-2" role="status">
    <p className="text-sm break-words text-muted-foreground">
      {isOffline
        ? "You're offline. This device still has your words."
        : "That turn didn't land. Your words are still here."}
    </p>
    {failedAction ? (
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          className="min-h-[44px] h-auto w-full text-base"
          disabled={isSending || isOffline}
          onClick={() => {
            if (sendInFlightRef.current || isSending || isOffline) return
            void handleSendAction(failedAction)
          }}
        >
          Retry Last Action
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px] h-auto w-full text-base"
          disabled={isSending}
          onClick={() => {
            setPlayerAction(failedAction)
            inputRef.current?.focus()
          }}
        >
          Restore to Input
        </Button>
      </div>
    ) : null}
  </div>
)}
```

`handleSendAction` is defined with `useCallback` above the return, so the banner can call it. Do not add a second in-flight ref. The early return plus the existing `if (!action || isSending || sendInFlightRef.current) return` inside `handleSendAction` is the mutex. A double tap cannot pass both.

Do not clear the draft in `handleSendAction`. The input going empty at send time must hit the save effect while `isSending` or `sendInFlightRef` is true, so the effect returns without writing.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/composer-draft.test.ts tests/game/composer-draft-markup.test.ts tests/actions/send-player-action.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/composer-draft.ts components/game-board.tsx tests/game/composer-draft.test.ts tests/game/composer-draft-markup.test.ts
git commit -m "feat: keep the composer draft and offer a retry after a dropped turn"
```

---

## Copy-lint checklist

After Task 4, `tests/lib/copy-lint.test.ts` has one new example that reads these files and rejects `/mature|nsfw|21\+|18\+|adult/i`:

- `lib/game/hero-card.ts`
- `components/game/hero-card-share.tsx`
- `lib/game/companion-codex.ts`
- `components/game/companion-codex.tsx`

`lib/game/composer-draft.ts` is not public copy. It may name the error code `CHARACTER_DEATH`. It must not import `character-meta`.

`components/game-board.tsx` stays out of `PUBLIC_MARKETING_SURFACES`. The new banner strings do not contain banned substrings anyway.

Banned-word construction stays inside `shareBannedWords` in `lib/game/hero-card.ts`. Do not "simplify" it into a single regex literal. That literal would fail the new copy-lint example.

The hero card and the codex do not import `@/lib/game/character-meta`, do not call `formatGenderForPortrait`, and do not read `lookVibe`.

## Mobile UX checklist

- Speak, Share, Retry, and Restore use `min-h-[44px]` and `text-base`.
- The composer `Input` stays `text-base` and at least 48px (`min-h-12`).
- Codex, card button, and retry banner use `min-w-0`, `max-w-full`, `overflow-x-hidden`, and `break-words`.
- No new fixed bar. The banner sits in `.game-composer`, which already pads `env(safe-area-inset-bottom)`.
- Speak closes the mobile drawer and focuses the input so the prefilled line is on screen at 375px.
- Share uses the iPhone share sheet when `canShare({ files })` is true, and a PNG download otherwise.
- Retry does nothing while a turn is in flight or while `navigator.onLine` is false.

## Verification

Run from the repo root after all four tasks:

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: exit 0. `pnpm test` includes `tests/lib/copy-lint.test.ts`, `tests/game/quote-share.test.ts`, `tests/game/relationship-arcs.test.ts`, `tests/game/milestones.test.ts`, `tests/game/character-sheet-markup.test.ts`, and `tests/game/chapter-recap-markup.test.ts`. Do not lower coverage thresholds. Do not add a SQL file. Do not add a dependency.

Focused loops while iterating:

```bash
pnpm exec vitest run tests/game/hero-card.test.ts tests/game/hero-card-markup.test.ts tests/game/companion-codex.test.ts tests/game/companion-codex-markup.test.ts tests/game/composer-draft.test.ts tests/game/composer-draft-markup.test.ts tests/lib/copy-lint.test.ts
```

## Self-review

Spec coverage: Batch 1 is Task 3 (selector, speak, both shells, tests). Batch 2 is Tasks 1 and 2 (data, sanitizer, SVG, share, character sheet, copy-lint). Batch 3 is Task 4 (storage, hydrate, debounce, success-only clear, offline, retry, mutex). No task adds a migration, a paid API, or an LLM call. Task 1 lands before Task 3 because the codex calls `publicCardLine`.

Type names are stable across tasks: `publicCardLine`, `HeroCardData`, `buildHeroCardData`, `heroCardSvg`, `CompanionCodexEntry`, `buildCompanionCodex`, `prefillCompanionPrompt`, `loadComposerDraft`, `saveComposerDraft`, `clearComposerDraft`, `isTransportTurnFailure`, `failedAction`.

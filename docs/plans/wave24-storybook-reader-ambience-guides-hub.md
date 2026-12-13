# Wave 24 — Storybook Reader, Ambient Sound, and Guides Hub

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a player read the loaded campaign as a numbered book and print it, optionally hear a silent-until-tapped procedural soundscape, and browse the six existing play guides at `/guides`.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure chapter builder that reuses the timeline turn counter, plus one storybook sheet mounted once on the game board. Batch 2 is a module-level Web Audio graph with a session host, so closing Settings does not kill the sound and a fresh load never starts it. Batch 3 derives every guide card from `PLAY_LANDINGS` and adds `/guides` to the sitemap list the existing sitemap already maps. No migration. No new paid API. No new LLM call. No new npm dependency. No audio files.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only), existing `CHAPTER_TURN_SIZE` / `CHAPTER_SCAN_CAP` in `lib/game/chapter-timeline.ts`, existing `decodeNarrationMessage` in `lib/game/dm-choices.ts`, existing `webkitAudioContext` pattern in `lib/audio/sfx.ts`, existing `publicPageMetadata` / `serializeJsonLd` / `breadcrumbListJsonLd` / `PLAY_LANDINGS` / `PublicShell`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `ab837b3` (`Wave 23 plan: story moment card, quick reference, and worlds hub (#83)`). Do not add `scripts/024_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` on `app/play/[slug]/page.tsx` are already `Promise<{ slug: string }>`. The new `/guides` route has no dynamic params. Copy `app/worlds/page.tsx`: a server page with `export const dynamic = "force-static"` and a sibling client file. Do not put `"use client"` on `app/guides/page.tsx`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-11` (44px) and, when it is icon-only, `min-w-11`. New buttons set `text-base` and `h-auto`. Do not put `whitespace-nowrap` on a new label. Do not add `min-w-[640px]`, `md:text-sm`, `maximumScale`, or `userScalable: false`. New cards and the storybook sheet use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- `app/globals.css` lines 156–161 already force `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. The volume slider is an `input`, so it inherits it. Do not set `text-sm` on that input. `app/layout.tsx` viewport has `initialScale: 1` and no `maximumScale`. Leave that export alone.
- The game shells and `PublicShell` already pad for the safe area. The storybook sheet adds only `pb-[max(1rem,env(safe-area-inset-bottom))]` and `h-[100dvh] max-h-[100dvh] overflow-y-auto overflow-x-hidden`, matching the quick-reference sheet. Do not add a second safe-area wrapper. Do not add a new `position: fixed` bar.
- Zero new paid services. Zero new SQL files. Zero new LLM calls. Zero network requests from the new modules. Do not import `generateText`, `@/lib/db`, or any file under `app/actions/` from the new modules. Do not edit `lib/ai/dm-context.ts`. Do not add an npm audio library, a PDF library, or a file under `public/` for sound.
- Public copy on the three new guides files stays PG-13 fantasy adventure. Those files must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, including comments. Tests may contain the banned-word regex. Do not copy a constraint sentence that spells those words into `app/guides/page.tsx`, `app/guides/guides-directory-client.tsx`, or `lib/seo/guides-directory.ts`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). The verification command is `pnpm typecheck && pnpm test && pnpm build`.

## Locked decisions

1. **Chapter numbers come from the timeline turn counter, not from `buildChapterTimeline`'s filtered list.** `buildChapterTimeline` drops a chapter that has no milestone and no reaction, and it keeps at most `CHAPTER_TIMELINE_CAP` (8) chapters. A storybook that called it would skip prose. Import `CHAPTER_TURN_SIZE`, `CHAPTER_SCAN_CAP`, and a new `storyChapterNumber`. Slice the message array with `.slice(-CHAPTER_SCAN_CAP)` first, then walk in order. A `player_action` increments the turn before the chapter is chosen, including when its text is blank. `storyChapterNumber(0)` and `storyChapterNumber(10)` are 1. `storyChapterNumber(11)` is 2. That is the same rule as the test "puts the 10th player turn in Chapter 1 and the 11th in Chapter 2" in `tests/game/chapter-timeline.test.ts`. The counter restarts at 0 inside the 400-message window. Do not add the dropped prefix back.
2. **The book is narration and player actions only.** Keep `eventType === "narration"` and `eventType === "player_action"`. Drop `system`, `dice_roll`, `combat`, `loot`, `level_up`, `moderation_report`, and any other string. `decodeNarrationMessage` strips the `__choices__:` suffix. The reader prints the narration sentence and does not print the choice list. The Markdown and HTML downloads stay as they are. Do not edit `lib/game/story-export.ts`.
3. **Private notes never enter the helper.** `buildStorybook` takes `{ title, messages }`. It has no memory argument. The file must not contain the contiguous identifiers `playerNotes`, `StoryMemory`, or `story_memory`. Build the notes token from `"player" + "Notes"` and put that fragment in the debug expression. A system row is dropped because its type is `system`. Also drop a kept row whose cleaned text matches `STORY_INIT_LOCK`, `__choices__`, `__char_meta`, `lookVibe`, `formatGenderForPortrait`, or that notes token.
4. **One sheet, two launchers.** `JournalPanel` is mounted in the sidebar and again in the mobile drawer. The sheet is mounted once in `GameBoard`, next to `QuickReferenceModal`. Both journal headers and both character sheets call `onOpenStorybook`. The character-sheet control sits after the `Download HTML Book` anchor and before `<HeroCardShare`, so `tests/game/story-export-html.test.ts` still sees HTML before the hero card.
5. **Print is `window.print()` plus one `@media print` block.** No PDF library and no new route. The block is inert unless `#storybook-print` is in the document. Closing the sheet unmounts that node, so printing the rest of the app is unchanged. The printed page is black Georgia on white, including when the on-screen face is sans.
6. **Ambience is off until a tap, including after reload.** Persist `{ scene, volume }` under `eldoria_ambience`. Do not persist `playing`. On load, show the saved scene as pressed and leave `playing` false. `new AudioContext` / `webkitAudioContext` runs only inside `startAmbience`, and `startAmbience` runs only from a scene button `onClick`. `visibilitychange` to `hidden` pauses. Becoming visible does not resume. Volume `0` is silence. The graph is filtered noise plus one LFO into `filter.frequency`. The LFO never connects to the destination.
7. **The settings sheet must not own the audio lifetime.** Radix unmounts `ReadingComfort` when Settings closes. `AmbienceHost` in `GameBoard` retains the engine for the play session. Host count `0` disposes: stop nodes, `ctx.close()`, remove the visibility listener. Dice chimes keep the separate `ctx` in `lib/audio/sfx.ts`. Do not start ambience from `useEffect`.
8. **Guide cards are pointers into `PLAY_LANDINGS`, in file order.** `title` is `heading`. `summary` is `lede`. `playLabel` and `scenarioId` are copied. Theme id is the slug. Theme label is the title before ` — ` with a trailing ` RPG` removed, so "Co-op RPG Online — Eldoria" stays "Co-op RPG Online". Do not write a second blurb. Do not add `app/faq/page.tsx` or change `/worlds`.
9. **`/guides` is a public page.** Insert it in `PUBLIC_SITEMAP_PATHS` immediately after `"/worlds"`. Footer link `Guides` immediately after `Worlds`. Each `/play/[slug]` page shows a visible Guides link and a `BreadcrumbList` of Eldoria → Guides → that guide. `app/sitemap.ts` already maps `allPublicSitemapPaths()`. Do not edit it.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/chapter-timeline.ts` | Modify | Export `storyChapterNumber`. Use it inside `buildChapterTimeline`. |
| `lib/game/storybook-reader.ts` | Create | Chapters, word count, reading minutes, prose. No I/O. |
| `components/hud/storybook-reader-modal.tsx` | Create | 100dvh sheet, type controls, TOC, print button. |
| `components/hud/journal-panel.tsx` | Modify | "Read as Book" button. |
| `components/hud/character-sheet.tsx` | Modify | Same button under the HTML download. |
| `components/game/game-sidebar.tsx` | Modify | Pass `onOpenStorybook`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Pass `onOpenStorybook`. |
| `components/game-board.tsx` | Modify | One sheet, one ambience host, the open callback. |
| `app/globals.css` | Modify | Screen type for the book and the print block. |
| `tests/game/storybook-reader.test.ts` | Create | Chapters, exclusions, counts. |
| `tests/game/storybook-reader-markup.test.ts` | Create | 44px, single sheet, print CSS. |
| `lib/audio/ambience.ts` | Create | Recipes, prefs, graph, gesture and visibility rules. |
| `hooks/useAmbience.ts` | Create | Subscribe and retain. No autostart. |
| `components/hud/ambience-host.tsx` | Create | Session owner. Renders null. |
| `components/hud/reading-comfort.tsx` | Modify | Scene buttons and volume slider. |
| `tests/audio/ambience.test.ts` | Create | Recipes, parser, source invariants. |
| `tests/audio/ambience-markup.test.ts` | Create | Picker, host, no autostart. |
| `lib/seo/guides-directory.ts` | Create | Cards and theme filters from `PLAY_LANDINGS`. |
| `lib/seo/json-ld.ts` | Modify | Collection, item list, and guides breadcrumb. |
| `app/guides/page.tsx` | Create | Metadata, JSON-LD, server shell. |
| `app/guides/guides-directory-client.tsx` | Create | Filter pills and cards. |
| `lib/seo/public-routes.ts` | Modify | Add `/guides` after `/worlds`. |
| `components/legal/site-footer.tsx` | Modify | `Guides` link after `Worlds`. |
| `components/marketing/play-landing.tsx` | Modify | Visible Guides link. |
| `app/play/[slug]/page.tsx` | Modify | Breadcrumb JSON-LD. |
| `tests/seo/guides-directory.test.ts` | Create | Catalog identity, filters, JSON-LD. |
| `tests/seo/guides-directory-markup.test.ts` | Create | Route, pills, links, sitemap, footer, play crumb. |
| `tests/seo/public-routes.test.ts` | Modify | Exact path array includes `/guides`. |
| `tests/lib/copy-lint.test.ts` | Modify | The three guides files exist and stay clean. |

Do not edit `lib/game/story-export.ts`, `lib/audio/sfx.ts`, `lib/game/reader-preferences.ts`, `hooks/useReaderPreferences.ts`, `components/hud/narration-panel.tsx`, `components/hud/settings-panel.tsx`, `app/sitemap.ts`, `app/worlds/page.tsx`, `app/layout.tsx`, or any file under `scripts/`.

## Verified contracts (do not rename)

These symbols exist on `main` at `ab837b3`.

```ts
// lib/game/chapter-timeline.ts
export const CHAPTER_TURN_SIZE = 10
export const CHAPTER_SCAN_CAP = 400
export const CHAPTER_TIMELINE_CAP = 8
export function buildChapterTimeline(input: {
  messages: readonly ChapterTimelineMessage[] | null | undefined
  storyMemory: StoryMemory | null | undefined
  bookmarks: readonly ChapterTimelineBookmark[] | null | undefined
  reactions?: TurnReactions | null | undefined
}): ChapterTimeline
// Inside the loop today:
//   if (message.eventType === "player_action") turns += 1
//   const chapterNumber = Math.max(1, Math.ceil(turns / CHAPTER_TURN_SIZE))
// asMessages uses raw.slice(-CHAPTER_SCAN_CAP) before the type filter.

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }
export function encodeNarrationMessage(narration: string, choices: string[]): string
// Persisted shape: `${narration}\n__choices__:${JSON.stringify(choices)}`

// lib/audio/sfx.ts — leave this context alone
export function unlockSfx(): void
export function playSfx(kind: SfxKind, enabled: boolean): "played" | "muted" | "unavailable"
// audioCtor reads window.AudioContext ?? webkitAudioContext. Module-level ctx is private.

// lib/game/reader-preferences.ts
export const READER_PREFS_KEY = "eldoria_reader"
export interface ReaderPreferences { fontSize: ReaderFontSize; lineComfort: ReaderLineComfort; sfxEnabled: boolean }
// Do not add ambience fields. tests/game/reader-preferences.test.ts checks this exact shape.

// components/hud/reading-comfort.tsx
// ReadingComfort uses useReaderPreferences. Sound effects block ends with the sentence
// "Soft chimes when you roll dice, level up, or save a page. Off until you turn it on."
// components/hud/settings-panel.tsx line 215 renders <ReadingComfort /> and is not edited.

// components/hud/journal-panel.tsx
// Header row is flex flex-wrap gap-2 with Recap, Search, Chapters. Each button is
// inline-flex min-h-[44px] min-w-[44px] flex-1 ... text-base.
// JournalPanel does not own a sheet today.

// components/hud/character-sheet.tsx lines 95–107
// <a href={`/api/game/${sessionId}/export`}>Download story book</a>
// <a href={`/api/game/${sessionId}/export?format=html`}>Download HTML Book</a>
// <HeroCardShare data={heroCard} />
// tests/game/story-export-html.test.ts requires that HTML anchor to appear before <HeroCardShare.

// components/game-board.tsx
// const [guideOpen, setGuideOpen] = useState(false) at line 199
// <QuickReferenceModal open={guideOpen} onOpenChange={setGuideOpen} /> at line 1435
// timelineMessages is built at line 1302 from displayEvents
// GameSidebar is the desktop mount. MobileDrawerContent at line 1837 is the phone mount.
// Pass onOpenStorybook into both.

// components/ui/sheet.tsx
// SheetContent side="bottom" is inset-x-0 bottom-0 h-auto. Override height from the caller.
// The built-in close control is aria-label="Close" and size-11. data-slot="sheet-content"
// and data-slot="sheet-overlay" are on the portal nodes. Content unmounts when closed.

// lib/seo/play-landings.ts — file order, do not reorder
// fantasy-romance, solo-rpg, gothic-romance, cozy-fantasy, dark-fantasy, coop-rpg
export function playLandingBySlug(slug: string): PlayLandingPage | undefined
// PlayLandingPage fields used here: slug, path, title, heading, lede, scenarioId, playLabel.

// lib/seo/worlds-directory.ts is the pattern, not a caller.
// worldDirectoryFilters starts with { id: "all", label: "All Realms" }.
// An unknown filter id returns every card.

// lib/seo/json-ld.ts
export function breadcrumbListJsonLd(input: { origin: string; crumbs: readonly { name: string; path: string }[] }): ...
export function worldsCollectionJsonLd(...)
export function worldsItemListJsonLd(...)
export function worldsBreadcrumbJsonLd(...)
export function serializeJsonLd(data: unknown): string // JSON.stringify then "<" → "\\u003c"

// lib/seo/public-routes.ts
export const PUBLIC_SITEMAP_PATHS // "/worlds" is the last path before the /play/* entries
export function publicPageMetadata(input: { title: string; path: string; description?: string }): Metadata
export function siteOriginFromEnv(): string
// tests/seo/public-routes.test.ts expects the exact array. Update it in the same commit.

// app/worlds/page.tsx + app/worlds/worlds-directory-client.tsx
// Server page, force-static, PublicShell, three serializeJsonLd scripts.
// Client: useState("all"), flex flex-wrap pills, aria-pressed, min-h-11, overflow-x-hidden.
// Bottom links today are /faq "Questions" and /pricing "Pricing". The guides page also links /worlds.

// components/legal/site-footer.tsx
// { href: "/worlds", label: "Worlds" } then { href: "/pricing", label: "Pricing" }.
// Each link is inline-flex min-h-11 inside flex-wrap.

// components/marketing/play-landing.tsx
// Renders lede, points, faqs, then RelatedGuides. No breadcrumb yet.
// app/play/[slug]/page.tsx passes jsonLd [audienceJsonLd, faqPageJsonLd].

// tests/lib/copy-lint.test.ts
// "keeps the worlds directory and the how-to-play copy free of banned wording"
// uses /mature|adult|nsfw|erotica|18\+|21\+/i plus existsSync.
// Add a sibling it() for the three guides files. Do not put those banned words in the files.
```

## Chapter worked example

| Order | Event | Turns after it | Chapter |
| --- | --- | --- | --- |
| 1 | narration "Once" | 0 | 1 |
| 2–11 | player_action "a1" … "a10" | 1 … 10 | 1 |
| 12 | system "STORY_INIT_LOCK" | 10 | not an entry |
| 13 | narration "Bridge" | 10 | 1 |
| 14 | player_action "   " | 11 | no entry, turn still counts |
| 15 | narration "After" | 11 | 2 |

Chapter 1 entries are "Once", "a1"…"a10", and "Bridge". Chapter 2's only entry is "After". The blank action and the system row are absent. Dice never appear.

## Print isolation

Append this to `app/globals.css`. Do not put a `visibility` rule outside `@media print`. Screen type rules may sit directly above the print block.

```css
.storybook-surface[data-storybook-face="serif"] {
  font-family: Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif;
}
.storybook-surface[data-storybook-face="sans"] {
  font-family: ui-sans-serif, system-ui, sans-serif;
}
.storybook-surface[data-storybook-size="comfortable"] {
  font-size: 1.125rem;
  line-height: 1.75;
}
.storybook-surface[data-storybook-size="large"] {
  font-size: 1.25rem;
  line-height: 1.8;
}

@media print {
  body:has(#storybook-print) * {
    visibility: hidden;
  }
  body:has(#storybook-print) #storybook-print,
  body:has(#storybook-print) #storybook-print * {
    visibility: visible;
  }
  body:has(#storybook-print) [data-slot="sheet-overlay"] {
    display: none !important;
  }
  body:has(#storybook-print) [data-slot="sheet-content"] {
    position: static !important;
    inset: auto !important;
    transform: none !important;
    animation: none !important;
    overflow: visible !important;
    height: auto !important;
    max-height: none !important;
    width: 100% !important;
    box-shadow: none !important;
    background: #fff !important;
  }
  body:has(#storybook-print) #storybook-print {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: auto;
    max-height: none;
    overflow: visible;
    background: #fff !important;
    color: #111 !important;
    box-shadow: none !important;
    font-family: Georgia, "Iowan Old Style", Palatino, serif !important;
    font-size: 12pt !important;
    line-height: 1.5 !important;
  }
  body:has(#storybook-print) #storybook-print h1,
  body:has(#storybook-print) #storybook-print h2,
  body:has(#storybook-print) #storybook-print p {
    font-family: Georgia, "Iowan Old Style", Palatino, serif !important;
    color: #111 !important;
    background: transparent !important;
  }
  body:has(#storybook-print) #storybook-print h1 {
    font-size: 22pt !important;
  }
  body:has(#storybook-print) #storybook-print h2 {
    font-size: 16pt !important;
  }
  body:has(#storybook-print) .storybook-no-print {
    display: none !important;
  }
  body:has(#storybook-print) #storybook-print .storybook-chapter {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  body:has(#storybook-print) #storybook-print .storybook-action {
    font-style: italic;
  }
  @page {
    margin: 16mm;
  }
}
```

`visibility: hidden` on an ancestor still shows a descendant that sets `visibility: visible`. `display: none` on `sheet-content` would hide the article, so the sheet is only reset to `position: static` and `overflow: visible`. That escapes the fixed `100dvh` box, which otherwise clips the PDF to one screen. `:has(#storybook-print)` is the gate. iPhone Safari 15.4 and later support `:has()`. The print button calls `window.print()` from its click. iOS presents the system sheet, and that sheet includes Save as PDF. Do not build a file.

Controls, the TOC, the type buttons, and both close buttons carry `storybook-no-print` when they sit inside the article. The Radix X sits outside the article, so the visibility rule hides it.

## iPhone Safari audio invariants

1. `audioCtor` in `lib/audio/ambience.ts` is the only place that reads `AudioContext` or `webkitAudioContext`, and `startAmbience` is the only caller of `audioCtor`.
2. Scene buttons in `ReadingComfort` call `chooseScene` from `onClick`. `chooseScene("off")` pauses. Any other scene calls `startAmbience` in that same click.
3. `useAmbience`'s effect may call `loadAmbiencePreference`, `hydrateAmbiencePreference`, `subscribeAmbience`, and `retainAmbienceHost`. It must not call `startAmbience`, `resume`, or `audioCtor`.
4. `hydrateAmbiencePreference` sets `scene` and `volume` and does not set `playing` to true. If `playing` is already true, it only updates `volume` and the ramp. It does not rebuild the graph.
5. A stored `playing: true` field is ignored by `parseAmbiencePreference`.
6. The `visibilitychange` listener calls `pauseAmbience` when `document.visibilityState === "hidden"`. That function body does not contain `resume`, `startAmbience`, or `AudioContext`. The listener does nothing when the document becomes visible.
7. `pauseAmbience` ramps master gain to `0` over 120ms, then stops the buffer and the LFO. It leaves `scene` unchanged and sets `playing` to false.
8. `disposeAmbience` runs only when the retain count hits 0. It pauses, closes the context, and removes the listener. `AmbienceHost` stays mounted for the life of `GameBoard`, so closing Settings does not dispose.
9. Master gain starts at `0`. Every later change uses `linearRampToValueAtTime` over `0.12` seconds. Do not call `exponentialRampToValueAtTime` (it cannot land on 0 and clicks when the value is tiny).
10. One `AudioBufferSourceNode` of looping noise, one `BiquadFilter`, one `OscillatorNode` LFO, one gain for LFO depth. `lfo` connects to `lfoGain`, and `lfoGain` connects to `filter.frequency`. `source` connects to `filter`, and `filter` connects to `master`. Nothing else connects to `ctx.destination` except `master`.
11. The file contains no `.mp3`, `.wav`, `.ogg`, `.m4a`, `fetch(`, or `new Audio(`.
12. Each recipe's `peakGain` is at most `0.05`, and each `lfoFrequency` is at most `0.2`.

## Data shapes

```ts
export function storyChapterNumber(playerTurns: number): number

export const STORYBOOK_WORDS_PER_MINUTE = 200

export interface StorybookMessage {
  id: string
  eventType: string
  message: string
}

export interface StorybookEntry {
  id: string
  kind: "narration" | "action"
  text: string
}

export interface StorybookChapter {
  number: number
  title: string
  entries: StorybookEntry[]
  wordCount: number
}

export interface Storybook {
  title: string
  chapters: StorybookChapter[]
  wordCount: number
  readingMinutes: number
}

export function countWords(text: string): number
export function readingMinutes(wordCount: number): number
export function formatStorybookProse(raw: string, kind: "narration" | "action"): string | null
export function buildStorybook(input: {
  title: string
  messages: readonly StorybookMessage[] | null | undefined
}): Storybook

export type AmbienceScene = "off" | "hearth" | "rain" | "forest" | "cavern"

export interface AmbienceRecipe {
  id: Exclude<AmbienceScene, "off">
  label: string
  filterType: BiquadFilterType
  filterFrequency: number
  filterQ: number
  lfoFrequency: number
  lfoDepth: number
  peakGain: number
  noiseColor: "white" | "brown"
}

export interface AmbiencePreference {
  scene: AmbienceScene
  volume: number
}

export interface AmbienceSnapshot {
  scene: AmbienceScene
  volume: number
  playing: boolean
}

export const AMBIENCE_PREFS_KEY = "eldoria_ambience"
export const DEFAULT_AMBIENCE_PREFERENCE: AmbiencePreference = { scene: "off", volume: 40 }
export const AMBIENCE_RECIPES: Record<Exclude<AmbienceScene, "off">, AmbienceRecipe>

export function parseAmbiencePreference(raw: string | null): AmbiencePreference
export function fillNoiseChannel(data: Float32Array, color: "white" | "brown", seed?: number): void
export function ambienceSnapshot(): AmbienceSnapshot
export function hydrateAmbiencePreference(pref: AmbiencePreference): void
export function startAmbience(scene: Exclude<AmbienceScene, "off">): "playing" | "unavailable"
export function pauseAmbience(): void
export function setAmbienceVolume(volume: number): void
export function retainAmbienceHost(): () => void
export function subscribeAmbience(listener: (snap: AmbienceSnapshot) => void): () => void

export interface GuideDirectoryCard {
  slug: string
  title: string
  summary: string
  themeId: string
  themeLabel: string
  guideHref: string
  playHref: string
  playLabel: string
}

export interface GuideDirectoryFilter {
  id: string
  label: string
}

export function guideThemeLabel(title: string): string
export function guideDirectoryCards(): readonly GuideDirectoryCard[]
export function guideDirectoryFilters(cards?: readonly GuideDirectoryCard[]): readonly GuideDirectoryFilter[]
export function filterGuideDirectory(cards: readonly GuideDirectoryCard[], filterId: string): readonly GuideDirectoryCard[]

export function guidesCollectionJsonLd(input: { origin: string; name: string; description: string }): ...
export function guidesItemListJsonLd(input: { origin: string; cards: readonly { title: string; guideHref: string }[] }): ...
export function guidesBreadcrumbJsonLd(input: { origin: string }): ...
```

`readingMinutes(0)` is `0`. `readingMinutes(1)` and `readingMinutes(200)` are `1`. `readingMinutes(201)` is `2`. Book minutes use the book word total, not the sum of per-chapter minutes. Chapter `wordCount` is the sum of `countWords(entry.text)`. Words are `trim().split(/\s+/)` after the prose formatter. A blank string has 0 words.

`countWords` counts the formatted entry, not the chapter title.

---

### Task 1: Storybook builder

**Files:**
- Modify: `lib/game/chapter-timeline.ts`
- Create: `lib/game/storybook-reader.ts`
- Test: `tests/game/storybook-reader.test.ts`

**Interfaces:**
- Consumes: `CHAPTER_TURN_SIZE`, `CHAPTER_SCAN_CAP`, and the new `storyChapterNumber` from `@/lib/game/chapter-timeline`. `decodeNarrationMessage` from `@/lib/game/dm-choices`.
- Produces: `storyChapterNumber`, `STORYBOOK_WORDS_PER_MINUTE`, `StorybookMessage`, `StorybookEntry`, `StorybookChapter`, `Storybook`, `countWords`, `readingMinutes`, `formatStorybookProse`, `buildStorybook`.

- [ ] **Step 1: Write the failing test**

Create `tests/game/storybook-reader.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { storyChapterNumber } from "@/lib/game/chapter-timeline"
import {
  STORYBOOK_WORDS_PER_MINUTE,
  buildStorybook,
  countWords,
  formatStorybookProse,
  readingMinutes,
} from "@/lib/game/storybook-reader"

describe("story chapter number", () => {
  it("matches the timeline buckets", () => {
    expect(storyChapterNumber(0)).toBe(1)
    expect(storyChapterNumber(1)).toBe(1)
    expect(storyChapterNumber(10)).toBe(1)
    expect(storyChapterNumber(11)).toBe(2)
    expect(storyChapterNumber(Number.NaN)).toBe(1)
    expect(STORYBOOK_WORDS_PER_MINUTE).toBe(200)
  })
})

describe("storybook prose", () => {
  it("counts words and rounds reading time up to a minute", () => {
    expect(countWords("  ")).toBe(0)
    expect(countWords("one two  three")).toBe(3)
    expect(readingMinutes(0)).toBe(0)
    expect(readingMinutes(1)).toBe(1)
    expect(readingMinutes(200)).toBe(1)
    expect(readingMinutes(201)).toBe(2)
  })

  it("drops the choice suffix and debug tokens", () => {
    const encoded = encodeNarrationMessage("Rain on the windows.", ["Check the yard"])
    expect(formatStorybookProse(encoded, "narration")).toBe("Rain on the windows.")
    expect(formatStorybookProse("Mira: I check the yard.", "action")).toBe("Mira: I check the yard.")
    expect(formatStorybookProse("  ", "action")).toBeNull()
    expect(formatStorybookProse("STORY_INIT_LOCK", "action")).toBeNull()
    expect(formatStorybookProse("see playerNotes now", "narration")).toBeNull()
  })
})

describe("buildStorybook", () => {
  it("groups the worked example and skips notes, system rows, and dice", () => {
    const secret = "SECRET-NOTE-ZEPHYR"
    const book = buildStorybook({
      title: "  The Briarwood Mystery  ",
      messages: [
        { id: "n0", eventType: "narration", message: "Once" },
        ...Array.from({ length: 10 }, (_, i) => ({
          id: `a${i}`,
          eventType: "player_action",
          message: `a${i + 1}`,
        })),
        { id: "sys", eventType: "system", message: `STORY_INIT_LOCK ${secret}` },
        { id: "dice", eventType: "dice_roll", message: "d20=19" },
        {
          id: "bridge",
          eventType: "narration",
          message: encodeNarrationMessage("Bridge", ["Sit down"]),
        },
        { id: "blank", eventType: "player_action", message: "   " },
        { id: "after", eventType: "narration", message: "After" },
        { id: "combat", eventType: "combat", message: "The bandit swings." },
      ],
    })
    expect(book.title).toBe("The Briarwood Mystery")
    expect(book.chapters.map((chapter) => chapter.number)).toEqual([1, 2])
    expect(book.chapters[0]?.title).toBe("Chapter 1")
    expect(book.chapters[0]?.entries.map((entry) => entry.text)).toEqual([
      "Once",
      "a1",
      "a2",
      "a3",
      "a4",
      "a5",
      "a6",
      "a7",
      "a8",
      "a9",
      "a10",
      "Bridge",
    ])
    expect(book.chapters[1]?.entries.map((entry) => entry.text)).toEqual(["After"])
    expect(book.chapters[0]?.entries[0]).toMatchObject({ id: "n0", kind: "narration" })
    expect(book.chapters[0]?.entries[1]).toMatchObject({ id: "a0", kind: "action" })
    const blob = JSON.stringify(book)
    expect(blob).not.toContain(secret)
    expect(blob).not.toContain("__choices__")
    expect(blob).not.toContain("Sit down")
    expect(blob).not.toContain("d20=19")
    expect(blob).not.toContain("bandit")
    expect(book.wordCount).toBe(13)
    expect(book.readingMinutes).toBe(1)
    expect(book.chapters[0]?.wordCount).toBe(12)
    expect(book.chapters[1]?.wordCount).toBe(1)
  })

  it("keeps the last 400 messages and ignores a duplicate id", () => {
    const messages = Array.from({ length: 401 }, (_, i) => ({
      id: `n${i}`,
      eventType: "narration",
      message: `Word${i}`,
    }))
    const book = buildStorybook({ title: "", messages })
    expect(book.title).toBe("Eldoria")
    expect(book.chapters).toHaveLength(1)
    expect(book.chapters[0]?.entries).toHaveLength(400)
    expect(book.chapters[0]?.entries[0]?.text).toBe("Word1")
    expect(book.chapters[0]?.entries.at(-1)?.text).toBe("Word400")
    expect(JSON.stringify(book)).not.toContain("Word0")
    const duplicated = buildStorybook({
      title: "X",
      messages: [
        { id: "a", eventType: "narration", message: "Alpha" },
        { id: "a", eventType: "narration", message: "IGNORED" },
      ],
    })
    expect(duplicated.chapters[0]?.entries.map((entry) => entry.text)).toEqual(["Alpha"])
    expect(buildStorybook({ title: "X", messages: null }).chapters).toEqual([])
  })

  it("does not know about private notes", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/game/storybook-reader.ts"), "utf8")
    expect(src).not.toMatch(/playerNotes|StoryMemory|story_memory/)
    expect(src).toMatch(/storyChapterNumber/)
    expect(src).toMatch(/CHAPTER_SCAN_CAP/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/storybook-reader.test.ts`

Expected: FAIL because `storyChapterNumber` and `@/lib/game/storybook-reader` are missing.

- [ ] **Step 3: Write the minimal implementation**

In `lib/game/chapter-timeline.ts`, add this export next to the constants:

```ts
export function storyChapterNumber(playerTurns: number): number {
  const turns = Number.isFinite(playerTurns) ? playerTurns : 0
  return Math.max(1, Math.ceil(turns / CHAPTER_TURN_SIZE))
}
```

Replace the inline chapter line inside `buildChapterTimeline`:

```ts
const chapterNumber = storyChapterNumber(turns)
```

Create `lib/game/storybook-reader.ts`:

```ts
import { CHAPTER_SCAN_CAP, storyChapterNumber } from "@/lib/game/chapter-timeline"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export const STORYBOOK_WORDS_PER_MINUTE = 200

export interface StorybookMessage {
  id: string
  eventType: string
  message: string
}

export interface StorybookEntry {
  id: string
  kind: "narration" | "action"
  text: string
}

export interface StorybookChapter {
  number: number
  title: string
  entries: StorybookEntry[]
  wordCount: number
}

export interface Storybook {
  title: string
  chapters: StorybookChapter[]
  wordCount: number
  readingMinutes: number
}

const NOTE_TOKEN = "player" + "Notes"
const DEBUG_TEXT = new RegExp(
  ["STORY_INIT_LOCK", "__choices__", "__char_meta", "lookVibe", "formatGenderForPortrait", NOTE_TOKEN].join("|"),
)

export function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

export function readingMinutes(wordCount: number): number {
  if (!Number.isFinite(wordCount) || wordCount <= 0) return 0
  return Math.max(1, Math.ceil(wordCount / STORYBOOK_WORDS_PER_MINUTE))
}

function clean(raw: string): string {
  return raw.replace(/\u0000/g, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim()
}

export function formatStorybookProse(raw: string, kind: "narration" | "action"): string | null {
  if (typeof raw !== "string") return null
  const decoded = kind === "narration" ? decodeNarrationMessage(raw).narration : raw
  const text = clean(decoded).replace(/\n{3,}/g, "\n\n")
  if (!text || DEBUG_TEXT.test(text)) return null
  return text
}

export function buildStorybook(input: {
  title: string
  messages: readonly StorybookMessage[] | null | undefined
}): Storybook {
  const title = (typeof input?.title === "string" ? input.title : "").trim().slice(0, 120) || "Eldoria"
  const raw = Array.isArray(input?.messages) ? input.messages.slice(-CHAPTER_SCAN_CAP) : []
  const seen = new Set<string>()
  const buckets = new Map<number, StorybookEntry[]>()
  let turns = 0
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    if (typeof item.id !== "string" || !item.id || seen.has(item.id)) continue
    if (typeof item.eventType !== "string" || typeof item.message !== "string") continue
    seen.add(item.id)
    if (item.eventType === "player_action") turns += 1
    if (item.eventType !== "narration" && item.eventType !== "player_action") continue
    const kind = item.eventType === "narration" ? "narration" : "action"
    const text = formatStorybookProse(item.message, kind)
    if (!text) continue
    const number = storyChapterNumber(turns)
    const list = buckets.get(number) ?? []
    list.push({ id: item.id, kind, text })
    buckets.set(number, list)
  }
  const chapters: StorybookChapter[] = [...buckets.keys()]
    .sort((a, b) => a - b)
    .map((number) => {
      const entries = buckets.get(number) ?? []
      const wordCount = entries.reduce((sum, entry) => sum + countWords(entry.text), 0)
      return { number, title: `Chapter ${number}`, entries, wordCount }
    })
  const wordCount = chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0)
  return { title, chapters, wordCount, readingMinutes: readingMinutes(wordCount) }
}
```

The debug regular expression is the leak filter. It is allowed in this game module. Do not paste it into the three guides files.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/storybook-reader.test.ts tests/game/chapter-timeline.test.ts`

Expected: PASS. The existing timeline test still puts the 10th turn in Chapter 1 and the 11th in Chapter 2.

- [ ] **Step 5: Commit**

```bash
git add lib/game/chapter-timeline.ts lib/game/storybook-reader.ts tests/game/storybook-reader.test.ts
git commit -m "feat: group storybook chapters with the timeline turn counter"
```

---

### Task 2: Storybook sheet and print CSS

**Files:**
- Create: `components/hud/storybook-reader-modal.tsx`
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/hud/character-sheet.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Modify: `app/globals.css`
- Test: `tests/game/storybook-reader-markup.test.ts`

**Interfaces:**
- Consumes: `buildStorybook` and `StorybookMessage` from Task 1. `Sheet`, `SheetContent`, `SheetHeader`, `SheetTitle` from `@/components/ui/sheet`. `timelineMessages` already on `GameBoard`.
- Produces: `StorybookReaderModal` props `{ open: boolean; onOpenChange: (open: boolean) => void; title: string; messages: readonly StorybookMessage[] }`. Optional `onOpenStorybook?: () => void` on `JournalPanel`, `CharacterSheet`, `GameSidebarProps`, and `MobileDrawerContentProps`.

- [ ] **Step 1: Write the failing test**

Create `tests/game/storybook-reader-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("storybook reader markup", () => {
  it("opens one 100dvh sheet from the journal and the export stack", () => {
    const journal = read("components/hud/journal-panel.tsx")
    const sheet = read("components/hud/character-sheet.tsx")
    const board = read("components/game-board.tsx")
    const modal = read("components/hud/storybook-reader-modal.tsx")
    expect(journal).toMatch(/Read as Book/)
    expect(journal).toMatch(/onOpenStorybook/)
    expect(journal).not.toMatch(/StorybookReaderModal/)
    expect(sheet).toMatch(/Read as Book/)
    expect(sheet.indexOf("Download HTML Book")).toBeLessThan(sheet.indexOf("Read as Book"))
    expect(sheet.indexOf("Read as Book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
    expect(board.match(/<StorybookReaderModal/g)).toHaveLength(1)
    expect(board.match(/onOpenStorybook=/g)?.length).toBeGreaterThanOrEqual(2)
    expect(read("components/game/game-sidebar.tsx")).toMatch(/onOpenStorybook=/)
    expect(read("components/game/mobile-drawer-content.tsx")).toMatch(/onOpenStorybook=/)
    expect(modal).toMatch(/h-\[100dvh\]/)
    expect(modal).toMatch(/max-h-\[100dvh\]/)
    expect(modal).toMatch(/id="storybook-print"/)
    expect(modal).toMatch(/window\.print\(\)/)
    expect(modal).toMatch(/Print \/ Save PDF/)
    expect(modal).toMatch(/data-storybook-face/)
    expect(modal).toMatch(/data-storybook-size/)
    expect(modal).toMatch(/storybook-chapter-/)
    expect(modal).toMatch(/storybook-no-print/)
    expect(modal).toMatch(/min-h-11/)
    expect(modal).not.toMatch(/playerNotes|StoryMemory/)
    expect(modal).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|overflow-x-auto/)
  })

  it("prints only the open book, in black serif on white", () => {
    const css = read("app/globals.css")
    const printAt = css.indexOf("@media print")
    expect(printAt).toBeGreaterThan(0)
    const print = css.slice(printAt)
    expect(print).toMatch(/body:has\(#storybook-print\)/)
    expect(print).toMatch(/visibility:\s*hidden/)
    expect(print).toMatch(/#storybook-print/)
    expect(print).toMatch(/background:\s*#fff !important/)
    expect(print).toMatch(/color:\s*#111 !important/)
    expect(print).toMatch(/Georgia/)
    expect(print).toMatch(/\.storybook-no-print/)
    expect(print).toMatch(/display:\s*none !important/)
    expect(print).toMatch(/\[data-slot="sheet-content"\]/)
    expect(print).toMatch(/position:\s*static !important/)
    expect(print).toMatch(/overflow:\s*visible !important/)
    expect(css.slice(0, printAt)).not.toMatch(/visibility:\s*hidden/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/storybook-reader-markup.test.ts`

Expected: FAIL because the modal file and the print block are missing.

- [ ] **Step 3: Write the minimal implementation**

Append the screen type rules and the print block from **Print isolation** to the end of `app/globals.css`.

Create `components/hud/storybook-reader-modal.tsx`:

```tsx
"use client"

import { useMemo, useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { buildStorybook, type StorybookMessage } from "@/lib/game/storybook-reader"

export function StorybookReaderModal({
  open,
  onOpenChange,
  title,
  messages,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  messages: readonly StorybookMessage[]
}) {
  const [face, setFace] = useState<"serif" | "sans">("serif")
  const [size, setSize] = useState<"comfortable" | "large">("comfortable")
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const book = useMemo(() => buildStorybook({ title, messages }), [title, messages])

  function jump(number: number) {
    document.getElementById(`storybook-chapter-${number}`)?.scrollIntoView({ block: "start" })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-full flex-col overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="storybook-no-print px-4">
          <SheetTitle>Storybook</SheetTitle>
        </SheetHeader>
        <article
          id="storybook-print"
          className="storybook-surface min-w-0 max-w-full break-words bg-[#241c16] px-4 py-4 text-[#f6f0e6]"
          data-storybook-face={face}
          data-storybook-size={size}
        >
          <div className="storybook-no-print mb-4 flex min-w-0 flex-wrap gap-2">
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Typeface">
              {(["serif", "sans"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={face === id}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
                  onClick={() => setFace(id)}
                >
                  {id === "serif" ? "Serif" : "Sans"}
                </button>
              ))}
            </div>
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Text size">
              {(["comfortable", "large"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={size === id}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
                  onClick={() => setSize(id)}
                >
                  {id === "comfortable" ? "Comfortable" : "Large"}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
              onClick={() => {
                if (typeof window !== "undefined") window.print()
              }}
            >
              Print / Save PDF
            </button>
          </div>
          <h1 className="break-words text-2xl">{book.title}</h1>
          <p className="mt-1 break-words">
            {book.wordCount} words · {book.readingMinutes} min read
          </p>
          <div className="storybook-no-print mt-3">
            <button
              type="button"
              className="inline-flex min-h-11 w-full items-center text-base"
              aria-expanded={chaptersOpen}
              onClick={() => setChaptersOpen((open) => !open)}
            >
              Chapters
            </button>
            {chaptersOpen ? (
              <nav aria-label="Chapters" className="min-w-0">
                {book.chapters.map((chapter) => (
                  <button
                    key={chapter.number}
                    type="button"
                    className="flex min-h-11 w-full items-center text-left text-base break-words"
                    onClick={() => jump(chapter.number)}
                  >
                    {chapter.title}
                  </button>
                ))}
              </nav>
            ) : null}
          </div>
          {book.chapters.length === 0 ? (
            <p className="mt-4">No story pages yet.</p>
          ) : (
            book.chapters.map((chapter) => (
              <section
                key={chapter.number}
                id={`storybook-chapter-${chapter.number}`}
                className="storybook-chapter mt-6 min-w-0"
              >
                <h2 className="break-words">{chapter.title}</h2>
                {chapter.entries.map((entry) => (
                  <p
                    key={entry.id}
                    className={entry.kind === "action" ? "storybook-action mt-3 break-words italic" : "mt-3 break-words"}
                  >
                    {entry.text}
                  </p>
                ))}
              </section>
            ))
          )}
          <button
            type="button"
            className="storybook-no-print mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border text-base"
            onClick={() => onOpenChange(false)}
          >
            Close
          </button>
        </article>
      </SheetContent>
    </Sheet>
  )
}
```

`ChapterTimelineMessage` is assignable to `StorybookMessage` (`eventType` is a string union, `message` and `id` are strings). Pass `timelineMessages` straight through.

In `JournalPanel`'s props, add `onOpenStorybook?: () => void` and destructure it. In the header `flex flex-wrap gap-2` row, after the Chapters button:

```tsx
{onOpenStorybook ? (
  <button
    type="button"
    className="inline-flex min-h-[44px] min-w-[44px] flex-1 items-center justify-center rounded-md border border-border px-2 text-base"
    onClick={onOpenStorybook}
  >
    Read as Book
  </button>
) : null}
```

In `CharacterSheet`, add `onOpenStorybook?: () => void`. After the HTML download anchor and before `<HeroCardShare`:

```tsx
{onOpenStorybook ? (
  <button
    type="button"
    className="inline-flex min-h-[44px] w-full min-w-0 max-w-full items-center justify-center rounded-md border px-3 text-base break-words"
    onClick={onOpenStorybook}
  >
    Read as Book
  </button>
) : null}
```

Add `onOpenStorybook?: () => void` to `GameSidebarProps` and `MobileDrawerContentProps`. Pass it into both `CharacterSheet` and `JournalPanel` in each file.

In `GameBoard`, next to `guideOpen`:

```tsx
const [storybookOpen, setStorybookOpen] = useState(false)
```

Import `StorybookReaderModal` and `AmbienceHost` (the host file arrives in Task 4; add the import in Task 4 if you want this task to typecheck alone). Mount once, directly after `<QuickReferenceModal ... />`:

```tsx
<StorybookReaderModal
  open={storybookOpen}
  onOpenChange={setStorybookOpen}
  title={initialSession.name || "Eldoria"}
  messages={timelineMessages}
/>
```

Pass `onOpenStorybook={() => setStorybookOpen(true)}` to `<GameSidebar` and to `<MobileDrawerContent`. Do not render the modal inside either child.

Do not use `@/components/ui/button` for these controls.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/storybook-reader-markup.test.ts tests/game/story-export-html.test.ts tests/game/journal-panel-markup.test.ts`

Expected: PASS. If Task 4 is not done yet, omit the `AmbienceHost` import so this task still typechecks. Task 4 adds that import.

- [ ] **Step 5: Commit**

```bash
git add app/globals.css components/hud/storybook-reader-modal.tsx components/hud/journal-panel.tsx components/hud/character-sheet.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/storybook-reader-markup.test.ts
git commit -m "feat: add a distraction-free storybook reader with print CSS"
```

---

### Task 3: Procedural ambience engine

**Files:**
- Create: `lib/audio/ambience.ts`
- Test: `tests/audio/ambience.test.ts`

**Interfaces:**
- Consumes: nothing from Tasks 1–2. Does not import `lib/audio/sfx.ts`.
- Produces: the ambience exports in **Data shapes**. `useAmbience` in Task 4 is the only UI caller of `startAmbience`.

- [ ] **Step 1: Write the failing test**

Create `tests/audio/ambience.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  AMBIENCE_RECIPES,
  DEFAULT_AMBIENCE_PREFERENCE,
  fillNoiseChannel,
  parseAmbiencePreference,
  pauseAmbience,
  startAmbience,
} from "@/lib/audio/ambience"

const SCENES = ["hearth", "rain", "forest", "cavern"] as const

describe("ambience recipes", () => {
  it("keeps every bed quiet and slow", () => {
    expect(AMBIENCE_RECIPES.hearth.label).toBe("Tavern Hearth")
    expect(AMBIENCE_RECIPES.rain.label).toBe("Gentle Rain")
    expect(AMBIENCE_RECIPES.forest.label).toBe("Ancient Forest Wind")
    expect(AMBIENCE_RECIPES.cavern.label).toBe("Deep Cavern")
    for (const id of SCENES) {
      const recipe = AMBIENCE_RECIPES[id]
      expect(recipe.peakGain).toBeGreaterThan(0)
      expect(recipe.peakGain).toBeLessThanOrEqual(0.05)
      expect(recipe.lfoFrequency).toBeGreaterThan(0)
      expect(recipe.lfoFrequency).toBeLessThanOrEqual(0.2)
      expect(recipe.lfoDepth).toBeGreaterThan(0)
      expect(recipe.filterFrequency).toBeGreaterThan(40)
      expect(["lowpass", "bandpass"]).toContain(recipe.filterType)
      expect(["white", "brown"]).toContain(recipe.noiseColor)
    }
  })

  it("builds finite noise and a smoother brown bed", () => {
    const white = new Float32Array(4000)
    const brown = new Float32Array(4000)
    fillNoiseChannel(white, "white", 1)
    fillNoiseChannel(brown, "brown", 1)
    const rough = (data: Float32Array) => {
      let sum = 0
      for (let i = 1; i < data.length; i++) sum += Math.abs(data[i]! - data[i - 1]!)
      return sum / (data.length - 1)
    }
    for (const sample of white) {
      expect(Number.isFinite(sample)).toBe(true)
      expect(Math.abs(sample)).toBeLessThanOrEqual(1)
    }
    for (const sample of brown) expect(Number.isFinite(sample)).toBe(true)
    expect(rough(brown)).toBeLessThan(rough(white))
  })

  it("parses a saved scene and never restores playback", () => {
    expect(parseAmbiencePreference(null)).toEqual(DEFAULT_AMBIENCE_PREFERENCE)
    expect(parseAmbiencePreference("nope")).toEqual(DEFAULT_AMBIENCE_PREFERENCE)
    expect(parseAmbiencePreference(JSON.stringify({ scene: "rain", volume: 12, playing: true }))).toEqual({
      scene: "rain",
      volume: 12,
    })
    expect(parseAmbiencePreference(JSON.stringify({ scene: "thunder", volume: 400 }))).toEqual({
      scene: "off",
      volume: 100,
    })
    expect(parseAmbiencePreference(JSON.stringify({ scene: "hearth", volume: -4 }))).toEqual({
      scene: "hearth",
      volume: 0,
    })
    expect(startAmbience("hearth")).toBe("unavailable")
    expect(() => pauseAmbience()).not.toThrow()
  })

  it("keeps the graph local and the resume path out of the visibility handler", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "lib/audio/ambience.ts"), "utf8")
    expect(src).not.toMatch(/\.mp3|\.wav|\.ogg|\.m4a|fetch\(|new Audio\(/)
    expect(src).toMatch(/webkitAudioContext/)
    expect(src).toMatch(/linearRampToValueAtTime/)
    expect(src).toMatch(/visibilitychange/)
    expect(src).toMatch(/lfoGain\.connect\(filter\.frequency\)/)
    expect(src).not.toMatch(/lfo\.connect\(ctx\.destination\)|lfo\.connect\(master\)/)
    const bodyStart = src.indexOf("function onVisibility")
    const bodyEnd = src.indexOf("}", bodyStart)
    const handler = src.slice(bodyStart, bodyEnd)
    expect(handler).not.toMatch(/resume\(|startAmbience|webkitAudioContext|new Ctor/)
    expect(src).toMatch(/export function startAmbience/)
    expect(src).not.toMatch(/useEffect/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/audio/ambience.test.ts`

Expected: FAIL because `@/lib/audio/ambience` does not exist.

- [ ] **Step 3: Write the minimal implementation**

Create `lib/audio/ambience.ts` with the recipes, the pure helpers, and the graph. Keep `export function disposeAmbience` spelled exactly that way so the source test can slice the visibility handler. `onVisibility` must be a `function` declaration that appears before `disposeAmbience`. `function startAmbience` must be the first function that mentions `AudioContext`.

```ts
export type AmbienceScene = "off" | "hearth" | "rain" | "forest" | "cavern"

export interface AmbienceRecipe {
  id: Exclude<AmbienceScene, "off">
  label: string
  filterType: BiquadFilterType
  filterFrequency: number
  filterQ: number
  lfoFrequency: number
  lfoDepth: number
  peakGain: number
  noiseColor: "white" | "brown"
}

export interface AmbiencePreference {
  scene: AmbienceScene
  volume: number
}

export interface AmbienceSnapshot {
  scene: AmbienceScene
  volume: number
  playing: boolean
}

export const AMBIENCE_PREFS_KEY = "eldoria_ambience"
export const AMBIENCE_RAMP_SECONDS = 0.12

export const DEFAULT_AMBIENCE_PREFERENCE: AmbiencePreference = { scene: "off", volume: 40 }

export const AMBIENCE_RECIPES: Record<Exclude<AmbienceScene, "off">, AmbienceRecipe> = {
  hearth: {
    id: "hearth",
    label: "Tavern Hearth",
    filterType: "lowpass",
    filterFrequency: 280,
    filterQ: 0.7,
    lfoFrequency: 0.08,
    lfoDepth: 40,
    peakGain: 0.04,
    noiseColor: "brown",
  },
  rain: {
    id: "rain",
    label: "Gentle Rain",
    filterType: "bandpass",
    filterFrequency: 1200,
    filterQ: 0.4,
    lfoFrequency: 0.15,
    lfoDepth: 80,
    peakGain: 0.035,
    noiseColor: "white",
  },
  forest: {
    id: "forest",
    label: "Ancient Forest Wind",
    filterType: "lowpass",
    filterFrequency: 600,
    filterQ: 0.5,
    lfoFrequency: 0.05,
    lfoDepth: 120,
    peakGain: 0.04,
    noiseColor: "brown",
  },
  cavern: {
    id: "cavern",
    label: "Deep Cavern",
    filterType: "lowpass",
    filterFrequency: 140,
    filterQ: 0.9,
    lfoFrequency: 0.03,
    lfoDepth: 20,
    peakGain: 0.045,
    noiseColor: "brown",
  },
}

const SCENES = new Set<AmbienceScene>(["off", "hearth", "rain", "forest", "cavern"])

export function parseAmbiencePreference(raw: string | null): AmbiencePreference {
  if (!raw) return { ...DEFAULT_AMBIENCE_PREFERENCE }
  try {
    const parsed = JSON.parse(raw) as Partial<AmbiencePreference>
    const scene = SCENES.has(parsed.scene as AmbienceScene)
      ? (parsed.scene as AmbienceScene)
      : DEFAULT_AMBIENCE_PREFERENCE.scene
    const volume = clampVolume(parsed.volume)
    return { scene, volume }
  } catch {
    return { ...DEFAULT_AMBIENCE_PREFERENCE }
  }
}

function clampVolume(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(number)) return DEFAULT_AMBIENCE_PREFERENCE.volume
  return Math.min(100, Math.max(0, Math.round(number)))
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function fillNoiseChannel(data: Float32Array, color: "white" | "brown", seed = 1): void {
  const rand = mulberry32(seed)
  let brown = 0
  for (let i = 0; i < data.length; i++) {
    const white = rand() * 2 - 1
    if (color === "white") {
      data[i] = white * 0.4
    } else {
      brown = Math.max(-1, Math.min(1, brown + white * 0.02))
      data[i] = brown * 0.6
    }
  }
}

type Listener = (snap: AmbienceSnapshot) => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let source: AudioBufferSourceNode | null = null
let filter: BiquadFilterNode | null = null
let lfo: OscillatorNode | null = null
let lfoGain: GainNode | null = null
let scene: AmbienceScene = "off"
let volume = DEFAULT_AMBIENCE_PREFERENCE.volume
let playing = false
let hosts = 0
let generation = 0
let visibilityBound = false
const listeners = new Set<Listener>()

export function ambienceSnapshot(): AmbienceSnapshot {
  return { scene, volume, playing }
}

function emit(): void {
  const snap = ambienceSnapshot()
  for (const listener of listeners) listener(snap)
}

export function subscribeAmbience(listener: Listener): () => void {
  listeners.add(listener)
  listener(ambienceSnapshot())
  return () => listeners.delete(listener)
}

export function hydrateAmbiencePreference(pref: AmbiencePreference): void {
  const next = parseAmbiencePreference(JSON.stringify({ scene: pref.scene, volume: pref.volume }))
  volume = next.volume
  if (playing) {
    rampMaster(audibleGain())
    emit()
    return
  }
  scene = next.scene
  emit()
}

function audibleGain(): number {
  if (scene === "off" || !playing) return 0
  return AMBIENCE_RECIPES[scene].peakGain * (volume / 100)
}

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null
  const webkit = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  return window.AudioContext ?? webkit ?? null
}

function rampMaster(to: number): void {
  if (!ctx || !master) return
  const now = ctx.currentTime
  const current = master.gain.value
  master.gain.cancelScheduledValues(now)
  master.gain.setValueAtTime(current, now)
  master.gain.linearRampToValueAtTime(Math.max(0, to), now + AMBIENCE_RAMP_SECONDS)
}

function stopNodes(): void {
  try {
    source?.stop()
  } catch {
    /* already stopped */
  }
  try {
    lfo?.stop()
  } catch {
    /* already stopped */
  }
  source?.disconnect()
  filter?.disconnect()
  lfo?.disconnect()
  lfoGain?.disconnect()
  source = null
  filter = null
  lfo = null
  lfoGain = null
}

function ensureContext(): AudioContext | null {
  const Ctor = audioCtor()
  if (!Ctor) return null
  try {
    if (!ctx || ctx.state === "closed") {
      ctx = new Ctor()
      master = ctx.createGain()
      master.gain.value = 0
      master.connect(ctx.destination)
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {})
    return ctx
  } catch {
    ctx = null
    master = null
    return null
  }
}

function buildGraph(next: Exclude<AmbienceScene, "off">): void {
  if (!ctx || !master) return
  stopNodes()
  const recipe = AMBIENCE_RECIPES[next]
  const audio = ctx
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  fillNoiseChannel(buffer.getChannelData(0), recipe.noiseColor, 1)
  source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  filter = audio.createBiquadFilter()
  filter.type = recipe.filterType
  filter.frequency.value = recipe.filterFrequency
  filter.Q.value = recipe.filterQ
  lfo = audio.createOscillator()
  lfo.frequency.value = recipe.lfoFrequency
  lfoGain = audio.createGain()
  lfoGain.gain.value = recipe.lfoDepth
  lfo.connect(lfoGain)
  lfoGain.connect(filter.frequency)
  source.connect(filter)
  filter.connect(master)
  source.start()
  lfo.start()
}

function onVisibility(): void {
  if (typeof document === "undefined") return
  if (document.visibilityState === "hidden") pauseAmbience()
}

function bindVisibility(): void {
  if (visibilityBound || typeof document === "undefined") return
  document.addEventListener("visibilitychange", onVisibility)
  visibilityBound = true
}

function unbindVisibility(): void {
  if (!visibilityBound || typeof document === "undefined") return
  document.removeEventListener("visibilitychange", onVisibility)
  visibilityBound = false
}

export function startAmbience(next: Exclude<AmbienceScene, "off">): "playing" | "unavailable" {
  generation += 1
  const audio = ensureContext()
  if (!audio || !master) return "unavailable"
  try {
    const now = audio.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(0, now)
    scene = next
    playing = true
    buildGraph(next)
    rampMaster(audibleGain())
    bindVisibility()
    emit()
    return "playing"
  } catch {
    playing = false
    emit()
    return "unavailable"
  }
}

export function pauseAmbience(): void {
  const token = ++generation
  playing = false
  rampMaster(0)
  emit()
  if (typeof window === "undefined") {
    stopNodes()
    return
  }
  window.setTimeout(() => {
    if (token !== generation) return
    stopNodes()
  }, AMBIENCE_RAMP_SECONDS * 1000 + 20)
}

export function setAmbienceVolume(next: number): void {
  volume = clampVolume(next)
  if (playing) rampMaster(audibleGain())
  emit()
}

export function disposeAmbience(): void {
  generation += 1
  playing = false
  stopNodes()
  unbindVisibility()
  try {
    void ctx?.close()
  } catch {
    /* already closed */
  }
  ctx = null
  master = null
  emit()
}

export function retainAmbienceHost(): () => void {
  hosts += 1
  return () => {
    hosts -= 1
    if (hosts <= 0) {
      hosts = 0
      disposeAmbience()
    }
  }
}
```

`onVisibility` stays a single brace block so the source test can slice from `function onVisibility` to the first `}`. That body calls `pauseAmbience` only. `resume(` lives in `ensureContext`, which `startAmbience` calls from the click. Do not call `resume`, `startAmbience`, or `audioCtor` from `onVisibility`. `startAmbience` sets master gain to `0` with `setValueAtTime` before `buildGraph`, then `rampMaster` brings it up, so a scene change does not click.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/audio/ambience.test.ts tests/audio/sfx.test.ts`

Expected: PASS. `startAmbience("hearth")` returns `"unavailable"` under Vitest because there is no `window`.

- [ ] **Step 5: Commit**

```bash
git add lib/audio/ambience.ts tests/audio/ambience.test.ts
git commit -m "feat: add a muted-by-default procedural ambience engine"
```

---

### Task 4: Ambience picker in Reading Comfort

**Files:**
- Create: `hooks/useAmbience.ts`
- Create: `components/hud/ambience-host.tsx`
- Modify: `components/hud/reading-comfort.tsx`
- Modify: `components/game-board.tsx`
- Test: `tests/audio/ambience-markup.test.ts`

**Interfaces:**
- Consumes: `AMBIENCE_PREFS_KEY`, `AMBIENCE_RECIPES`, `load` via `parseAmbiencePreference`, `hydrateAmbiencePreference`, `startAmbience`, `pauseAmbience`, `setAmbienceVolume`, `retainAmbienceHost`, `subscribeAmbience`, `ambienceSnapshot` from Task 3.
- Produces: `useAmbience()` returning `{ scene, volume, playing, chooseScene, setVolume }`. `AmbienceHost` renders `null`.

Also add storage helpers in `lib/audio/ambience.ts` if they are not there yet:

```ts
export function loadAmbiencePreference(storage: { getItem(key: string): string | null } | null): AmbiencePreference {
  try {
    return parseAmbiencePreference(storage ? storage.getItem(AMBIENCE_PREFS_KEY) : null)
  } catch {
    return { ...DEFAULT_AMBIENCE_PREFERENCE }
  }
}

export function saveAmbiencePreference(
  storage: { setItem(key: string, value: string): void } | null,
  pref: AmbiencePreference,
): void {
  if (!storage) return
  try {
    const next = parseAmbiencePreference(JSON.stringify(pref))
    storage.setItem(AMBIENCE_PREFS_KEY, JSON.stringify({ scene: next.scene, volume: next.volume }))
  } catch {
    /* private mode */
  }
}
```

`saveAmbiencePreference` writes only `scene` and `volume`.

- [ ] **Step 1: Write the failing test**

Create `tests/audio/ambience-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("ambience markup", () => {
  it("puts the picker in reading comfort and keeps it off the story page", () => {
    const comfort = read("components/hud/reading-comfort.tsx")
    expect(comfort).toMatch(/Tavern Hearth/)
    expect(comfort).toMatch(/Gentle Rain/)
    expect(comfort).toMatch(/Ancient Forest Wind/)
    expect(comfort).toMatch(/Deep Cavern/)
    expect(comfort).toMatch(/type="range"/)
    expect(comfort).toMatch(/min=\{0\}/)
    expect(comfort).toMatch(/max=\{100\}/)
    expect(comfort).toMatch(/min-h-11/)
    expect(comfort).toMatch(/chooseScene/)
    expect(comfort).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(read("components/hud/narration-panel.tsx")).not.toMatch(/ambience|Ambience/)
    expect(read("components/game-board.tsx").match(/<AmbienceHost \/>/g)).toHaveLength(1)
  })

  it("does not start audio from an effect", () => {
    const hook = read("hooks/useAmbience.ts")
    expect(hook).toMatch(/retainAmbienceHost/)
    expect(hook).toMatch(/hydrateAmbiencePreference/)
    expect(hook).not.toMatch(/useEffect\(\(\) => \{\s*startAmbience/)
    const effect = hook.slice(hook.indexOf("useEffect"), hook.indexOf("const chooseScene"))
    expect(effect).not.toMatch(/startAmbience|audioCtor|\.resume\(/)
    expect(read("components/hud/ambience-host.tsx")).toMatch(/useAmbience/)
    expect(read("lib/game/reader-preferences.ts")).not.toMatch(/ambience/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/audio/ambience-markup.test.ts`

Expected: FAIL because the hook and the host do not exist.

- [ ] **Step 3: Write the minimal implementation**

Create `hooks/useAmbience.ts`:

```ts
"use client"

import { useCallback, useEffect, useState } from "react"
import {
  AMBIENCE_RECIPES,
  ambienceSnapshot,
  hydrateAmbiencePreference,
  loadAmbiencePreference,
  pauseAmbience,
  retainAmbienceHost,
  saveAmbiencePreference,
  setAmbienceVolume,
  startAmbience,
  subscribeAmbience,
  type AmbienceScene,
  type AmbienceSnapshot,
} from "@/lib/audio/ambience"

export function useAmbience() {
  const [snap, setSnap] = useState<AmbienceSnapshot>(() => ambienceSnapshot())

  useEffect(() => {
    const release = retainAmbienceHost()
    const stored = loadAmbiencePreference(typeof window === "undefined" ? null : window.localStorage)
    hydrateAmbiencePreference(stored)
    setSnap(ambienceSnapshot())
    const unsubscribe = subscribeAmbience(setSnap)
    return () => {
      unsubscribe()
      release()
    }
  }, [])

  const chooseScene = useCallback((next: AmbienceScene) => {
    const current = ambienceSnapshot()
    const pref = { scene: next, volume: current.volume }
    saveAmbiencePreference(window.localStorage, pref)
    if (next === "off") {
      pauseAmbience()
      hydrateAmbiencePreference(pref)
      return
    }
    hydrateAmbiencePreference(pref)
    startAmbience(next)
  }, [])

  const setVolume = useCallback((next: number) => {
    setAmbienceVolume(next)
    const current = ambienceSnapshot()
    saveAmbiencePreference(window.localStorage, { scene: current.scene, volume: current.volume })
  }, [])

  return { ...snap, chooseScene, setVolume, recipes: AMBIENCE_RECIPES }
}
```

The effect must not call `startAmbience`. `chooseScene` is the gesture path. Place `const chooseScene` after the effect so the markup test's slice stays accurate.

Create `components/hud/ambience-host.tsx`:

```tsx
"use client"

import { useAmbience } from "@/hooks/useAmbience"

export function AmbienceHost() {
  useAmbience()
  return null
}
```

In `ReadingComfort`, import `useAmbience` and `AmbienceScene`. Inside the component:

```tsx
const ambience = useAmbience()
```

After the sound-effects hint paragraph, still inside the outer `space-y-4` div:

```tsx
<div className="space-y-2">
  <span className="text-xs font-medium text-muted-foreground" id="reader-ambience-label">
    Ambience
  </span>
  <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-labelledby="reader-ambience-label">
    <button
      type="button"
      aria-pressed={ambience.scene === "off"}
      className={cn(
        "inline-flex min-h-11 items-center rounded-lg border px-3 text-base break-words",
        ambience.scene === "off" ? "border-primary bg-primary/10 text-primary" : "border-border",
      )}
      onClick={() => ambience.chooseScene("off")}
    >
      Off
    </button>
    {(Object.keys(ambience.recipes) as Exclude<AmbienceScene, "off">[]).map((id) => (
      <button
        key={id}
        type="button"
        aria-pressed={ambience.scene === id}
        className={cn(
          "inline-flex min-h-11 items-center rounded-lg border px-3 text-base break-words",
          ambience.scene === id ? "border-primary bg-primary/10 text-primary" : "border-border",
        )}
        onClick={() => ambience.chooseScene(id)}
      >
        {ambience.recipes[id].label}
      </button>
    ))}
  </div>
  <label className="block min-h-11 min-w-0 text-base" htmlFor="reader-ambience-volume">
    Volume
    <input
      id="reader-ambience-volume"
      type="range"
      min={0}
      max={100}
      step={1}
      value={ambience.volume}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={ambience.volume}
      className="block h-11 w-full max-w-full"
      onChange={(event) => ambience.setVolume(Number(event.target.value))}
    />
  </label>
  <p className="text-xs text-muted-foreground break-words">
    {ambience.playing
      ? "Playing quietly. It pauses if you leave this tab."
      : "Tap a sound to play. A reload stays silent until you tap again."}
  </p>
</div>
```

`Object.keys` order for this object is hearth, rain, forest, cavern because that is the literal order. The labels come from the recipes, so the source contains "Tavern Hearth", "Gentle Rain", "Ancient Forest Wind", and "Deep Cavern".

In `GameBoard`, import `AmbienceHost` and render `<AmbienceHost />` once, next to `StorybookReaderModal`. Do not render it inside the settings sheet.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/audio/ambience-markup.test.ts tests/audio/ambience.test.ts tests/game/reading-comfort-markup.test.ts tests/game/reader-preferences.test.ts`

Expected: PASS. The reading-comfort markup test still finds `Sound effects` and `data-reader-size`.

- [ ] **Step 5: Commit**

```bash
git add lib/audio/ambience.ts hooks/useAmbience.ts components/hud/ambience-host.tsx components/hud/reading-comfort.tsx components/game-board.tsx tests/audio/ambience-markup.test.ts
git commit -m "feat: add an opt-in ambience picker to reading comfort"
```

---

### Task 5: Guides catalog and JSON-LD

**Files:**
- Create: `lib/seo/guides-directory.ts`
- Modify: `lib/seo/json-ld.ts`
- Test: `tests/seo/guides-directory.test.ts`

**Interfaces:**
- Consumes: `PLAY_LANDINGS` from `@/lib/seo/play-landings`. `serializeJsonLd` is unchanged.
- Produces: `guideThemeLabel`, `guideDirectoryCards`, `guideDirectoryFilters`, `filterGuideDirectory`, `GuideDirectoryCard`, `GuideDirectoryFilter`, `guidesCollectionJsonLd`, `guidesItemListJsonLd`, `guidesBreadcrumbJsonLd`.

- [ ] **Step 1: Write the failing test**

Create `tests/seo/guides-directory.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import {
  guidesBreadcrumbJsonLd,
  guidesCollectionJsonLd,
  guidesItemListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/json-ld"
import {
  filterGuideDirectory,
  guideDirectoryCards,
  guideDirectoryFilters,
  guideThemeLabel,
} from "@/lib/seo/guides-directory"

describe("guides directory", () => {
  it("copies the play catalog in file order and does not rewrite the lede", () => {
    expect(guideThemeLabel("Fantasy Romance RPG — Eldoria")).toBe("Fantasy Romance")
    expect(guideThemeLabel("Co-op RPG Online — Eldoria")).toBe("Co-op RPG Online")
    const cards = guideDirectoryCards()
    expect(cards.map((card) => card.slug)).toEqual(PLAY_LANDINGS.map((page) => page.slug))
    for (const [index, card] of cards.entries()) {
      const page = PLAY_LANDINGS[index]!
      expect(card.title).toBe(page.heading)
      expect(card.summary).toBe(page.lede)
      expect(card.themeId).toBe(page.slug)
      expect(card.themeLabel).toBe(guideThemeLabel(page.title))
      expect(card.guideHref).toBe(page.path)
      expect(card.playHref).toBe(`/?scenario=${page.scenarioId}`)
      expect(card.playLabel).toBe(page.playLabel)
      expect(card.summary).not.toBe(page.points[0])
    }
  })

  it("builds All Guides plus one pill per landing, in file order", () => {
    const filters = guideDirectoryFilters()
    expect(filters[0]).toEqual({ id: "all", label: "All Guides" })
    expect(filters.slice(1).map((filter) => filter.id)).toEqual(PLAY_LANDINGS.map((page) => page.slug))
    expect(filters.slice(1).map((filter) => filter.label)).toEqual([
      "Fantasy Romance",
      "Solo Tabletop",
      "Gothic Romance",
      "Cozy Fantasy",
      "Dark Fantasy",
      "Co-op RPG Online",
    ])
    const cards = guideDirectoryCards()
    expect(filterGuideDirectory(cards, "all")).toHaveLength(6)
    expect(filterGuideDirectory(cards, "nope")).toHaveLength(6)
    expect(filterGuideDirectory(cards, "cozy-fantasy").map((card) => card.slug)).toEqual(["cozy-fantasy"])
  })

  it("emits collection, item list, and breadcrumb JSON-LD for /guides", () => {
    const origin = "https://eldoria.app"
    const cards = guideDirectoryCards()
    const collection = guidesCollectionJsonLd({
      origin,
      name: "Playstyle guides — Eldoria",
      description: "Choose a free Eldoria playstyle and start that story in the browser.",
    })
    expect(collection["@type"]).toBe("CollectionPage")
    expect(collection.url).toBe(`${origin}/guides`)
    const list = guidesItemListJsonLd({ origin, cards })
    expect(list["@type"]).toBe("ItemList")
    expect(list.itemListElement).toHaveLength(6)
    expect(list.itemListElement[0]).toMatchObject({
      position: 1,
      name: cards[0]?.title,
      url: `${origin}${cards[0]?.guideHref}`,
    })
    const crumb = guidesBreadcrumbJsonLd({ origin })
    expect(crumb.itemListElement.map((item) => item.name)).toEqual(["Eldoria", "Guides"])
    expect(crumb.itemListElement[1]?.item).toBe(`${origin}/guides`)
    const raw = serializeJsonLd(collection)
    expect(raw).not.toContain("</")
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/seo/guides-directory.test.ts`

Expected: FAIL because the module and the JSON-LD functions are missing.

- [ ] **Step 3: Write the minimal implementation**

Create `lib/seo/guides-directory.ts`:

```ts
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"

export interface GuideDirectoryCard {
  slug: string
  title: string
  summary: string
  themeId: string
  themeLabel: string
  guideHref: string
  playHref: string
  playLabel: string
}

export interface GuideDirectoryFilter {
  id: string
  label: string
}

export function guideThemeLabel(title: string): string {
  const head = title.split(" — ")[0]?.trim() ?? ""
  const stripped = head.replace(/ RPG$/, "")
  return stripped || title.trim()
}

export function guideDirectoryCards(): readonly GuideDirectoryCard[] {
  return PLAY_LANDINGS.map((page) => ({
    slug: page.slug,
    title: page.heading,
    summary: page.lede,
    themeId: page.slug,
    themeLabel: guideThemeLabel(page.title),
    guideHref: page.path,
    playHref: `/?scenario=${page.scenarioId}`,
    playLabel: page.playLabel,
  }))
}

export function guideDirectoryFilters(
  cards: readonly GuideDirectoryCard[] = guideDirectoryCards(),
): readonly GuideDirectoryFilter[] {
  const seen = new Set<string>()
  const filters: GuideDirectoryFilter[] = [{ id: "all", label: "All Guides" }]
  for (const card of cards) {
    if (seen.has(card.themeId)) continue
    seen.add(card.themeId)
    filters.push({ id: card.themeId, label: card.themeLabel })
  }
  return filters
}

export function filterGuideDirectory(
  cards: readonly GuideDirectoryCard[],
  filterId: string,
): readonly GuideDirectoryCard[] {
  if (filterId === "all" || !cards.some((card) => card.themeId === filterId)) return [...cards]
  return cards.filter((card) => card.themeId === filterId)
}
```

Add these functions to `lib/seo/json-ld.ts` after `worldsBreadcrumbJsonLd`. Do not change the worlds functions.

```ts
export function guidesCollectionJsonLd(input: { origin: string; name: string; description: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CollectionPage" as const,
    name: input.name,
    description: input.description,
    url: `${origin}/guides`,
    isPartOf: { "@type": "WebSite" as const, name: "Eldoria", url: origin },
  }
}

export function guidesItemListJsonLd(input: {
  origin: string
  cards: readonly { title: string; guideHref: string }[]
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "ItemList" as const,
    itemListElement: input.cards.map((card, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: card.title,
      url: `${origin}${card.guideHref}`,
    })),
  }
}

export function guidesBreadcrumbJsonLd(input: { origin: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "BreadcrumbList" as const,
    itemListElement: [
      { "@type": "ListItem" as const, position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem" as const, position: 2, name: "Guides", item: `${origin}/guides` },
    ],
  }
}
```

The words that copy-lint bans do not appear in this source. The ledes stay in `play-landings.ts` and are only returned by reference.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/seo/guides-directory.test.ts tests/seo/json-ld.test.ts tests/seo/worlds-directory.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/guides-directory.ts lib/seo/json-ld.ts tests/seo/guides-directory.test.ts
git commit -m "feat: derive the guides catalog from the play landings"
```

---

### Task 6: Guides route, sitemap, footer, and play breadcrumb

**Files:**
- Create: `app/guides/page.tsx`
- Create: `app/guides/guides-directory-client.tsx`
- Modify: `lib/seo/public-routes.ts`
- Modify: `components/legal/site-footer.tsx`
- Modify: `components/marketing/play-landing.tsx`
- Modify: `app/play/[slug]/page.tsx`
- Modify: `tests/seo/public-routes.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/seo/guides-directory-markup.test.ts`

**Interfaces:**
- Consumes: Task 5 cards, filters, and JSON-LD. `publicPageMetadata`, `siteOriginFromEnv`, `PublicShell`, `breadcrumbListJsonLd`, `serializeJsonLd`.
- Produces: the `/guides` route. `PUBLIC_SITEMAP_PATHS` includes `"/guides"` after `"/worlds"`. Footer entry `{ href: "/guides", label: "Guides" }` after Worlds. Play pages link to `/guides`.

- [ ] **Step 1: Write the failing test**

Create `tests/seo/guides-directory-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"
import { allPublicSitemapPaths } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("guides directory markup", () => {
  it("is a static page with filters, guide links, and no horizontal scroll", () => {
    const page = read("app/guides/page.tsx")
    expect(page).toMatch(/publicPageMetadata/)
    expect(page).toMatch(/path:\s*"\/guides"/)
    expect(page).toMatch(/serializeJsonLd/)
    expect(page).toMatch(/guidesCollectionJsonLd/)
    expect(page).toMatch(/guidesItemListJsonLd/)
    expect(page).toMatch(/guidesBreadcrumbJsonLd/)
    expect(page).toMatch(/dynamic = "force-static"/)
    expect(page).not.toMatch(/use client/)
    const client = read("app/guides/guides-directory-client.tsx")
    expect(read("lib/seo/guides-directory.ts")).toMatch(/All Guides/)
    expect(client).toMatch(/aria-pressed/)
    expect(client).toMatch(/min-h-11/)
    expect(client).toMatch(/flex flex-wrap/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/guideHref/)
    expect(client).toMatch(/Read guide/)
    expect(client).toMatch(/playHref/)
    expect(client).toMatch(/href="\/worlds"/)
    expect(client).toMatch(/href="\/faq"/)
    expect(client).toMatch(/href="\/pricing"/)
    expect(client).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(allPublicSitemapPaths()).toContain("/guides")
    expect(read("components/legal/site-footer.tsx")).toMatch(/href: "\/guides", label: "Guides"/)
    expect(read("components/marketing/play-landing.tsx")).toMatch(/href="\/guides"/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/breadcrumbListJsonLd/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/name: "Guides"/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/path: "\/guides"/)
  })
})
```

In `tests/seo/public-routes.test.ts`, insert `"/guides",` in the expected array immediately after `"/worlds",`.

In `tests/lib/copy-lint.test.ts`, add this `it` after the worlds-directory case:

```ts
it("keeps the guides hub free of banned wording", () => {
  const files = [
    "app/guides/page.tsx",
    "app/guides/guides-directory-client.tsx",
    "lib/seo/guides-directory.ts",
  ]
  const banned = /mature|adult|nsfw|erotica|18\+|21\+/i
  for (const rel of files) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(banned)
  }
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/seo/guides-directory-markup.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts`

Expected: FAIL because `app/guides/page.tsx` is missing and the sitemap array does not yet contain `/guides`.

- [ ] **Step 3: Write the minimal implementation**

In `lib/seo/public-routes.ts`, insert `"/guides",` immediately after `"/worlds",`.

In `components/legal/site-footer.tsx`, insert `{ href: "/guides", label: "Guides" },` immediately after the Worlds entry.

Create `app/guides/page.tsx`:

```tsx
import { PublicShell } from "@/components/marketing/public-shell"
import { GuidesDirectoryClient } from "@/app/guides/guides-directory-client"
import {
  guidesBreadcrumbJsonLd,
  guidesCollectionJsonLd,
  guidesItemListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/json-ld"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { guideDirectoryCards, guideDirectoryFilters } from "@/lib/seo/guides-directory"

export const dynamic = "force-static"

const GUIDES_DESCRIPTION = "Choose a free Eldoria playstyle and start that story in the browser."

export const metadata = publicPageMetadata({
  title: "Playstyle guides — Eldoria",
  path: "/guides",
  description: GUIDES_DESCRIPTION,
})

export default function GuidesPage() {
  const origin = siteOriginFromEnv()
  const cards = guideDirectoryCards()
  const filters = guideDirectoryFilters(cards)
  const graph = [
    guidesCollectionJsonLd({
      origin,
      name: "Playstyle guides — Eldoria",
      description: GUIDES_DESCRIPTION,
    }),
    guidesItemListJsonLd({ origin, cards }),
    guidesBreadcrumbJsonLd({ origin }),
  ]
  return (
    <PublicShell title="Guides" kicker="Ways to play">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <GuidesDirectoryClient cards={cards} filters={filters} />
    </PublicShell>
  )
}
```

Create `app/guides/guides-directory-client.tsx`:

```tsx
"use client"

import Link from "next/link"
import { useState } from "react"
import type { GuideDirectoryCard, GuideDirectoryFilter } from "@/lib/seo/guides-directory"
import { filterGuideDirectory } from "@/lib/seo/guides-directory"
import { cn } from "@/lib/utils"

export function GuidesDirectoryClient({
  cards,
  filters,
}: {
  cards: readonly GuideDirectoryCard[]
  filters: readonly GuideDirectoryFilter[]
}) {
  const [active, setActive] = useState("all")
  const visible = filterGuideDirectory(cards, active)

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Playstyle">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={active === filter.id}
            className={cn(
              "min-h-11 break-words rounded-full border px-3 text-base",
              active === filter.id ? "border-primary bg-primary/10" : "border-border",
            )}
            onClick={() => setActive(filter.id)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="min-w-0 space-y-4">
        {visible.length === 0 ? (
          <p className="break-words text-base text-muted-foreground">No guides in this row.</p>
        ) : (
          visible.map((card) => (
            <article key={card.slug} className="min-w-0 max-w-full space-y-1 overflow-x-hidden">
              <h2 className="break-words font-display text-lg text-gilt">{card.title}</h2>
              <p className="break-words text-base text-muted-foreground">{card.summary}</p>
              <div className="flex min-w-0 max-w-full flex-col">
                <Link
                  href={card.guideHref}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-primary hover:underline"
                >
                  Read guide
                </Link>
                <Link
                  href={card.playHref}
                  className="inline-flex min-h-11 max-w-full items-center break-words text-primary hover:underline"
                >
                  {card.playLabel}
                </Link>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="flex min-w-0 flex-wrap gap-4 pt-2">
        <Link href="/worlds" className="inline-flex min-h-11 items-center break-words text-primary hover:underline">
          Worlds
        </Link>
        <Link href="/faq" className="inline-flex min-h-11 items-center break-words text-primary hover:underline">
          FAQ
        </Link>
        <Link href="/pricing" className="inline-flex min-h-11 items-center break-words text-primary hover:underline">
          Pricing
        </Link>
      </div>
    </div>
  )
}
```

In `components/marketing/play-landing.tsx`, before the lede paragraph:

```tsx
<nav aria-label="Breadcrumb" className="min-w-0">
  <Link href="/guides" className="inline-flex min-h-11 items-center break-words text-primary hover:underline">
    Guides
  </Link>
</nav>
```

Add `import Link from "next/link"` if it is not already imported. `PublicShell` is the existing import. `Link` is not imported in this file today.

In `app/play/[slug]/page.tsx`, import `breadcrumbListJsonLd` beside the other JSON-LD imports and add it as the first item of the `jsonLd` array:

```tsx
breadcrumbListJsonLd({
  origin,
  crumbs: [
    { name: "Eldoria", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: page.heading, path: page.path },
  ],
}),
```

Do not edit `tests/seo/play-landings.test.ts`. It checks that each play path is contained and that paths starting with `/play/` are exactly the six landings. `/guides` is outside that prefix.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/seo/guides-directory-markup.test.ts tests/seo/public-routes.test.ts tests/seo/play-landings.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The copy-lint case finds the three files and does not match the banned pattern.

- [ ] **Step 5: Commit**

```bash
git add app/guides/page.tsx app/guides/guides-directory-client.tsx lib/seo/public-routes.ts components/legal/site-footer.tsx components/marketing/play-landing.tsx app/play/[slug]/page.tsx tests/seo/guides-directory-markup.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: publish the PG-13 guides hub"
```

---

### Task 7: Verify the wave

**Files:**
- None new. This task only runs the checks.

**Interfaces:**
- Consumes: Tasks 1–6.
- Produces: a green `pnpm typecheck && pnpm test && pnpm build`.

- [ ] **Step 1: Run the full check**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: exit 0. Coverage thresholds stay at statements 29, branches 20, functions 28, lines 29. Do not add a SQL file. `git status` shows no `scripts/*.sql` and no files under `public/` that are audio.

- [ ] **Step 2: Search the three guides files**

Run: `rg -n -i "mature|adult|nsfw|erotica|18\\+|21\\+" app/guides lib/seo/guides-directory.ts`

Expected: no matches.

- [ ] **Step 3: Commit only if a fix was required**

If Step 1 failed, fix the cause and commit that fix. If it passed, do not create an empty commit.

## Requirement map

| Spec item | Task |
| --- | --- |
| Pure `lib/game/storybook-reader.ts`, timeline buckets, word count, reading time, no notes, no debug | Task 1 |
| 100dvh sheet, Serif/Sans, Comfortable/Large, TOC jump, dark parchment, journal and export buttons | Task 2 |
| `@media print` hides chrome and prints black-on-white book type only while the sheet is open | Task 2 |
| `lib/audio/ambience.ts`, four beds, no files, no network, ramp, separate from dice SFX | Task 3 |
| Off by default, lazy `AudioContext` on tap, pause when hidden, no resume on show, cleanup on session unmount, `localStorage` without autoplay | Tasks 3 and 4 |
| 44px picker and 0–100 volume inside Reading Comfort, not on the narration page | Task 4 |
| `lib/seo/guides-directory.ts` from `PLAY_LANDINGS`, pills, `/guides` page, JSON-LD | Tasks 5 and 6 |
| Sitemap, footer, play-page breadcrumb, copy-lint on the three guides files | Task 6 |
| `$0`, no SQL, no extra LLM call, iPhone Safari 44px / `100dvh` / no focus zoom | Global Constraints |

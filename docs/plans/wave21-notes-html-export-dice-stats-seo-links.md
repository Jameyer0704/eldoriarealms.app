# Wave 21 — Personal Notes, HTML Storybook Export, Dice Luck, and SEO Cross-Linking

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the campaign owner keep a private 2000-character scratchpad, download the same story book as a script-free HTML file, see d20 luck from rolls already loaded in the session, and give every realm and play page a PG-13 block of internal links.

**Architecture:** Three batches, one implementation pass. Batch 1 stores `playerNotes` on the existing `story_memory` JSONB object, writes it through an owner-only server action, and adds `?format=html` beside the current Markdown export. Batch 2 is a pure function over the `GameEvent[]` the board already holds. Batch 3 is a pure catalog rotation over `WORLD_REALMS` and `PLAY_LANDINGS`. No migration. No new paid API. No new LLM call. No new npm dependency.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle `story_memory` JSONB on `game_sessions` (column already exists; newest migration on `main` is `scripts/022_affiliate_profit_share.sql`), Vitest node environment (`tests/**/*.test.ts` only), existing `d20BannerModel` in `lib/game/dice-summary.ts`, existing `buildStoryBook` / `storyBookFilename` in `lib/game/story-export.ts`, existing `WORLD_REALMS` / `PLAY_LANDINGS`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `fe32c08` (`Wave 20: Chapter Timeline, Co-op Invite OG Card & Reading Progress/Shortcuts (#80)`). Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` on this repo's dynamic routes are already `Promise<{ sessionId: string }>` or `Promise<{ slug: string }>`. Keep that shape.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` (and `min-w-[44px]` when the control is icon-only). New `<textarea>` elements use `text-base`. Do not use `@/components/ui/button`, `@/components/ui/input`, or `@/components/ui/textarea` for the new notes, HTML-download, or related-guide controls: `buttonVariants` sets `text-sm` and `whitespace-nowrap`. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Do not add `maximumScale` or `userScalable: false`. No new `position: fixed` bar. No `whitespace-nowrap` on a new label. No `min-w-[640px]`. No `md:text-sm` on a new control. New cards use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- The game shells and `PublicShell` already pad for the safe area (`pt-[max(1.5rem,env(safe-area-inset-top))]` and `pb-[max(1.5rem,env(safe-area-inset-bottom))]` on `components/marketing/public-shell.tsx`). The new UI sits in normal flow inside those shells. Do not add a second safe-area wrapper.
- Public copy on `/world/[slug]`, `/play/[slug]`, and the new related-guide files stays PG-13 fantasy adventure. Those files must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `18+`, or `21+`, including comments. Tests may contain the banned-word regex. Do not copy a constraint sentence that spells those words into a production file.
- Zero new paid services. Zero new SQL files. Zero new LLM calls. `playerNotes` is never passed to `generateText`, `buildDmSystemPrompt`, or `compactMemoryForPrompt`. Do not edit `lib/ai/dm-context.ts`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). The verification command is `pnpm typecheck && pnpm test && pnpm build`.

## Locked decisions

1. **Notes live on the existing JSON object.** `StoryMemory.playerNotes?: string`. `parseStoryMemory` sanitizes it and omits it when empty. `createEmptyStoryMemory` does not set it. No Drizzle schema edit.
2. **`normalizePlayerNotes` is total.** Non-strings become `""`. `\r\n` and lone `\r` become `\n`. Every other Unicode control character (`\p{Cc}`) is deleted. Tab and newline stay. Then `trim()`, then `slice(0, 2000)`. Internal newlines stay. This is not a fiction-limit check and not an injection check. The notes never reach a model, so "ignore previous instructions" is stored as the player typed it.
3. **Only the session owner can read or write notes.** `savePlayerNotesAction` returns `FORBIDDEN` when `session.owner_user_id !== userId`. It does not import `players` and does not treat a seat as access. `getGameSession` returns the row unchanged for the owner. For every other caller it returns a shallow copy whose `story_memory` has passed through `omitPlayerNotesFromMemory`. That helper deletes `playerNotes` on the top object and on `lastTurn.memory` (the rewind snapshot stores a full `StoryMemory` there — `lib/game/turn-snapshot.ts` lines 19–22 and 95–108). `getSessionStoryMemory` already calls `getGameSession`, so the board refresh is covered. Do not change `app/api/game/[sessionId]/broadcast/route.ts` (it reads `partyGate` only and does not return memory). Do not change `lib/account/export-data.ts` (that export is already limited to `owner_user_id`).
4. **A later turn must not wipe notes.** `mergeMemory` spreads `...base`, so notes survive the model merge only if they were on `base` and the following fresh-row reapply copies them again. Mirror pinned facts. Call `applyFreshPlayerNotes(updated, freshMemory.playerNotes)` in `captureTurnSnapshot` and `persistStoryMemoryAfterTurn` (`app/actions/game-engine-actions.ts`). Copy `parsePlayerNotes(previous.playerNotes)` into the object built by `prepareGameStoryOpening`. Rewind keeps restoring `lastTurn.memory` as it does today; notes travel with that snapshot. Do not add a special rewind branch.
5. **Notes are not in the story book.** `buildStoryBook` and `formatStoryBookHtml` must not print `playerNotes`. Seated players can already download the export (`app/api/game/[sessionId]/export/route.ts` lines 28–35 allow owner or seat). Putting notes in the file would leak them.
6. **Markdown export stays the default.** `GET` with no `format`, `format=markdown`, `format=md`, or any value other than the exact string `html` returns the current Markdown body and the current headers (`text/markdown; charset=utf-8`, attachment, `Cache-Control: private, no-store`). Only `request.nextUrl.searchParams.get("format") === "html"` switches. Auth, the UUID 404, the 403, the 429, and the 800-event read stay in front of that branch and stay shared (`story-export:${userId}`, limit 10 per 3600 seconds).
7. **HTML cannot run script.** `escapeHtml` replaces `& < > " '` before any user string is concatenated. User strings are text nodes, never attributes, never the `<style>` block. The style block is a constant. The HTML response sets `Content-Type: text/html; charset=utf-8`, `Content-Disposition: attachment; filename="<storyBookHtmlFilename>"`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`, and `Cache-Control: private, no-store`. The filename uses the existing slug (`eldoria-` + `[a-z0-9-]` + `.html`), so the header cannot be split by a quote in the campaign name.
8. **Dice luck reads the feed the board already has.** `computeCampaignDiceStats` does not query the database and does not call a model. `getGameEvents` already returns every non-moderation event (`app/actions/game-engine-actions.ts` lines 226–233). Pass that `events` array into both `ToolPanelBody` mounts. Count only d20 rolls that `d20BannerModel` accepts and whose natural face is an integer from 1 to 20. Average and highest use that natural face, not the modified total. Zero accepted rolls produce `averageD20: null` and `highest: null`.
9. **Related links are a catalog rotation, not a new crawl.** Six realms and six play guides, file order. A page never links to itself. Titles and blurbs are copied from the catalog (`WorldRealm.title` + `summary`, `PlayLandingPage.heading` + `lede`). Unknown or non-string slugs return the first three realms and the first two play guides. Lore articles (`LoreArticle`, `/world/llerivalen`, and the other non-realm slugs) are unchanged.
10. **The notes textarea does not follow server refreshes.** `GameBoard` calls `getSessionStoryMemory` on every event refresh. A `useEffect` that copies `notes` into the textarea would wipe an unsaved draft. Initialize state from the prop once. Do not resync on later prop changes.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/player-notes.ts` | Create | Normalize, parse, apply, and strip notes. No I/O. |
| `lib/game/story-memory.ts` | Modify | Optional `playerNotes` field. Parse it. Omit the raw value from the spread. |
| `lib/ai/story-memory-updater.ts` | Modify | Drop `playerNotes` before `JSON.stringify` of the memory prompt. |
| `app/actions/notes-actions.ts` | Create | Owner-only `savePlayerNotesAction`. |
| `app/actions/game-actions.ts` | Modify | Strip notes in `getGameSession` for non-owners. |
| `app/actions/game-engine-actions.ts` | Modify | Keep notes across opening, snapshot, and post-turn persist. |
| `components/hud/player-notes-panel.tsx` | Create | Owner scratchpad. |
| `components/hud/journal-panel.tsx` | Modify | Mount the panel for the owner only. |
| `components/game/game-sidebar.tsx` | Modify | Pass `canEditPlayerNotes={isHost}`. |
| `components/game/mobile-drawer-content.tsx` | Modify | Same prop. |
| `components/game-board.tsx` | Modify | Notes callback, and `diceMessages={events}` on both tool panels. |
| `lib/game/story-export.ts` | Modify | `escapeHtml`, `formatStoryBookHtml`, `storyBookHtmlFilename`. |
| `app/api/game/[sessionId]/export/route.ts` | Modify | `?format=html` branch and the four response headers. |
| `components/hud/character-sheet.tsx` | Modify | "Download HTML Book" link under the existing Markdown link. |
| `tests/game/player-notes.test.ts` | Create | Normalizer, parse, DM exclusion, owner strip, action source. |
| `tests/game/player-notes-markup.test.ts` | Create | 44px / 16px / owner-only wiring. |
| `tests/game/story-export-html.test.ts` | Create | XSS, print CSS, no notes, CSP and attachment headers. |
| `lib/game/dice-stats.ts` | Create | `computeCampaignDiceStats`. |
| `components/game/dice-panel-content.tsx` | Modify | Luck bar and recent list above the existing roller. |
| `components/game/tool-panel-body.tsx` | Modify | Optional `diceMessages` prop. |
| `tests/game/dice-stats.test.ts` | Create | Counts, average, nulls, newest-12. |
| `tests/game/dice-stats-markup.test.ts` | Create | Panel wiring, no horizontal-overflow classes missing. |
| `lib/seo/related-links.ts` | Create | Deterministic 3 realms + 2 guides. |
| `components/marketing/related-guides.tsx` | Create | Stacked card list and the `/pricing` link. |
| `components/marketing/realm-article.tsx` | Modify | Render `RelatedGuides` after "Continue the tale". |
| `components/marketing/play-landing.tsx` | Modify | Render `RelatedGuides` after the FAQ. |
| `app/play/[slug]/page.tsx` | Modify | Pass `slug={page.slug}`. |
| `tests/seo/related-links.test.ts` | Create | Rotation, no self links, catalog copy. |
| `tests/seo/related-guides-markup.test.ts` | Create | Tap targets, both pages, `/pricing`. |
| `tests/lib/copy-lint.test.ts` | Modify | New SEO files exist and stay clean. |

Do not edit `lib/ai/dm-context.ts`, `components/dice-roller.tsx`, `components/marketing/lore-article.tsx`, `app/world/[slug]/page.tsx`, `lib/account/export-data.ts`, or any file under `scripts/`.

## Verified contracts (do not rename)

These symbols exist on `main` at `fe32c08`.

```ts
// lib/game/story-memory.ts
export interface StoryMemory { version: 1; /* ... */ pinnedFacts?: PinnedFact[]; dmLength?: DmLength }
export function parseStoryMemory(raw: unknown): StoryMemory | null
export function createEmptyStoryMemory(input: { pronouns: string; loveInterest: LoveInterestPreference; lookVibe?: string; companion?: CustomCompanion }): StoryMemory
export function compactMemoryForPrompt(memory: StoryMemory, budgetChars?: number): string

// lib/ai/story-memory-updater.ts — prompt destructure already hides these keys
// partyGate, lastTurn, rewindSpent, bookmarks, archivedAt, pacingNote, pinnedFacts, dmLength
export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory

// app/actions/pinned-facts-actions.ts — copy this owner lock, not the pacing seat lock
// if (session.owner_user_id !== userId) return { ok: false, code: "FORBIDDEN" }
// tx.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
// checkRateLimit(`pinned-facts:${userId}`, { limit: 20, windowSeconds: 60 })

// app/actions/game-actions.ts
export async function getGameSession(session_id: string): Promise<GameSession | null>
// owner returns the row; a seat returns the row; anyone else throws
export async function getSessionStoryMemory(session_id: string) // returns session.story_memory

// lib/types.ts
export interface GameSession { owner_user_id: string | null; story_memory: Record<string, unknown> | null }
export interface GameEvent {
  id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  created_at: string
  dice_data?: DiceRoll | null
}
export interface DiceRoll { dice: string; results: number[]; modifier?: number; total: number; purpose?: string }

// lib/game/dice-summary.ts
export function d20BannerModel(roll: DiceRoll): D20BannerModel | null
// null unless dice is "d20" or "1d20" (case-insensitive). natural is results[0] when finite, else total.

// lib/game/story-export.ts
export interface StoryBookInput { title: string; events: StoryBookEvent[]; memory: unknown }
export function storyBookFilename(title: string): string // eldoria-<slug>.md or eldoria-story.md
export function buildStoryBook(input: StoryBookInput): string
// keeps narration + player_action, last 400, drops dice_roll / system / moderation_report

// app/api/game/[sessionId]/export/route.ts
// GET(_request, { params: Promise<{ sessionId: string }> })
// 404 bad uuid or missing session, 403 when neither owner nor seat, 429 over the export limit
// headers today: text/markdown; charset=utf-8, attachment filename from storyBookFilename, private no-store

// components/hud/character-sheet.tsx lines 95–100
// <a href={`/api/game/${sessionId}/export`} className="inline-flex min-h-11 w-full ... text-sm">Download story book</a>
// Leave that anchor's href and label alone. tests/game/character-sheet-markup.test.ts and
// tests/game/hero-card-markup.test.ts require the label "Download story book" to appear before <HeroCardShare>.

// components/game/dice-panel-content.tsx
export interface DicePanelContentProps {
  pendingDiceRoll: { dice: string; modifier: number; purpose: string; dc?: number } | null
  sessionId: string
  onRoll: (result: { expression: string; dice: { value: number }[]; total: number }) => Promise<void>
  onAutoRoll?: () => Promise<DiceRoll>
  onPendingRollFinished?: () => void
}
// Renders AnimatedPendingRoll (when pending) then <DiceRoller sessionId onRoll />.
// DiceRoller buttons already use min-h-11 min-w-11. Do not edit components/dice-roller.tsx.

// components/game/tool-panel-body.tsx mounts DicePanelContent when content === "dice".
// components/game-board.tsx mounts ToolPanelBody twice: desktop aside (~line 1773) and mobile sheet (~line 1888).

// components/hud/journal-panel.tsx already takes canEditPinnedFacts and renders <PinnedFactsPanel> before the tabs.
// game-sidebar.tsx and mobile-drawer-content.tsx pass canEditPinnedFacts={isHost}.
// isHost at both call sites is initialSession.owner_user_id === currentPlayer.user_id (game-board.tsx lines 1836 and the sidebar prop).

// lib/seo/world-realms.ts — file order, do not reorder
// sunken-court (playSlug gothic-romance, title "The Sunken Court")
// ironspire-heist (coop-rpg, "Ironspire")
// blackmere-castle (fantasy-romance, "Blackmere Castle")
// starfall-academy (solo-rpg, "Starfall Academy")
// briarwood-mystery (cozy-fantasy, "The Briarwood")
// ashen-frontier (dark-fantasy, "The Ashen Frontier")
export function worldRealmBySlug(slug: string): WorldRealm | undefined

// lib/seo/play-landings.ts — file order, do not reorder
// fantasy-romance, solo-rpg, gothic-romance, cozy-fantasy, dark-fantasy, coop-rpg
// heading / lede are the display title and the one-line blurb. title is the SEO <title> and is not used here.
export function playLandingBySlug(slug: string): PlayLandingPage | undefined

// app/play/[slug]/page.tsx passes heading, lede, points, faqs, playHref, playLabel, jsonLd into <PlayLanding>.
// app/world/[slug]/page.tsx renders <RealmArticle realm origin /> only when worldRealmBySlug hits.
// RealmArticle ends with the "Continue the tale" section (components/marketing/realm-article.tsx lines 75–89).
// PlayLanding ends with the FAQ <details> list. PublicShell then renders the play CTA and <SiteFooter>.

// tests/lib/copy-lint.test.ts
// PUBLIC_MARKETING_SURFACES skips a missing path. A new file is covered only by an it() that asserts existsSync.
// The banned regex used by the newest tests is /mature|adult|nsfw|18\+|21\+/i
```

---

### Task 1: Personal notes and the HTML story book

**Files:**
- Create: `lib/game/player-notes.ts`
- Create: `app/actions/notes-actions.ts`
- Create: `components/hud/player-notes-panel.tsx`
- Create: `tests/game/player-notes.test.ts`
- Create: `tests/game/player-notes-markup.test.ts`
- Create: `tests/game/story-export-html.test.ts`
- Modify: `lib/game/story-memory.ts`
- Modify: `lib/ai/story-memory-updater.ts`
- Modify: `app/actions/game-actions.ts` (`getGameSession` only)
- Modify: `app/actions/game-engine-actions.ts` (three call sites below)
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx` (notes callback only in this task; dice wiring is Task 2)
- Modify: `lib/game/story-export.ts`
- Modify: `app/api/game/[sessionId]/export/route.ts`
- Modify: `components/hud/character-sheet.tsx`

**Interfaces:**
- Consumes: `StoryMemory`, `parseStoryMemory`, `storyMemoryFromDb`, `createEmptyStoryMemory`, `getUserId`, `checkRateLimit`, `buildStoryBook`, `storyBookFilename`, `StoryBookInput`, `buildAdventureJournal`, `decodeNarrationMessage`.
- Produces:
  - `export const PLAYER_NOTES_MAX = 2000`
  - `export function normalizePlayerNotes(input: unknown): string`
  - `export function parsePlayerNotes(raw: unknown): string | undefined`
  - `export function applyFreshPlayerNotes(memory: StoryMemory, notes: string | null | undefined): StoryMemory`
  - `export function omitPlayerNotesFromMemory(raw: Record<string, unknown> | null): Record<string, unknown> | null`
  - `export async function savePlayerNotesAction(sessionId: string, notes: string): Promise<{ ok: true; playerNotes: string | null } | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }>`
  - `export function escapeHtml(value: string): string`
  - `export function formatStoryBookHtml(input: StoryBookInput): string`
  - `export function storyBookHtmlFilename(title: string): string`
  - `StoryMemory.playerNotes?: string`

- [ ] **Step 1: Write the failing notes tests**

Create `tests/game/player-notes.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, compactMemoryForPrompt, parseStoryMemory } from "@/lib/game/story-memory"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import {
  PLAYER_NOTES_MAX,
  applyFreshPlayerNotes,
  normalizePlayerNotes,
  omitPlayerNotesFromMemory,
  parsePlayerNotes,
} from "@/lib/game/player-notes"

const SENTINEL = "NOTE-SENTINEL-ZEPHYR"

function promptFor(notes: string): string {
  const memory = applyFreshPlayerNotes(
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    notes,
  )
  const system = buildDmSystemPrompt({
    mature: false,
    loveInterest: "anyone",
    memory,
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location: "Rivervale",
    identityLine: "Lyra",
    mechanics: {
      skillBlock: "  Stealth: +2",
      classFeatures: "  - Sneak Attack",
      profBonus: 2,
      strMod: 0,
      dexMod: 2,
      playerDying: false,
    },
  })
  return `${compactMemoryForPrompt(memory)}\n${system}`
}

describe("normalizePlayerNotes", () => {
  it("trims, keeps newlines and tabs, and caps at 2000", () => {
    expect(PLAYER_NOTES_MAX).toBe(2000)
    expect(normalizePlayerNotes("  hello \n\t there  ")).toBe("hello \n\t there")
    expect(normalizePlayerNotes(`a\r\nb\rc`)).toBe("a\nb\nc")
    expect(normalizePlayerNotes(`keep\nthis\u0000\u0007\u001f`)).toBe("keep\nthis")
    expect(normalizePlayerNotes("x".repeat(2001))).toHaveLength(2000)
    expect(normalizePlayerNotes(12)).toBe("")
    expect(normalizePlayerNotes(null)).toBe("")
    expect(normalizePlayerNotes("   \n\t  ")).toBe("")
  })

  it("round-trips through story memory and drops blanks", () => {
    const saved = parseStoryMemory({
      ...createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
      playerNotes: "  lantern oil  ",
    })
    expect(saved?.playerNotes).toBe("lantern oil")
    const cleared = parseStoryMemory({ ...saved, playerNotes: "  " })
    expect(cleared?.playerNotes).toBeUndefined()
    expect(parsePlayerNotes(9)).toBeUndefined()
    expect(applyFreshPlayerNotes(saved!, null).playerNotes).toBeUndefined()
  })

  it("never reaches the DM prompt", () => {
    expect(promptFor(SENTINEL)).not.toContain(SENTINEL)
    const updater = fs.readFileSync("lib/ai/story-memory-updater.ts", "utf8")
    expect(updater).toMatch(/playerNotes:\s*_hiddenNotes/)
    expect(fs.readFileSync("lib/ai/dm-context.ts", "utf8")).not.toMatch(/playerNotes/)
  })

  it("strips notes for a non-owner, including the rewind snapshot", () => {
    const raw = {
      version: 1,
      playerNotes: SENTINEL,
      lastTurn: { memory: { playerNotes: SENTINEL, facts: ["kept"] } },
    }
    const hidden = omitPlayerNotesFromMemory(raw)
    expect(JSON.stringify(hidden)).not.toContain(SENTINEL)
    expect(JSON.stringify(hidden)).toContain("kept")
    expect(omitPlayerNotesFromMemory(null)).toBeNull()
  })
})

describe("savePlayerNotesAction source", () => {
  it("locks the row for the owner and does not call a model or a seat check", () => {
    const action = fs.readFileSync("app/actions/notes-actions.ts", "utf8")
    expect(action).toMatch(/"use server"/)
    expect(action).toMatch(/export async function savePlayerNotesAction/)
    expect(action).toMatch(/for\("update"\)/)
    expect(action).toMatch(/owner_user_id !== userId/)
    expect(action).not.toMatch(/players/)
    expect(action).toMatch(/normalizePlayerNotes/)
    expect(action).toMatch(/applyFreshPlayerNotes/)
    expect(action).toMatch(/checkRateLimit\(`player-notes:\$\{userId\}`/)
    expect(action).toMatch(/limit: 20/)
    expect(action).toMatch(/windowSeconds: 60/)
    expect(action).not.toMatch(/generateText|buildDmSystemPrompt|grantCredits/)
    const games = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const start = games.indexOf("export async function getGameSession")
    const end = games.indexOf("export async function getSessionStoryMemory")
    const fn = games.slice(start, end)
    expect(fn).toMatch(/omitPlayerNotesFromMemory/)
    expect(fn).toMatch(/owner_user_id === userId/)
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    expect(engine).toMatch(/applyFreshPlayerNotes/)
    expect(engine).toMatch(/parsePlayerNotes/)
  })
})
```

Create `tests/game/player-notes-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("player notes markup", () => {
  it("uses a 16px textarea and a 44px save control, owner only, on both shells", () => {
    const panel = read("components/hud/player-notes-panel.tsx")
    expect(panel).toMatch(/Your notes/)
    expect(panel).toMatch(/min-h-\[44px\]/)
    expect(panel).toMatch(/text-base/)
    expect(panel).toMatch(/maxLength=\{2000\}/)
    expect(panel).toMatch(/\/2000/)
    expect(panel).toMatch(/Saved/)
    expect(panel).toMatch(/aria-live="polite"/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/@\/components\/ui\/(button|input|textarea)/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    expect(panel).not.toMatch(/useEffect/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/PlayerNotesPanel/)
    expect(journal).toMatch(/canEditPlayerNotes/)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      expect(read(rel)).toMatch(/canEditPlayerNotes=\{isHost\}/)
    }
    expect(read("components/game-board.tsx")).toMatch(/applyFreshPlayerNotes/)
  })
})
```

- [ ] **Step 2: Run the notes tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/player-notes.test.ts tests/game/player-notes-markup.test.ts`

Expected: FAIL because `lib/game/player-notes.ts` does not exist.

- [ ] **Step 3: Implement the notes helper and thread it through memory**

Create `lib/game/player-notes.ts`:

```ts
import type { StoryMemory } from "@/lib/game/story-memory"

export const PLAYER_NOTES_MAX = 2000

export function normalizePlayerNotes(input: unknown): string {
  if (typeof input !== "string") return ""
  const stripped = input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\p{Cc}/gu, (ch) => (ch === "\n" || ch === "\t" ? ch : ""))
  return stripped.trim().slice(0, PLAYER_NOTES_MAX)
}

export function parsePlayerNotes(raw: unknown): string | undefined {
  const notes = normalizePlayerNotes(raw)
  return notes.length > 0 ? notes : undefined
}

export function applyFreshPlayerNotes(
  memory: StoryMemory,
  notes: string | null | undefined,
): StoryMemory {
  const parsed = parsePlayerNotes(notes)
  if (parsed) return { ...memory, playerNotes: parsed }
  if (!memory.playerNotes) return memory
  const { playerNotes: _drop, ...rest } = memory
  return rest
}

export function omitPlayerNotesFromMemory(
  raw: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw
  const next: Record<string, unknown> = { ...raw }
  delete next.playerNotes
  const lastTurn = next.lastTurn
  if (lastTurn && typeof lastTurn === "object" && !Array.isArray(lastTurn)) {
    const turn: Record<string, unknown> = { ...(lastTurn as Record<string, unknown>) }
    const nested = turn.memory
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      const memory: Record<string, unknown> = { ...(nested as Record<string, unknown>) }
      delete memory.playerNotes
      turn.memory = memory
    }
    next.lastTurn = turn
  }
  return next
}
```

In `lib/game/story-memory.ts`:

- Import `parsePlayerNotes` from `@/lib/game/player-notes`.
- On `StoryMemory`, after `dmLength?: DmLength`, add `/** Owner scratchpad. Never sent to the narrator. Absent when empty. */ playerNotes?: string`.
- Inside `parseStoryMemory`, next to `const dmLength = parseDmLength(...)`, add `const playerNotes = parsePlayerNotes((o as { playerNotes?: unknown }).playerNotes)`.
- Add `playerNotes: _omitNotes` to the destructure that already omits `pinnedFacts` and `dmLength`, and add `playerNotes?: unknown` on that type.
- On the returned object, add `...(playerNotes ? { playerNotes } : {})` beside the `dmLength` spread.

In `lib/ai/story-memory-updater.ts`, add `playerNotes: _hiddenNotes` to the destructure around lines 223–241, and `playerNotes?: unknown` on the cast type. Do not put the notes string in `prompt`.

In `app/actions/game-engine-actions.ts`:

- Import `applyFreshPlayerNotes` and `parsePlayerNotes`.
- In `prepareGameStoryOpening`, after `const dmLength = parseDmLength(previous.dmLength)`, add `const playerNotes = parsePlayerNotes(previous.playerNotes)`. On the `base` object, add `...(playerNotes ? { playerNotes } : {})` next to the `dmLength` spread.
- In `captureTurnSnapshot`, wrap the existing `applyFreshDmLength(applyFreshPinnedFacts(applyFreshPacingNote(...)))` call so the outermost call is `applyFreshPlayerNotes(thatValue, freshMemory.playerNotes)`.
- In `persistStoryMemoryAfterTurn`, do the same wrap around the existing `applyFreshDmLength(applyFreshPinnedFacts(applyFreshPacingNote(updated, freshMemory.pacingNote), freshMemory.pinnedFacts), freshMemory.dmLength)` assignment.

In `app/actions/game-actions.ts`, import `omitPlayerNotesFromMemory`. Leave the owner early-return (`if (session.owner_user_id === userId) return session`) untouched. Replace the final `return session` (the seat path) with:

```ts
  return {
    ...session,
    story_memory: omitPlayerNotesFromMemory(session.story_memory ?? null),
  }
```

`story_memory` is `Record<string, unknown> | null`, which matches the helper.

- [ ] **Step 4: Implement the owner action and the panel**

Create `app/actions/notes-actions.ts`:

```ts
"use server"

import { revalidatePath } from "next/cache"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { getUserId } from "@/lib/auth"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { applyFreshPlayerNotes, normalizePlayerNotes } from "@/lib/game/player-notes"

const UUID_RE = /^[0-9a-f-]{36}$/i

export async function savePlayerNotesAction(
  sessionId: string,
  notes: string,
): Promise<
  | { ok: true; playerNotes: string | null }
  | { ok: false; code: "INVALID" | "NOT_FOUND" | "FORBIDDEN" | "RATE" }
> {
  if (!UUID_RE.test(sessionId)) return { ok: false, code: "INVALID" }
  const userId = await getUserId()
  const rate = await checkRateLimit(`player-notes:${userId}`, { limit: 20, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }
  const normalized = normalizePlayerNotes(notes)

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
    const next = applyFreshPlayerNotes(memory, normalized.length > 0 ? normalized : null)
    await tx
      .update(gameSessions)
      .set({
        story_memory: next as unknown as Record<string, unknown>,
        updated_at: new Date(),
      })
      .where(eq(gameSessions.id, sessionId))
    return { ok: true as const, playerNotes: normalized.length > 0 ? normalized : null }
  })

  if (result.ok) revalidatePath(`/game/${sessionId}`)
  return result
}
```

Create `components/hud/player-notes-panel.tsx` as a client component. Props: `{ notes: string; sessionId?: string; canEdit: boolean; onChange?: (notes: string | null) => void }`. If `canEdit` is false, `return null`. Local state: `draft` initialized to `notes`, `status` of `"idle" | "saving" | "saved"`. No `useEffect`. Changing the textarea sets `status` back to `"idle"`. Save calls `savePlayerNotesAction`. On `ok`, set draft to `result.playerNotes ?? ""`, set status to `"saved"`, and call `onChange(result.playerNotes)`. On failure, toast a short line: forbidden → "Only the adventure owner can edit these notes."; rate → "Too many changes. Try again in a minute."; not found → "This adventure is no longer available."; anything else → "Could not save those notes."

Markup (classes are required by the markup test):

```tsx
<div className="min-w-0 max-w-full overflow-x-hidden space-y-2 border-t border-border px-3 py-3">
  <p className="text-sm font-medium">Your notes</p>
  <p className="text-xs text-muted-foreground break-words">
    Only you can read these. The narrator never sees them.
  </p>
  <label className="block min-w-0">
    <span className="sr-only">Your notes</span>
    <textarea
      value={draft}
      maxLength={2000}
      onChange={(event) => {
        setDraft(event.target.value)
        setStatus("idle")
      }}
      className="text-base min-h-32 w-full min-w-0 max-w-full rounded-md border border-border bg-background p-2 break-words"
    />
  </label>
  <p className="text-xs text-muted-foreground tabular-nums">{draft.length}/2000</p>
  <button
    type="button"
    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-border px-3 text-base"
    disabled={status === "saving" || !sessionId}
    onClick={() => void save()}
  >
    {status === "saving" ? "Saving…" : "Save"}
  </button>
  <p className="text-xs text-muted-foreground" aria-live="polite">
    {status === "saved" ? "Saved" : ""}
  </p>
</div>
```

Wire it:

- `JournalPanel` gains `canEditPlayerNotes?: boolean` and `onPlayerNotesChange?: (notes: string | null) => void`. Render `<PlayerNotesPanel notes={memory?.playerNotes ?? ""} sessionId={sessionId} canEdit={Boolean(canEditPlayerNotes)} onChange={onPlayerNotesChange} />` immediately after `<PinnedFactsPanel ... />`. The panel returns null for non-owners, so a missing flag shows nothing.
- `game-sidebar.tsx` and `mobile-drawer-content.tsx`: add the two props to their prop types and pass `canEditPlayerNotes={isHost}` plus `onPlayerNotesChange` into `JournalPanel`.
- `game-board.tsx`: `handlePlayerNotesChange` does `setStoryMemory((prev) => (prev ? applyFreshPlayerNotes(prev, playerNotes) : prev))`. Pass it into both journal mounts (the sidebar props and `MobileDrawerContent`).

- [ ] **Step 5: Write the failing HTML export tests**

Create `tests/game/story-export-html.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import {
  escapeHtml,
  formatStoryBookHtml,
  storyBookHtmlFilename,
} from "@/lib/game/story-export"

const ATTACK = `<script>alert("x")</script>`

describe("formatStoryBookHtml", () => {
  it("escapes every interpolated string and stays a document", () => {
    expect(escapeHtml(ATTACK)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;")
    expect(escapeHtml(`a&b`)).toBe("a&amp;b")
    expect(escapeHtml(`it's`)).toBe("it&#39;s")
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = [ATTACK]
    memory.playerNotes = "SECRET-NOTE-ZEPHYR"
    const html = formatStoryBookHtml({
      title: ATTACK,
      memory,
      events: [
        {
          event_type: "narration",
          message: encodeNarrationMessage(ATTACK, [ATTACK]),
          created_at: "2026-01-01T00:00:00.000Z",
        },
        {
          event_type: "player_action",
          message: ATTACK,
          created_at: "2026-01-01T00:01:00.000Z",
        },
        {
          event_type: "dice_roll",
          message: "d20=19",
          created_at: "2026-01-01T00:02:00.000Z",
        },
      ],
    })
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true)
    expect(html).toContain("@media print")
    expect(html).toContain("Chapter 1")
    expect(html).toContain("class=\"narration\"")
    expect(html).toContain("class=\"action\"")
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/javascript:/i)
    expect(html).not.toMatch(/\son\w+=/i)
    expect(html).not.toContain("SECRET-NOTE-ZEPHYR")
    expect(html).not.toContain("d20=19")
    expect(html).toContain("&lt;script&gt;")
    expect(storyBookHtmlFilename("The Sunken Court!")).toBe("eldoria-the-sunken-court.html")
    expect(storyBookHtmlFilename("***")).toBe("eldoria-story.html")
  })
})

describe("html export route", () => {
  it("downloads html only for format=html and keeps markdown as the default", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "app/api/game/[sessionId]/export/route.ts"),
      "utf8",
    )
    expect(src).toMatch(/format"\) === "html"|format'\) === "html"|get\("format"\) === "html"/)
    expect(src).toMatch(/formatStoryBookHtml/)
    expect(src).toMatch(/text\/html; charset=utf-8/)
    expect(src).toMatch(/text\/markdown; charset=utf-8/)
    expect(src).toMatch(/X-Content-Type-Options/)
    expect(src).toMatch(/nosniff/)
    expect(src).toMatch(/Content-Security-Policy/)
    expect(src).toMatch(/default-src 'none'; style-src 'unsafe-inline'/)
    expect(src).toMatch(/Content-Disposition/)
    expect(src).toMatch(/attachment/)
    expect(src).toMatch(/storyBookHtmlFilename/)
    const sheet = fs.readFileSync("components/hud/character-sheet.tsx", "utf8")
    expect(sheet).toMatch(/Download story book/)
    expect(sheet).toMatch(/Download HTML Book/)
    expect(sheet).toMatch(/export\?format=html/)
    expect(sheet).toMatch(/min-h-\[44px\]/)
    expect(sheet.indexOf("Download story book")).toBeLessThan(sheet.indexOf("Download HTML Book"))
    expect(sheet.indexOf("Download HTML Book")).toBeLessThan(sheet.indexOf("<HeroCardShare"))
  })
})
```

- [ ] **Step 6: Run the HTML tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/story-export-html.test.ts`

Expected: FAIL because `escapeHtml` is not exported.

- [ ] **Step 7: Implement the HTML book and the route branch**

In `lib/game/story-export.ts`, keep `buildStoryBook` behavior. Extract the existing filter into a private `keptStoryEvents(events)` (`KEPT` set, then `.slice(-400)`) and call it from both builders so the Markdown tests in `tests/game/story-export.test.ts` still pass.

```ts
const ESCAPE_HTML: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPE_HTML[ch] ?? ch)
}

export function storyBookHtmlFilename(title: string): string {
  return storyBookFilename(title).replace(/\.md$/, ".html")
}

const STORY_BOOK_CSS = `
body{margin:0;background:#1a1420;color:#f4efe4;font:16px/1.5 Georgia,serif}
.sheet{max-width:40rem;margin:0 auto;padding:1.5rem}
h1{font-size:1.75rem;color:#e4c27a;margin:0}
h2{font-size:1.15rem;color:#e4c27a}
.kicker{letter-spacing:.2em;text-transform:uppercase;font-size:.75rem;color:#e4c27a}
.chapter{border-top:1px solid #e4c27a;margin-top:1.5rem;padding-top:.75rem}
.narration{white-space:normal}
.action{font-style:italic}
@media print{
  body{background:#fff;color:#111}
  h1,h2,.kicker{color:#111}
}
`.trim()

function htmlParagraph(className: string, text: string): string {
  const body = escapeHtml(clean(text)).replace(/\n/g, "<br>")
  return `<p class="${className}">${body}</p>`
}
```

`formatStoryBookHtml` uses the same `clean()`, title cap (120, fallback `"Eldoria"`), `parseStoryMemory`, and `buildAdventureJournal` as `buildStoryBook`. Journal lines match the Markdown book, each passed through `escapeHtml`: quest `title: objective`, person `name, role`, place `name`, decision `text`. Empty journal copy is the exact string `No journal notes yet.`

Story body: walk `keptStoryEvents`. Each narration closes the open chapter, opens the next `<section class="chapter"><h2>Chapter N</h2>`, emits `htmlParagraph("narration", decoded narration)`, and if choices exist emits `<p class="could">You could…</p><ul>` with one escaped `<li>` per choice. A player action opens chapter 1 when no chapter is open yet, then emits `htmlParagraph("action", message)`. Skip empty narration and empty actions the same way `buildStoryBook` does. Close the last section. Do not read `playerNotes`.

Document skeleton, with `STORY_BOOK_CSS` interpolated only as the constant above:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>ESCAPED TITLE</title>
<style>STORY_BOOK_CSS</style>
</head>
<body>
<article class="sheet">
<header>
<p class="kicker">Eldoria</p>
<h1>ESCAPED TITLE</h1>
</header>
<section>
<h2>Journal</h2>
JOURNAL
</section>
<section>
<h2>Story</h2>
CHAPTERS
</section>
</article>
</body>
</html>
```

In `app/api/game/[sessionId]/export/route.ts`, rename `_request` to `request`. After the event query, build one `StoryBookInput`. Then:

```ts
  const wantHtml = request.nextUrl.searchParams.get("format") === "html"
  const body = wantHtml ? formatStoryBookHtml(input) : buildStoryBook(input)
  const filename = wantHtml ? storyBookHtmlFilename(session.name) : storyBookFilename(session.name)
  const headers: Record<string, string> = {
    "Content-Type": wantHtml ? "text/html; charset=utf-8" : "text/markdown; charset=utf-8",
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  }
  if (wantHtml) {
    headers["X-Content-Type-Options"] = "nosniff"
    headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'"
  }
  return new NextResponse(body, { status: 200, headers })
```

In `components/hud/character-sheet.tsx`, leave the existing "Download story book" anchor as it is. Directly under it, still above `<HeroCardShare>`, add:

```tsx
      <a
        href={`/api/game/${sessionId}/export?format=html`}
        className="inline-flex min-h-[44px] w-full min-w-0 max-w-full items-center justify-center rounded-md border px-3 text-base break-words"
      >
        Download HTML Book
      </a>
```

- [ ] **Step 8: Run the batch 1 tests**

Run: `pnpm exec vitest run tests/game/player-notes.test.ts tests/game/player-notes-markup.test.ts tests/game/story-export-html.test.ts tests/game/story-export.test.ts tests/game/story-export-route-source.test.ts tests/game/character-sheet-markup.test.ts tests/game/hero-card-markup.test.ts tests/game/pinned-facts.test.ts`

Expected: PASS. `tests/game/story-export-route-source.test.ts` still matches `text/markdown` because the markdown branch remains.

- [ ] **Step 9: Commit batch 1**

```bash
git add lib/game/player-notes.ts lib/game/story-memory.ts lib/ai/story-memory-updater.ts app/actions/notes-actions.ts app/actions/game-actions.ts app/actions/game-engine-actions.ts components/hud/player-notes-panel.tsx components/hud/journal-panel.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx lib/game/story-export.ts "app/api/game/[sessionId]/export/route.ts" components/hud/character-sheet.tsx tests/game/player-notes.test.ts tests/game/player-notes-markup.test.ts tests/game/story-export-html.test.ts
git commit -m "feat: add owner notes and a script-free HTML story book"
```

---

### Task 2: Campaign dice luck

**Files:**
- Create: `lib/game/dice-stats.ts`
- Create: `tests/game/dice-stats.test.ts`
- Create: `tests/game/dice-stats-markup.test.ts`
- Modify: `components/game/dice-panel-content.tsx`
- Modify: `components/game/tool-panel-body.tsx`
- Modify: `components/game-board.tsx` (both `ToolPanelBody` mounts)

**Interfaces:**
- Consumes: `d20BannerModel` and `DiceRoll` from the contracts above. `events` is `GameEvent[]` from `useGameData` (`components/game-board.tsx`).
- Produces:

```ts
export interface CampaignDiceRecentRoll {
  natural: number
  total: number
  label: string
}

export interface CampaignDiceStats {
  totalRolls: number
  averageD20: number | null
  nat20s: number
  nat1s: number
  highest: number | null
  recent: CampaignDiceRecentRoll[]
}

export function computeCampaignDiceStats(messages: unknown): CampaignDiceStats
```

- [ ] **Step 1: Write the failing dice tests**

Create `tests/game/dice-stats.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { computeCampaignDiceStats } from "@/lib/game/dice-stats"

function d20(natural: number, extra: Record<string, unknown> = {}) {
  return {
    event_type: "dice_roll",
    dice_data: { dice: "d20", results: [natural], total: natural, ...extra },
  }
}

describe("computeCampaignDiceStats", () => {
  it("returns an empty luck line for missing or junk input", () => {
    for (const input of [null, undefined, {}, "nope", []]) {
      expect(computeCampaignDiceStats(input)).toEqual({
        totalRolls: 0,
        averageD20: null,
        nat20s: 0,
        nat1s: 0,
        highest: null,
        recent: [],
      })
    }
  })

  it("counts d20 faces only and ignores other dice", () => {
    const stats = computeCampaignDiceStats([
      d20(20, { purpose: "Attack Roll", modifier: 5, total: 25 }),
      d20(1),
      { event_type: "dice_roll", dice_data: { dice: "2d6", results: [6, 6], total: 12 } },
      { event_type: "dice_roll", dice_data: { dice: 20 } },
      { event_type: "dice_roll", dice_data: null },
      { event_type: "narration", message: "no roll", dice_data: { dice: "d20", results: [15], total: 15 } },
      { eventType: "dice_roll", diceData: { dice: "1d20", results: [10], total: 10, purpose: "  stealth   check  " } },
    ])
    expect(stats.totalRolls).toBe(3)
    expect(stats.nat20s).toBe(1)
    expect(stats.nat1s).toBe(1)
    expect(stats.highest).toBe(20)
    expect(stats.averageD20).toBe(10.3)
    expect(stats.recent.map((row) => row.natural)).toEqual([10, 1, 20])
    expect(stats.recent[0]?.label).toBe("stealth check")
    expect(stats.recent[2]?.label).toBe("Attack Roll")
    expect(stats.recent[2]?.total).toBe(25)
  })

  it("keeps the 12 newest rolls, newest first", () => {
    const messages = Array.from({ length: 13 }, (_, i) => d20((i % 20) + 1))
    const stats = computeCampaignDiceStats(messages)
    expect(stats.totalRolls).toBe(13)
    expect(stats.recent).toHaveLength(12)
    expect(stats.recent[0]?.natural).toBe(13)
    expect(stats.recent[11]?.natural).toBe(2)
  })

  it("rejects a natural face outside 1 to 20", () => {
    const stats = computeCampaignDiceStats([
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [0], total: 0 } },
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [21], total: 21 } },
      { event_type: "dice_roll", dice_data: { dice: "d20", results: [Number.NaN], total: 4 } },
    ])
    expect(stats.totalRolls).toBe(0)
    expect(stats.averageD20).toBeNull()
  })
})
```

`averageD20` for naturals 20, 1, and 10 is `Math.round((31 / 3) * 10) / 10`, which is `10.3`. The 13-roll fixture uses natural `(index % 20) + 1`, so index 0 is 1 and index 12 is 13. The newest 12 are indexes 12 down through 1, so `recent[0]` is 13 and `recent[11]` is 2.

Create `tests/game/dice-stats-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("dice luck markup", () => {
  it("renders the luck bar inside the dice panel without removing the roller", () => {
    const panel = read("components/game/dice-panel-content.tsx")
    expect(panel).toMatch(/Campaign Dice Luck/)
    expect(panel).toMatch(/computeCampaignDiceStats/)
    expect(panel).toMatch(/<DiceRoller/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).toMatch(/min-w-0/)
    expect(panel).toMatch(/break-words/)
    expect(panel).not.toMatch(/whitespace-nowrap/)
    expect(panel).not.toMatch(/generateText|from "@\/lib\/db"/)
    expect(panel).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const tool = read("components/game/tool-panel-body.tsx")
    expect(tool).toMatch(/diceMessages/)
    const board = read("components/game-board.tsx")
    const mounts = board.split("<ToolPanelBody").length - 1
    expect(mounts).toBe(2)
    expect(board).toMatch(/diceMessages=\{events\}/)
    expect(read("components/dice-roller.tsx")).toMatch(/min-h-11 min-w-11/)
    expect(read("lib/game/dice-stats.ts")).not.toMatch(/generateText|from "@\/lib\/db"/)
  })
})
```

- [ ] **Step 2: Run the dice tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/dice-stats.test.ts tests/game/dice-stats-markup.test.ts`

Expected: FAIL because `lib/game/dice-stats.ts` does not exist.

- [ ] **Step 3: Implement the analyzer and the panel**

Create `lib/game/dice-stats.ts`. Accept an array of loose records. A roll counts only when:

- the row is a non-null object
- `event_type` or `eventType` is the string `dice_roll`
- `dice_data` or `diceData` is a non-null object with a string `dice` and an array `results`
- `d20BannerModel` returns a model (so `2d6` and non-dice strings are ignored)
- `model.natural` is an integer and `1 <= natural <= 20`

Build the `DiceRoll` passed to `d20BannerModel` the same way `rollIsNatural20` does in `lib/game/milestones.ts` lines 106–127: finite numbers only, `advantage` / `disadvantage` only when `=== true`. Wrap the call in `try/catch` and skip on throw.

`label`: collapse whitespace in `purpose`, trim, slice to 40 characters. Empty purpose becomes `"d20"`. Do not append the word "check".

`averageD20`: `null` when `totalRolls === 0`, otherwise `Math.round((sumOfNaturals / totalRolls) * 10) / 10`.

`highest`: max natural, or `null`.

`nat20s` / `nat1s`: counts of those faces.

`recent`: the accepted rolls in input order, last 12, reversed (newest first). Each item is `{ natural, total: model.total, label }`. Array order is chronological because `getGameEvents` orders by `created_at` and `mergeEventsById` sorts the same way. Do not re-sort.

Non-arrays return the empty stats object from the test.

`DicePanelContent` gains `diceMessages?: unknown` defaulting to `[]`. `useMemo(() => computeCampaignDiceStats(diceMessages), [diceMessages])`. Render a section **above** the existing `<div className="p-3"><DiceRoller .../></div>`, inside the same scroll container, so the pending-roll prompt stays first:

```tsx
<section className="min-w-0 max-w-full overflow-x-hidden px-3 pt-3" aria-label="Campaign Dice Luck">
  <h2 className="text-sm font-medium break-words">Campaign Dice Luck</h2>
  <dl className="mt-2 grid grid-cols-3 gap-2 min-w-0">
    {/* Rolls, Average, Nat 20, Nat 1, Best — five cells, each min-w-0 */}
  </dl>
  {stats.totalRolls === 0 ? (
    <p className="mt-2 text-sm text-muted-foreground break-words">No d20 rolls yet.</p>
  ) : (
    <ul className="mt-2 max-h-40 min-w-0 overflow-y-auto overflow-x-hidden space-y-1">
      {stats.recent.map((roll, index) => (
        <li key={`${index}-${roll.natural}-${roll.label}`} className="text-sm break-words min-w-0">
          {roll.natural} · {roll.label}
        </li>
      ))}
    </ul>
  )}
</section>
```

Average cell shows `stats.averageD20 ?? "—"`. Best cell shows `stats.highest ?? "—"`. Nat 20 and Nat 1 show the counts. Cell text is `text-sm` (these are not inputs). No new `<button>`. Do not pass a new prop into `DiceRoller`. Do not change `components/dice-roller.tsx`.

`ToolPanelBodyProps` gains `diceMessages?: unknown`. Pass it to `DicePanelContent`. Both `ToolPanelBody` elements in `components/game-board.tsx` get `diceMessages={events}`.

- [ ] **Step 4: Run the dice tests**

Run: `pnpm exec vitest run tests/game/dice-stats.test.ts tests/game/dice-stats-markup.test.ts tests/game/dice-summary.test.ts`

Expected: PASS. The average assertion is `10.3`. The 12-roll tail assertion uses natural `2` at `recent[11]`.

- [ ] **Step 5: Commit batch 2**

```bash
git add lib/game/dice-stats.ts components/game/dice-panel-content.tsx components/game/tool-panel-body.tsx components/game-board.tsx tests/game/dice-stats.test.ts tests/game/dice-stats-markup.test.ts
git commit -m "feat: show campaign d20 luck from loaded rolls"
```

---

### Task 3: PG-13 related guides

**Files:**
- Create: `lib/seo/related-links.ts`
- Create: `components/marketing/related-guides.tsx`
- Create: `tests/seo/related-links.test.ts`
- Create: `tests/seo/related-guides-markup.test.ts`
- Modify: `components/marketing/realm-article.tsx`
- Modify: `components/marketing/play-landing.tsx`
- Modify: `app/play/[slug]/page.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `WORLD_REALMS`, `PLAY_LANDINGS`, `worldRealmBySlug`, `playLandingBySlug`.
- Produces:

```ts
export interface RelatedGuideLink {
  href: string
  title: string
  blurb: string
}

export interface RelatedContent {
  worlds: readonly RelatedGuideLink[]
  plays: readonly RelatedGuideLink[]
}

export function getRelatedContentForWorld(slug: string): RelatedContent
export function getRelatedContentForPlay(slug: string): RelatedContent
```

`RelatedGuides` props: `{ content: RelatedContent }`.

- [ ] **Step 1: Write the failing SEO tests**

Create `tests/seo/related-links.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { WORLD_REALMS, worldRealmBySlug } from "@/lib/seo/world-realms"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { getRelatedContentForPlay, getRelatedContentForWorld } from "@/lib/seo/related-links"

describe("related guides", () => {
  it("rotates the sunken court to the next realms and the next play guides", () => {
    const related = getRelatedContentForWorld("sunken-court")
    expect(related.worlds.map((link) => link.href)).toEqual([
      "/world/ironspire-heist",
      "/world/blackmere-castle",
      "/world/starfall-academy",
    ])
    expect(related.worlds[0]).toEqual({
      href: "/world/ironspire-heist",
      title: "Ironspire",
      blurb: worldRealmBySlug("ironspire-heist")!.summary,
    })
    expect(related.plays.map((link) => link.href)).toEqual([
      "/play/cozy-fantasy",
      "/play/dark-fantasy",
    ])
    expect(related.plays[0]?.title).toBe(playLandingBySlug("cozy-fantasy")!.heading)
    expect(related.plays[0]?.blurb).toBe(playLandingBySlug("cozy-fantasy")!.lede)
  })

  it("rotates a play page off itself and onto its realm first", () => {
    const related = getRelatedContentForPlay("gothic-romance")
    expect(related.plays.map((link) => link.href)).toEqual([
      "/play/cozy-fantasy",
      "/play/dark-fantasy",
    ])
    expect(related.worlds.map((link) => link.href)).toEqual([
      "/world/sunken-court",
      "/world/ironspire-heist",
      "/world/blackmere-castle",
    ])
    expect(related.worlds[0]?.title).toBe("The Sunken Court")
    expect(related.worlds[0]?.blurb).toBe(worldRealmBySlug("sunken-court")!.summary)
  })

  it("never links a page to itself and falls back for unknown slugs", () => {
    for (const realm of WORLD_REALMS) {
      const related = getRelatedContentForWorld(realm.slug)
      const hrefs = [...related.worlds, ...related.plays].map((link) => link.href)
      expect(hrefs).not.toContain(`/world/${realm.slug}`)
      expect(related.worlds).toHaveLength(3)
      expect(related.plays).toHaveLength(2)
    }
    for (const page of PLAY_LANDINGS) {
      const related = getRelatedContentForPlay(page.slug)
      const hrefs = [...related.worlds, ...related.plays].map((link) => link.href)
      expect(hrefs).not.toContain(`/play/${page.slug}`)
      expect(related.worlds).toHaveLength(3)
      expect(related.plays).toHaveLength(2)
    }
    expect(getRelatedContentForWorld("nope").worlds.map((link) => link.href)).toEqual([
      "/world/sunken-court",
      "/world/ironspire-heist",
      "/world/blackmere-castle",
    ])
    expect(getRelatedContentForPlay("  ").plays.map((link) => link.href)).toEqual([
      "/play/fantasy-romance",
      "/play/solo-rpg",
    ])
    expect(getRelatedContentForWorld(12 as unknown as string).plays).toHaveLength(2)
  })
})
```

Create `tests/seo/related-guides-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("related guides markup", () => {
  it("stacks 44px links and a pricing link on realm and play pages", () => {
    const guides = read("components/marketing/related-guides.tsx")
    expect(guides).toMatch(/Explore More of Eldoria/)
    expect(guides).toMatch(/min-h-\[44px\]/)
    expect(guides).toMatch(/grid-cols-1/)
    expect(guides).toMatch(/overflow-x-hidden/)
    expect(guides).toMatch(/break-words/)
    expect(guides).toMatch(/href="\/pricing"/)
    expect(guides).toMatch(/See plans/)
    expect(guides).not.toMatch(/whitespace-nowrap/)
    expect(guides).not.toMatch(/@\/components\/ui\/button/)
    expect(guides).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const article = read("components/marketing/realm-article.tsx")
    expect(article).toMatch(/RelatedGuides/)
    expect(article).toMatch(/getRelatedContentForWorld/)
    expect(article.indexOf("Continue the tale")).toBeLessThan(article.indexOf("<RelatedGuides"))
    const landing = read("components/marketing/play-landing.tsx")
    expect(landing).toMatch(/RelatedGuides/)
    expect(landing).toMatch(/getRelatedContentForPlay/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/slug=\{page\.slug\}/)
    expect(read("lib/seo/related-links.ts")).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    expect(read("components/marketing/lore-article.tsx")).not.toMatch(/RelatedGuides/)
  })
})
```

- [ ] **Step 2: Run the SEO tests and confirm they fail**

Run: `pnpm exec vitest run tests/seo/related-links.test.ts tests/seo/related-guides-markup.test.ts`

Expected: FAIL because `lib/seo/related-links.ts` does not exist.

- [ ] **Step 3: Implement the helper and the cards**

`lib/seo/related-links.ts` is pure. Non-string slugs become `""`. Trim the slug. Do not import the database or a model.

Rotation, using file order:

- World page whose slug is `WORLD_REALMS[i]`: worlds are indices `(i+1) % 6`, `(i+2) % 6`, `(i+3) % 6`. Plays start at the realm's `playSlug` index `p` and take `(p+1) % 6`, `(p+2) % 6`.
- Play page whose slug is `PLAY_LANDINGS[j]`: plays are `(j+1) % 6`, `(j+2) % 6`. Worlds start at the realm whose `playSlug` equals this slug (index `r`) and take `r`, `(r+1) % 6`, `(r+2) % 6`, so the matching realm is first.
- Unknown world or play slug: worlds are the first three realms, plays are the first two landings.
- A world link is `{ href: `/world/${slug}`, title: realm.title, blurb: realm.summary }`.
- A play link is `{ href: page.path, title: page.heading, blurb: page.lede }`. `page.path` is already `/play/<slug>`.

Do not invent a blurb. Do not use `PlayLandingPage.title` (that string repeats "Eldoria" and is the document title). Do not link `/world` index, lore slugs, or `/pricing` from this helper. `/pricing` belongs only to the component.

`components/marketing/related-guides.tsx` (server component, no `"use client"`):

```tsx
import Link from "next/link"
import type { RelatedContent } from "@/lib/seo/related-links"

export function RelatedGuides({ content }: { content: RelatedContent }) {
  const cards = [
    ...content.worlds.map((link) => ({ ...link, kicker: "Realm" })),
    ...content.plays.map((link) => ({ ...link, kicker: "Guide" })),
  ]
  return (
    <section className="min-w-0 max-w-full overflow-x-hidden space-y-3" aria-label="Explore More of Eldoria">
      <h2 className="font-display text-lg text-gilt break-words">Explore More of Eldoria</h2>
      <ul className="grid grid-cols-1 gap-3 min-w-0">
        {cards.map((card) => (
          <li key={card.href} className="min-w-0">
            <Link
              href={card.href}
              className="flex min-h-[44px] min-w-0 max-w-full flex-col justify-center gap-0.5 rounded-md border border-border px-3 py-2"
            >
              <span className="text-xs text-muted-foreground">{card.kicker}</span>
              <span className="text-base text-foreground break-words">{card.title}</span>
              <span className="text-sm text-muted-foreground break-words">{card.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/pricing"
        className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground underline break-words"
      >
        See plans
      </Link>
    </section>
  )
}
```

`RealmArticle` imports the helper and, after the "Continue the tale" `</section>` and before `</article>`, renders `<RelatedGuides content={getRelatedContentForWorld(realm.slug)} />`.

`PlayLanding` gains `slug: string`. After the FAQ `<div>`, render `<RelatedGuides content={getRelatedContentForPlay(slug)} />`. In `app/play/[slug]/page.tsx`, pass `slug={page.slug}`. Do not change `generateMetadata` or `generateStaticParams`.

- [ ] **Step 4: Extend copy-lint**

In `tests/lib/copy-lint.test.ts`, add this test next to the wave 19 blocks. It must `expect(existsSync).toBe(true)` because the public-surface loop skips missing files.

```ts
  it("keeps wave 21 related guides free of banned wording", () => {
    const files = [
      "lib/seo/related-links.ts",
      "components/marketing/related-guides.tsx",
      "components/marketing/realm-article.tsx",
      "components/marketing/play-landing.tsx",
      "app/play/[slug]/page.tsx",
      "app/world/[slug]/page.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })
```

`app/world/[slug]/page.tsx` is already clean on `fe32c08`. Do not edit it. The new test only reads it.

- [ ] **Step 5: Run the SEO tests and the full gate**

Run: `pnpm exec vitest run tests/seo/related-links.test.ts tests/seo/related-guides-markup.test.ts tests/seo/realm-article-markup.test.ts tests/seo/play-landings.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

Then run the wave gate:

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: exit 0. Coverage thresholds stay at statements 29, branches 20, functions 28, lines 29. `pnpm test` does not pass `--coverage`; CI runs `npm run coverage`. If you run coverage locally, do not lower those four numbers.

- [ ] **Step 6: Commit batch 3**

```bash
git add lib/seo/related-links.ts components/marketing/related-guides.tsx components/marketing/realm-article.tsx components/marketing/play-landing.tsx "app/play/[slug]/page.tsx" tests/seo/related-links.test.ts tests/seo/related-guides-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: cross-link realm and play guides"
```

## Mobile Safari checks

Confirm these in the new class strings (the markup tests already lock most of them):

- Notes: native `<textarea class="text-base ...">`, Save `min-h-[44px] w-full text-base`, counter `{draft.length}/2000`, no `whitespace-nowrap`, parent `overflow-x-hidden`. The panel is inside the journal, which already scrolls (`max-h-72` on the tabs, not on this panel). Do not pin it to the viewport.
- HTML download: full-width link under the existing Markdown link, `min-h-[44px] text-base w-full min-w-0`. The old link stays `min-h-11 text-sm`. At 375px the two links stack because each is `w-full`.
- Dice luck: `grid-cols-3` of `min-w-0` cells, recent list `overflow-y-auto overflow-x-hidden`, no new button. Existing dice buttons stay `min-h-11 min-w-11` in `components/dice-roller.tsx`.
- Related guides: `grid-cols-1`, each link `min-h-[44px]`, blurbs `break-words`. `PublicShell` already applies the safe-area padding. The "See plans" link is `min-h-[44px]` and is not `whitespace-nowrap`.

## Copy-lint checklist

Production files that must not contain `mature`, `adult`, `nsfw`, `18+`, or `21+`:

- `lib/seo/related-links.ts`
- `components/marketing/related-guides.tsx`
- `components/marketing/realm-article.tsx`
- `components/marketing/play-landing.tsx`
- `app/play/[slug]/page.tsx`
- `app/world/[slug]/page.tsx` (unchanged, still scanned)
- `lib/game/story-export.ts` (already scanned by the starter-scenario test for `mature|nsfw|21+`; do not add the other banned substrings either)
- `components/hud/player-notes-panel.tsx`
- `components/hud/character-sheet.tsx` (existing test)
- `lib/game/dice-stats.ts`
- `components/game/dice-panel-content.tsx`

Allowed copy for the new UI, character for character: `Your notes`, `Only you can read these. The narrator never sees them.`, `Save`, `Saving…`, `Saved`, `Download HTML Book`, `Campaign Dice Luck`, `No d20 rolls yet.`, `Explore More of Eldoria`, `Realm`, `Guide`, `See plans`.

## Edge cases

- Notes: non-string, blank, 2001 characters, NUL and other controls, CRLF, tabs kept, owner vs seated player vs logged-out (invalid session id → `INVALID` before the rate limit; missing row → `NOT_FOUND`). A seat that calls `getGameSession` receives memory with both `playerNotes` and `lastTurn.memory.playerNotes` removed. The owner receives both.
- HTML: title, journal fact, narration, choice, and player action each containing `<script>` and quotes. `format` absent, `format=markdown`, and `format=HTML` (wrong case) stay Markdown. `format=html` is the only HTML switch. Dice and system events stay out of both formats. `playerNotes` stays out of both formats.
- Dice: `null` messages, a `2d6` roll, `dice: 20`, `results: [NaN]`, natural 0 and 21, advantage still counts as one roll (the kept face from `d20BannerModel`), 13 rolls keep 12 newest. CamelCase `eventType` / `diceData` is accepted because chapter-timeline messages use that shape; the board passes snake_case `GameEvent`s, and both work.
- SEO: trimmed slug, blank slug, numeric slug, every catalog slug excludes its own href, sunken-court and gothic-romance match the fixtures above. Lore pages do not gain this block.

## Out of scope

- No SQL migration and no new table.
- No change to `lib/ai/dm-context.ts`.
- No change to `components/dice-roller.tsx`.
- No notes inside the Markdown or HTML book.
- No related-guide block on `LoreArticle`.
- No new paid API, font host, or image host. The HTML file is inline CSS only.

## Verification

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: exit 0.

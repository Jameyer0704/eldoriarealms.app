# Wave 4 — Launch Polish, Art Bloat Guard, Keepsakes, and SEO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the first ten minutes on an iPhone obvious and PG-13, stop `generated_art` from filling a free Postgres quota, let players share a branded keepsake that carries an active affiliate link, and publish sitemap, robots, and Open Graph metadata that never mention Mature Mode.

**Architecture:** Four batches, one implementation pass. Batch 1 is copy, coach marks, the opening beat, and the existing upgrade modal. Batch 2 adds an optional object-storage adapter in front of the existing data-URL fallback, plus a pure byte budget that deletes stale inline rows. Batch 3 builds a typographic share card in the browser and a streak from `ai_audit_log` rows that already exist. Batch 4 fills in the App Router metadata files Next.js 16 already expects. No new npm dependency. No new paid service. No SQL migration.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `@vercel/blob` when `BLOB_READ_WRITE_TOKEN` is set, existing `sharp` via `encodeArtWebp`, existing `recordAiCall` / `ai_audit_log`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

`docs/plans/roadmap-25-phase.md` is not on `main` at `6295269`. Phases 16, 20, 22, and the SEO slice of 23 are defined by this spec.

Before writing `app/opengraph-image.tsx`, read the metadata guide under `node_modules/next/dist/docs/` (this repo's Next.js is not the one in older training data). The contracts below match Next.js 16 App Router file conventions: `app/sitemap.ts`, `app/robots.ts`, and `app/opengraph-image.tsx` using `ImageResponse` from `next/og`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets `min-h-11 min-w-11` (44px). Text inputs `text-base` (16px) so Safari does not zoom. Page roots stay `min-h-[100dvh]` or `min-h-dvh`. Respect `env(safe-area-inset-*)` (the `safe-area-body`, `safe-area-top`, and `safe-area-inset-x` classes in `app/globals.css` already exist). No `maximumScale`. No `userScalable: false`. No new `position: fixed` bar that sits on the visual viewport and jumps when the keyboard opens. Coach marks and the streak card are in normal flow.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`; `tests/lib/copy-lint.test.ts` asserts that on purpose. Do not change that helper.
- Mature Mode is never mentioned on `/`, `/pricing`, `/sitemap.xml`, the Open Graph image, layout metadata, or any public marketing, billing, or affiliate surface. That includes the homepage components that render `/`: `components/game-lobby.tsx`, `components/home-page-client.tsx`, `components/content-warning.tsx`, `components/onboarding.tsx`, `components/marketing/lobby-pricing-teaser.tsx`. In-game settings (`components/hud/settings-panel.tsx`) and the legal pages that already explain the age gate may keep the words. Do not put Mature Mode on `/pricing` or in `components/game/in-game-upgrade-modal.tsx` (that file is already in the pricing copy-lint list).
- Never render art-prompt text on top of, under, or as the `alt` of an image. `alt` is a short scene or character name. The success JSON from `app/api/generate-scene/route.ts` stops returning `prompt`.
- Zero new paid services. `@vercel/blob` is already a dependency. Supabase Storage is an optional `fetch` upload, not a new package. If `BLOB_READ_WRITE_TOKEN` is unset and the Supabase trio is unset, the app stores a capped WebP data URL in `generated_art` and still serves `/api/art/[assetKey]`. Unset storage env vars must not throw.
- No database migration. Do not add `scripts/023_*.sql`. Do not add columns. Do not widen `ai_audit_log_call_type_check`. Streak, recap, share links, and the byte budget all use tables that already exist.
- Vitest environment is `node`. Do not add a new jsdom, Testing Library, or Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. New server actions stay thin and call those pure functions.
- Do not invent player counts, star ratings, or testimonials.
- PG-13 on every new public string. No sexual content in coach marks, the opening fallback, the share card, the streak card, or the OG image.

## Locked decisions

1. **No migration.** `generated_art` stays `(asset_key text PK, url text, model text, created_at timestamp)` from `scripts/019_romantasy_story.sql`. Inline bloat is measured with `octet_length(url)` on rows whose `url` starts with `data:`. Oldest `created_at` is the stale order. That is the pruning cursor. A true last-access LRU would need a column, so this wave does not build one.
2. **Storage order.** Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set. Else Supabase Storage when `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_ART_BUCKET` are all non-empty. Else Postgres data URL. The first success wins. A failed upload returns null and the next option runs. Blob is already implemented as `uploadToBlob` inside `lib/art/cache.ts`; move it, do not add a second client.
3. **Inline cap.** A Postgres data URL is stored only when the bytes are `image/webp` and `byteLength <= 200_000`. `encodeArtWebp` (1024px edge, quality 80) is the first encode. If the buffer is still over the cap, retry quality 60, then 40. If it is still over, or sharp is missing, do not insert the row. The current response may still return the bytes with a short private cache header so the browser does not immediately refetch. The next miss counts against the daily generation cap, which stops a regen loop.
4. **Postgres budget.** After an inline insert, if the sum of `octet_length(url)` for `data:` rows exceeds 40_000_000 bytes, delete oldest inline rows until the sum fits. Never delete a row whose `url` does not start with `data:`. Never select the `url` body into Node for that scan; select `asset_key`, `octet_length(url)`, and `created_at` only.
5. **Library art is not a turn and not a scene-image credit.** `scripts/021_launch_legal_metering_ledger.sql` allows `call_type` in `dm_turn`, `memory_update`, `portrait`, `scene_art`, `tts`, `other`. There is no check on `kind`. Record a new library generation as `kind: "library_art"` (11 characters, `varchar(20)`) and `call_type: "scene_art"`. `countUsedUnits` in `lib/billing/quota.ts` only weights `image`, `tts`, and `turn`, so `library_art` does not spend the 12 daily turns. `mediaAllowance` filters `kind = 'image' | 'portrait'`, so it does not spend Hero scene-image credits. Pass `estimatedCostMicrocents` from `estimateAiCallCostMicrocents({ model, callType: "scene_art", units: 1 })` so affiliate AI cost still sees the picture. Widen `RecordAiCallInput["kind"]` with `"library_art"`. Do not add `"library_art"` to the SQL check.
6. **Who may generate on a cache miss.** Cache hits never call `getUserId()` and never write `ai_audit_log`. `getUserId()` creates anonymous users; do not call it from `app/api/art/[assetKey]/route.ts`. On a miss: if header `x-eldoria-art-warm` equals `ART_WARM_SECRET`, allow and audit with `userId: null`. Else if `getAuthSession()` or `getAnonUserId()` returns an id, allow while that id has fewer than 8 `library_art` rows since `dayStartUtc()`. Else allow while rows with `kind = 'library_art'` and `user_id` null since `dayStartUtc()` are fewer than 12. Over the cap, return 429 `{ error: "Art generation limit reached", code: "ART_BUDGET" }` and do not call OpenRouter. `scripts/warm-art.mjs` sends the header when `ART_WARM_SECRET` is set. If the secret is unset, warm is subject to the anonymous cap of 12.
7. **Share cards are typographic.** Do not draw the scene bitmap onto the canvas. Scene URLs can be data URLs, cross-origin, or prompt-bearing. The card is a 1200×630 dark panel: the word ELDORIA, the quote, the character and chapter, and the URL. Web Share API on iOS, clipboard text if `navigator.share` is missing or throws.
8. **Referral link.** Only `affiliates.status === "active"` and a `code` that matches `CODE_RE` from `lib/affiliates/constants.ts` produce `${origin}/r/${code}`. `pending`, `paused`, and `banned` get `${origin}/`. Use `getAffiliateByUserId` from `lib/affiliates/queries.ts`. Do not put the player's email on the card.
9. **Saving a keepsake is not image generation.** `captureKeepsake` in `app/actions/keepsake-actions.ts` currently calls `mediaAllowance(userId, "image")`. Free tier `sceneImagesPerMonth` is 0 in `lib/billing/tier-limits.ts`, so a free player can never save. Stop calling `mediaAllowance` here. Reject `imageUrl` longer than 500 characters. Cap a player at 30 `player_keepsakes` rows by deleting the oldest. Sharing does not insert a row.
10. **Streak and recap use existing rows.** Streak is the count of consecutive UTC days with at least one `ai_audit_log.kind = 'turn'` for that user, ending today or yesterday. The quote is the latest `game_events` row with `event_type = 'narration'` for a session the user already owns, passed through `decodeNarrationMessage`. `story_summary` is not the quote. Nothing is written onto `game_sessions`.
11. **Homepage is still the lobby.** `app/page.tsx` stays a server component that renders `HomePageClient`. Do not add a second marketing route. The Play free button is the existing `handleSinglePlayer` path (`createGameWithEmptyPlayer("Solo Adventure", true)` then `/game/${session.id}`).
12. **Sitemap paths are exactly the public list.** Drop `/login` and `/signup` from the current `app/sitemap.ts`. Add `/affiliate-terms`. Do not add `/affiliates`, `/game/`, `/account/`, `/admin/`, `/dev/`, or `/r/`.
13. **Robots** disallow `/api/`, `/admin/`, `/game/`, `/account/`, and `/dev/` (`app/dev/story-ui/page.tsx` exists and is not a public page). Allow `/`.
14. **One OG image** at `app/opengraph-image.tsx` for the whole site. No per-route OG that could mention Mature Mode. No remote font fetch. System fonts inside `ImageResponse`.
15. **Opening beat is a choice, not a chapter.** The model instruction asks for 70–110 words, a concrete stake in the first two sentences, then `[CHOICES]` with exactly 3 options. The deterministic fallback includes a `[CHOICES]` block so `splitChoicesFromDmText` returns three buttons when the model is down or the quota is spent.

## Verified contracts (do not rename)

These are the symbols on `main`. Call them. Do not invent parallel helpers.

```ts
// lib/game/opening-prologue.ts
export const OPENING_DM_WORD_CAP: string

// lib/game/dm-choices.ts
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] }
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }
export function encodeNarrationMessage(narration: string, choices: string[]): string

// lib/billing/plans.ts  (safe to import from client components)
export const FREE_DAILY_AI_TURNS: number // env FREE_DAILY_AI_TURNS, default catalog.freeDailyTurns = 12

// lib/billing/quota-math.ts
export function dayStartUtc(now?: Date): Date

// app/actions/billing-actions.ts
export interface QuotaView {
  tier: string
  used: number
  limit: number | null
  credits: number
  window: "day" | "month"
  pct: number
  nearLimit: boolean
}

// components/hud/quota-meter.tsx
export function QuotaMeter({ refreshKey }: { refreshKey?: number }): JSX.Element | null

// components/game/in-game-upgrade-modal.tsx
export function InGameUpgradeModal(props: InGameUpgradeModalProps): JSX.Element

// components/game/game-header.tsx
export interface GameHeaderProps {
  // ...existing fields...
  turnsLabel?: string | null
  turnsExhausted?: boolean
  onTurnsPillClick?: () => void
}

// lib/art/cache.ts
export async function peekGeneratedArt(assetKey: string): Promise<string | null>
export async function getOrCreateGeneratedArt(assetKey: string, buildPrompt: () => string): Promise<string | null>

// lib/art/image-bytes.ts
export function artImageCacheHeaders(contentType: string): HeadersInit
export async function getArtImagePayload(
  assetKey: string,
  buildPrompt: () => string,
): Promise<{ bytes: Buffer; contentType: string } | null>

// lib/art/webp-encode.ts
export const ART_MAX_EDGE_PX = 1024
export const ART_WEBP_QUALITY = 80
export async function encodeArtWebp(bytes: Buffer): Promise<Buffer | null>

// lib/art/stored-url.ts
export async function bytesFromStoredArtUrl(
  imageUrl: string,
): Promise<{ bytes: Buffer; contentType: string } | null>

// lib/billing/quota.ts
export async function recordAiCall(entry: RecordAiCallInput): Promise<string | null>
// RecordAiCallInput.kind today: QuotaKind | "turn_followup" | "portrait" | "memory" | "other"
// RecordAiCallInput.userId today: string. Widen userId to string | null.

// lib/auth.ts
export async function getAuthSession(): Promise<...> // null for guests, does not create a user
export async function getAnonUserId(): Promise<string | null> // cookie only, does not create a user
export async function getUserId(): Promise<string> // creates an anonymous user. Do not call from the art GET route.

// lib/affiliates/queries.ts
export async function getAffiliateByUserId(userId: string): Promise<typeof affiliates.$inferSelect | null>

// lib/affiliates/constants.ts
export const CODE_RE: RegExp

// lib/affiliates/origin.ts
export async function siteOrigin(): Promise<string>

// app/actions/keepsake-actions.ts
export interface KeepsakeRow { id: string; title: string; caption: string | null; scene_key: string | null; image_url: string; created_at: string }
export async function captureKeepsake(
  session_id: string,
  input: { title: string; caption?: string; sceneKey?: string; imageUrl: string },
): Promise<{ ok: true } | { ok: false; code: "QUOTA" | "ERROR"; message: string }>

// lib/game/scene-location.ts
export function sceneArtKeyFromLocation(location: string | null | undefined): string

// app/actions/game-actions.ts
export async function getMyGameSessions(): Promise<GameSession[]>
```

`components/art/cached-art-image.tsx` already accepts `objectPosition`, `fallbackSrc` (default `/images/hero-banner.png`), `version`, and `fill`. `components/game/scene-header-art.tsx` already passes `objectPosition="50% 32%"`. `components/motion/art-ken-burns.tsx` wraps children in `.motion-ken-burns-inner`, whose CSS `transform-origin` is `center center` and whose keyframes translate upward (`app/globals.css` around `.motion-ken-burns-inner`).

`CaptureKeepsakeButton` is not mounted anywhere. `listKeepsakes` is unused. Wire the button from `NarrationPanel`.

`app/sitemap.ts` exists and currently lists `/login` and `/signup` and omits `/affiliate-terms`. There is no `app/robots.ts` and no `app/opengraph-image.tsx`. `app/layout.tsx` metadata has a title and description and no `metadataBase`, no `openGraph`, no `twitter`, and no canonical.

`components/content-warning.tsx` is rendered by `GameLobby` on `/` and currently contains the words `18+ Mature Mode`. That violates the homepage rule. The dismiss control is `size-6`.

`HomePageClient` never auto-opens onboarding (`showOnboarding` stays false). "How this works" sets it true and replaces the whole page with `Onboarding`, which is a multi-step wall, a `Dialog`, and Mature switches. `FirstGameTutorialBanner` auto-opens four steps from `localStorage` key `eldoria_game_guide_v2` and is rendered in `components/game-board.tsx` directly under `GameHeader`. `HowToPlayDialog` inside `components/hud/settings-panel.tsx` is a `Dialog` opened by "How to Play". `GameHeader` does not pass `onShowTutorial`, so the in-game path is that dialog.

`QuotaMeter` is rendered only from `GameSettingsPanel` with no props. The header turns pill is `hidden sm:inline-flex`, so an iPhone never sees it. The upgrade modal already exists on `GameBoard` behind `upgradeOpen`.

`FREE_DAILY_AI_TURNS` is 12 unless `FREE_DAILY_AI_TURNS` is set. Copy must use the number from `quota.limit` or `FREE_DAILY_AI_TURNS`, not a second hardcoded 12 that can drift. The lobby may import `FREE_DAILY_AI_TURNS` from `lib/billing/plans.ts` (that module is documented as client-safe). `LobbyPricingTeaser` already does.

## File map

### Create

| File | Responsibility |
|---|---|
| `lib/game/coach-marks.ts` | Coach copy and storage keys. Pure. |
| `lib/game/play-streak.ts` | UTC day keys and consecutive streak. Pure. |
| `lib/game/keepsake-card.ts` | Share URL, quote trim, share text. Pure. |
| `lib/art/bloat-guard.ts` | Inline byte cap, stale-delete plan, WebP quality steps. Pure. |
| `lib/art/object-storage.ts` | Optional Blob, optional Supabase, else null. `server-only`. |
| `lib/art/generation-budget.ts` | Daily library-art cap decision. Pure. |
| `lib/seo/public-routes.ts` | Public paths, PG-13 description, origin helper, metadata helper. |
| `components/game/coach-mark.tsx` | One dismissible in-flow coach. |
| `components/game/streak-recap-card.tsx` | Lobby streak and chapter line. |
| `components/game/share-keepsake-button.tsx` | Canvas card, Web Share, clipboard. |
| `app/actions/retention-actions.ts` | Thin loader for streak days and the latest narration. |
| `app/robots.ts` | Crawl rules. |
| `app/opengraph-image.tsx` | PG-13 OG card. |
| `tests/game/coach-marks.test.ts` | Copy has no mature / 21+. |
| `tests/game/opening-prologue.test.ts` | Fallback parses to 3 choices. Word cap is the short beat. |
| `tests/game/play-streak.test.ts` | Streak edges. |
| `tests/game/keepsake-card.test.ts` | Active affiliate vs everyone else. Quote trim. |
| `tests/art/bloat-guard.test.ts` | Cap and stale plan. |
| `tests/art/generation-budget.test.ts` | 8 per user, 12 anonymous, warm bypass is not this function. |
| `tests/art/prompt-overlay.test.ts` | No prompt text in image UI. |
| `tests/seo/public-routes.test.ts` | Exact path list, description, robots disallow. |

### Modify

| File | Change |
|---|---|
| `lib/game/opening-prologue.ts` | Short beat constant plus exported fallback narration. |
| `app/actions/game-engine-actions.ts` | Use the exported fallback. Do not duplicate the string. |
| `components/onboarding.tsx` | Delete the slide wall, the tutorial `Dialog`, and every Mature control. Render one coach. |
| `components/home-page-client.tsx` | Always render `GameLobby`. Drop the full-page onboarding swap. |
| `components/game-lobby.tsx` | Shorter hero, Play free, 12-turn line, proof chips, coach, streak slot. No mature words. |
| `components/content-warning.tsx` | PG-13 advisory only. 44px dismiss. |
| `components/game/first-game-tutorial.tsx` | Replace the four-step banner with one play coach. |
| `components/game-board.tsx` | Render the coach with no step props. |
| `components/hud/settings-panel.tsx` | "How to Play" replays the play coach. Delete `HowToPlayDialog`. Pass `onUpgrade` into `QuotaMeter`. |
| `components/game/game-header.tsx` | New optional `onUpgrade` passed into settings. |
| `components/hud/quota-meter.tsx` | Day-window copy uses `quota.limit`. Soft button opens the modal. |
| `components/game/in-game-upgrade-modal.tsx` | Offer buttons `min-h-11`. No new copy that says mature. |
| `components/hud/narration-panel.tsx` | `sessionId` prop. Share and capture under the latest narration only. |
| `lib/art/webp-encode.ts` | Export `encodeArtWebpAtQuality`. |
| `lib/art/cache.ts` | Storage adapter, inline cap, prune after inline insert. |
| `lib/art/image-bytes.ts` | ETag, immutable vs private cache, payload `immutable` flag. |
| `lib/billing/quota.ts` | `kind` includes `"library_art"`. `userId` may be null. |
| `app/api/art/[assetKey]/route.ts` | Budget on miss, 304 on `If-None-Match`, private cache when not stored. |
| `scripts/warm-art.mjs` | Send `x-eldoria-art-warm` when `ART_WARM_SECRET` is set. |
| `app/api/generate-scene/route.ts` | Success JSON is `{ imageUrl }` only. |
| `components/scene-image.tsx` | Delete `imagePrompt` state. |
| `components/art/cached-art-image.tsx` | Blur-up skeleton. `framing` prop. |
| `components/motion/art-ken-burns.tsx` | Face-safe origin class. |
| `components/game/scene-header-art.tsx` | `object-top` and focal point `50% 18%`. |
| `components/game/hero-portrait.tsx` | `object-top` on the portrait crop. |
| `app/globals.css` | Ken Burns origin and keyframes. |
| `components/game/capture-keepsake-button.tsx` | `min-h-11`. |
| `app/actions/keepsake-actions.ts` | Drop media quota. Length cap. 30-row prune. New `getKeepsakeShareTarget`. |
| `app/page.tsx` | Load recap. Export page metadata. |
| `app/layout.tsx` | `metadataBase`, OG, Twitter, PG-13 description. No sitewide canonical. |
| `app/sitemap.ts` | Exact public list. No `lastModified: new Date()`. |
| Public pages listed in Batch 4 | Canonical and OG via `publicPageMetadata`. |
| `tests/lib/copy-lint.test.ts` | Homepage and SEO surfaces ban `mature`, `nsfw`, and `21+`. |
| `tests/art/image-bytes.test.ts` | ETag and cache header assertions. |

### Do not create

`scripts/023_*.sql`. A Supabase client package. A Vercel Blob store in the dashboard. A new `kind` check constraint.

---

### Task 1: Coach marks, opening choice, homepage, quota nudge

**Files:**
- Create: `lib/game/coach-marks.ts`
- Create: `components/game/coach-mark.tsx`
- Create: `tests/game/coach-marks.test.ts`
- Create: `tests/game/opening-prologue.test.ts`
- Modify: `lib/game/opening-prologue.ts`
- Modify: `app/actions/game-engine-actions.ts` (the local `FALLBACK_OPENING` and the `openingAction` template that already interpolates `OPENING_DM_WORD_CAP`)
- Modify: `components/onboarding.tsx`
- Modify: `components/home-page-client.tsx`
- Modify: `components/game-lobby.tsx`
- Modify: `components/content-warning.tsx`
- Modify: `components/game/first-game-tutorial.tsx`
- Modify: `components/game-board.tsx` (the `<FirstGameTutorialBanner ... />` under `GameHeader`)
- Modify: `components/hud/settings-panel.tsx`
- Modify: `components/game/game-header.tsx`
- Modify: `components/hud/quota-meter.tsx`
- Modify: `components/game/in-game-upgrade-modal.tsx` (`OfferRow` button `className` includes `h-8`)
- Test: `tests/lib/copy-lint.test.ts` (homepage list; full assertion is finished in Task 4)

**Interfaces:**
- Consumes: `FREE_DAILY_AI_TURNS`, `QuotaView`, `InGameUpgradeModal`, `GameHeaderProps.onTurnsPillClick`, `OPENING_DM_WORD_CAP`, `splitChoicesFromDmText`.
- Produces:

```ts
export type CoachMarkId = "lobby" | "play"

export interface CoachMarkCopy {
  id: CoachMarkId
  title: string
  body: string
}

export const COACH_REPLAY_EVENT = "eldoria:replay-coach"

export function coachStorageKey(id: CoachMarkId): string

export const COACH_MARKS: Record<CoachMarkId, CoachMarkCopy>

export const OPENING_FALLBACK_NARRATION: string
```

`CoachMark` props: `{ markId: CoachMarkId }`. It reads `COACH_MARKS[markId]`. No title/body props, so the homepage cannot drift from the tested copy.

`QuotaMeter` props become `{ refreshKey?: number; onUpgrade?: () => void }`.

`GameHeaderProps` and `GameSettingsPanel` gain optional `onUpgrade?: () => void`. `GameBoard` passes `onUpgrade={() => setUpgradeOpen(true)}` on `GameHeader`. The header already has `onTurnsPillClick={() => setUpgradeOpen(true)}`. Pass the same callback. Do not auto-open the modal when `nearLimit` becomes true.

- [ ] **Step 1: Write the failing tests**

`tests/game/coach-marks.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { COACH_MARKS, coachStorageKey } from "@/lib/game/coach-marks"

describe("coach marks", () => {
  it("uses one lobby key and one play key", () => {
    expect(coachStorageKey("lobby")).toBe("eldoria_coach_v1_lobby")
    expect(coachStorageKey("play")).toBe("eldoria_coach_v1_play")
    expect(coachStorageKey("lobby")).not.toBe("eldoria_game_guide_v2")
  })

  it("stays PG-13 and names the first choice", () => {
    const blob = `${COACH_MARKS.lobby.title}\n${COACH_MARKS.lobby.body}\n${COACH_MARKS.play.title}\n${COACH_MARKS.play.body}`
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(COACH_MARKS.lobby.body.toLowerCase()).toMatch(/play free/)
    expect(COACH_MARKS.play.body.toLowerCase()).toMatch(/choice/)
  })
})
```

`tests/game/opening-prologue.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

describe("opening prologue", () => {
  it("asks for a short beat that ends on three choices", () => {
    expect(OPENING_DM_WORD_CAP).toMatch(/70–110 words/)
    expect(OPENING_DM_WORD_CAP).toMatch(/\[CHOICES\]/)
    expect(OPENING_DM_WORD_CAP).toMatch(/exactly 3/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/150–250/)
    expect(OPENING_DM_WORD_CAP).not.toMatch(/mature|21\+/i)
  })

  it("fallback is a stake plus three distinct choices", () => {
    const { narration, choices } = splitChoicesFromDmText(OPENING_FALLBACK_NARRATION)
    expect(choices).toHaveLength(3)
    expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(3)
    expect(wordCount(narration)).toBeLessThanOrEqual(110)
    expect(narration.toLowerCase()).toMatch(/rivervale/)
    expect(OPENING_FALLBACK_NARRATION).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/coach-marks.test.ts tests/game/opening-prologue.test.ts`

Expected: FAIL because the exports do not exist.

- [ ] **Step 3: Implement the pure modules and the opening strings**

`lib/game/coach-marks.ts`:

```ts
export type CoachMarkId = "lobby" | "play"

export interface CoachMarkCopy {
  id: CoachMarkId
  title: string
  body: string
}

export const COACH_REPLAY_EVENT = "eldoria:replay-coach"

export function coachStorageKey(id: CoachMarkId): string {
  return `eldoria_coach_v1_${id}`
}

export const COACH_MARKS: Record<CoachMarkId, CoachMarkCopy> = {
  lobby: {
    id: "lobby",
    title: "Start on a choice",
    body: "Type a name, tap Play free, and the first scene ends on three things you can do. Twelve turns come back every day.",
  },
  play: {
    id: "play",
    title: "The gold buttons are your move",
    body: "Tap a choice under the scene, or type your own action and send it. Dice only appear when the story asks for a roll.",
  },
}
```

`lib/game/opening-prologue.ts` replaces the current constant and adds the fallback. The fallback narration, before the `[CHOICES]` block, is 63 whitespace-separated tokens (the em dash counts as one under the test's `split(/\s+/)`), which is under the 110-word cap:

```ts
/** Opening beat constraints injected into the DM system prompt. */
export const OPENING_DM_WORD_CAP =
  "OPENING CHAPTER: Write 70–110 words only. The first two sentences put the hero in immediate trouble or an urgent invitation in Rivervale at dusk. One named NPC speaks one line. Then [CHOICES] with exactly 3 concrete actions. Do not write the hero's dialogue. Do not decide the hero's feelings."

export const OPENING_FALLBACK_NARRATION = `The door of the Tarnished Flagon slams shut behind you. Rain needles the square, and a hooded stranger slides a sealed letter across the bar — your name, in a hand you have never seen.

"They are already outside," the stranger whispers. "Leave with me, or Rivervale burns at dusk."

A shout rolls down the street. The innkeeper's hand freezes on a mug.

[CHOICES]
Take the letter and follow the stranger into the rain
Stay and warn the innkeeper before the door opens
Slip out the back and see who is waiting in the square`
```

In `app/actions/game-engine-actions.ts`:

- Import `OPENING_FALLBACK_NARRATION` beside `OPENING_DM_WORD_CAP`.
- Delete the local `FALLBACK_OPENING` template. Assign `narration = OPENING_FALLBACK_NARRATION` in the quota-exhausted branch (the block that today sets `narration = FALLBACK_OPENING` and then calls `splitChoicesFromDmText`).
- In the `openingAction` string, replace the sentence `End with [CHOICES] (2–3 options).` with `End with [CHOICES] and exactly 3 options.` Leave the mature-mode branch of `openingAction` as it is. That string is a model instruction inside a game session, not a homepage surface. Do not add Mature Mode wording to `OPENING_DM_WORD_CAP` or the fallback.
- Leave `maxOutputTokens: isOpeningBeat ? 320 : 360` unchanged. 320 tokens covers 110 words.

- [ ] **Step 4: Replace the tutorial wall with one coach**

`components/game/coach-mark.tsx` (`"use client"`):

- On mount, if `localStorage.getItem(coachStorageKey(markId))` is set, render null. Storage exceptions render the coach (private mode).
- Listen for `window` event `COACH_REPLAY_EVENT`. Detail must be `{ id: CoachMarkId }`. If `detail.id === markId`, remove the storage key and show the coach.
- Layout: `role="status"`, not a `Dialog`, not a `Sheet`, not `position: fixed`. Classes: `mx-0 mt-2 rounded-xl border border-primary/35 bg-card/80 p-3`. Title `text-sm font-semibold`. Body `text-sm leading-relaxed`.
- Dismiss button: `type="button"`, `min-h-11 min-w-11`, label `Got it`. On click, `localStorage.setItem(coachStorageKey(markId), "1")` and hide.
- Do not render a Next button and do not advance a step index.

`components/game/first-game-tutorial.tsx` becomes a re-export wrapper:

```tsx
"use client"
export { COACH_REPLAY_EVENT } from "@/lib/game/coach-marks"
import { CoachMark } from "@/components/game/coach-mark"
export function FirstGameTutorialBanner() {
  return <CoachMark markId="play" />
}
```

Delete `useFirstGameTutorial`, `STEPS`, and `STORAGE_KEY`.

In `components/game-board.tsx`, remove the `useFirstGameTutorial()` call and render `<FirstGameTutorialBanner />` with no props where the old banner sits (still directly under `GameHeader`, still behind `!isInitializing` if that condition is easy to keep: `!isInitializing && <FirstGameTutorialBanner />`).

`components/onboarding.tsx`: delete `TUTORIAL_SLIDES`, the quickstart character grid, the custom-character step, both Mature `Switch` blocks, `AgeVerificationModal`, `showTutorialDialog`, and the `Dialog`. Keep the export name and props so the type does not break:

```tsx
"use client"
import { CoachMark } from "@/components/game/coach-mark"

interface OnboardingProps {
  onComplete: () => void
  onSkip?: () => void
}

export function Onboarding(_props: OnboardingProps) {
  return <CoachMark markId="lobby" />
}
```

The props stay in the type so `HomePageClient` can keep passing them during the edit, then stop passing them. Prefix with an underscore or omit the names if eslint complains about unused args. The coach dismisses itself. `onComplete` / `onSkip` are no longer required for persistence.

`components/home-page-client.tsx`:

- Delete `showOnboarding`, `ONBOARDING_COMPLETE_KEY`, `handleOnboardingComplete`, `handleSkipOnboarding`, and the `if (showOnboarding)` branch.
- Always render `<GameLobby initialSessions={initialSessions} legalStatus={legalStatus} />` after the existing loading skeleton.
- Add optional `recap` in Task 3. In this task the props stay `{ initialSessions, legalStatus }`.

`components/game-lobby.tsx`:

- Hero header classes become `relative h-[38dvh] min-h-[220px] max-h-[420px] w-full overflow-hidden`. Keep `CachedArtImage` `assetKey="landing.hero"` `version="2"` `objectPosition="66% 50%"` and the gradients. Keep the safe-area header row.
- H1 stays `ELDORIA`. Subtitle stays the current PG-13 line: `A living romance-and-fantasy novel where you are the hero. Every choice turns the page.`
- Main order for a first-time player with no sessions: coach (`<Onboarding onComplete={() => undefined} />` or `<CoachMark markId="lobby" />`), name field, Play free card, one proof row, content warning, pricing line, footer. Resume and completed lists stay above the name field when they exist, so a returning player sees Continue before the form.
- Primary button label becomes `Play free`. Busy label stays `Opening your book…`. Keep `min-h-12 h-12 text-base`, `disabled={isCreating || !playerName.trim()}`, and `handleSinglePlayer`.
- Under the button, one line: `Free · {FREE_DAILY_AI_TURNS} turns each day · no download`. Import `FREE_DAILY_AI_TURNS` from `@/lib/billing/plans`.
- Replace the "How this works" button. It always renders (do not gate on `onShowTutorial`). `min-h-11`, label `How this works`, `onClick` dispatches `new CustomEvent(COACH_REPLAY_EVENT, { detail: { id: "lobby" } })`. Leave `onShowTutorial` on the props type so existing callers typecheck, and stop calling it.
- Proof row, three wrapping chips, `text-xs`, no fake numbers: `Choices, not a script` · `Dice when it matters` · `Your story stays in this browser`. Container `flex flex-wrap gap-2` and `min-w-0` so 390px does not scroll sideways.
- Move `<ContentWarning />` to after the Play free card.
- Replace the footer sentence `Play free as a guest — a handful of AI turns each day` with `Play free as a guest. {FREE_DAILY_AI_TURNS} AI turns each day, then the story waits until tomorrow.` Keep the signup and pricing links.
- `LobbyPricingTeaser` is tall. On small screens render a single link instead of the full panel: wrap `<LobbyPricingTeaser />` in `hidden sm:block` and add `sm:hidden` link `See plans` to `/pricing` with the text `{FREE_DAILY_AI_TURNS} free turns a day`. The link is `inline-flex min-h-11 items-center`.
- Name input stays `text-base` and `h-12 min-h-12`.
- Do not add the words mature, NSFW, or 21+.

`components/content-warning.tsx` body becomes:

`Eldoria is a fantasy story with combat, peril, and dark themes. Stories are written by AI and can surprise you.`

Delete the Mature Mode sentence. Dismiss button classes: `min-h-11 min-w-11 size-11`. Keep the localStorage key `eldoria_content_warning_dismissed`.

`components/hud/settings-panel.tsx`:

- Delete `HOW_TO_PLAY_SLIDES`, `HowToPlayDialog`, and `tutorialOpen`.
- `handleHowToPlay` closes the sheet and dispatches `COACH_REPLAY_EVENT` with `{ id: "play" }`.
- Add `onUpgrade?: () => void` to `GameSettingsPanelProps` and pass it to `<QuotaMeter onUpgrade={onUpgrade} />`.

`components/game/game-header.tsx`: add `onUpgrade?: () => void` to `GameHeaderProps` and pass it to `GameSettingsPanel`.

`components/game-board.tsx`: pass `onUpgrade={() => setUpgradeOpen(true)}` on `GameHeader`.

`components/hud/quota-meter.tsx`:

- When `quota.window === "day"`, the label is `Free turns today` and a second line reads `{quota.limit} free turns, back at midnight UTC`. When `quota.window === "month"`, keep `AI turns this month` and do not claim a daily refill.
- The `used / limit` line stays.
- When `quota.nearLimit || exhausted`, render a `<button type="button" className="min-h-11 ...">` instead of the `<Link href="/pricing">` if `onUpgrade` is set. Label when exhausted and `window === "day"`: `Today's free turns are used`. Label when near the limit: `Keep the story going`. `onClick` calls `onUpgrade`. If `onUpgrade` is omitted, keep a `<Link href="/pricing">` with `min-h-11` and the same labels. Do not open anything on mount.
- Do not use the words mature or 21+.

`components/game/in-game-upgrade-modal.tsx`: `OfferRow` button class becomes `btn-ember border-0 min-h-11 h-11 text-xs`. Do not change prices, checkout, or the default description. Do not add Mature Mode.

- [ ] **Step 5: Run the tests**

Run: `pnpm exec vitest run tests/game/coach-marks.test.ts tests/game/opening-prologue.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. Copy-lint still passes because onboarding no longer needs a 21+ exception and the portrait-anchor test is unchanged.

- [ ] **Step 6: Commit**

```bash
git add lib/game/coach-marks.ts lib/game/opening-prologue.ts components/game/coach-mark.tsx components/game/first-game-tutorial.tsx components/onboarding.tsx components/home-page-client.tsx components/game-lobby.tsx components/content-warning.tsx components/game-board.tsx components/hud/settings-panel.tsx components/game/game-header.tsx components/hud/quota-meter.tsx components/game/in-game-upgrade-modal.tsx app/actions/game-engine-actions.ts tests/game/coach-marks.test.ts tests/game/opening-prologue.test.ts
git commit -m "feat: coach the first scene and state the 12 free turns"
```

**Edge cases:**

- localStorage throws: show the coach, and a failed write still hides it for this page view.
- Replay event with a bad `detail`: ignore it.
- `quota` null: `QuotaMeter` still returns null. No layout shift beyond the existing behavior.
- `quota.limit === null`: unlimited copy stays `used · unlimited`. No "12 free turns" line.
- Opening model returns no `[CHOICES]` block: existing `ensureDistinctChoices` fills lanes only when a block was parsed and came back short. The fallback path always has a block. Do not change `ensureDistinctChoices`.
- Keyboard: the name field is already `text-base`. Do not wrap the lobby in a fixed footer.

---

### Task 2: Art storage adapter, Postgres cap, cache headers, face-safe framing

**Files:**
- Create: `lib/art/bloat-guard.ts`
- Create: `lib/art/object-storage.ts`
- Create: `lib/art/generation-budget.ts`
- Create: `tests/art/bloat-guard.test.ts`
- Create: `tests/art/generation-budget.test.ts`
- Create: `tests/art/prompt-overlay.test.ts`
- Modify: `lib/art/webp-encode.ts`
- Modify: `lib/art/cache.ts`
- Modify: `lib/art/image-bytes.ts`
- Modify: `lib/billing/quota.ts`
- Modify: `app/api/art/[assetKey]/route.ts`
- Modify: `scripts/warm-art.mjs`
- Modify: `app/api/generate-scene/route.ts`
- Modify: `components/scene-image.tsx`
- Modify: `components/art/cached-art-image.tsx`
- Modify: `components/motion/art-ken-burns.tsx`
- Modify: `components/game/scene-header-art.tsx`
- Modify: `components/game/hero-portrait.tsx`
- Modify: `app/globals.css`
- Modify: `tests/art/image-bytes.test.ts`

**Interfaces:**
- Consumes: `encodeArtWebp`, `peekGeneratedArt`, `getOrCreateGeneratedArt`, `bytesFromStoredArtUrl`, `recordAiCall`, `estimateAiCallCostMicrocents`, `dayStartUtc`, `getAuthSession`, `getAnonUserId`, `parseArtAssetKey`, `artPromptForKey`.
- Produces:

```ts
// lib/art/bloat-guard.ts
export const ART_INLINE_MAX_BYTES = 200_000
export const ART_POSTGRES_BUDGET_BYTES = 40_000_000
export const ART_WEBP_QUALITY_STEPS = [80, 60, 40] as const

export interface ArtFootprint {
  assetKey: string
  createdAt: number // epoch ms
  byteSize: number
}

export function planStalePrune(rows: ArtFootprint[], budgetBytes?: number): string[]

// lib/art/generation-budget.ts
export const LIBRARY_ART_DAILY_CAP = 8
export const ANON_LIBRARY_ART_DAILY_CAP = 12

export function libraryArtGenerationAllowed(input: {
  used: number
  cap: number
}): boolean

// lib/art/object-storage.ts
export type ArtStorageMode = "vercel_blob" | "supabase" | "postgres"

export function resolveArtStorageMode(env: {
  blobToken?: string
  supabaseUrl?: string
  supabaseKey?: string
  supabaseBucket?: string
}): ArtStorageMode

export async function putArtObject(
  assetKey: string,
  bytes: Buffer,
  contentType: string,
): Promise<string | null>

// lib/art/webp-encode.ts
export async function encodeArtWebpAtQuality(bytes: Buffer, quality: number): Promise<Buffer | null>

// lib/art/image-bytes.ts
export function artEntityTag(bytes: Buffer): string
export function artImageCacheHeaders(
  contentType: string,
  bytes: Buffer,
  immutable: boolean,
): HeadersInit

export async function getArtImagePayload(
  assetKey: string,
  buildPrompt: () => string,
): Promise<{ bytes: Buffer; contentType: string; immutable: boolean } | null>
```

`artImageCacheHeaders` today takes only `contentType`. The only caller is `app/api/art/[assetKey]/route.ts`. Update both. `tests/art/image-bytes.test.ts` does not call `artImageCacheHeaders` today; extend it.

`CachedArtImage` gains optional `framing?: "face" | "scene"`. Default `"scene"`. `"face"` sets `object-cover object-top` and default `objectPosition` `50% 18%` when the caller did not pass `objectPosition`. `"scene"` does not override a caller-supplied `objectPosition`.

- [ ] **Step 1: Write the failing tests**

`tests/art/bloat-guard.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { ART_INLINE_MAX_BYTES, ART_POSTGRES_BUDGET_BYTES, planStalePrune } from "@/lib/art/bloat-guard"

describe("art bloat guard", () => {
  it("keeps external rows out of the plan and deletes oldest inline rows first", () => {
    const keys = planStalePrune(
      [
        { assetKey: "new", createdAt: 30, byteSize: 150_000 },
        { assetKey: "old", createdAt: 10, byteSize: 150_000 },
        { assetKey: "mid", createdAt: 20, byteSize: 150_000 },
      ],
      200_000,
    )
    expect(keys).toEqual(["old", "mid"])
  })

  it("deletes nothing when the budget already holds", () => {
    expect(
      planStalePrune([{ assetKey: "a", createdAt: 1, byteSize: 100 }], ART_POSTGRES_BUDGET_BYTES),
    ).toEqual([])
  })

  it("locks the inline cap at 200KB", () => {
    expect(ART_INLINE_MAX_BYTES).toBe(200_000)
  })
})
```

`planStalePrune` sorts a copy by `createdAt` ascending and drops keys until the remaining sum is `<= budget`. It does not mutate the input array.

`tests/art/generation-budget.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  ANON_LIBRARY_ART_DAILY_CAP,
  LIBRARY_ART_DAILY_CAP,
  libraryArtGenerationAllowed,
} from "@/lib/art/generation-budget"

describe("library art budget", () => {
  it("allows the 8th user generation and blocks the 9th", () => {
    expect(libraryArtGenerationAllowed({ used: 7, cap: LIBRARY_ART_DAILY_CAP })).toBe(true)
    expect(libraryArtGenerationAllowed({ used: 8, cap: LIBRARY_ART_DAILY_CAP })).toBe(false)
  })

  it("caps anonymous misses at 12", () => {
    expect(libraryArtGenerationAllowed({ used: 11, cap: ANON_LIBRARY_ART_DAILY_CAP })).toBe(true)
    expect(libraryArtGenerationAllowed({ used: 12, cap: ANON_LIBRARY_ART_DAILY_CAP })).toBe(false)
  })
})
```

`libraryArtGenerationAllowed` is `input.used < input.cap` when both are finite and `used >= 0` and `cap > 0`. Otherwise false.

`tests/art/prompt-overlay.test.ts` reads these files as text (same `fs` style as `tests/lib/copy-lint.test.ts`):

- `components/scene-image.tsx`
- `components/art/cached-art-image.tsx`
- `components/game/scene-header-art.tsx`
- `components/motion/art-ken-burns.tsx`
- `components/game/hero-portrait.tsx`
- `components/game/capture-keepsake-button.tsx`
- `components/game/share-keepsake-button.tsx` (skip the assertion if the file does not exist yet; Task 3 adds it and this test must then include it)
- `app/api/generate-scene/route.ts`

Assertions:

- None of the component files match `/\{imagePrompt\}/`, `/\{artPrompt\}/`, `/\{[^}]*\.prompt\}/`, or `/alt=\{[^}]*(prompt|artPrompt)/`.
- `components/scene-image.tsx` does not contain `setImagePrompt` or `imagePrompt`.
- `app/api/generate-scene/route.ts` does not contain `prompt: imagePrompt` and the `ImageGenerationResponse` interface is `{ imageUrl: string }` with no `prompt` field. Assert `export` is unnecessary; assert the source does not include `prompt: string` inside `interface ImageGenerationResponse` and does not include `prompt: imagePrompt`.

Extend `tests/art/image-bytes.test.ts`:

```ts
import { artEntityTag, artImageCacheHeaders } from "@/lib/art/image-bytes"

it("sets an immutable etag and a private header when the row was not stored", () => {
  const bytes = Buffer.from("webp-bytes")
  const tag = artEntityTag(bytes)
  expect(tag.startsWith('"')).toBe(true)
  expect(tag.endsWith('"')).toBe(true)
  expect(artEntityTag(bytes)).toBe(tag)
  const immortal = artImageCacheHeaders("image/webp", bytes, true)
  expect(immortal).toMatchObject({
    "Content-Type": "image/webp",
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: tag,
  })
  const fresh = artImageCacheHeaders("image/webp", bytes, false)
  expect(fresh).toMatchObject({
    "Content-Type": "image/webp",
    "Cache-Control": "private, max-age=3600",
    ETag: tag,
  })
})
```

- [ ] **Step 2: Run the new tests and confirm they fail**

Run: `pnpm exec vitest run tests/art/bloat-guard.test.ts tests/art/generation-budget.test.ts tests/art/prompt-overlay.test.ts tests/art/image-bytes.test.ts`

Expected: FAIL on missing exports, and prompt-overlay FAIL on `setImagePrompt` / `prompt: imagePrompt` until Step 3 removes them.

- [ ] **Step 3: Implement storage, prune, headers, and the prompt leak**

`lib/art/bloat-guard.ts` is pure. Implement `planStalePrune` as specified. No `server-only` import.

`lib/art/generation-budget.ts` is pure. No database import.

`lib/art/webp-encode.ts`: extract the sharp pipeline into `encodeArtWebpAtQuality(bytes, quality)`. `encodeArtWebp` calls it with `ART_WEBP_QUALITY`. Same resize options as today (`fit: "inside"`, `withoutEnlargement: true`, `effort: 4`, `.rotate()`).

`lib/art/object-storage.ts` (`import "server-only"`):

```ts
export function resolveArtStorageMode(env: {
  blobToken?: string
  supabaseUrl?: string
  supabaseKey?: string
  supabaseBucket?: string
}): ArtStorageMode {
  if (env.blobToken?.trim()) return "vercel_blob"
  if (env.supabaseUrl?.trim() && env.supabaseKey?.trim() && env.supabaseBucket?.trim()) return "supabase"
  return "postgres"
}
```

`putArtObject`:

- Read env through `resolveArtStorageMode`. Postgres mode returns null immediately.
- Blob branch: move the current `uploadToBlob` body from `lib/art/cache.ts` unchanged (`@vercel/blob` `put`, pathname `eldoria-art/${safe}.webp`, `access: "public"`, `addRandomSuffix: false`). On throw, log `art_blob_upload_failed` and fall through to Supabase if that mode's env is also complete; if Blob was the selected mode and it failed, try Supabase only when the Supabase trio is set, else return null.
- Supabase branch: `POST ${SUPABASE_URL}/storage/v1/object/${bucket}/${safe}.webp` with `Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}`, `Content-Type` the passed type, header `x-upsert: true`, body the bytes. Timeout 20s. On 2xx, return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${safe}.webp`. On failure, log `art_supabase_upload_failed` and return null. Do not import `@supabase/supabase-js`. Never log the service role key.
- `safe` is `assetKey.replace(/[^a-z0-9._-]/gi, "_")`, the same rule `uploadToBlob` uses today.

`lib/art/cache.ts` `generateAndPersist`:

- Keep the OpenRouter call and the soften retry.
- Encode with quality steps `[80, 60, 40]` via `encodeArtWebpAtQuality` until `buffer.byteLength <= ART_INLINE_MAX_BYTES` or the steps end. If none fit, `webp` is null.
- Call `putArtObject(assetKey, webp ?? normalized.bytes, webp ? "image/webp" : normalized.contentType)` only when `webp` is non-null. If `putArtObject` returns a URL, store that URL (remote URLs are not subject to the 200KB cap).
- If there is no remote URL and `webp` fits the cap, store `data:image/webp;base64,...`.
- If there is no remote URL and no fitting webp, skip the insert, log `art_inline_skipped`, and return the in-memory `result.imageUrl` so this response can still paint. `immutable` for that response is false (see payload below).
- After a successful insert of a `data:` URL, load footprints with SQL that does not pull `url`. `db.execute` in this repo returns `{ rows }`, the same shape `lib/security/rate-limit.ts` reads:

```ts
import { sql } from "drizzle-orm"
const result = await db.execute(sql`
  select asset_key, octet_length(url)::int as bytes, created_at
  from generated_art
  where url like 'data:%'
`)
const rows = result.rows as { asset_key: string; bytes: number | string; created_at: Date | string }[]
```

Map each row into `ArtFootprint` (`assetKey: asset_key`, `byteSize: Number(bytes)`, `createdAt: new Date(created_at).getTime()`). `planStalePrune`. `db.delete(generatedArt).where(inArray(generatedArt.asset_key, keys))` when the list is non-empty. Do not put the SQL in the pure module.

`getOrCreateGeneratedArt` return value stays `string | null`. Add an internal way for `getArtImagePayload` to know immutability: change `getOrCreateGeneratedArt` to still return the URL string, and have `getArtImagePayload` call `peekGeneratedArt` after `getOrCreateGeneratedArt`. If peek returns a URL, `immutable` is true. If peek is null but generation returned bytes, `immutable` is false. That is one extra primary-key read on the miss path.

`lib/billing/quota.ts`:

- `RecordAiCallInput.kind` adds `"library_art"`.
- `RecordAiCallInput.userId` becomes `string | null`.
- `defaultCallType` has no `library_art` case; callers pass `callType: "scene_art"`.
- `tryInsert` already forwards `userId`. When `userId` is null, insert `user_id: null` directly. Do not send the string `"null"`.
- `countUsedUnits` stays as it is.

`app/api/art/[assetKey]/route.ts` GET:

1. Keep `rejectCrossOrigin`.
2. Keep `parseArtAssetKey` and `artPromptForKey` 400/404.
3. `peekGeneratedArt(key)`. On hit, build the payload from the stored URL through the existing `bytesFromStoredArtUrl` + `optimizeArtBytesForDelivery` path. Do not call `getOrCreateGeneratedArt`. `immutable` true. Skip identity and skip `recordAiCall`.
4. On miss, decide the budget:
   - `warm` if `req.headers.get("x-eldoria-art-warm")` is non-empty and equals `process.env.ART_WARM_SECRET` and that env var is non-empty. Compare lengths first so a missing secret never matches. On the warm path set `userId` to null and skip the count.
   - Else `userId = (await getAuthSession())?.user?.id ?? (await getAnonUserId())`.
   - Count rows: `kind = 'library_art'` and `created_at >= dayStartUtc()`. If `userId` is a string, also `user_id = userId` and cap `LIBRARY_ART_DAILY_CAP`. If `userId` is null, cap `ANON_LIBRARY_ART_DAILY_CAP` and require `user_id` is null.
   - If `!libraryArtGenerationAllowed`, return 429 JSON `{ error: "Art generation limit reached", code: "ART_BUDGET" }`.
5. Call `getArtImagePayload(key, () => prompt)`.
6. Audit this miss before returning. Do not change `getOrCreateGeneratedArt`'s return type. The audit model string is the constant `google/gemini-2.5-flash-image`, the same string `app/api/generate-portrait/route.ts` already writes. When the payload is non-null, `recordAiCall` with `status: "ok"` and `estimatedCostMicrocents: estimateAiCallCostMicrocents({ model: "google/gemini-2.5-flash-image", callType: "scene_art", units: 1 })`. When the payload is null, `recordAiCall` with `status: "error"` and `estimatedCostMicrocents: 0`. Both calls use `userId: userId ?? null`, `kind: "library_art"`, `callType: "scene_art"`, `provider: "openrouter"`, and that model string. `immutable` does not decide whether the row is written. A miss that could not be stored still counts toward the cap. A cache hit never reaches this step.
7. If the payload is null, return 503 `{ error: "Art unavailable" }`.
8. If the request header `If-None-Match` contains the payload's `artEntityTag` and `immutable` is true, return `new Response(null, { status: 304, headers: artImageCacheHeaders(...) })`.
9. Else return the bytes with `artImageCacheHeaders(contentType, bytes, immutable)`.

`artEntityTag` is `"${sha256 hex of the bytes}"` using `node:crypto` `createHash("sha256")`, wrapped in double quotes, full hex (64 chars). Stable for the same bytes.

`scripts/warm-art.mjs`: when `process.env.ART_WARM_SECRET` is non-empty, pass header `x-eldoria-art-warm` on the `fetch`. Do not print the secret.

`app/api/generate-scene/route.ts`: `ImageGenerationResponse` is `{ imageUrl: string }`. The JSON success body is `{ imageUrl: imageResult.imageUrl }`. Keep generating `imagePrompt` locally for the OpenRouter call. Do not return it.

`components/scene-image.tsx`: delete `imagePrompt` state and `setImagePrompt(data.prompt)`.

`components/art/cached-art-image.tsx`:

- Wrap the `Image` in a container. When `fill`, the container is `absolute inset-0`. When not `fill`, the container is `relative` with the width and height.
- While `!loaded && !failed`, render an empty `div` with `absolute inset-0 animate-pulse bg-[oklch(0.2_0.014_55)]` and `aria-hidden`. No second image request. No prompt text.
- Keep the opacity transition on the `Image`.
- `framing === "face"` adds `object-cover object-top` and uses `objectPosition ?? "50% 18%"`.

`app/globals.css` replace the Ken Burns rule:

```css
@keyframes motion-ken-burns-keyframes {
  0% { transform: scale(1.04) translate3d(0, 0, 0); }
  100% { transform: scale(1.08) translate3d(-1%, 0, 0); }
}
.motion-ken-burns-inner {
  animation: motion-ken-burns-keyframes 24s ease-in-out infinite alternate;
  transform-origin: center top;
  will-change: transform;
}
```

The upward translate is gone so a face at the top of the frame stays in frame. `components/motion/art-ken-burns.tsx` does not need a new prop if the CSS origin is top for every Ken Burns user. Scene header is the only production caller. Keep the reduced-motion branch (`useReducedMotion` skips the class).

`components/game/scene-header-art.tsx`: on the location `CachedArtImage`, set `framing="face"`, `className="object-cover object-top"`, `objectPosition="50% 18%"`. On the hero circle `Image` and the archetype `CachedArtImage`, add `object-top` (and `framing="face"` on `CachedArtImage`). `alt` stays `` `${locationLabel} — Eldoria` `` and `hero.name`. Do not render `lookLine` as a prompt; it is already a one-line appearance summary. Leave it.

`components/game/hero-portrait.tsx`: add `object-top` next to the existing `object-cover` on both the `Image` and the `CachedArtImage`.

- [ ] **Step 4: Run the art tests**

Run: `pnpm exec vitest run tests/art/bloat-guard.test.ts tests/art/generation-budget.test.ts tests/art/prompt-overlay.test.ts tests/art/image-bytes.test.ts tests/art/soften-prompt.test.ts tests/billing/record-ai-call.test.ts`

Expected: PASS. `record-ai-call` still passes because `userId: string` is assignable to `string | null`.

- [ ] **Step 5: Commit**

```bash
git add lib/art components/art components/scene-image.tsx components/game/scene-header-art.tsx components/game/hero-portrait.tsx components/motion/art-ken-burns.tsx app/globals.css app/api/art app/api/generate-scene/route.ts lib/billing/quota.ts scripts/warm-art.mjs tests/art
git commit -m "feat: cap inline art and serve it with an etag"
```

**Edge cases:**

- `generated_art` empty: prune selects nothing and inserts one capped row.
- All URLs are `https://`: the footprint query returns no rows. Nothing is deleted.
- Two misses for the same key: `onConflictDoUpdate` stays. Both may call OpenRouter. Accept that. Do not add a lock table.
- `ART_WARM_SECRET` unset: the header never authorizes, even if the client sends an empty header.
- `BLOB_READ_WRITE_TOKEN` set but Blob throws: fall through to Supabase if configured, else the inline path. Do not throw to the route.
- Supabase env partial (URL set, key missing): `resolveArtStorageMode` returns `postgres` when Blob is also unset. Do not send a request.
- sharp missing: `encodeArtWebpAtQuality` returns null, no inline insert, the bytes that did come back are private-cached, and the miss still audits `status: "ok"` because OpenRouter spent a generation. If OpenRouter itself failed, `getArtImagePayload` returns null, the route stays 503, and the miss audits `status: "error"` with `estimatedCostMicrocents: 0`. Either audit row uses `kind: "library_art"`, so the next miss counts toward the cap.
- Prompt text never becomes `alt`, a caption, or a sibling paragraph of `CachedArtImage`.

---

### Task 3: Shareable keepsake cards and the return-visit recap

**Files:**
- Create: `lib/game/keepsake-card.ts`
- Create: `lib/game/play-streak.ts`
- Create: `components/game/share-keepsake-button.tsx`
- Create: `components/game/streak-recap-card.tsx`
- Create: `app/actions/retention-actions.ts`
- Create: `tests/game/keepsake-card.test.ts`
- Create: `tests/game/play-streak.test.ts`
- Modify: `app/actions/keepsake-actions.ts`
- Modify: `components/game/capture-keepsake-button.tsx`
- Modify: `components/hud/narration-panel.tsx`
- Modify: `components/game-board.tsx` (pass `sessionId={initialSession.id}` into `NarrationPanel`)
- Modify: `app/page.tsx`
- Modify: `components/home-page-client.tsx`
- Modify: `components/game-lobby.tsx`
- Modify: `tests/art/prompt-overlay.test.ts` so `share-keepsake-button.tsx` is required, not skipped

**Interfaces:**
- Consumes: `decodeNarrationMessage`, `CODE_RE`, `getAffiliateByUserId`, `siteOrigin`, `getAuthSession`, `getAnonUserId`, `dayStartUtc` is not required here, `sceneArtKeyFromLocation`, `captureKeepsake`, `GameSession`, `aiAuditLog`, `gameEvents`, `players`.
- Produces:

```ts
// lib/game/keepsake-card.ts
export interface KeepsakeShareTarget {
  url: string
  kind: "referral" | "home"
}

export function keepsakeShareUrl(input: {
  origin: string
  affiliateCode: string | null
  affiliateStatus: string | null
}): KeepsakeShareTarget

export function keepsakeQuote(raw: string, max?: number): string

export function keepsakeShareText(input: {
  quote: string
  characterName: string | null
  chapterTitle: string
  url: string
}): string

// lib/game/play-streak.ts
export function utcDayKey(date: Date): string
export function consecutiveUtcStreak(
  playDays: string[],
  now: Date,
): { count: number; continuesToday: boolean }

// app/actions/retention-actions.ts
export interface LobbyRecap {
  streak: number
  continuesToday: boolean
  chapterTitle: string | null
  quote: string | null
  characterName: string | null
}
export async function loadLobbyRecap(sessionId: string | null): Promise<LobbyRecap | null>

// app/actions/keepsake-actions.ts
export async function getKeepsakeShareTarget(): Promise<KeepsakeShareTarget>
```

`captureKeepsake` return type drops `"QUOTA"`. It becomes `{ ok: true } | { ok: false; code: "ERROR"; message: string }`. Update `CaptureKeepsakeButton`, which today branches on `res.code === "QUOTA"`. Remove that branch and the `onQuotaBlocked` prop.

`NarrationPanelProps` gains `sessionId?: string`.

`HomePageClientProps` gains `recap: LobbyRecap | null`. `GameLobby` gains the same prop and renders `StreakRecapCard` when `recap` is non-null.

- [ ] **Step 1: Write the failing tests**

`tests/game/keepsake-card.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { keepsakeQuote, keepsakeShareText, keepsakeShareUrl } from "@/lib/game/keepsake-card"

describe("keepsake card", () => {
  it("appends /r/code only for an active affiliate", () => {
    expect(
      keepsakeShareUrl({ origin: "https://eldoria.app/", affiliateCode: "mira-1", affiliateStatus: "active" }),
    ).toEqual({ url: "https://eldoria.app/r/mira-1", kind: "referral" })
    for (const status of ["pending", "paused", "banned", null]) {
      expect(
        keepsakeShareUrl({ origin: "https://eldoria.app", affiliateCode: "mira-1", affiliateStatus: status }),
      ).toEqual({ url: "https://eldoria.app/", kind: "home" })
    }
    expect(
      keepsakeShareUrl({ origin: "https://eldoria.app", affiliateCode: "Bad Code", affiliateStatus: "active" }),
    ).toEqual({ url: "https://eldoria.app/", kind: "home" })
  })

  it("strips the hidden choice payload and caps the quote", () => {
    const raw = "Rain on the square.\n__choices__:[\"Run\",\"Hide\",\"Speak\"]"
    expect(keepsakeQuote(raw)).toBe("Rain on the square.")
    expect(keepsakeQuote("word ".repeat(80), 40).endsWith("…")).toBe(true)
    expect(keepsakeQuote(raw)).not.toMatch(/__choices__|\[CHOICES\]/)
  })

  it("share text is PG-13 and includes the url", () => {
    const text = keepsakeShareText({
      quote: "Rain on the square.",
      characterName: "Mira",
      chapterTitle: "Rivervale",
      url: "https://eldoria.app/",
    })
    expect(text).toContain("Rain on the square.")
    expect(text).toContain("Mira")
    expect(text).toContain("Rivervale")
    expect(text).toContain("https://eldoria.app/")
    expect(text).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

`keepsakeQuote` uses `decodeNarrationMessage` first, then strips a trailing `[CHOICES]` block, collapses whitespace, and trims to `max` (default 180) with a single ellipsis character `…` when truncated. Truncate on `max - 1` characters of content so the ellipsis fits in `max`.

`keepsakeShareText` is:

```ts
const who = [input.characterName, input.chapterTitle].filter(Boolean).join(", ")
return `${input.quote}\n— ${who}\n${input.url}`
```

`tests/game/play-streak.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { consecutiveUtcStreak, utcDayKey } from "@/lib/game/play-streak"

describe("play streak", () => {
  const now = new Date("2026-06-10T15:00:00.000Z")

  it("counts a run that includes today", () => {
    expect(consecutiveUtcStreak(["2026-06-08", "2026-06-09", "2026-06-10"], now)).toEqual({
      count: 3,
      continuesToday: true,
    })
  })

  it("keeps yesterday's run alive until the UTC day ends", () => {
    expect(consecutiveUtcStreak(["2026-06-08", "2026-06-09"], now)).toEqual({
      count: 2,
      continuesToday: false,
    })
  })

  it("breaks when yesterday is missing", () => {
    expect(consecutiveUtcStreak(["2026-06-08"], now)).toEqual({ count: 0, continuesToday: false })
    expect(consecutiveUtcStreak([], now)).toEqual({ count: 0, continuesToday: false })
  })

  it("formats utc day keys", () => {
    expect(utcDayKey(now)).toBe("2026-06-10")
  })
})
```

Implementation notes for `consecutiveUtcStreak`: build a `Set` from the day strings. Start at `utcDayKey(now)` if that key is in the set, else start at the previous UTC day if that key is in the set, else return `{ count: 0, continuesToday: false }`. Walk backward one UTC day at a time. `continuesToday` is whether today is in the set. Duplicate day strings do not double-count. Ignore keys that do not match `/^\d{4}-\d{2}-\d{2}$/`.

`utcDayKey` uses `getUTCFullYear`, `getUTCMonth`, `getUTCDate` with zero padding. Do not use the runtime local timezone.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/keepsake-card.test.ts tests/game/play-streak.test.ts`

Expected: FAIL on missing modules.

- [ ] **Step 3: Implement share, capture, streak, and the lobby card**

Implement the pure modules to satisfy the tests.

`getKeepsakeShareTarget` in `app/actions/keepsake-actions.ts` (`"use server"` already):

- `const session = await getAuthSession()`.
- `const userId = session?.user?.id ?? null`. Guests get the home URL. Do not call `getUserId()`.
- If `userId` is set, `const row = await getAffiliateByUserId(userId)`.
- `origin = await siteOrigin()`.
- Return `keepsakeShareUrl({ origin, affiliateCode: row?.code ?? null, affiliateStatus: row?.status ?? null })`.

`captureKeepsake`:

- Delete the `mediaAllowance` call and the `QUOTA` return.
- If `input.imageUrl.length > 500` or the value contains whitespace, return `{ ok: false, code: "ERROR", message: "Could not save keepsake" }`.
- After resolving `ownedPlayer`, count rows with `eq(playerKeepsakes.player_id, player.id)`. If count is `>= 30`, delete the oldest by `created_at` until 29 remain (delete one: select the oldest id, delete that id), then insert. A single extra row is enough because each capture adds one.
- Keep the existing insert shape, title slice 120, caption slice 500, `revalidatePath`.
- `image_url` stored is the short path the button passes, not a data URL.

`components/game/capture-keepsake-button.tsx`: remove `onQuotaBlocked`. Button `className` includes `min-h-11`. Keep the success toast `Moment saved to your keepsakes`.

`components/game/share-keepsake-button.tsx` (`"use client"`):

Props:

```ts
{
  title: string
  quote: string
  chapterTitle: string
  characterName: string | null
}
```

On click:

1. `const target = await getKeepsakeShareTarget()`.
2. `const text = keepsakeShareText({ quote, characterName, chapterTitle, url: target.url })`.
3. Draw a canvas `width={1200}` `height={630}` (it does not have to be on screen). Fill `#0d0d14`. Gold `#e4c27a` title `ELDORIA` at 64px serif. Quote in `#f4efe4` at 32px, wrapped by measuring `measureText` in chunks of about 36 characters on spaces. Footer in `#c8b89a` at 24px is `target.url`. No `drawImage`. No prompt string.
4. `canvas.toBlob` as `image/png`. If the blob exists and `navigator.canShare?.({ files: [file] })` and `navigator.share`, call `navigator.share({ files: [file], title: "Eldoria", text, url: target.url })`. On success, stop.
5. If share is missing or throws `AbortError`, stop quietly on abort. On any other failure, or when share is missing, `navigator.clipboard.writeText(text)`. Toast `Link copied`. If clipboard throws, toast the URL as `toast.message(target.url)` so the player can copy it. Do not open a new modal.
6. Button label `Share this moment`, `min-h-11`, `type="button"`.

`components/hud/narration-panel.tsx`:

- Add `sessionId?: string` to the props.
- Under the latest narration event only (the same `latestNarration` already computed), when `sessionId` is set and the decoded narration is non-empty, render a `flex flex-wrap gap-2` row:
  - `ShareKeepsakeButton` with `quote={keepsakeQuote(decoded.narration)}`, `chapterTitle={sceneLocation || "Eldoria"}`, `characterName={currentPlayer?.character_name ?? null}`, `title={currentPlayer?.character_name || "A moment in Eldoria"}`.
  - `CaptureKeepsakeButton` with `sessionId`, `title` sliced the same way, `caption` the quote, `sceneKey={sceneArtKeyFromLocation(sceneLocation)}`, `imageUrl={`/api/art/${sceneArtKeyFromLocation(sceneLocation)}`}`.
- Do not pass the raw event message (it can contain `__choices__:`).
- Do not render these buttons on older events.

`components/game-board.tsx` passes `sessionId={initialSession.id}` on `NarrationPanel`.

`lib/game/play-streak.ts` as tested.

`app/actions/retention-actions.ts`:

```ts
"use server"
```

`loadLobbyRecap(sessionId)`:

- Identity: `(await getAuthSession())?.user?.id ?? (await getAnonUserId())`. If null, return null.
- Select `aiAuditLog.created_at` where `user_id` equals that id, `kind = 'turn'`, and `created_at >= new Date(Date.now() - 400 * 86_400_000)`. Map with `utcDayKey`. Run `consecutiveUtcStreak(days, new Date())`.
- If `sessionId` is null, return the streak with null chapter fields.
- Ownership: select `gameSessions.id` where `id = sessionId` and `owner_user_id = identity`. Also allow a party member: if the owner check misses, select `players.id` where `session_id = sessionId` and `user_id = identity`. If neither matches, ignore the session and return streak only.
- Latest quote: select `gameEvents.message` where `session_id` and `event_type = 'narration'` order by `created_at` desc limit 1. `quote = keepsakeQuote(message)`. If the quote is empty, leave it null.
- Character: `players.character_name` for that session and user. Chapter title: `gameSessions.name`.
- On any throw, return null. The homepage must still render.

`app/page.tsx`: after sessions load, `const recap = await loadLobbyRecap(sessions.find((s) => s.status !== "finished")?.id ?? null)` inside the same `DATABASE_URL` guard. Pass `recap` into `HomePageClient`. If the database is skipped, pass `recap={null}`.

`StreakRecapCard` props are `LobbyRecap`. Render null when `streak === 0 && !quote`. Otherwise a single `section` in normal flow, `rounded-xl border border-primary/20 p-3`, not a dialog.

- If `continuesToday && streak > 0`: `Day {streak} in Eldoria`.
- If `!continuesToday && streak > 0`: `Your {streak}-day streak is waiting. Play today to keep it.`
- If `quote`: one `line-clamp-3 text-sm` paragraph. If `characterName` or `chapterTitle`: a `text-xs` line `{characterName} · {chapterTitle}` omitting empty parts.
- No share button on this card. No Mature Mode. No 21+.

`GameLobby` renders the card after the resume list and before the name field.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/keepsake-card.test.ts tests/game/play-streak.test.ts tests/art/prompt-overlay.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. Prompt-overlay now fails the build if the share button renders a prompt.

- [ ] **Step 5: Commit**

```bash
git add lib/game/keepsake-card.ts lib/game/play-streak.ts components/game/share-keepsake-button.tsx components/game/streak-recap-card.tsx components/game/capture-keepsake-button.tsx app/actions/keepsake-actions.ts app/actions/retention-actions.ts components/hud/narration-panel.tsx components/game-board.tsx app/page.tsx components/home-page-client.tsx components/game-lobby.tsx tests/game/keepsake-card.test.ts tests/game/play-streak.test.ts tests/art/prompt-overlay.test.ts
git commit -m "feat: share a keepsake card and show the play streak"
```

**Edge cases:**

- Affiliate code with uppercase or spaces fails `CODE_RE` and falls back to the homepage URL.
- `siteOrigin()` includes a port on localhost. Do not strip the port. Only strip one trailing slash.
- Quote that is only a `[CHOICES]` block becomes empty. Do not render the share row when `keepsakeQuote` is empty.
- 30 keepsakes: the oldest row is deleted, the new row is inserted, the other 29 stay.
- `imageUrl` of 501 characters, or a data URL (they are far longer than 500): capture returns `ERROR` and does not insert.
- Player owns no session: streak can still show from turn audits. Quote stays null.
- `loadLobbyRecap` for a session id the user does not own: do not return that session's narration.
- Web Share `AbortError`: the player dismissed the sheet. No error toast.
- Canvas `toBlob` fails: share the text and URL without a file.

---

### Task 4: Sitemap, robots, Open Graph, and metadata

**Files:**
- Create: `lib/seo/public-routes.ts`
- Create: `app/robots.ts`
- Create: `app/opengraph-image.tsx`
- Create: `tests/seo/public-routes.test.ts`
- Modify: `app/sitemap.ts`
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`
- Modify: `app/pricing/page.tsx`
- Modify: `app/terms/page.tsx`
- Modify: `app/privacy/page.tsx`
- Modify: `app/refunds/page.tsx`
- Modify: `app/content-policy/page.tsx`
- Modify: `app/cookies/page.tsx`
- Modify: `app/dmca/page.tsx`
- Modify: `app/acceptable-use/page.tsx`
- Modify: `app/ai-disclosure/page.tsx`
- Modify: `app/affiliate-terms/page.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `Metadata` and `MetadataRoute` from `next`. `ImageResponse` from `next/og`.
- Produces:

```ts
export const SEO_DESCRIPTION =
  "Play a free AI fantasy RPG in your browser. You are the hero of Eldoria: make choices, roll dice, and keep a story that remembers you. Twelve turns a day, no download."

export const PUBLIC_SITEMAP_PATHS = [
  "/",
  "/pricing",
  "/terms",
  "/privacy",
  "/refunds",
  "/content-policy",
  "/cookies",
  "/dmca",
  "/acceptable-use",
  "/ai-disclosure",
  "/affiliate-terms",
] as const

export const ROBOTS_DISALLOW = ["/api/", "/admin/", "/game/", "/account/", "/dev/"] as const

export function siteOriginFromEnv(): string

export function publicPageMetadata(input: {
  title: string
  path: (typeof PUBLIC_SITEMAP_PATHS)[number]
  description?: string
}): Metadata
```

`siteOriginFromEnv` returns `(process.env.BETTER_AUTH_URL?.trim() || "https://eldoria.app").replace(/\/$/, "")`.

`publicPageMetadata` sets `title`, `description` (default `SEO_DESCRIPTION`), `alternates.canonical` to `origin + path` (origin alone when path is `/`), `openGraph` `{ title, description, url: canonical, siteName: "Eldoria", type: "website", locale: "en_US" }`, and `twitter` `{ card: "summary_large_image", title, description }`.

- [ ] **Step 1: Write the failing test**

`tests/seo/public-routes.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  PUBLIC_SITEMAP_PATHS,
  ROBOTS_DISALLOW,
  SEO_DESCRIPTION,
  publicPageMetadata,
  siteOriginFromEnv,
} from "@/lib/seo/public-routes"

describe("public seo routes", () => {
  it("lists the launch pages and no app surfaces", () => {
    expect([...PUBLIC_SITEMAP_PATHS]).toEqual([
      "/",
      "/pricing",
      "/terms",
      "/privacy",
      "/refunds",
      "/content-policy",
      "/cookies",
      "/dmca",
      "/acceptable-use",
      "/ai-disclosure",
      "/affiliate-terms",
    ])
    expect(PUBLIC_SITEMAP_PATHS.join(" ")).not.toMatch(/\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\//)
  })

  it("disallows private trees", () => {
    expect([...ROBOTS_DISALLOW]).toEqual(["/api/", "/admin/", "/game/", "/account/", "/dev/"])
  })

  it("description is PG-13", () => {
    expect(SEO_DESCRIPTION).not.toMatch(/mature|nsfw|21\+/i)
    expect(SEO_DESCRIPTION).toMatch(/Twelve turns/)
  })

  it("canonical for pricing is absolute", () => {
    const previous = process.env.BETTER_AUTH_URL
    process.env.BETTER_AUTH_URL = "https://eldoria.app/"
    expect(siteOriginFromEnv()).toBe("https://eldoria.app")
    const meta = publicPageMetadata({ title: "Pricing — Eldoria", path: "/pricing" })
    expect(meta.alternates).toEqual({ canonical: "https://eldoria.app/pricing" })
    process.env.BETTER_AUTH_URL = previous
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/seo/public-routes.test.ts`

Expected: FAIL on the missing module.

- [ ] **Step 3: Implement routes and metadata**

Create `lib/seo/public-routes.ts` with the exports above. It must not import `server-only`. It must not mention Mature Mode.

`app/sitemap.ts`:

```ts
import type { MetadataRoute } from "next"
import { PUBLIC_SITEMAP_PATHS, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOriginFromEnv()
  return PUBLIC_SITEMAP_PATHS.map((path) => ({
    url: path === "/" ? origin : `${origin}${path}`,
  }))
}
```

Do not set `lastModified` to `new Date()`. That changes every request.

`app/robots.ts`:

```ts
import type { MetadataRoute } from "next"
import { ROBOTS_DISALLOW, siteOriginFromEnv } from "@/lib/seo/public-routes"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...ROBOTS_DISALLOW] }],
    sitemap: `${siteOriginFromEnv()}/sitemap.xml`,
  }
}
```

`app/layout.tsx` metadata becomes:

```ts
import { SEO_DESCRIPTION, siteOriginFromEnv } from "@/lib/seo/public-routes"

export const metadata: Metadata = {
  metadataBase: new URL(siteOriginFromEnv()),
  title: "Eldoria: Living Realms",
  description: SEO_DESCRIPTION,
  openGraph: {
    title: "Eldoria: Living Realms",
    description: SEO_DESCRIPTION,
    siteName: "Eldoria",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Eldoria: Living Realms",
    description: SEO_DESCRIPTION,
  },
  // keep the existing icons and appleWebApp blocks unchanged
}
```

Do not set `alternates.canonical` on the root layout. A layout canonical would mark every URL as the homepage. Do not add a title template. Child titles already include `— Eldoria`.

Replace each public page's `export const metadata = { title: "..." }` with `export const metadata = publicPageMetadata({ title: "<existing title>", path: "<path>" })`. Keep the existing title strings:

| File | Title | Path |
|---|---|---|
| `app/page.tsx` | `Eldoria: Living Realms` | `/` |
| `app/pricing/page.tsx` | `Pricing — Eldoria` | `/pricing` |
| `app/terms/page.tsx` | `Terms of Service — Eldoria` | `/terms` |
| `app/privacy/page.tsx` | `Privacy Policy — Eldoria` | `/privacy` |
| `app/refunds/page.tsx` | `Refund Policy — Eldoria` | `/refunds` |
| `app/content-policy/page.tsx` | `Content Policy — Eldoria` | `/content-policy` |
| `app/cookies/page.tsx` | `Cookie Policy — Eldoria` | `/cookies` |
| `app/dmca/page.tsx` | `DMCA — Eldoria` | `/dmca` |
| `app/acceptable-use/page.tsx` | `Acceptable Use — Eldoria` | `/acceptable-use` |
| `app/ai-disclosure/page.tsx` | `AI Disclosure — Eldoria` | `/ai-disclosure` |
| `app/affiliate-terms/page.tsx` | `Affiliate Program Terms — Eldoria` | `/affiliate-terms` |

`app/page.tsx` is a server component. Adding `metadata` next to the existing `dynamic = "force-dynamic"` is valid. Do not add Mature Mode to any description override. Omit `description` so `SEO_DESCRIPTION` is used. Legal pages may keep their body copy, including Mature Mode on `app/content-policy/page.tsx` and `app/terms/page.tsx`. Their metadata description stays `SEO_DESCRIPTION`.

`app/opengraph-image.tsx`:

```tsx
import { ImageResponse } from "next/og"

export const alt = "Eldoria — a free fantasy RPG you play in the browser"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0d0d14",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 8, color: "#e4c27a" }}>LIVING REALMS</div>
        <div style={{ fontSize: 84, color: "#f4efe4", marginTop: 16 }}>ELDORIA</div>
        <div style={{ fontSize: 32, color: "#f4efe4", marginTop: 24, maxWidth: 860 }}>
          A free fantasy story where you are the hero. Make a choice. Roll the dice.
        </div>
      </div>
    ),
    { ...size },
  )
}
```

`alt` and the visible strings must not contain mature, NSFW, or 21+. Do not fetch a Google font. If `next/og` in this install requires a default export signature with `ImageResponse` options only, follow the doc in `node_modules/next/dist/docs/` and keep the same pixels and copy.

`tests/lib/copy-lint.test.ts`: add a third test, or extend the file with this list and assertion:

```ts
const PUBLIC_MARKETING_SURFACES = [
  "app/page.tsx",
  "app/layout.tsx",
  "app/sitemap.ts",
  "app/robots.ts",
  "app/opengraph-image.tsx",
  "lib/seo/public-routes.ts",
  "components/home-page-client.tsx",
  "components/game-lobby.tsx",
  "components/content-warning.tsx",
  "components/onboarding.tsx",
  "components/marketing/lobby-pricing-teaser.tsx",
  "components/game/coach-mark.tsx",
  "components/game/streak-recap-card.tsx",
  "components/game/share-keepsake-button.tsx",
  "components/game/in-game-upgrade-modal.tsx",
  "app/pricing/page.tsx",
  "app/affiliate-terms/page.tsx",
  "app/affiliates/page.tsx",
  "components/affiliates/portal.tsx",
]

it("never mentions mature mode on the homepage, SEO files, or affiliate surfaces", () => {
  for (const rel of PUBLIC_MARKETING_SURFACES) {
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
  }
})
```

`in-game-upgrade-modal.tsx` is already covered by `PRICING_SURFACES`. Listing it again is fine. Do not add `components/hud/settings-panel.tsx`, `app/content-policy/page.tsx`, or `app/terms/page.tsx` to this ban. Those surfaces are allowed to explain Mature Mode. Do not add `lib/game/character-meta.ts`.

The existing tests stay. `onboarding.tsx` remains in `USER_FACING_AGE_COPY`.

- [ ] **Step 4: Run SEO and copy tests**

Run: `pnpm exec vitest run tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts tests/affiliates/copy.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/seo app/sitemap.ts app/robots.ts app/opengraph-image.tsx app/layout.tsx app/page.tsx app/pricing/page.tsx app/terms/page.tsx app/privacy/page.tsx app/refunds/page.tsx app/content-policy/page.tsx app/cookies/page.tsx app/dmca/page.tsx app/acceptable-use/page.tsx app/ai-disclosure/page.tsx app/affiliate-terms/page.tsx tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add sitemap, robots, and a PG-13 open graph card"
```

**Edge cases:**

- `BETTER_AUTH_URL` unset: origin is `https://eldoria.app`. `metadataBase` still constructs.
- `BETTER_AUTH_URL` with a trailing slash: stripped once.
- `BETTER_AUTH_URL` with a path (`https://eldoria.app/app`) is not a supported deploy. Do not special-case it. The env value in this project is an origin.
- Login and signup stay reachable and stay out of the sitemap.
- `/game/` disallow does not block `/` or `/pricing`.
- OG image is one static card. It does not read the database and does not call OpenRouter.
- Content-policy body may still say Mature Mode. Its `<title>` and meta description must not.

---

## Verification

Run from the repo root after Task 4:

```bash
pnpm typecheck
pnpm test
pnpm build
```

CI (`.github/workflows/ci.yml`) runs `npm run lint`, `npm run typecheck`, `npm run coverage`, and `npm run build`. Also run:

```bash
pnpm lint
pnpm coverage
```

Expected: typecheck clean, vitest green, coverage at or above the thresholds in `vitest.config.ts`, `next build` succeeds and emits `.next/server/app/sitemap.xml` metadata routes plus `robots.txt` and the opengraph image route.

Manual iPhone checks (375 and 390 width). A desktop browser with device mode is enough for this pass:

- `/` shows Play free without horizontal scroll. The name field is 16px. The button is at least 44px tall. The first screen includes the button without a tutorial dialog. Content warning does not say Mature Mode.
- Dismiss the lobby coach. Reload. It stays dismissed. "How this works" shows it again.
- Start a game. One play coach appears in the story column. It is not a dialog. Dismiss it. Settings → How to Play shows it again.
- With a free account, the settings sheet says `Free turns today` and the limit from `QuotaView` (12 unless the env overrides it). Tapping the nudge opens `InGameUpgradeModal`. The modal does not open by itself.
- Opening fallback or a live opening ends with three choice buttons.
- `/api/art/location.rivervale` response has `Cache-Control` and `ETag`. A second request with `If-None-Match` returns 304 when the row exists. Response body is not JSON and does not contain the prompt string.
- Scene header image uses `object-top`. A failed image shows the pulse skeleton, then the fallback, with no prompt caption.
- Share on a phone offers the system sheet or copies text that contains either `/r/{code}` or `https://…/`, and never the art prompt.
- `/sitemap.xml` contains the 11 public URLs and not `/login`, `/game/`, or `/account/`. `/robots.txt` disallows `/api/`, `/admin/`, `/game/`, `/account/`, `/dev/`.
- View source on `/` and `/pricing`: meta description matches `SEO_DESCRIPTION` and does not contain `mature`.

## Requirement trace

| Requirement | Task |
|---|---|
| Coach marks instead of the onboarding wall and the four-step banner | Task 1 |
| Opening prologue lands on a choice | Task 1, `OPENING_FALLBACK_NARRATION` |
| Free-tier 12 turns and a soft upgrade nudge | Task 1, `QuotaMeter` + existing `InGameUpgradeModal` |
| Homepage PG-13, Play free, proof, 390px | Task 1, `GameLobby` |
| Optional Blob / Supabase, Postgres fallback at $0 | Task 2, `putArtObject` |
| WebP cap, stale prune, no migration | Task 2, `planStalePrune` |
| Immutable cache and ETag | Task 2, `artImageCacheHeaders` |
| Face-safe Ken Burns and scene header | Task 2 |
| Blur-up skeleton | Task 2, `CachedArtImage` |
| Daily art budget via `ai_audit_log` | Task 2, `kind: "library_art"` |
| Prompt-overlay regression test | Task 2 and Task 3, `tests/art/prompt-overlay.test.ts` |
| Share card, Web Share, clipboard | Task 3 |
| Active affiliate `/r/[code]`, else homepage | Task 3, `keepsakeShareUrl` |
| Streak and chapter recap without a session migration | Task 3, `loadLobbyRecap` |
| `app/sitemap.ts`, `app/robots.ts`, `app/opengraph-image.tsx` | Task 4 |
| Layout `metadataBase`, Twitter, OG, canonicals | Task 4 |
| Copy-lint stays green | Tasks 1 and 4 |

## Self-review

- Spec coverage: each row in the requirement trace names a task and a symbol defined in that task.
- Placeholder scan: no TBD, TODO, or "implement later" steps. SQL file `023` is explicitly forbidden.
- Type consistency: `CoachMarkId` is `"lobby" | "play"` everywhere. `libraryArtGenerationAllowed` takes `{ used, cap }`. `keepsakeShareUrl` returns `{ url, kind }`. `getArtImagePayload` returns `immutable`. `captureKeepsake` no longer returns `QUOTA`. `RecordAiCallInput.userId` is `string | null` and `kind` includes `"library_art"`.

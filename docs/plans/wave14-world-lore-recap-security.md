# Wave 14 — Realm Lore Pages, Chapter Recap, and Security Headers

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish six deep PG-13 `/world/[slug]` chronicles for the starter realms, show a zero-LLM "Previously on Eldoria" card when a session already has four turns, and tighten production headers plus the two player-text POST bodies.

**Architecture:** Three batches, one implementation pass. Batch 1 adds a typed catalog beside the existing thin lore pages and serves it from the route that already exists. Batch 2 is a pure selector over `story_memory`, `players`, and the event log, plus a dismissible in-flow card and a journal button. Batch 3 adds the missing `Strict-Transport-Security` header, changes `X-Frame-Options` from `SAMEORIGIN` to `DENY`, and caps JSON bodies in a pure helper the two routes call before they touch the database or the model. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only), existing `serializeJsonLd` in `lib/seo/json-ld.ts`, existing `LAUNCH_SECURITY_HEADERS` in `lib/security/launch-headers.mjs`, existing `countPlayerActions` in `lib/game/save-story.ts`, existing `milestoneForScore` in `lib/game/story-memory.ts`, existing `decodeNarrationMessage` in `lib/game/dm-choices.ts`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `8ee5152` (`docs: Wave 13 plan for daily chronicle, pacing, and admin (#73)`). `app/world/[slug]/page.tsx` already exists. `lib/world/lore-pages.ts` already builds 23 thin pages (1 mystery, 7 regions, 5 factions, 10 companions) and `allPublicSitemapPaths()` already appends `/world/${slug}` for them. `tests/seo/public-routes.test.ts` already expects `/world/rivervale` and `/world/kael_rivervale`. Do not delete those URLs. There is no `lib/seo/world-realms.ts`. There is no `lib/game/chapter-recap.ts`. `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, and `Permissions-Policy` are already set. `Strict-Transport-Security` is not. `app/api/dm/stream/route.ts` and `app/api/game/[sessionId]/broadcast/route.ts` call `req.json()` / `request.json()` with no byte cap. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`.

Before editing `app/world/[slug]/page.tsx`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. The world pages stay server components. Do not add a `"use client"` directive to `app/world/page.tsx`, `app/world/[slug]/page.tsx`, `components/marketing/world-index.tsx`, or `components/marketing/realm-article.tsx`. `params` is already a `Promise` (`app/play/[slug]/page.tsx`, `app/world/[slug]/page.tsx`).

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets are at least 44px (`min-h-11 min-w-11`). The realm primary CTA and no other new control is 48px (`min-h-12`). Text inputs stay at least 16px. This wave adds no `input`, `textarea`, or `select`. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Page roots this wave touches stay `min-h-dvh` or `h-[var(--app-height,100dvh)]` and `overflow-x-hidden`. `PublicShell` already uses `pt-[max(1.5rem,env(safe-area-inset-top))]` and `pb-[max(1.5rem,env(safe-area-inset-bottom))]`. The game shell is already `max-w-[100vw] overflow-x-hidden`. Do not add a new `position: fixed` bar. Realm links, landmark names, and recap sentences use `min-w-0` and `break-words`. No `whitespace-nowrap` on a label that must fit at 375px. No `maximumScale`. No `userScalable: false`.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`. Do not call that helper from any new file. Do not change it.
- Mature Mode is never mentioned on `/`, `/pricing`, `/world`, `/world/*`, `/play/*`, `/invite/*`, JSON-LD, `/sitemap.xml`, the chapter recap, or any public marketing or billing surface. `tests/lib/copy-lint.test.ts` must stay green. New public files are listed in Task 2 and Task 4 and must not contain the substring `mature`, `nsfw`, or `21+`, including comments and import specifiers that contain those substrings. Do not add `components/game-board.tsx`, `components/game/game-sidebar.tsx`, `components/game/mobile-drawer-content.tsx`, or `components/hud/journal-panel.tsx` to `PUBLIC_MARKETING_SURFACES`. The board and the journal already sit next to in-game settings. The new recap files are checked by their own test, which requires the files to exist.
- Zero new paid services. Zero new SQL files. Do not add columns. Do not add tables. Realm copy is a code catalog. The recap is computed. The dismiss flag lives in `sessionStorage`, not in Postgres. No new model call, no new route under `app/api/dm`, and no call to `generateText`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. The verification command for this wave is `pnpm typecheck && pnpm test && pnpm build`. `package.json` already defines `typecheck`, `test`, and `build`.
- Never render art-prompt text on, under, or as the `alt` of an image. Realm pages and the recap card have no image. Do not import `CachedArtImage`, `next/image`, or `<img>` from the new files. Do not pass narration, `lookVibe`, `formatAppearanceForPrompt`, `formatAppearanceSummary`, a generate-scene prompt, `publicSecret`, or an NPC `secret` as `alt`, as a caption, or as visible copy.
- Do not invent player counts, star ratings, testimonials, countdown timers, or "only N left" scarcity.
- Do not delete `game_events` rows. The recap only reads them. The broadcast route may refuse an oversized body. It must not delete anything.
- `next.config.mjs` keeps `poweredByHeader: false`, `experimental.serverActions.bodySizeLimit: "4mb"` (portrait server actions, commit `39eac05`), the blob `images.remotePatterns`, and `withSentryConfig` including `tunnelRoute: "/monitoring"`. Do not lower the server-action limit. Route-handler caps in this wave are separate and apply only to the two routes named in Batch 3.

## Locked decisions

1. **Six deep pages join the 23 thin ones. They do not replace them.** `lorePages()` stays the mystery, seven regions, five factions, and ten companions. `WORLD_REALMS` is a second catalog. `generateStaticParams` returns both. `allPublicSitemapPaths()` appends both. Slugs are disjoint. A test fails if they are not. Silkwood stays a thin region page and has no deep chronicle.
2. **Realm slugs are the six `STARTER_SCENARIOS` ids.** `sunken-court`, `ironspire-heist`, `blackmere-castle`, `starfall-academy`, `briarwood-mystery`, `ashen-frontier`. None of those strings are a current lore slug (`hollow-crown`, `rivervale`, `llerivalen`, `silvergale`, `frosthold`, `emberforge`, `silkwood`, `ashbound_marches`, `crown`, `silver_concord`, `ember_pact`, `ashbound_companies`, `veiled_circle`, or any `ELDORIA_NPC_CAST` id).
3. **Lookup order on `/world/[slug]` is realm, then thin lore, then `notFound()`.** `generateMetadata` calls `notFound()` for an unknown slug, matching `app/play/[slug]/page.tsx`. Today the world metadata function returns `{}` and only the page calls `notFound()`. Change both to `notFound()`. `dynamic` stays `"force-static"`. `dynamicParams` stays `false`.
4. **One 48px CTA, via `PublicShell`, not a second button.** Realm pages pass `playHref={`/?scenario=${realm.scenarioId}`}`, `playLabel={realm.ctaLabel}`, and `playClassName="min-h-12"`. The lobby already selects that id from `searchParams.get("scenario")` in `components/game-lobby.tsx` and does not auto-create a session. `/world` itself keeps the default `Play free` → `/`. Exact labels: `Begin Your Story in the Sunken Court`, `Begin Your Story in Ironspire`, `Begin Your Story in Blackmere Castle`, `Begin Your Story in Starfall Academy`, `Begin Your Story in the Briarwood`, `Begin Your Story in the Ashen Frontier`.
5. **JSON-LD is two objects, safely serialized.** Add `creativeWorkJsonLd`. Keep `breadcrumbJsonLd`. `RealmArticle` runs both through `serializeJsonLd` (`JSON.stringify(data).replace(/</g, "\\u003c")`). Do not pass raw `JSON.stringify` into `dangerouslySetInnerHTML` on the new article. Do not add `FAQPage`, `aggregateRating`, or `offers` to realm pages. Leave `components/marketing/lore-article.tsx` on its current breadcrumb script. Thin pages are our own titles, and this wave does not rewrite them.
6. **Public copy uses public fields only.** Companion `name` and `role` match `ELDORIA_NPC_CAST`. Faction `name` and `want` that link to a faction page match `ELDORIA_FACTIONS`. Do not copy `secret`, `publicSecret`, `openingGuidance`, or `fallbackNarration`. The unit test imports those strings and asserts the catalog blob does not contain them. Do not link `/world/veiled_circle` from the Briarwood chronicle. Kael's secret is membership-adjacent. Briarwood's local faction has no `href`.
7. **Internal links are real routes.** Each chronicle links to its `/play/[slug]` landing (the `PLAY_LANDINGS` row whose `scenarioId` matches), its region page, its companion page, its sibling chronicles, and `/world`. `buildRegionPage` in `lib/world/lore-pages.ts` adds one related link to the deep chronicle when `worldRealmByRegionId(region.id)` is defined. That import points from `lib/world/lore-pages.ts` to `lib/seo/world-realms.ts`. The catalog does not import `lore-pages.ts`.
8. **Play-landing pairing is fixed.** `sunken-court` → `gothic-romance`. `ironspire-heist` → `coop-rpg`. `blackmere-castle` → `fantasy-romance`. `starfall-academy` → `solo-rpg`. `briarwood-mystery` → `cozy-fantasy`. `ashen-frontier` → `dark-fantasy`. The co-op link label is `Co-op RPG online`. It does not say the realm CTA opens a multiplayer session. Party play stays the lobby control `Play with friends`.
9. **Sitemap registration stays in one function.** Do not push the six realm paths into the `PUBLIC_SITEMAP_PATHS` array. `tests/seo/public-routes.test.ts` asserts that array exactly, without lore slugs. Append realms inside `allPublicSitemapPaths()`, which `app/sitemap.ts` already maps. That is the registration. Do not fork a second list in `app/sitemap.ts`.
10. **A turn is a `player_action` event.** `CHAPTER_RECAP_MIN_TURNS` is `4`. Count with `countPlayerActions` from `lib/game/save-story.ts`. Do not count `narration`, `dice_roll`, or `optimisticAction`. The resume card renders only when `!isInitializing`, the count is at least 4, and this tab has not dismissed it. The journal button works at any count.
11. **The selector always returns three strings. It never calls a model.** `where`, `unfinished`, and `company`. Location order: trimmed `memory.scene.where`, then the last non-empty `memory.places` entry, then the focused player's `location`, then `You are on a road the story has not named.` The scene wins because it is the narrator's current place. Unfinished order: first active quest (main before side, then title, the same order as `buildAdventureJournal`), else the last resolved thread, else the last kept or broken promise, else the last narration sentence. Company is the companion with the highest affection among those who are recruited, primary, or already above affection 0, described with `milestoneForScore`, plus the last player choice. A fresh Hollow Crown memory includes Miri Vale at affection 1, so she counts until a test or a session clears `companions`. No qualifying companion and no choice still returns the fallback sentences.
12. **Bond sentences stay PG-13.** `intimacy`: `{name} keeps your counsel.` `trust`: `{name} has started to trust you.` `warm`: `{name} walks a little closer.` else: `{name} is still taking your measure.` Do not print the milestone id `intimacy`. Do not print NPC `secret`, `want`, or `voice`.
13. **Dismiss is per tab, and it does not block the journal.** Storage key `eldoria_chapter_recap_dismissed:` + `sessionId`. Same pattern as `SaveStoryBanner`: the pure function receives `dismissed: false` from the board, and the banner component reads `sessionStorage`. Storage failures are ignored. The journal `Recap` button uses `useState` only. Opening it does not write the dismiss key. Dismissing the banner does not unmount the journal button.
14. **The card is in normal flow, under the save-story banner.** Order stays `FirstGameTutorialBanner`, `SaveStoryBanner`, `ChapterRecapBanner`. No image. No `position: fixed`. Heading `Previously on Eldoria`. Dismiss accessible name `Dismiss chapter recap`. Journal button label `Recap`, `min-h-11`, `text-base`, `w-full`, `aria-expanded`. The journal keeps `grid-cols-4`. Do not add a fifth tab.
15. **Security headers stay a single array imported by `next.config.mjs`.** Keep `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Change `X-Frame-Options` from `SAMEORIGIN` to `DENY`. Add `Strict-Transport-Security: max-age=15552000`. Do not add `includeSubDomains` or `preload` (a preview response on `*.vercel.app` must not pin every sibling host). Do not add `Content-Security-Policy`, `Content-Security-Policy-Report-Only`, `Cross-Origin-Embedder-Policy`, or `Cross-Origin-Resource-Policy`. `FORBIDDEN_LAUNCH_HEADERS` stays that list. `microphone=()` does not affect `speechSynthesis`. Do not add `payment=()` or any directive that would touch Stripe.
16. **`DENY` does not touch the Stripe frame or Google's redirect.** `X-Frame-Options` controls who may frame Eldoria. It does not control frames Eldoria embeds. The repo has no `<iframe`. Stripe Embedded Checkout in `components/billing/turn-upgrade-sheet.tsx` and `components/game/in-game-upgrade-modal.tsx` frames `js.stripe.com`, which is Stripe's response, not ours. Google sign-in is a top-level navigation through `app/api/auth/[...all]/route.ts`. Do not edit that route. It must keep skipping the origin check for the Stripe webhook path. Do not edit `app/api/billing/checkout-session/route.ts` or `app/api/billing/pack/route.ts`.
17. **Byte cap is 413. A parse or shape failure is 400.** `DM_STREAM_MAX_BYTES` is `12000`. `BROADCAST_MAX_BYTES` is `4096`. Read the body with a reader and cancel once the cap is passed. A `Content-Length` above the cap returns 413 before the rest of the body is read. Invalid JSON, a non-object, an array, a non-string `sessionId`, an `action` over 2000 characters, an `approach` over 32 characters, a non-boolean `roll` or `opening`, a broadcast `eventType` other than `player_action`, a non-object `eventData`, or `JSON.stringify(eventData).length > 2000` returns 400. Response bodies use only `Invalid request`, `Payload too large`, `Missing session`, or the existing `Failed to broadcast event`. Do not echo `error.message`, Zod issues, or the raw body. Do not call `req.json()` or `request.json()` on these two routes.
18. **Broadcast stops leaking internal errors.** Today the `catch` returns `error.message` at 500, which is how a `ZodError` escapes. Validate before the database work. The `catch` returns `{ error: "Failed to broadcast event" }` at 500 and still logs `broadcast_error`. Keep 401 `Unauthorized`, 403 `MUTED`, and 403 `KICKED`. Do not add a rate limit in this wave. Do not cap `app/api/generate-portrait/route.ts` or the server-action body limit.

## File map

| File | Responsibility |
| --- | --- |
| `lib/seo/world-realms.ts` | Six realm records, slug lookup, region lookup, sitemap paths. Pure. |
| `lib/seo/json-ld.ts` | `creativeWorkJsonLd`. |
| `components/marketing/realm-article.tsx` | Server article. Two serialized JSON-LD scripts. No image. |
| `app/world/[slug]/page.tsx` | Static params for lore and realms. `notFound()` for unknown slugs. |
| `components/marketing/world-index.tsx` | Chronicle cards above the existing scenario list. |
| `lib/world/lore-pages.ts` | Region pages link to the matching chronicle. |
| `lib/seo/public-routes.ts` | Append realm paths inside `allPublicSitemapPaths()`. |
| `lib/game/chapter-recap.ts` | Pure three-part recap and the show rule. |
| `components/game/chapter-recap-card.tsx` | Presentational card and the sessionStorage banner. |
| `components/hud/journal-panel.tsx` | `Recap` button. Still four tabs. |
| `components/game/game-sidebar.tsx`, `components/game/mobile-drawer-content.tsx` | Forward `recap`. |
| `components/game-board.tsx` | Compute one recap. Mount the banner under the save-story banner. |
| `lib/security/launch-headers.mjs` | `DENY` and HSTS. No CSP. |
| `lib/security/request-body.ts` | Bounded JSON read and the two field parsers. Pure. |
| `app/api/dm/stream/route.ts` | Use the helper. Leave the stream body in place. |
| `app/api/game/[sessionId]/broadcast/route.ts` | Use the helper. Generic 500. |
| `tests/lib/copy-lint.test.ts` | New public files must exist and stay free of mature wording. |

## Verified contracts (do not rename)

These symbols exist on `main` at `8ee5152`. Call them. Do not invent a second sitemap helper, a second JSON escape, a second turn counter, or a second bond ladder.

```ts
// lib/seo/public-routes.ts
export const PUBLIC_SITEMAP_PATHS: readonly string[]
export function allPublicSitemapPaths(): string[]
export function publicPageMetadata(input: { title: string; path: string; description?: string }): Metadata
export function siteOriginFromEnv(): string

// app/sitemap.ts
// default export calls allPublicSitemapPaths() and prefixes siteOriginFromEnv()

// lib/world/lore-pages.ts
export type LoreKind = "mystery" | "region" | "faction" | "companion"
export interface LorePage { slug: string; kind: LoreKind; title: string; kicker: string; summary: string; body: string[]; related: { href: string; label: string }[] }
export function lorePages(): LorePage[]
export function lorePageBySlug(slug: string): LorePage | undefined

// lib/seo/json-ld.ts
export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }): { "@context": string; "@type": "BreadcrumbList"; itemListElement: unknown[] }
export function serializeJsonLd(data: unknown): string

// lib/seo/play-landings.ts
export function playLandingBySlug(slug: string): PlayLandingPage | undefined
// scenarioId pairing is locked in decision 8. playLabel and path are already set.

// lib/game/starter-scenarios.ts
export const STARTER_SCENARIOS: readonly StarterScenario[]
export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined
// ids: sunken-court, ironspire-heist, blackmere-castle, starfall-academy, briarwood-mystery, ashen-frontier
// companionId: sera_llerivalen, daren_ember, theron_frosthold, lyra_silvergale, kael_rivervale, commander_ash

// lib/world/npc-cast.ts
export function npcDefinitionById(id: string): CastNpcDefinition | undefined
// public fields used by this wave: id, name, role. Do not read secret.

// lib/world/eldoria-bible.ts
export const ELDORIA_REGIONS // rivervale, llerivalen, silvergale, frosthold, emberforge, silkwood, ashbound_marches
export const ELDORIA_FACTIONS // crown, silver_concord, ember_pact, ashbound_companies, veiled_circle

// components/marketing/public-shell.tsx
export function PublicShell(props: {
  title: string
  kicker: string
  children: React.ReactNode
  playHref?: string // default "/"
  playLabel?: string // default "Play free"
  playClassName?: string // default "min-h-11"
}): JSX.Element

// lib/game/save-story.ts
export function countPlayerActions(events: { event_type: string }[]): number

// lib/game/events.ts
export function formatPlayerActionMessage(characterName: string | null | undefined, action: string): string
// persisted shape, app/actions/game-engine-actions.ts: `**${player.character_name}:** ${a}`

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }

// lib/game/story-memory.ts
export interface StoryMemory { /* scene.where, places, quests, threads, promises, companions */ }
export function milestoneForScore(score: number): "none" | "warm" | "trust" | "intimacy"
// intimacy >= 8, trust >= 5, warm >= 2, else none

// lib/types.ts
export interface Player { id: string; character_name: string | null; location: string | null /* ... */ }
export interface GameEvent {
  id: string
  event_type: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"
  message: string
  player_id: string | null
}

// lib/security/launch-headers.mjs
export const LAUNCH_SECURITY_HEADERS: { key: string; value: string }[]
export const FORBIDDEN_LAUNCH_HEADERS: string[]

// lib/security/origin.ts
export function rejectCrossOrigin(req: Request): Response | null // 403 before any body read

// next.config.mjs
// async headers() { return [{ source: "/:path*", headers: LAUNCH_SECURITY_HEADERS }] }
```

`JournalPanel` today is `{ memory, sessionId?, onBookmarksChange? }`. `GameSidebar` and `MobileDrawerContent` render it. `GameBoard` renders `SaveStoryBanner` only when `!isInitializing`, immediately after `FirstGameTutorialBanner` (around the block that ends just before the roll-required banner).

`app/api/dm/stream/route.ts` `POST` checks `rejectCrossOrigin`, then `req.json()`, then requires `sessionId`, then branches on `body.opening`, `body.roll`, and `sendPlayerAction(sessionId, body.action ?? "", false, { approach })`. Keep that branch. Replace only the parse.

`sanitizePlayerAction` caps an action at 2000 characters later, inside the engine. The route cap matches that number so a larger string never reaches the engine. `sanitizeApproach` only accepts `bold`, `charming`, `cautious`, `tender`, and `witty`. The route rejects an `approach` string longer than 32 characters and still passes shorter strings through for `sanitizeApproach` to drop when they are not ids.

---

### Task 1: Realm catalog

**Files:**
- Create: `lib/seo/world-realms.ts`
- Test: `tests/seo/world-realms.test.ts`

**Interfaces:**
- Consumes: `STARTER_SCENARIOS`, `starterScenarioById`, `playLandingBySlug`, `npcDefinitionById`, `lorePages` (tests only).
- Produces:
  - `export interface WorldRealmFaction { name: string; want: string; href?: string }`
  - `export interface WorldRealmLandmark { name: string; detail: string }`
  - `export interface WorldRealmCompanion { id: string; name: string; role: string }`
  - `export interface WorldRealm { slug: string; scenarioId: string; playSlug: string; playLabel: string; regionId: string; regionHref: string; title: string; kicker: string; summary: string; ctaLabel: string; history: readonly string[]; factions: readonly WorldRealmFaction[]; landmarks: readonly WorldRealmLandmark[]; companion: WorldRealmCompanion; related: readonly { href: string; label: string }[] }`
  - `export const WORLD_REALMS: readonly WorldRealm[]`
  - `export function worldRealmBySlug(slug: string): WorldRealm | undefined`
  - `export function worldRealmByRegionId(regionId: string): WorldRealm | undefined`
  - `export function worldRealmPaths(): string[]` returns `/world/${slug}` in catalog order.

- [ ] **Step 1: Write the failing test**

Create `tests/seo/world-realms.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { lorePages } from "@/lib/world/lore-pages"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { STARTER_SCENARIOS, starterScenarioById } from "@/lib/game/starter-scenarios"
import { WORLD_REALMS, worldRealmByRegionId, worldRealmBySlug, worldRealmPaths } from "@/lib/seo/world-realms"

const PAIRS = [
  ["sunken-court", "gothic-romance", "llerivalen", "sera_llerivalen"],
  ["ironspire-heist", "coop-rpg", "emberforge", "daren_ember"],
  ["blackmere-castle", "fantasy-romance", "frosthold", "theron_frosthold"],
  ["starfall-academy", "solo-rpg", "silvergale", "lyra_silvergale"],
  ["briarwood-mystery", "cozy-fantasy", "rivervale", "kael_rivervale"],
  ["ashen-frontier", "dark-fantasy", "ashbound_marches", "commander_ash"],
] as const

describe("world realms", () => {
  it("publishes six starter chronicles with disjoint slugs", () => {
    expect(WORLD_REALMS).toHaveLength(6)
    expect(WORLD_REALMS.map((realm) => realm.slug)).toEqual(PAIRS.map((row) => row[0]))
    const loreSlugs = new Set(lorePages().map((page) => page.slug))
    for (const realm of WORLD_REALMS) {
      expect(loreSlugs.has(realm.slug)).toBe(false)
      expect(realm.scenarioId).toBe(realm.slug)
      expect(realm.history.length).toBeGreaterThanOrEqual(2)
      expect(realm.landmarks).toHaveLength(3)
      expect(realm.factions.length).toBeGreaterThanOrEqual(1)
      expect(realm.summary.length).toBeGreaterThan(40)
      expect(realm.summary.length).toBeLessThanOrEqual(160)
      expect(realm.ctaLabel.startsWith("Begin Your Story in ")).toBe(true)
      expect(realm.regionHref).toBe(`/world/${realm.regionId}`)
    }
    expect(worldRealmBySlug("missing")).toBeUndefined()
    expect(worldRealmByRegionId("silkwood")).toBeUndefined()
    expect(worldRealmPaths()).toEqual(PAIRS.map((row) => `/world/${row[0]}`))
  })

  it("matches the live scenario, companion, and play landing", () => {
    for (const [slug, playSlug, regionId, companionId] of PAIRS) {
      const realm = worldRealmBySlug(slug)
      expect(realm?.playSlug).toBe(playSlug)
      expect(realm?.regionId).toBe(regionId)
      expect(worldRealmByRegionId(regionId)?.slug).toBe(slug)
      const scenario = starterScenarioById(slug)
      expect(scenario?.companionId).toBe(companionId)
      expect(realm?.companion.id).toBe(companionId)
      const npc = npcDefinitionById(companionId)
      expect(realm?.companion.name).toBe(npc?.name)
      expect(realm?.companion.role).toBe(npc?.role)
      expect(playLandingBySlug(playSlug)?.scenarioId).toBe(slug)
      expect(realm?.related.some((link) => link.href === `/play/${playSlug}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === `/world/${companionId}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === `/world/${regionId}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === "/world")).toBe(true)
    }
    expect(PLAY_LANDINGS).toHaveLength(6)
    expect(STARTER_SCENARIOS).toHaveLength(6)
  })

  it("never publishes a spoiler secret or mature wording", () => {
    const blob = JSON.stringify(WORLD_REALMS)
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(blob).not.toMatch(/veiled_circle/i)
    for (const scenario of STARTER_SCENARIOS) {
      expect(blob).not.toContain(scenario.publicSecret)
      expect(blob).not.toContain(scenario.openingGuidance)
      const npc = npcDefinitionById(scenario.companionId)
      expect(npc).toBeDefined()
      expect(blob).not.toContain(npc!.secret)
    }
    const briar = worldRealmBySlug("briarwood-mystery")
    expect(briar?.factions.every((faction) => faction.href === undefined)).toBe(true)
    const court = worldRealmBySlug("sunken-court")
    expect(court?.factions.some((faction) => faction.href === "/world/crown")).toBe(true)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/seo/world-realms.test.ts`

Expected: FAIL because `@/lib/seo/world-realms` does not exist.

- [ ] **Step 3: Write the catalog**

Create `lib/seo/world-realms.ts` with the types from the Interfaces block and this catalog. Do not import `lore-pages`, `npc-cast`, or `starter-scenarios`. The test locks those joins.

```ts
export interface WorldRealmFaction {
  name: string
  want: string
  href?: string
}

export interface WorldRealmLandmark {
  name: string
  detail: string
}

export interface WorldRealmCompanion {
  id: string
  name: string
  role: string
}

export interface WorldRealmLink {
  href: string
  label: string
}

export interface WorldRealm {
  slug: string
  scenarioId: string
  playSlug: string
  playLabel: string
  regionId: string
  regionHref: string
  title: string
  kicker: string
  summary: string
  ctaLabel: string
  history: readonly string[]
  factions: readonly WorldRealmFaction[]
  landmarks: readonly WorldRealmLandmark[]
  companion: WorldRealmCompanion
  related: readonly WorldRealmLink[]
}

export const WORLD_REALMS: readonly WorldRealm[] = [
  {
    slug: "sunken-court",
    scenarioId: "sunken-court",
    playSlug: "gothic-romance",
    playLabel: "Gothic romance",
    regionId: "llerivalen",
    regionHref: "/world/llerivalen",
    title: "The Sunken Court",
    kicker: "A tide-flooded palace",
    summary:
      "A tide-flooded palace in Llerivalen, where masked clerks keep a dripping ledger and the lamps gutter at every stair.",
    ctaLabel: "Begin Your Story in the Sunken Court",
    history: [
      "Llerivalen built the Sunken Court where the river meets the marble. Each tide climbs one more step, and the clerks move the lamps rather than argue with the sea.",
      "The court still holds its night balls. Favours are spoken behind masks, and a name written in the wrong hand can make a guest a stranger by morning. Seraphine DuMont walks those stairs as the queen's handmaiden, polished and patient, trying to survive the court without becoming a pawn.",
    ],
    factions: [
      {
        name: "The Crown of Llerivalen",
        want: "Stability at any cost; control the narrative of history.",
        href: "/world/crown",
      },
      {
        name: "The tide clerks",
        want: "Keep the lamps above the water and the ledger in one piece.",
      },
    ],
    landmarks: [
      { name: "The lower gallery", detail: "Marble under a film of tidewater, where a ledger can be opened without the hall watching." },
      { name: "The tide gate", detail: "The door the river uses. It is never quite shut." },
      { name: "The masked stair", detail: "Boots echo here before a face arrives." },
    ],
    companion: {
      id: "sera_llerivalen",
      name: "Seraphine DuMont",
      role: "Queen's handmaiden with a razor smile",
    },
    related: [
      { href: "/play/gothic-romance", label: "Gothic romance" },
      { href: "/world/llerivalen", label: "Llerivalen" },
      { href: "/world/sera_llerivalen", label: "Seraphine DuMont" },
      { href: "/world/crown", label: "The Crown of Llerivalen" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/world/starfall-academy", label: "Starfall Academy" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
  {
    slug: "ironspire-heist",
    scenarioId: "ironspire-heist",
    playSlug: "coop-rpg",
    playLabel: "Co-op RPG online",
    regionId: "emberforge",
    regionHref: "/world/emberforge",
    title: "Ironspire",
    kicker: "A vault on a ticking bell",
    summary:
      "Emberforge's Ironspire holds a blade on the third hook, and the shift bell says the vault will not wait.",
    ctaLabel: "Begin Your Story in Ironspire",
    history: [
      "Emberforge grew around volcanic forges. Grudges cool slower than the glass, and a brand still warm from the fire can open a door the next shift has not locked.",
      "Ironspire is the vault above those forges. Daren Coalhand works with restless hands and wants a blade finished before the bell decides who holds it. The Ember Pact wants a weapon that can break the Hollow Crown or steal it. The quiet between shifts is about four minutes long.",
    ],
    factions: [
      {
        name: "Ember Pact",
        want: "Forge a weapon that can break the Hollow Crown—or steal it.",
        href: "/world/ember_pact",
      },
    ],
    landmarks: [
      { name: "The third hook", detail: "Where the blade hangs while the glass is still cooling." },
      { name: "The side door", detail: "Still swinging when the shift bell starts." },
      { name: "The gantry", detail: "A high walk with a clear view of the hall and nowhere soft to land." },
    ],
    companion: {
      id: "daren_ember",
      name: "Daren Coalhand",
      role: "Emberforge smith-artificer",
    },
    related: [
      { href: "/play/coop-rpg", label: "Co-op RPG online" },
      { href: "/world/emberforge", label: "Emberforge" },
      { href: "/world/daren_ember", label: "Daren Coalhand" },
      { href: "/world/ember_pact", label: "Ember Pact" },
      { href: "/world/ashen-frontier", label: "The Ashen Frontier" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
  {
    slug: "blackmere-castle",
    scenarioId: "blackmere-castle",
    playSlug: "fantasy-romance",
    playLabel: "Fantasy romance",
    regionId: "frosthold",
    regionHref: "/world/frosthold",
    title: "Blackmere Castle",
    kicker: "A winter feast",
    summary:
      "A frost-bound keep in Frosthold, a winter feast, and a knight who will not drink to the host.",
    ctaLabel: "Begin Your Story in Blackmere Castle",
    history: [
      "Frosthold writes honour in frostbite and wolf-oaths. Blackmere Castle is the keep that still sets a second cup for a guest the hall has not named.",
      "Theron Ashvein is an exile knight, clipped and slow to trust, who wants his name back from a false accusation. The winter toast ties every cup to the host. Staying, leaving, or asking the steward each costs something before the doors boom.",
    ],
    factions: [
      {
        name: "The winter hall",
        want: "A toast that ties every guest to the host before the snow thickens.",
      },
    ],
    landmarks: [
      { name: "The tall windows", detail: "Snow ticks the glass through the whole feast." },
      { name: "The winter table", detail: "A second cup, already poured, at a place with no name card." },
      { name: "The hall doors", detail: "They boom once when the toast is about to start." },
    ],
    companion: {
      id: "theron_frosthold",
      name: "Theron Ashvein",
      role: "Frosthold exile knight",
    },
    related: [
      { href: "/play/fantasy-romance", label: "Fantasy romance" },
      { href: "/world/frosthold", label: "Frosthold" },
      { href: "/world/theron_frosthold", label: "Theron Ashvein" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/world/ashen-frontier", label: "The Ashen Frontier" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
  {
    slug: "starfall-academy",
    scenarioId: "starfall-academy",
    playSlug: "solo-rpg",
    playLabel: "Solo tabletop RPG",
    regionId: "silvergale",
    regionHref: "/world/silvergale",
    title: "Starfall Academy",
    kicker: "A school of memory",
    summary:
      "A moonlit academy in Silvergale where the enrollment book already holds a name in the wrong hand.",
    ctaLabel: "Begin Your Story in Starfall Academy",
    history: [
      "Silvergale's groves are moon-silver, and old vows still bind elf and mortal. Starfall Academy keeps its memory the way other schools keep silver: under lock, under moon, under a curfew bell.",
      "Lyra Moonwhisper, a Silver Concord archivist, wants a stolen memory-vault shard returned. On the first night the enrollment book has a signature no student wrote. The stacks are the room to reach before the bell finishes.",
    ],
    factions: [
      {
        name: "Silver Concord",
        want: "Restore elven memory-vaults before mortal kings rewrite the world.",
        href: "/world/silver_concord",
      },
    ],
    landmarks: [
      { name: "The frost court", detail: "Lanterns drift here while students cross between classes." },
      { name: "The enrollment book", detail: "It closes on fingers, gentle and sudden." },
      { name: "The stacks", detail: "Where the records are supposed to agree with the book." },
    ],
    companion: {
      id: "lyra_silvergale",
      name: "Lyra Moonwhisper",
      role: "Silver Concord archivist",
    },
    related: [
      { href: "/play/solo-rpg", label: "Solo tabletop RPG" },
      { href: "/world/silvergale", label: "Silvergale" },
      { href: "/world/lyra_silvergale", label: "Lyra Moonwhisper" },
      { href: "/world/silver_concord", label: "Silver Concord" },
      { href: "/world/briarwood-mystery", label: "The Briarwood" },
      { href: "/world/sunken-court", label: "The Sunken Court" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
  {
    slug: "briarwood-mystery",
    scenarioId: "briarwood-mystery",
    playSlug: "cozy-fantasy",
    playLabel: "Cozy fantasy",
    regionId: "rivervale",
    regionHref: "/world/rivervale",
    title: "The Briarwood",
    kicker: "A warm tavern mystery",
    summary:
      "A warm tavern in Rivervale, a stool saved for a regular who did not come back, and cider that is still warm.",
    ctaLabel: "Begin Your Story in the Briarwood",
    history: [
      "Rivervale is a lantern-lit crossroads. Merchants whisper on the bridges, and the cider cellars hear more than they repeat.",
      "The Briarwood keeps one stool empty and one cider poured. Kael Thornmantle works the bar, low-voiced and watchful, and wants to pay a debt without selling his family's inn. The yard, the door, and the stool are the whole mystery of the first night.",
    ],
    factions: [
      {
        name: "The Briarwood regulars",
        want: "Keep the stool, the cider, and one more quiet evening.",
      },
    ],
    landmarks: [
      { name: "The empty stool", detail: "Saved, and still warm, for someone who did not come back." },
      { name: "The windows", detail: "Rain beads on the glass and hides the road." },
      { name: "The yard", detail: "Where the horse is supposed to be fed every night." },
    ],
    companion: {
      id: "kael_rivervale",
      name: "Kael Thornmantle",
      role: "Rivervale innkeeper's son turned smuggler",
    },
    related: [
      { href: "/play/cozy-fantasy", label: "Cozy fantasy" },
      { href: "/world/rivervale", label: "Rivervale" },
      { href: "/world/kael_rivervale", label: "Kael Thornmantle" },
      { href: "/world/starfall-academy", label: "Starfall Academy" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
  {
    slug: "ashen-frontier",
    scenarioId: "ashen-frontier",
    playSlug: "dark-fantasy",
    playLabel: "Dark fantasy",
    regionId: "ashbound_marches",
    regionHref: "/world/ashbound_marches",
    title: "The Ashen Frontier",
    kicker: "A burned border road",
    summary:
      "A burned mile of the Ashbound Marches, two sets of tracks, and a storm that will bury both before dark.",
    ctaLabel: "Begin Your Story in the Ashen Frontier",
    history: [
      "The Ashbound Marches are border badlands. Mercenary companies camp where the mile is still warm, and a treaty lasts about as long as the weather.",
      "Commander Venn reads tracks for a living. She wants the next contract and a company that is still standing at dawn. East is village smoke. West is her company. The rocks are the only third choice, and the storm does not take orders.",
    ],
    factions: [
      {
        name: "Ashbound Companies",
        want: "Profit from war; sell blades to whoever pays—and sometimes to both sides.",
        href: "/world/ashbound_companies",
      },
    ],
    landmarks: [
      { name: "The burned mile", detail: "Ash that is still warm underfoot." },
      { name: "The ridge", detail: "Thunder answers from here before the road does." },
      { name: "The rocks", detail: "The only shelter that is not a direction." },
    ],
    companion: {
      id: "commander_ash",
      name: "Commander Venn",
      role: "Ashbound mercenary captain",
    },
    related: [
      { href: "/play/dark-fantasy", label: "Dark fantasy" },
      { href: "/world/ashbound_marches", label: "The Ashbound Marches" },
      { href: "/world/commander_ash", label: "Commander Venn" },
      { href: "/world/ashbound_companies", label: "Ashbound Companies" },
      { href: "/world/ironspire-heist", label: "Ironspire" },
      { href: "/world/blackmere-castle", label: "Blackmere Castle" },
      { href: "/world", label: "All of Eldoria" },
    ],
  },
]

export function worldRealmBySlug(slug: string): WorldRealm | undefined {
  return WORLD_REALMS.find((realm) => realm.slug === slug)
}

export function worldRealmByRegionId(regionId: string): WorldRealm | undefined {
  return WORLD_REALMS.find((realm) => realm.regionId === regionId)
}

export function worldRealmPaths(): string[] {
  return WORLD_REALMS.map((realm) => `/world/${realm.slug}`)
}
```

Confirm every `summary` is at most 160 characters before moving on. The strings above are.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/seo/world-realms.test.ts tests/world/lore-pages.test.ts`

Expected: PASS. The lore-page count test still expects 7 regions, 5 factions, 10 companions, and `hollow-crown`.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/world-realms.ts tests/seo/world-realms.test.ts
git commit -m "feat: add the six realm lore records"
```

---

### Task 2: Serve the chronicles and register the URLs

**Files:**
- Create: `components/marketing/realm-article.tsx`
- Modify: `lib/seo/json-ld.ts`
- Modify: `app/world/[slug]/page.tsx`
- Modify: `components/marketing/world-index.tsx`
- Modify: `lib/world/lore-pages.ts` (`buildRegionPage`)
- Modify: `lib/seo/public-routes.ts` (`allPublicSitemapPaths`)
- Modify: `tests/seo/json-ld.test.ts`
- Modify: `tests/seo/public-routes.test.ts`
- Modify: `tests/world/lore-pages.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/seo/realm-article-markup.test.ts`

**Interfaces:**
- Consumes: `WorldRealm`, `worldRealmBySlug`, `worldRealmByRegionId`, `worldRealmPaths`, `WORLD_REALMS`, `lorePages`, `lorePageBySlug`, `breadcrumbJsonLd`, `serializeJsonLd`, `publicPageMetadata`, `siteOriginFromEnv`, `PublicShell`.
- Produces: `export function creativeWorkJsonLd(input: { origin: string; path: string; name: string; description: string }): { "@context": "https://schema.org"; "@type": "CreativeWork"; name: string; description: string; url: string; inLanguage: "en"; isPartOf: { "@type": "WebSite"; name: "Eldoria"; url: string } }`
- Produces: `export function RealmArticle({ realm, origin }: { realm: WorldRealm; origin: string })`

- [ ] **Step 1: Write the failing tests**

Append to `tests/seo/json-ld.test.ts` inside the existing describe, and import `creativeWorkJsonLd`:

```ts
it("builds a CreativeWork without a rating or an offer", () => {
  const work = creativeWorkJsonLd({
    origin: "https://eldoria.app/",
    path: "/world/sunken-court",
    name: "The Sunken Court",
    description: "A tide-flooded palace.",
  })
  expect(work["@type"]).toBe("CreativeWork")
  expect(work.url).toBe("https://eldoria.app/world/sunken-court")
  expect(work.isPartOf).toEqual({ "@type": "WebSite", name: "Eldoria", url: "https://eldoria.app" })
  expect(JSON.stringify(work)).not.toMatch(/aggregateRating|offers|mature|nsfw|21\+/i)
})
```

Create `tests/seo/realm-article-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("realm article markup", () => {
  it("serializes two JSON-LD scripts and does not render an image", () => {
    const article = read("components/marketing/realm-article.tsx")
    expect(article).toMatch(/serializeJsonLd/)
    expect(article).toMatch(/creativeWorkJsonLd/)
    expect(article).toMatch(/breadcrumbJsonLd/)
    expect(article).toMatch(/History/)
    expect(article).toMatch(/Factions/)
    expect(article).toMatch(/Landmarks/)
    expect(article).toMatch(/Companions/)
    expect(article).toMatch(/min-h-11/)
    expect(article).toMatch(/break-words/)
    expect(article).not.toMatch(/JSON\.stringify/)
    expect(article).not.toMatch(/<img|next\/image|CachedArtImage|dangerouslySetInnerHTML\{\{ __html: JSON/i)
    expect(article).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("serves realms from the existing slug route and 404s unknown slugs", () => {
    const page = read("app/world/[slug]/page.tsx")
    expect(page).toMatch(/generateStaticParams/)
    expect(page).toMatch(/worldRealmBySlug/)
    expect(page).toMatch(/lorePageBySlug/)
    expect(page).toMatch(/notFound\(\)/)
    expect(page).toMatch(/dynamicParams = false/)
    expect(page).toMatch(/dynamic = "force-static"/)
    expect(page).toMatch(/playClassName="min-h-12"/)
    expect(page).toMatch(/ctaLabel/)
    expect(page).toMatch(/scenarioId/)
    expect(page).not.toMatch(/use client/)
    expect(page).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

In `tests/seo/public-routes.test.ts`, inside `"adds lore urls without app surfaces"`, after the `kael_rivervale` assertion, add:

```ts
expect(paths).toContain("/world/sunken-court")
expect(paths).toContain("/world/ironspire-heist")
expect(paths).toContain("/world/blackmere-castle")
expect(paths).toContain("/world/starfall-academy")
expect(paths).toContain("/world/briarwood-mystery")
expect(paths).toContain("/world/ashen-frontier")
expect(paths).toContain("/world/silkwood")
```

Do not add those six strings to the exact `PUBLIC_SITEMAP_PATHS` equality.

In `tests/world/lore-pages.test.ts`, add:

```ts
it("links a region to its deep chronicle and leaves Silkwood thin", () => {
  const court = lorePageBySlug("llerivalen")
  expect(court?.related.some((link) => link.href === "/world/sunken-court")).toBe(true)
  const silk = lorePageBySlug("silkwood")
  expect(silk?.related.some((link) => link.href.startsWith("/world/") && link.href !== "/world")).toBe(false)
})
```

`silkwood` related links are only `/world` and `/` from `PLAY_LINKS`. The assertion treats any other `/world/` href as a failure. Confirm `withPlayLinks` does not add a region href. It does not.

In `tests/lib/copy-lint.test.ts`, add `"lib/seo/world-realms.ts"` and `"components/marketing/realm-article.tsx"` to `PUBLIC_MARKETING_SURFACES`. Add this test, which does not skip missing files:

```ts
it("keeps realm chronicles free of mature wording", () => {
  const files = ["lib/seo/world-realms.ts", "components/marketing/realm-article.tsx"]
  for (const rel of files) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
  }
  expect(read("lib/seo/public-routes.ts")).toMatch(/worldRealmPaths/)
  expect(read("app/sitemap.ts")).toMatch(/allPublicSitemapPaths/)
  expect(read("components/marketing/world-index.tsx")).toMatch(/WORLD_REALMS/)
})
```

- [ ] **Step 2: Run the new markup test to verify it fails**

Run: `pnpm exec vitest run tests/seo/realm-article-markup.test.ts tests/seo/json-ld.test.ts`

Expected: FAIL because `creativeWorkJsonLd` and `realm-article.tsx` do not exist.

- [ ] **Step 3: Add `creativeWorkJsonLd`**

In `lib/seo/json-ld.ts`, after `breadcrumbJsonLd`:

```ts
export function creativeWorkJsonLd(input: {
  origin: string
  path: string
  name: string
  description: string
}) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org" as const,
    "@type": "CreativeWork" as const,
    name: input.name,
    description: input.description,
    url: `${origin}${input.path}`,
    inLanguage: "en" as const,
    isPartOf: {
      "@type": "WebSite" as const,
      name: "Eldoria",
      url: origin,
    },
  }
}
```

- [ ] **Step 4: Add `RealmArticle`**

Create `components/marketing/realm-article.tsx`. Server component. No `"use client"`.

```tsx
import Link from "next/link"
import type { WorldRealm } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd, creativeWorkJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"

export function RealmArticle({ realm, origin }: { realm: WorldRealm; origin: string }) {
  const path = `/world/${realm.slug}`
  const graph = [
    creativeWorkJsonLd({
      origin,
      path,
      name: realm.title,
      description: realm.summary,
    }),
    breadcrumbJsonLd({ origin, slug: realm.slug, title: realm.title }),
  ]
  return (
    <article className="min-w-0 space-y-6 text-sm leading-relaxed text-muted-foreground">
      {graph.map((node) => (
        <script
          key={String(node["@type"])}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(node) }}
        />
      ))}
      <p className="text-base text-foreground/90 break-words">{realm.summary}</p>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">History</h2>
        {realm.history.map((para) => (
          <p key={para.slice(0, 48)} className="break-words">{para}</p>
        ))}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">Factions</h2>
        <ul className="space-y-3">
          {realm.factions.map((faction) => (
            <li key={faction.name} className="min-w-0">
              {faction.href ? (
                <Link href={faction.href} className="inline-flex min-h-11 items-center text-primary hover:underline break-words">
                  {faction.name}
                </Link>
              ) : (
                <p className="font-medium text-foreground break-words">{faction.name}</p>
              )}
              <p className="break-words">{faction.want}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg text-gilt break-words">Landmarks</h2>
        <ul className="space-y-3">
          {realm.landmarks.map((landmark) => (
            <li key={landmark.name} className="min-w-0">
              <p className="font-medium text-foreground break-words">{landmark.name}</p>
              <p className="break-words">{landmark.detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg text-gilt break-words">Companions</h2>
        <Link
          href={`/world/${realm.companion.id}`}
          className="inline-flex min-h-11 items-center text-primary hover:underline break-words"
        >
          {realm.companion.name}
        </Link>
        <p className="break-words">{realm.companion.role}</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-display text-lg text-gilt break-words">Continue the tale</h2>
        <ul className="flex flex-col">
          {realm.related.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-flex min-h-11 items-center text-primary hover:underline break-words">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
```

- [ ] **Step 5: Branch the slug page**

Replace `app/world/[slug]/page.tsx` with:

```tsx
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"
import { WORLD_REALMS, worldRealmBySlug } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { PublicShell } from "@/components/marketing/public-shell"
import { LoreArticle } from "@/components/marketing/lore-article"
import { RealmArticle } from "@/components/marketing/realm-article"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return [
    ...lorePages().map((page) => ({ slug: page.slug })),
    ...WORLD_REALMS.map((realm) => ({ slug: realm.slug })),
  ]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const realm = worldRealmBySlug(slug)
  if (realm) {
    return publicPageMetadata({
      title: `${realm.title} — Eldoria`,
      path: `/world/${realm.slug}`,
      description: realm.summary.slice(0, 160),
    })
  }
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  return publicPageMetadata({
    title: `${page.title} — Eldoria`,
    path: `/world/${page.slug}`,
    description: page.summary.slice(0, 160),
  })
}

export default async function WorldSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const realm = worldRealmBySlug(slug)
  if (realm) {
    return (
      <PublicShell
        title={realm.title}
        kicker={realm.kicker}
        playHref={`/?scenario=${realm.scenarioId}`}
        playLabel={realm.ctaLabel}
        playClassName="min-h-12"
      >
        <RealmArticle realm={realm} origin={siteOriginFromEnv()} />
      </PublicShell>
    )
  }
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  return (
    <PublicShell title={page.title} kicker={page.kicker}>
      <LoreArticle
        page={page}
        jsonLd={breadcrumbJsonLd({
          origin: siteOriginFromEnv(),
          slug: page.slug,
          title: page.title,
        })}
      />
    </PublicShell>
  )
}
```

`breadcrumbJsonLd` is still passed into `LoreArticle` for thin pages. The import stays.

- [ ] **Step 6: Link the cards from `/world`**

In `components/marketing/world-index.tsx`, import `WORLD_REALMS` from `@/lib/seo/world-realms`. Inside `WorldIndex`, before the "Play a scenario" section, render:

```tsx
<section className="space-y-3">
  <h2 className="font-display text-lg text-gilt">Chronicles</h2>
  <p className="break-words">Six starter tales have a longer chronicle.</p>
  <ul className="space-y-2">
    {WORLD_REALMS.map((realm) => (
      <li key={realm.slug}>
        <Link
          href={`/world/${realm.slug}`}
          className="flex min-h-11 min-w-0 flex-col gap-0.5 py-2 hover:text-primary transition-colors"
        >
          <span className="font-medium break-words">{realm.title}</span>
          <span className="text-sm text-muted-foreground break-words">{realm.summary}</span>
        </Link>
      </li>
    ))}
  </ul>
</section>
```

Keep the existing intro sentence, the scenario list, the Hollow Crown link, and the Realms / Factions / Companions sections.

- [ ] **Step 7: Point thin regions at the chronicle**

In `lib/world/lore-pages.ts`, import `worldRealmByRegionId` from `@/lib/seo/world-realms`. In `buildRegionPage`, start `related` with the chronicle when it exists:

```ts
function buildRegionPage(region: (typeof ELDORIA_REGIONS)[number]): LorePage {
  const realm = worldRealmByRegionId(region.id)
  const related: LoreRelatedLink[] = realm
    ? [{ href: `/world/${realm.slug}`, label: realm.title }]
    : []
  return {
    slug: region.id,
    kind: "region",
    title: region.name,
    kicker: "Realm",
    summary: region.mood,
    body: [`${region.name} is one of Eldoria's realms. ${region.mood}`],
    related: withPlayLinks(related),
  }
}
```

- [ ] **Step 8: Register sitemap paths**

In `lib/seo/public-routes.ts`, import `worldRealmPaths` from `@/lib/seo/world-realms`. Change `allPublicSitemapPaths`:

```ts
export function allPublicSitemapPaths(): string[] {
  const lore = lorePages().map((page) => `/world/${page.slug}`)
  return [...PUBLIC_SITEMAP_PATHS, ...lore, ...worldRealmPaths()]
}
```

Do not edit the path list inside `app/sitemap.ts`. It already expands this function.

- [ ] **Step 9: Run the SEO tests**

Run: `pnpm exec vitest run tests/seo/world-realms.test.ts tests/seo/realm-article-markup.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/world/lore-pages.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add lib/seo/json-ld.ts lib/seo/public-routes.ts lib/world/lore-pages.ts app/world/\[slug\]/page.tsx components/marketing/realm-article.tsx components/marketing/world-index.tsx tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/seo/realm-article-markup.test.ts tests/world/lore-pages.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: publish realm chronicles on /world"
```

---

### Task 3: Chapter recap selector

**Files:**
- Create: `lib/game/chapter-recap.ts`
- Test: `tests/game/chapter-recap.test.ts`

**Interfaces:**
- Consumes: `countPlayerActions`, `milestoneForScore`, `decodeNarrationMessage`, `StoryMemory`.
- Produces:
  - `export const CHAPTER_RECAP_MIN_TURNS = 4`
  - `export interface ChapterRecap { where: string; unfinished: string; company: string }`
  - `export interface ChapterRecapInput { memory: StoryMemory | null; players: { id: string; character_name: string | null; location: string | null }[]; events: { event_type: string; message: string; player_id: string | null }[]; focusPlayerId?: string }`
  - `export function shouldShowChapterRecap(input: { turnCount: number; dismissed: boolean }): boolean`
  - `export function buildChapterRecap(input: ChapterRecapInput): ChapterRecap`

- [ ] **Step 1: Write the failing test**

Create `tests/game/chapter-recap.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, milestoneForScore } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildChapterRecap, CHAPTER_RECAP_MIN_TURNS, shouldShowChapterRecap } from "@/lib/game/chapter-recap"

function actions(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    event_type: "player_action" as const,
    message: `**Mira:** Choice ${i + 1}`,
    player_id: "p1",
  }))
}

describe("chapter recap", () => {
  it("shows on the fourth turn and stays hidden once dismissed", () => {
    expect(CHAPTER_RECAP_MIN_TURNS).toBe(4)
    expect(shouldShowChapterRecap({ turnCount: 3, dismissed: false })).toBe(false)
    expect(shouldShowChapterRecap({ turnCount: 4, dismissed: false })).toBe(true)
    expect(shouldShowChapterRecap({ turnCount: 9, dismissed: true })).toBe(false)
  })

  it("builds three parts from memory, the focused player, and the log", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "women" })
    memory.scene = { ...memory.scene, where: "The Briarwood" }
    memory.quests = [
      {
        id: "side",
        title: "Side errand",
        kind: "side",
        status: "active",
        reward: "",
        objectives: [{ id: "a", text: "Ignore me", done: false }],
      },
      {
        id: "main",
        title: "Find the regular",
        kind: "main",
        status: "active",
        reward: "",
        objectives: [{ id: "b", text: "Ask who the cider was for", done: false }],
      },
    ]
    memory.companions = [
      {
        id: "c-low",
        name: "Ashfang",
        role: "wolf",
        recruited: true,
        affection: 1,
        romanceable: false,
      },
      {
        id: "c-high",
        name: "Kael Thornmantle",
        role: "smuggler",
        recruited: true,
        affection: 5,
        romanceable: true,
        primary: true,
      },
    ]
    const events = [
      ...actions(3),
      {
        event_type: "narration",
        message: encodeNarrationMessage("Rain ticks the glass. The stool stays empty.", ["Sit", "Stand"]),
        player_id: null,
      },
      { event_type: "player_action", message: "**Mira:** Check the yard", player_id: "p1" },
      { event_type: "player_action", message: "**Other:** A different road", player_id: "p2" },
    ]
    const recap = buildChapterRecap({
      memory,
      players: [
        { id: "p1", character_name: "Mira", location: "The yard" },
        { id: "p2", character_name: "Other", location: "The road" },
      ],
      events,
      focusPlayerId: "p1",
    })
    expect(recap.where).toBe("You are in The Briarwood.")
    expect(recap.unfinished).toMatch(/Find the regular/)
    expect(recap.unfinished).toMatch(/Ask who the cider was for/)
    expect(recap.unfinished).not.toMatch(/Side errand/)
    expect(recap.company).toMatch(/Kael Thornmantle has started to trust you/)
    expect(recap.company).toMatch(/You last chose: Check the yard/)
    expect(recap.company).not.toMatch(/A different road/)
    expect(milestoneForScore(5)).toBe("trust")
    expect(`${recap.where} ${recap.unfinished} ${recap.company}`).not.toMatch(/mature|nsfw|21\+|intimacy/i)
  })

  it("falls back to a resolved thread, then a narration, and strips the choice suffix", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "any" })
    memory.scene = { ...memory.scene, where: "   " }
    memory.quests = []
    memory.companions = []
    memory.places = ["Rivervale"]
    memory.threads = [
      { id: "t1", title: "The warm cider", stakes: "Someone is missing.", status: "resolved" },
    ]
    const fromThread = buildChapterRecap({
      memory,
      players: [{ id: "p1", character_name: null, location: "Should not win" }],
      events: actions(4),
      focusPlayerId: "p1",
    })
    expect(fromThread.where).toBe("You are in Rivervale.")
    expect(fromThread.unfinished).toMatch(/The warm cider is settled/)
    expect(fromThread.company).toMatch(/You last chose: Choice 4/)

    memory.threads = []
    memory.places = []
    const fromNarration = buildChapterRecap({
      memory,
      players: [],
      events: [
        {
          event_type: "narration",
          message: "The door sticks. Then it gives.\n__choices__:[\"Push\",\"Wait\"]",
          player_id: null,
        },
      ],
    })
    expect(fromNarration.where).toBe("You are on a road the story has not named.")
    expect(fromNarration.unfinished).toBe("The last page said: The door sticks.")
    expect(fromNarration.company).toBe("No companion has taken the road with you yet.")
    expect(fromNarration.unfinished).not.toMatch(/__choices__|Push/)
  })

  it("uses the highest bond sentence without printing the milestone id", () => {
    const memory = createEmptyStoryMemory({ pronouns: "he/him", loveInterest: "any" })
    memory.companions = [
      {
        id: "c1",
        name: "Lyra Moonwhisper",
        role: "archivist",
        recruited: true,
        affection: 8,
        romanceable: true,
      },
    ]
    const recap = buildChapterRecap({ memory, players: [], events: [] })
    expect(recap.company.startsWith("Lyra Moonwhisper keeps your counsel.")).toBe(true)
    expect(recap.company).not.toMatch(/intimacy/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/chapter-recap.test.ts`

Expected: FAIL because `lib/game/chapter-recap.ts` does not exist.

- [ ] **Step 3: Implement the selector**

Create `lib/game/chapter-recap.ts`:

```ts
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { countPlayerActions } from "@/lib/game/save-story"
import { milestoneForScore, type StoryMemory, type StoryMemoryCompanion } from "@/lib/game/story-memory"

export const CHAPTER_RECAP_MIN_TURNS = 4

export interface ChapterRecap {
  where: string
  unfinished: string
  company: string
}

export interface ChapterRecapPlayer {
  id: string
  character_name: string | null
  location: string | null
}

export interface ChapterRecapEvent {
  event_type: string
  message: string
  player_id: string | null
}

export interface ChapterRecapInput {
  memory: StoryMemory | null
  players: ChapterRecapPlayer[]
  events: ChapterRecapEvent[]
  focusPlayerId?: string
}

export function shouldShowChapterRecap(input: { turnCount: number; dismissed: boolean }): boolean {
  return !input.dismissed && input.turnCount >= CHAPTER_RECAP_MIN_TURNS
}

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trim()}…`
}

function prose(message: string): string {
  return decodeNarrationMessage(message).narration.replace(/\[CHOICES\][\s\S]*$/i, "").trim()
}

function firstSentence(message: string): string {
  const clean = prose(message)
  const sentence = clean.split(/(?<=[.!?])\s/)[0] ?? clean
  return clip(sentence, 140)
}

function stripPlayerAction(message: string): string {
  return clip(message.replace(/^\*\*[^*]{0,80}:\*\*\s*/, ""), 140)
}

function locationLine(input: ChapterRecapInput): string {
  const scene = input.memory?.scene?.where?.trim() ?? ""
  if (scene) return `You are in ${clip(scene, 80)}.`
  const places = input.memory?.places ?? []
  for (let i = places.length - 1; i >= 0; i -= 1) {
    const place = places[i]?.trim() ?? ""
    if (place) return `You are in ${clip(place, 80)}.`
  }
  const focused = input.players.find((player) => player.id === input.focusPlayerId)
  const fromPlayer = focused?.location?.trim() ?? ""
  if (fromPlayer) return `You are in ${clip(fromPlayer, 80)}.`
  return "You are on a road the story has not named."
}

function questLine(memory: StoryMemory): string | null {
  const active = memory.quests.filter((quest) => quest.status === "active" && (quest.kind === "main" || quest.kind === "side"))
  active.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "main" ? -1 : 1
    return a.title.localeCompare(b.title)
  })
  const quest = active[0]
  if (!quest) return null
  const open = quest.objectives.find((objective) => !objective.done) ?? quest.objectives[quest.objectives.length - 1]
  const objective = open?.text?.trim() ? clip(open.text, 180) : "The story will name the next step."
  return `Still open: ${clip(quest.title, 80)}. ${objective}`
}

function turningPoint(input: ChapterRecapInput): string {
  const memory = input.memory
  const threads = memory?.threads ?? []
  for (let i = threads.length - 1; i >= 0; i -= 1) {
    const thread = threads[i]
    if (thread?.status === "resolved" && thread.title.trim()) {
      return `${clip(thread.title, 80)} is settled.`
    }
  }
  const promises = memory?.promises ?? []
  for (let i = promises.length - 1; i >= 0; i -= 1) {
    const promise = promises[i]
    if ((promise?.status === "kept" || promise?.status === "broken") && promise.text.trim()) {
      return `${clip(promise.who, 40)}: ${clip(promise.text, 120)} — ${promise.status}.`
    }
  }
  for (let i = input.events.length - 1; i >= 0; i -= 1) {
    const event = input.events[i]
    if (event?.event_type !== "narration") continue
    const sentence = firstSentence(event.message)
    if (sentence) return `The last page said: ${sentence}`
  }
  return "The next step is still unwritten."
}

function companionSentence(companion: StoryMemoryCompanion): string {
  const name = clip(companion.name, 60) || "A companion"
  const bond = milestoneForScore(companion.affection)
  if (bond === "intimacy") return `${name} keeps your counsel.`
  if (bond === "trust") return `${name} has started to trust you.`
  if (bond === "warm") return `${name} walks a little closer.`
  return `${name} is still taking your measure.`
}

function topCompanion(memory: StoryMemory | null): StoryMemoryCompanion | undefined {
  const companions = (memory?.companions ?? []).filter(
    (companion) => companion.recruited || companion.primary || companion.affection > 0,
  )
  companions.sort((a, b) => {
    if (b.affection !== a.affection) return b.affection - a.affection
    if (Boolean(b.primary) !== Boolean(a.primary)) return b.primary ? 1 : -1
    return a.name.localeCompare(b.name)
  })
  return companions[0]
}

function lastChoice(input: ChapterRecapInput): string {
  const mine = input.focusPlayerId
    ? [...input.events].reverse().find((event) => event.event_type === "player_action" && event.player_id === input.focusPlayerId)
    : undefined
  const any = [...input.events].reverse().find((event) => event.event_type === "player_action")
  const message = mine?.message ?? any?.message ?? ""
  return stripPlayerAction(message)
}

export function buildChapterRecap(input: ChapterRecapInput): ChapterRecap {
  const companion = topCompanion(input.memory)
  const choice = lastChoice(input)
  const company = companion
    ? companionSentence(companion)
    : "No companion has taken the road with you yet."
  return {
    where: locationLine(input),
    unfinished: (input.memory && questLine(input.memory)) || turningPoint(input),
    company: choice ? `${company} You last chose: ${choice}.` : company,
  }
}

export function chapterRecapTurnCount(events: { event_type: string }[]): number {
  return countPlayerActions(events)
}
```

`chapterRecapTurnCount` exists so the board does not invent a third counter. The board may call `countPlayerActions` directly. Both are the same function. `locationLine` checks the scene, then `places`, then the focused player's `location`. The fallback test clears `companions` because a new Hollow Crown memory includes Miri Vale at affection 1, and she would otherwise become the company line.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/chapter-recap.test.ts`

Expected: PASS. `createEmptyStoryMemory` includes Miri Vale at affection 1 and Ashfang at affection 0. The test overwrites `companions`, so those defaults do not affect the bond assertion.

- [ ] **Step 5: Commit**

```bash
git add lib/game/chapter-recap.ts tests/game/chapter-recap.test.ts
git commit -m "feat: derive a chapter recap without a model"
```

---

### Task 4: Recap card, journal button, and board mount

**Files:**
- Create: `components/game/chapter-recap-card.tsx`
- Modify: `components/hud/journal-panel.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Modify: `tests/game/journal-panel-markup.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/game/chapter-recap-markup.test.ts`

**Interfaces:**
- Consumes: `ChapterRecap`, `shouldShowChapterRecap`, `buildChapterRecap`, `chapterRecapTurnCount` (or `countPlayerActions`), `GameEvent`, `Player`.
- Produces: `export function ChapterRecapCard({ recap, onDismiss }: { recap: ChapterRecap; onDismiss?: () => void })`
- Produces: `export function ChapterRecapBanner({ sessionId, recap, visible }: { sessionId: string; recap: ChapterRecap; visible: boolean })`
- `JournalPanel` gains `recap: ChapterRecap`. Sidebar and drawer forward it.

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/chapter-recap-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("chapter recap markup", () => {
  it("is an in-flow card with a session dismiss key", () => {
    const src = read("components/game/chapter-recap-card.tsx")
    expect(src).toMatch(/Previously on Eldoria/)
    expect(src).toMatch(/Dismiss chapter recap/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).toMatch(/break-words/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/eldoria_chapter_recap_dismissed:/)
    expect(src).not.toMatch(/position:\s*fixed|fixed inset|mature|nsfw|21\+/i)
    expect(src).not.toMatch(/<img|CachedArtImage|next\/image/)
  })

  it("mounts under the save-story banner and keeps the journal button", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/ChapterRecapBanner/)
    expect(board).toMatch(/shouldShowChapterRecap/)
    expect(board).toMatch(/buildChapterRecap/)
    expect(board.indexOf("SaveStoryBanner")).toBeLessThan(board.indexOf("ChapterRecapBanner"))
    const journal = read("components/hud/journal-panel.tsx")
    expect(journal).toMatch(/Recap/)
    expect(journal).toMatch(/aria-expanded/)
    expect(journal).toMatch(/grid-cols-4/)
    expect(journal).toMatch(/ChapterRecapCard/)
    for (const rel of ["components/game/game-sidebar.tsx", "components/game/mobile-drawer-content.tsx"]) {
      expect(read(rel)).toMatch(/recap=\{recap\}/)
    }
  })
})
```

Extend `tests/game/journal-panel-markup.test.ts` so the first test also expects `/Recap/` and `/aria-expanded/`. Keep `grid-cols-4`.

Add to `tests/lib/copy-lint.test.ts`:

```ts
it("keeps the chapter recap free of mature wording", () => {
  for (const rel of ["lib/game/chapter-recap.ts", "components/game/chapter-recap-card.tsx"]) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
  }
})
```

Do not add those two paths to `PUBLIC_MARKETING_SURFACES`.

- [ ] **Step 2: Run the markup test to verify it fails**

Run: `pnpm exec vitest run tests/game/chapter-recap-markup.test.ts`

Expected: FAIL because the card file does not exist.

- [ ] **Step 3: Write the card and banner**

Create `components/game/chapter-recap-card.tsx`:

```tsx
"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import type { ChapterRecap } from "@/lib/game/chapter-recap"

function dismissKey(sessionId: string): string {
  return `eldoria_chapter_recap_dismissed:${sessionId}`
}

export function ChapterRecapCard({
  recap,
  onDismiss,
}: {
  recap: ChapterRecap
  onDismiss?: () => void
}) {
  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-primary/25 bg-primary/5 p-3">
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-display text-base break-words">Previously on Eldoria</p>
          <p className="text-base leading-snug break-words">{recap.where}</p>
          <p className="text-base leading-snug break-words">{recap.unfinished}</p>
          <p className="text-base leading-snug break-words">{recap.company}</p>
        </div>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Dismiss chapter recap"
          >
            <X className="size-5" aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function ChapterRecapBanner({
  sessionId,
  recap,
  visible,
}: {
  sessionId: string
  recap: ChapterRecap
  visible: boolean
}) {
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    try {
      if (sessionStorage.getItem(dismissKey(sessionId)) === "1") setDismissed(true)
    } catch {
      /* storage unavailable */
    }
  }, [sessionId])

  if (!visible || dismissed) return null

  const onDismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(dismissKey(sessionId), "1")
    } catch {
      /* best-effort */
    }
  }

  return (
    <div className="mx-3 mt-2 min-w-0 max-w-full overflow-x-hidden">
      <ChapterRecapCard recap={recap} onDismiss={onDismiss} />
    </div>
  )
}
```

- [ ] **Step 4: Add the journal button**

In `components/hud/journal-panel.tsx`, import `useState` is already there. Import `ChapterRecapCard` and `ChapterRecap`. Add `recap` to the props. Default it only if you want old call sites to compile. There is no default that can invent a recap without the selector. Make `recap` required and update both call sites in the same task.

Above the `<Tabs` element, inside the outer `div`:

```tsx
const [recapOpen, setRecapOpen] = useState(false)
```

Put that hook with the other `useState` calls, not inside the JSX.

```tsx
<div className="px-3 py-2 border-b border-border space-y-2">
  <p className="text-sm font-medium">Journal</p>
  <button
    type="button"
    className="inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border text-base"
    aria-expanded={recapOpen}
    onClick={() => setRecapOpen((open) => !open)}
  >
    Recap
  </button>
  {recapOpen ? <ChapterRecapCard recap={recap} /> : null}
</div>
```

Remove the old header `div` that only contained `<p>Journal</p>`, so the title is not duplicated. Keep `grid-cols-4` and the four triggers.

- [ ] **Step 5: Thread `recap` from the board**

`GameSidebarProps` and `MobileDrawerContentProps` each gain `recap: ChapterRecap`. Pass `recap={recap}` into `JournalPanel`.

In `components/game-board.tsx`:

```tsx
import { ChapterRecapBanner } from "@/components/game/chapter-recap-card"
import { buildChapterRecap, chapterRecapTurnCount, shouldShowChapterRecap } from "@/lib/game/chapter-recap"
```

Near the other `useMemo` hooks:

```tsx
const chapterRecap = useMemo(
  () =>
    buildChapterRecap({
      memory: storyMemory,
      players: allPlayers,
      events,
      focusPlayerId: currentPlayer.id,
    }),
  [storyMemory, allPlayers, events, currentPlayer.id],
)
```

Immediately after the `SaveStoryBanner` block:

```tsx
{!isInitializing && (
  <ChapterRecapBanner
    sessionId={initialSession.id}
    recap={chapterRecap}
    visible={shouldShowChapterRecap({
      turnCount: chapterRecapTurnCount(events),
      dismissed: false,
    })}
  />
)}
```

Pass `recap={chapterRecap}` to `GameSidebar` and `MobileDrawerContent`.

Do not import `formatGenderForPortrait`. Do not read `content_mode` for this card.

- [ ] **Step 6: Run the markup and copy tests**

Run: `pnpm exec vitest run tests/game/chapter-recap.test.ts tests/game/chapter-recap-markup.test.ts tests/game/journal-panel-markup.test.ts tests/game/save-story-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. `save-story-markup` still finds `SaveStoryBanner` above the new banner because the index assertion is only in the new test.

- [ ] **Step 7: Commit**

```bash
git add components/game/chapter-recap-card.tsx components/hud/journal-panel.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx tests/game/chapter-recap-markup.test.ts tests/game/journal-panel-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: show a dismissible chapter recap on resume"
```

---

### Task 5: Security headers

**Files:**
- Modify: `lib/security/launch-headers.mjs`
- Modify: `tests/security/launch-headers.test.ts`
- Test: `tests/security/header-config-source.test.ts`

**Interfaces:**
- Consumes: `LAUNCH_SECURITY_HEADERS`, `FORBIDDEN_LAUNCH_HEADERS`, `next.config.mjs`.
- Produces: the same exports, with `X-Frame-Options` value `DENY` and a new `Strict-Transport-Security` entry.

- [ ] **Step 1: Update the failing assertion**

Replace `tests/security/launch-headers.test.ts` with:

```ts
import { describe, expect, it } from "vitest"
import {
  FORBIDDEN_LAUNCH_HEADERS,
  LAUNCH_SECURITY_HEADERS,
} from "../../lib/security/launch-headers.mjs"

describe("launch security headers", () => {
  it("sets nosniff, DENY, a strict referrer, a locked permissions policy, and HSTS", () => {
    const byKey = new Map(LAUNCH_SECURITY_HEADERS.map((header) => [header.key, header.value]))
    expect(byKey.get("X-Content-Type-Options")).toBe("nosniff")
    expect(byKey.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin")
    expect(byKey.get("X-Frame-Options")).toBe("DENY")
    expect(byKey.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()")
    expect(byKey.get("Strict-Transport-Security")).toBe("max-age=15552000")
    expect(byKey.get("Strict-Transport-Security")).not.toMatch(/includeSubDomains|preload/)
    expect(LAUNCH_SECURITY_HEADERS).toHaveLength(5)
  })

  it("does not set a CSP, COEP, or CORP", () => {
    expect([...FORBIDDEN_LAUNCH_HEADERS]).toEqual([
      "Content-Security-Policy",
      "Content-Security-Policy-Report-Only",
      "Cross-Origin-Embedder-Policy",
      "Cross-Origin-Resource-Policy",
    ])
    for (const key of FORBIDDEN_LAUNCH_HEADERS) {
      expect(LAUNCH_SECURITY_HEADERS.map((header) => header.key)).not.toContain(key)
    }
  })
})
```

Create `tests/security/header-config-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("next header wiring", () => {
  it("applies the shared header array and leaves Stripe, auth, and uploads alone", () => {
    const config = read("next.config.mjs")
    expect(config).toMatch(/LAUNCH_SECURITY_HEADERS/)
    expect(config).toMatch(/source:\s*"\/:path\*"/)
    expect(config).toMatch(/bodySizeLimit:\s*"4mb"/)
    expect(config).toMatch(/poweredByHeader:\s*false/)
    expect(config).toMatch(/tunnelRoute:\s*"\/monitoring"/)
    expect(config).not.toMatch(/Content-Security-Policy|frame-ancestors/)
    const auth = read("app/api/auth/[...all]/route.ts")
    expect(auth).toMatch(/stripe\/webhook/)
    const sheet = read("components/billing/turn-upgrade-sheet.tsx")
    expect(sheet).toMatch(/EmbeddedCheckout/)
    const modal = read("components/game/in-game-upgrade-modal.tsx")
    expect(modal).toMatch(/EmbeddedCheckout/)
  })
})
```

- [ ] **Step 2: Run the header test to verify it fails**

Run: `pnpm exec vitest run tests/security/launch-headers.test.ts`

Expected: FAIL because `X-Frame-Options` is `SAMEORIGIN` and `Strict-Transport-Security` is absent.

- [ ] **Step 3: Update the header array**

Replace the array in `lib/security/launch-headers.mjs`:

```js
export const LAUNCH_SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=15552000" },
]
```

Leave `FORBIDDEN_LAUNCH_HEADERS` unchanged. Do not edit `next.config.mjs` unless the source test fails. The config already imports the array.

Do not edit the Stripe checkout routes, the auth catch-all, or the Embedded Checkout components. The source test only reads them.

- [ ] **Step 4: Run the header tests**

Run: `pnpm exec vitest run tests/security/launch-headers.test.ts tests/security/header-config-source.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/security/launch-headers.mjs tests/security/launch-headers.test.ts tests/security/header-config-source.test.ts
git commit -m "feat: deny framing and send HSTS"
```

---

### Task 6: Bounded JSON for the DM stream and the broadcast

**Files:**
- Create: `lib/security/request-body.ts`
- Modify: `app/api/dm/stream/route.ts`
- Modify: `app/api/game/[sessionId]/broadcast/route.ts`
- Test: `tests/security/request-body.test.ts`
- Test: `tests/security/payload-guard-source.test.ts`

**Interfaces:**
- Consumes: `rejectCrossOrigin` (routes only).
- Produces:
  - `export const DM_STREAM_MAX_BYTES = 12000`
  - `export const BROADCAST_MAX_BYTES = 4096`
  - `export const ACTION_MAX_CHARS = 2000`
  - `export const APPROACH_MAX_CHARS = 32`
  - `export const SESSION_ID_MAX_CHARS = 80`
  - `export const BROADCAST_DATA_MAX_CHARS = 2000`
  - `export type JsonBodyResult = { ok: true; value: Record<string, unknown> } | { ok: false; status: 400 | 413; error: "Invalid request" | "Payload too large" }`
  - `export async function readBoundedJson(req: Request, maxBytes: number): Promise<JsonBodyResult>`
  - `export type DmStreamBody = { sessionId: string; action?: string; roll?: boolean; opening?: boolean; approach?: string }`
  - `export function parseDmStreamFields(value: Record<string, unknown>): { ok: true; body: DmStreamBody } | { ok: false; status: 400; error: "Invalid request" | "Missing session" }`
  - `export function parseBroadcastFields(value: Record<string, unknown>): { ok: true; eventType: "player_action"; eventData?: Record<string, unknown> } | { ok: false; status: 400; error: "Invalid request" }`

- [ ] **Step 1: Write the failing test**

Create `tests/security/request-body.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  ACTION_MAX_CHARS,
  BROADCAST_MAX_BYTES,
  DM_STREAM_MAX_BYTES,
  parseBroadcastFields,
  parseDmStreamFields,
  readBoundedJson,
} from "@/lib/security/request-body"

function post(body: BodyInit | null, headers?: HeadersInit): Request {
  return new Request("https://eldoria.app/api/dm/stream", {
    method: "POST",
    body,
    headers,
  })
}

describe("bounded json", () => {
  it("rejects a declared length above the cap without reading a huge body", async () => {
    const req = post(null, { "content-length": String(DM_STREAM_MAX_BYTES + 1) })
    const result = await readBoundedJson(req, DM_STREAM_MAX_BYTES)
    expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" })
  })

  it("stops reading a stream once the cap is passed", async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(BROADCAST_MAX_BYTES + 8))
        controller.close()
      },
    })
    const req = new Request("https://eldoria.app/api/game/x/broadcast", {
      method: "POST",
      body: stream,
      duplex: "half",
    })
    const result = await readBoundedJson(req, BROADCAST_MAX_BYTES)
    expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" })
  })

  it("returns 400 for empty, broken, and non-object JSON", async () => {
    expect(await readBoundedJson(post(""), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("{"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("[]"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("null"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
  })

  it("parses an object under the cap", async () => {
    const result = await readBoundedJson(post(JSON.stringify({ sessionId: "abc" })), DM_STREAM_MAX_BYTES)
    expect(result).toEqual({ ok: true, value: { sessionId: "abc" } })
  })
})

describe("dm stream fields", () => {
  it("keeps a normal turn and rejects oversized or mistyped fields", () => {
    expect(parseDmStreamFields({})).toEqual({ ok: false, status: 400, error: "Missing session" })
    expect(parseDmStreamFields({ sessionId: "" })).toEqual({ ok: false, status: 400, error: "Missing session" })
    expect(parseDmStreamFields({ sessionId: "s", action: "look", approach: "bold", roll: false, opening: false })).toEqual({
      ok: true,
      body: { sessionId: "s", action: "look", approach: "bold", roll: false, opening: false },
    })
    expect(parseDmStreamFields({ sessionId: "s", action: "x".repeat(ACTION_MAX_CHARS + 1) })).toMatchObject({
      ok: false,
      status: 400,
      error: "Invalid request",
    })
    expect(parseDmStreamFields({ sessionId: "s", approach: "n".repeat(33) })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s", roll: "yes" })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s", opening: 1 })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s".repeat(81) })).toMatchObject({ status: 400, error: "Invalid request" })
  })
})

describe("broadcast fields", () => {
  it("allows a player_action and rejects anything else or a huge eventData", () => {
    expect(parseBroadcastFields({ eventType: "player_action" })).toEqual({
      ok: true,
      eventType: "player_action",
    })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: { text: "hello" } })).toMatchObject({
      ok: true,
      eventData: { text: "hello" },
    })
    expect(parseBroadcastFields({ eventType: "narration" })).toMatchObject({ ok: false, status: 400 })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: [] })).toMatchObject({ status: 400 })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: { text: "x".repeat(2001) } })).toMatchObject({
      status: 400,
    })
  })
})
```

Create `tests/security/payload-guard-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("payload guard wiring", () => {
  it("caps the DM stream before the model branch", () => {
    const src = read("app/api/dm/stream/route.ts")
    expect(src).toMatch(/readBoundedJson/)
    expect(src).toMatch(/DM_STREAM_MAX_BYTES/)
    expect(src).toMatch(/parseDmStreamFields/)
    expect(src).toMatch(/rejectCrossOrigin/)
    expect(src).not.toMatch(/req\.json\(/)
    expect(src.indexOf("rejectCrossOrigin")).toBeLessThan(src.indexOf("readBoundedJson"))
    expect(src).toMatch(/Payload too large/)
  })

  it("caps broadcast and does not return internal error text", () => {
    const src = read("app/api/game/[sessionId]/broadcast/route.ts")
    expect(src).toMatch(/readBoundedJson/)
    expect(src).toMatch(/BROADCAST_MAX_BYTES/)
    expect(src).toMatch(/parseBroadcastFields/)
    expect(src).not.toMatch(/request\.json\(|req\.json\(/)
    expect(src).not.toMatch(/error\.message/)
    expect(src).toMatch(/Failed to broadcast event/)
    expect(src).toMatch(/Unauthorized/)
    expect(src).toMatch(/MUTED/)
    expect(src).toMatch(/KICKED/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/security/request-body.test.ts tests/security/payload-guard-source.test.ts`

Expected: FAIL because `lib/security/request-body.ts` does not exist and the routes still call `.json()`.

- [ ] **Step 3: Implement the helper**

Create `lib/security/request-body.ts`:

```ts
export const DM_STREAM_MAX_BYTES = 12_000
export const BROADCAST_MAX_BYTES = 4_096
export const ACTION_MAX_CHARS = 2000
export const APPROACH_MAX_CHARS = 32
export const SESSION_ID_MAX_CHARS = 80
export const BROADCAST_DATA_MAX_CHARS = 2000

export type JsonBodyFailure = {
  ok: false
  status: 400 | 413
  error: "Invalid request" | "Payload too large"
}

export type JsonBodyResult = { ok: true; value: Record<string, unknown> } | JsonBodyFailure

function concatBytes(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

export async function readBoundedJson(req: Request, maxBytes: number): Promise<JsonBodyResult> {
  const declared = req.headers.get("content-length")
  if (declared !== null) {
    const size = Number(declared)
    if (!Number.isFinite(size) || size < 0) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    if (size > maxBytes) {
      return { ok: false, status: 413, error: "Payload too large" }
    }
  }

  if (!req.body) {
    return { ok: false, status: 400, error: "Invalid request" }
  }

  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        return { ok: false, status: 413, error: "Payload too large" }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false, status: 400, error: "Invalid request" }
  }

  const text = new TextDecoder().decode(concatBytes(chunks, total))
  if (!text.trim()) return { ok: false, status: 400, error: "Invalid request" }
  try {
    const value = JSON.parse(text) as unknown
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    return { ok: true, value: value as Record<string, unknown> }
  } catch {
    return { ok: false, status: 400, error: "Invalid request" }
  }
}

export interface DmStreamBody {
  sessionId: string
  action?: string
  roll?: boolean
  opening?: boolean
  approach?: string
}

export function parseDmStreamFields(
  value: Record<string, unknown>,
): { ok: true; body: DmStreamBody } | { ok: false; status: 400; error: "Invalid request" | "Missing session" } {
  const sessionId = value.sessionId
  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return { ok: false, status: 400, error: "Missing session" }
  }
  if (sessionId.length > SESSION_ID_MAX_CHARS) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  const body: DmStreamBody = { sessionId }
  if (value.action !== undefined) {
    if (typeof value.action !== "string" || value.action.length > ACTION_MAX_CHARS) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    body.action = value.action
  }
  if (value.approach !== undefined) {
    if (typeof value.approach !== "string" || value.approach.length > APPROACH_MAX_CHARS) {
      return { ok: false, status: 400, error: "Invalid request" }
    }
    body.approach = value.approach
  }
  if (value.roll !== undefined) {
    if (typeof value.roll !== "boolean") return { ok: false, status: 400, error: "Invalid request" }
    body.roll = value.roll
  }
  if (value.opening !== undefined) {
    if (typeof value.opening !== "boolean") return { ok: false, status: 400, error: "Invalid request" }
    body.opening = value.opening
  }
  return { ok: true, body }
}

export function parseBroadcastFields(
  value: Record<string, unknown>,
):
  | { ok: true; eventType: "player_action"; eventData?: Record<string, unknown> }
  | { ok: false; status: 400; error: "Invalid request" } {
  if (value.eventType !== "player_action") {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  if (value.eventData === undefined) {
    return { ok: true, eventType: "player_action" }
  }
  if (!value.eventData || typeof value.eventData !== "object" || Array.isArray(value.eventData)) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  if (JSON.stringify(value.eventData).length > BROADCAST_DATA_MAX_CHARS) {
    return { ok: false, status: 400, error: "Invalid request" }
  }
  return { ok: true, eventType: "player_action", eventData: value.eventData as Record<string, unknown> }
}
```

The `Content-Length` test uses `post(null, { "content-length": ... })`. In undici, a null body may drop `Content-Length`. If that test fails because the header is absent, build the request as `new Request(url, { method: "POST", headers: { "content-length": String(DM_STREAM_MAX_BYTES + 1) } })` with no body, and assert the header is still present with `expect(req.headers.get("content-length")).toBe(String(DM_STREAM_MAX_BYTES + 1))` before the call. Do not weaken the 413 assertion.

The stream test requires `duplex: "half"` on Node's `Request`. If the TypeScript lib rejects `duplex`, cast the init: `as RequestInit & { duplex: "half" }`.

- [ ] **Step 4: Wire the DM stream route**

In `app/api/dm/stream/route.ts`, import `DM_STREAM_MAX_BYTES`, `parseDmStreamFields`, and `readBoundedJson`. Delete the `zod` import if this file does not have one. It does not.

Replace the block from `let body` through the `Missing session` return with:

```ts
const parsed = await readBoundedJson(req, DM_STREAM_MAX_BYTES)
if (!parsed.ok) {
  return Response.json({ error: parsed.error }, { status: parsed.status })
}
const fields = parseDmStreamFields(parsed.value)
if (!fields.ok) {
  return Response.json({ error: fields.error }, { status: fields.status })
}
const body = fields.body
```

`rejectCrossOrigin` stays first. The `ReadableStream` callback keeps using `body.opening`, `body.roll`, `body.action ?? ""`, and `body.approach`. The source test looks for the string `Payload too large`. The helper owns that string, and the route returns `parsed.error`, so the route file might not contain the literal. Add a one-line comment in the route, above the `readBoundedJson` call:

```ts
// Oversized bodies return 413 Payload too large. Malformed JSON returns 400 Invalid request.
```

That satisfies the source test without a second copy of the status logic.

- [ ] **Step 5: Wire the broadcast route**

In `app/api/game/[sessionId]/broadcast/route.ts`, remove the `z` import and the `broadcastSchema` constant. Import `BROADCAST_MAX_BYTES`, `parseBroadcastFields`, and `readBoundedJson`.

After `rejectCrossOrigin` and after `const { sessionId } = await params`, replace `const body = await request.json()` and `broadcastSchema.parse(body)` with the bounded read. Keep `getUserId()` and the player lookup where they are, but validate the body before `getUserId()` so a huge payload never waits on auth. Order:

```ts
const parsed = await readBoundedJson(request, BROADCAST_MAX_BYTES)
if (!parsed.ok) {
  return NextResponse.json({ error: parsed.error }, { status: parsed.status })
}
const fields = parseBroadcastFields(parsed.value)
if (!fields.ok) {
  return NextResponse.json({ error: fields.error }, { status: fields.status })
}
```

Then the existing `try` starts at `const userId = await getUserId()`. Use `fields.eventType` and `fields.eventData` in the insert. `message` stays `JSON.stringify(fields.eventData || {})`.

Replace the catch response with:

```ts
return NextResponse.json({ error: "Failed to broadcast event" }, { status: 500 })
```

Keep `logger.error("broadcast_error", { sessionId, err: String(error) })`. Do not interpolate `error` into the JSON.

Add the same comment as the stream route so the source test's `Payload too large` match is true:

```ts
// Oversized bodies return 413 Payload too large. Malformed JSON returns 400 Invalid request.
```

- [ ] **Step 6: Run the security tests**

Run: `pnpm exec vitest run tests/security/request-body.test.ts tests/security/payload-guard-source.test.ts tests/security/launch-headers.test.ts tests/security/origin.test.ts`

Expected: PASS. `tests/security/origin.test.ts` is unchanged.

- [ ] **Step 7: Commit**

```bash
git add lib/security/request-body.ts app/api/dm/stream/route.ts app/api/game/\[sessionId\]/broadcast/route.ts tests/security/request-body.test.ts tests/security/payload-guard-source.test.ts
git commit -m "feat: cap DM and broadcast JSON bodies"
```

---

## Verification checklist

Run from the repo root:

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: exit 0. Do not lower Vitest coverage thresholds. Do not add a SQL file. `git status` after the three feature commits should not list `scripts/`.

Browser pass on the implementation, at 375px and once at 430px. This docs PR cannot do that pass.

- `/world` shows Chronicles with six cards, then the existing scenario list, Hollow Crown, regions, factions, and companions. No horizontal scroll. Chronicle links are at least 44px tall.
- `/world/sunken-court`, `/world/ironspire-heist`, `/world/blackmere-castle`, `/world/starfall-academy`, `/world/briarwood-mystery`, and `/world/ashen-frontier` each render History, Factions, Landmarks, Companions, and Continue the tale. The shell CTA reads the locked `Begin Your Story in …` label, is at least 48px tall, and its href is `/?scenario=` plus that realm's scenario id. View source shows two `application/ld+json` scripts and no `</script>` injected from the description. No image.
- `/world/rivervale` still renders and links to `/world/briarwood-mystery`. `/world/silkwood` still renders and does not link to a chronicle. `/world/not-a-realm` is a 404.
- `/sitemap.xml` contains the six new paths and the old `/world/kael_rivervale` path. It does not contain `/game/`, `/invite/`, `/account/`, or `/admin/`.
- A resumed session with four `player_action` events shows `Previously on Eldoria` under the save-story banner, in normal flow. Dismiss hides it for that tab only. The journal `Recap` button still opens the same three sentences. A session with three actions does not auto-show the banner. The button still works.
- Response headers on a production HTTPS response include `nosniff`, `DENY`, `strict-origin-when-cross-origin`, the unchanged permissions policy, and `strict-transport-security: max-age=15552000`. They do not include a CSP. Stripe Embedded Checkout still mounts. Google sign-in still leaves via `/api/auth`. A DM stream body larger than 12000 bytes returns 413 `{ "error": "Payload too large" }`. A broadcast body of `{` returns 400 `{ "error": "Invalid request" }`.

## Requirement trace

| Requirement | Task |
| --- | --- |
| Typed PG-13 catalog of six realms | Task 1 |
| History, factions, landmarks, companions, `/play/[slug]` links | Tasks 1 and 2 |
| `CreativeWork` + `BreadcrumbList` via `serializeJsonLd` | Task 2 |
| 48px `Begin Your Story in {Realm}` → `/?scenario=` | Task 2 |
| `generateStaticParams`, `generateMetadata`, `notFound()` | Task 2 |
| Cards on `/world`, sitemap, public routes, copy-lint | Task 2 |
| Existing thin lore URLs stay | Tasks 1 and 2 |
| Pure recap, no LLM, from memory, players, and turns | Task 3 |
| Resume card at `>= 4` turns, `sessionStorage` dismiss | Task 4 |
| Journal `Recap` button, 44px, no fifth tab | Task 4 |
| Baseline headers plus HSTS, `DENY` instead of `SAMEORIGIN` | Task 5 |
| Stripe, Google OAuth, Vercel/Sentry config left in place | Task 5 |
| 400 / 413 body caps on the two named routes | Task 6 |
| Vitest for headers and payload guards | Tasks 5 and 6 |
| `pnpm typecheck && pnpm test && pnpm build` | Verification checklist |

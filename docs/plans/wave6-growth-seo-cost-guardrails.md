# Wave 6 — Organic SEO, AI Spend Guardrails, Funnel Email, and iOS Install Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish PG-13 lore and audience pages, stop a free-tier or global AI spike from running up a surprise bill, show a real conversion funnel in admin, send lifecycle email only when Resend is configured, and offer iPhone Safari players a dismissible Add to Home Screen hint after their second lobby visit.

**Architecture:** Four batches, one commit each, in the order below. Batch 1 is static pages fed by the existing world data. Batch 2 is a pure spend decision plus a 60-second cached sum of `ai_audit_log.estimated_cost_microcents`. Batch 3 reads accounts, turns, and charges that already exist, and logs consent-gated beacons without a new table. Batch 4 is a lobby-only banner driven by pure visit/dismiss helpers. No batch adds a paid service or a SQL migration.

**Tech Stack:** Next.js App Router (this repo's installed Next, not older training-data Next), Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `sendEmail` in `lib/email.ts`, existing `analyticsAllowed` in `lib/legal/cookie-prefs.ts`, existing `isAdmin` gate.

This document is the implementation spec. Landing it does not add product code, tests, or SQL. The implementation PR does that.

`docs/plans/roadmap-25-phase.md` is not on `main` at `9253c26`. Phases 7, 15, 23, and 24 are defined by this spec. Wave 4 already shipped `lib/seo/public-routes.ts`, `app/sitemap.ts`, `app/robots.ts`, and `app/opengraph-image.tsx`. Wave 5 already shipped `/admin/margins`. Do not rebuild those. Extend them.

Before writing any new `app/**/page.tsx`, read the metadata and `generateStaticParams` guides under `node_modules/next/dist/docs/` (resolved from the repo root). The page contracts below match patterns already on `main`: `params` is a `Promise` (`app/join/[sessionId]/page.tsx`, `app/admin/margins/page.tsx`) and public metadata goes through `publicPageMetadata`.

## Global Constraints

- iPhone Safari is the layout target, 375–430px wide. Tap targets are at least 44px (`min-h-11 min-w-11`). Inputs are at least 16px (`text-base`). Page roots use `pt-[max(1.5rem,env(safe-area-inset-top))]` and `pb-[max(1.5rem,env(safe-area-inset-bottom))]` and `overflow-x-hidden`. Do not set `maximumScale` or `userScalable: false` in `app/layout.tsx`.
- Mature Mode is 18+ (`MATURE_MIN_AGE` in `lib/ai/content-mode.ts`). It is never 21+. The words `mature`, `nsfw`, and `21+` must not appear on `/`, `/pricing`, `/world`, `/world/*`, `/play/fantasy-romance`, `/play/solo-rpg`, `/sitemap.xml`, Open Graph metadata, or any new public marketing, billing, SEO, or lifecycle-email string. In-game settings and the legal pages that already explain the age gate stay as they are. Do not edit those legal pages in this wave.
- Never display art prompt text over images. Do not add a caption, title attribute, or `alt` that contains a generation prompt. New pages use no generated images.
- $0 stack. No new npm dependency, no new hosted analytics, no new email vendor, no new database table, no new cron. `RESEND_API_KEY` unset keeps every send a logged no-op via the existing `sendEmail`.
- Prefer zero SQL. This wave ships zero files under `scripts/`. There is no `ai_audit_log.cost_usd_micros` column. The cost column on `main` is `estimated_cost_microcents` (`lib/db/schema.ts`, migration `scripts/021_launch_legal_metering_ledger.sql`). One USD is `USD_MICROCENTS` (`100_000_000`) from `lib/billing/ai-cost-rates.ts`. Do not add a column, index, or rename.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or Playwright. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts`. Put branches in pure modules so the tested file carries them. Database functions stay thin and are not mocked.
- New public routes are statically rendered. They must not call `getUserId`, `cookies()`, or `db`. `getUserId` inserts a guest row.

## Locked decisions

1. **Sitemap grows by composition.** `PUBLIC_SITEMAP_PATHS` gains `/world`, `/play/fantasy-romance`, and `/play/solo-rpg`. Lore URLs (`/world/rivervale`, and the other slugs from `lorePages()`) are appended by `allPublicSitemapPaths()`. `app/sitemap.ts` maps that function. It still omits `lastModified`. `ROBOTS_DISALLOW` stays `["/api/", "/admin/", "/game/", "/account/", "/dev/"]`. `/play/` is not disallowed. `/world` is allowed.
2. **`publicPageMetadata` accepts any path string.** The path parameter today is `(typeof PUBLIC_SITEMAP_PATHS)[number]`. Widen it to `string` so `/world/rivervale` typechecks. Canonical URL stays `origin + path`, and origin alone when path is `/`. Default description stays `SEO_DESCRIPTION`. Callers that omit `description` keep today's PG-13 sentence.
3. **Lore copy is the public fields only.** Regions use `name` and `mood`. Factions use `name` and `want`. Companions use `name`, `role`, `region`, `voice`, and `want` from `ELDORIA_NPC_CAST`. The mystery page uses `ELDORIA_CENTRAL_MYSTERY`. Companion `secret` is never rendered. Do not call `formatWorldBibleForPrompt` from a page. That string is for the DM.
4. **Companions are not in the bible.** `lib/world/eldoria-bible.ts` exports regions, factions, and the mystery. Companions are `ELDORIA_NPC_CAST` in `lib/world/npc-cast.ts`. The `/world` index reads both. Do not duplicate the cast into the bible.
5. **Audience pages are PG-13 landing pages.** `/play/fantasy-romance` and `/play/solo-rpg` share one layout component. Each embeds JSON-LD `@type: ["WebApplication", "VideoGame"]`. The Play free control is a link to `/`, label `Play free`. Price in JSON-LD is `"0"` USD.
6. **Spend breaker reads microcents, cached for 60 seconds.** `$25` is `2_500_000_000` microcents. `$5` is `500_000_000` microcents. Empty or non-numeric env falls back to those defaults. `0` is a real emergency stop, not "unset". Comparison is `spend >= cap`.
7. **Two caps, two player messages.** Global cap blocks every new AI call, including subscribers. Free-pool cap blocks only `tier === "free"` (guests, signed-out players, and pack-only buyers). Active or trialing subscribers (`getUserTier` returns anything other than `"free"`) skip the free-pool cap and still hit the global cap. Dice follow-ups (`isDiceResult === true` in `sendPlayerAction`) are not blocked, so a roll that already started can finish.
8. **Breaker failures never become HTTP 500.** A database error while reading the sum allows the call, logs `spend_breaker_query_failed`, and remembers that allow for 15 seconds so a down database is not stampeded. The per-user quota check is unchanged and still fail-closed for signed-in accounts.
9. **No new table for the funnel.** Admin counts come from `"user"`, `ai_audit_log`, and `billing_revenue_ledger`. Client events `landing`, `signup`, and `upgrade_click` POST to `/api/growth/funnel` only when `analyticsAllowed` is true and `Sec-GPC` is not `1`. The route writes `logger.info("funnel_beacon")` and returns 204. It does not insert a row. `first_turn`, `fifth_turn`, and `paid` are server counts only.
10. **Lifecycle mail uses `sendEmail`.** Welcome sends from Better Auth `databaseHooks.user.create.after`. A purchase receipt sends from `onInvoicePaid` and from a completed pack checkout when an email is present. Activation and win-back HTML is exported and tested, and is not called from `vercel.json` crons, because this wave has no unsubscribe table. The footer link for stopping mail is `${origin}/account`.
11. **iOS prompt is in-flow on the lobby only.** Mount `IosInstallPrompt` inside `GameLobby`, as the first child of `<main>`, not `position: fixed`. Do not mount it in `GameHeader`, `GameBoard`, or any `/game` route. `app/manifest.ts` and `appleWebApp` in `app/layout.tsx` already advertise standalone. Do not edit them.
12. **Context efficiency is the region focus that already exists for Rivervale.** `buildDmSystemPrompt` only passes `"rivervale"` into `formatWorldBibleForPrompt`. Add `regionIdForLocation` and use it for every known region so Frosthold and the other six regions stop shipping the full region list. Do not lower `buildDmChatHistory`'s limit of 8 or the 1200-character slice. Do not change `tierLimits("free").storyMemoryChars` (500).

## Verified contracts this wave calls

Do not change these signatures.

```ts
// lib/billing/ai-cost-rates.ts
export const USD_MICROCENTS = 100_000_000
export function microcentsToCents(microcents: number): number

// lib/billing/quota-math.ts
export function dayStartUtc(now?: Date): Date

// lib/billing/quota.ts
export async function getUserTier(userId: string): Promise<Tier>
export async function checkAiQuota(userId: string, opts?: { failOpen?: boolean; cost?: number }): Promise<QuotaStatus>

// lib/billing/plans.ts
export type Tier = "basic" | "medium" | "advanced" | "max" | "free"

// lib/legal/cookie-prefs.ts
export function analyticsAllowed(prefs: CookiePrefs | null, globalPrivacyControl: boolean): boolean
export function parseCookiePrefs(raw: string | null): CookiePrefs | null
export function readCookiePrefsFromDocument(): CookiePrefs | null

// lib/email.ts
export async function sendEmail(opts: { to: string; subject: string; html: string }): Promise<boolean>

// lib/admin.ts
export async function isAdmin(): Promise<boolean>

// lib/security/rate-limit.ts
export function clientIp(req: Request): string
export function checkRateLimit(key: string, opts: { limit: number; windowSeconds: number }): Promise<{ allowed: boolean }>

// lib/affiliates/format.ts
export function formatUsdFromCents(cents: number): string

// lib/world/eldoria-bible.ts
export const ELDORIA_REGIONS: readonly { id: string; name: string; mood: string }[]
export const ELDORIA_FACTIONS: readonly { id: string; name: string; want: string }[]
export const ELDORIA_CENTRAL_MYSTERY: { title: string; hook: string; arcs: readonly string[] }
export function formatWorldBibleForPrompt(focusRegionId?: string): string

// lib/world/npc-cast.ts
export const ELDORIA_NPC_CAST: CastNpcDefinition[]
```

`formatWorldBibleForPrompt("frosthold")` returns the short form that contains `Current region focus` and does not list every region. Passing `undefined` returns the full bible. That behavior stays.

`ai_audit_log` columns used here: `user_id`, `kind`, `estimated_cost_microcents`, `created_at`. `kind = 'turn'` is a billed player turn. `kind = 'turn_followup'` is the dice continuation and does not count as another funnel turn. Index `ai_audit_log_user_month_idx` on `(user_id, created_at)` already exists. Do not add another index. The daily sum is allowed to scan once a minute.

`subscription` columns are camelCase in Postgres: `"referenceId"`, `status`. A paying subscriber row has `status` in `('active', 'trialing')`.

`billing_revenue_ledger.event_type` for a successful payment is `'charge'` (`RevenueEventType` in `lib/billing/revenue-ledger-math.ts`). Refunds and disputes are other values. A charge counts as paid even if a later refund exists.

Guest emails end with `@anonymous.eldoria` (`lib/auth.ts`). `sendEmail` already returns false for `@anonymous.eldoria` and `@users.eldoria.app`.

`CookieBanner` hides on `/game` and `/game/*`. `analyticsAllowed` returns false when Global Privacy Control is true, and otherwise only when `prefs.analytics === true`. Missing prefs mean analytics are off.

`sendPlayerAction` throws `new Error("AI_QUOTA_EXCEEDED")` and `new Error("RATE_LIMITED")`. `components/game-board.tsx` `applyTurnError` maps those codes. `app/api/dm/route.ts` and `app/api/dm/narrate/route.ts` map them to HTTP 429. New breaker codes join that same list.

`vercel.json` crons are `/api/cron/cleanup` and `/api/admin/affiliates/recompute`. Do not add a third.

## File map

### Create

| File | Responsibility |
|---|---|
| `lib/world/lore-pages.ts` | Pure lore catalog: slugs, PG-13 paragraphs, related links. No secrets. |
| `lib/seo/json-ld.ts` | Pure JSON-LD objects for lore breadcrumbs and the two audience pages. |
| `components/marketing/public-shell.tsx` | Shared safe-area shell, Play free link, footer. |
| `components/marketing/world-index.tsx` | `/world` sections. |
| `components/marketing/lore-article.tsx` | One lore page. |
| `components/marketing/play-landing.tsx` | Audience page plus JSON-LD script. |
| `app/world/page.tsx` | Static index. |
| `app/world/[slug]/page.tsx` | Static slug page. Unknown slug 404. |
| `app/play/fantasy-romance/page.tsx` | Romance audience page. |
| `app/play/solo-rpg/page.tsx` | Solo RPG audience page. |
| `lib/billing/spend-breaker-math.ts` | Pure cap parsing and allow/deny decision. Player-facing strings. |
| `lib/billing/spend-breaker.ts` | `server-only` cached sum and `evaluateSpendBreaker`. |
| `lib/growth/funnel-math.ts` | Pure 30-day cohort fold and rate label. |
| `lib/growth/funnel-query.ts` | `server-only` load of cohort facts. |
| `lib/growth/funnel-client.ts` | Consent check and beacon. No React. |
| `app/api/growth/funnel/route.ts` | Consent-gated log, 204, no insert. |
| `components/admin/funnel-card.tsx` | Admin funnel card. |
| `components/pwa/ios-install-prompt.tsx` | Lobby banner. |
| `lib/pwa/ios-install.ts` | Pure iOS Safari, visit, and dismiss helpers. |
| `tests/world/lore-pages.test.ts` | Slugs, secrets, PG-13, region focus. |
| `tests/seo/json-ld.test.ts` | JSON-LD shape and banned words. |
| `tests/billing/spend-breaker.test.ts` | Caps, subscriber bypass, follow-up bypass, messages. |
| `tests/growth/funnel-math.test.ts` | Cohort counts. |
| `tests/growth/lifecycle-email.test.ts` | Four templates, footer, no-op send. |
| `tests/pwa/ios-install.test.ts` | Second visit, dismiss, standalone, non-Safari. |

### Modify

| File | Change |
|---|---|
| `lib/seo/public-routes.ts` | Three static paths, `path: string`, `allPublicSitemapPaths()`. |
| `app/sitemap.ts` | Use `allPublicSitemapPaths()`. |
| `components/legal/site-footer.tsx` | Link `/world` labeled `World`, before Pricing. |
| `lib/world/eldoria-bible.ts` | Export `regionIdForLocation`. |
| `lib/ai/dm-context.ts` | Pass `regionIdForLocation(location)` into `formatWorldBibleForPrompt`. |
| `lib/email.ts` | Four HTML builders and `sendLifecycleEmail`. |
| `lib/auth-server.ts` | Welcome email inside `databaseHooks.user.create.after`. |
| `lib/billing/processor.ts` | Receipt from `onInvoicePaid` and pack checkout. |
| `app/actions/game-engine-actions.ts` | Breaker before the model on new turns and on the opening. |
| `app/api/dm/route.ts` | 429 for the two breaker codes. |
| `app/api/dm/narrate/route.ts` | Same 429 list. |
| `app/api/generate-scene/route.ts` | 429 before a new image. Cache hits skip the breaker. |
| `app/api/generate-portrait/route.ts` | Same, after the plan check, before `getOrCreateGeneratedArt` on a miss. |
| `app/api/art/[assetKey]/route.ts` | Global cap before a cache-miss generation. Warm skips the free pool only. |
| `components/game-board.tsx` | Map the two breaker codes to `setError`. Do not open the upgrade modal. |
| `app/admin/margins/page.tsx` | Load today's breaker snapshot. |
| `components/admin/margin-dashboard.tsx` | Today's spend card above the month tiles. |
| `app/admin/page.tsx` | Funnel card under the stat grid. |
| `components/auth/auth-form.tsx` | `trackFunnel("signup")` after a successful signup, before `window.location.assign`. |
| `app/pricing/pricing-client.tsx` | `trackFunnel("upgrade_click")` at the start of `handleSubscribe` and `handlePack`. |
| `components/game/in-game-upgrade-modal.tsx` | `trackFunnel("upgrade_click")` at the start of `startCheckout`. |
| `components/marketing/lobby-pricing-teaser.tsx` | `trackFunnel("upgrade_click")` on the `/pricing` link. |
| `components/game-lobby.tsx` | Mount `IosInstallPrompt` and `trackFunnel("landing")`. |
| `tests/seo/public-routes.test.ts` | Expect the three new static paths and the lore URLs. |
| `tests/lib/copy-lint.test.ts` | Every new public file, plus the world data modules those pages render. |
| `tests/ai/dm-context.test.ts` | Frosthold prompt uses the focused bible. |

### Do not create or edit

- `scripts/*.sql`, `app/manifest.ts`, `app/layout.tsx` viewport, `app/robots.ts` disallow list, `lib/billing/quota.ts` signatures, `components/game/game-header.tsx`.
- Do not mount the install prompt on `/game`.
- Do not mention Mature Mode in any file listed under copy-lint below.

---

### Task 1: Lore catalog and audience metadata

**Files:**
- Create: `lib/world/lore-pages.ts`
- Create: `lib/seo/json-ld.ts`
- Create: `tests/world/lore-pages.test.ts`
- Create: `tests/seo/json-ld.test.ts`
- Modify: `lib/seo/public-routes.ts`
- Modify: `app/sitemap.ts`
- Modify: `tests/seo/public-routes.test.ts`
- Modify: `lib/world/eldoria-bible.ts`

**Interfaces:**
- Consumes: `ELDORIA_REGIONS`, `ELDORIA_FACTIONS`, `ELDORIA_CENTRAL_MYSTERY`, `ELDORIA_NPC_CAST`, `formatWorldBibleForPrompt`, `siteOriginFromEnv`, `SEO_DESCRIPTION`.
- Produces:
  - `lorePages(): LorePage[]`
  - `lorePageBySlug(slug: string): LorePage | undefined`
  - `regionIdForLocation(location: string): string | undefined`
  - `breadcrumbJsonLd(input: { origin: string; slug: string; title: string }): Record<string, unknown>`
  - `audienceJsonLd(input: { origin: string; path: string; name: string; description: string }): Record<string, unknown>`
  - `allPublicSitemapPaths(): string[]`
  - `publicPageMetadata` with `path: string`

- [ ] **Step 1: Write the failing lore and SEO tests**

`tests/world/lore-pages.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { formatWorldBibleForPrompt } from "@/lib/world/eldoria-bible"
import { regionIdForLocation } from "@/lib/world/eldoria-bible"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"

describe("lore pages", () => {
  it("has one page per region, faction, companion, and the mystery, with unique slugs", () => {
    const pages = lorePages()
    const slugs = pages.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(pages.filter((p) => p.kind === "region")).toHaveLength(7)
    expect(pages.filter((p) => p.kind === "faction")).toHaveLength(5)
    expect(pages.filter((p) => p.kind === "companion")).toHaveLength(10)
    expect(lorePageBySlug("hollow-crown")?.kind).toBe("mystery")
    expect(lorePageBySlug("missing")).toBeUndefined()
  })

  it("never publishes a companion secret", () => {
    const kael = lorePageBySlug("kael_rivervale")
    expect(kael).toBeDefined()
    const text = [kael!.summary, ...kael!.body].join(" ")
    expect(text).not.toMatch(/letters for the Veiled Circle/i)
    expect(text).toMatch(/Kael Thornmantle/)
    const lyra = lorePageBySlug("lyra_silvergale")
    expect([lyra!.summary, ...lyra!.body].join(" ")).not.toMatch(/erased records/i)
    expect(text).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("maps known locations onto the short bible", () => {
    expect(regionIdForLocation("Frosthold gates")).toBe("frosthold")
    expect(regionIdForLocation("The Ashbound Marches")).toBe("ashbound_marches")
    expect(regionIdForLocation("Rivervale")).toBe("rivervale")
    expect(regionIdForLocation("somewhere new")).toBeUndefined()
    const focused = formatWorldBibleForPrompt(regionIdForLocation("Frosthold"))
    expect(focused).toMatch(/Current region focus/)
    expect(focused).not.toMatch(/Silkwood/)
  })
})
```

`tests/seo/json-ld.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { audienceJsonLd, breadcrumbJsonLd } from "@/lib/seo/json-ld"

describe("json-ld", () => {
  it("describes Eldoria as a free browser game", () => {
    const data = audienceJsonLd({
      origin: "https://eldoria.app",
      path: "/play/solo-rpg",
      name: "Solo Tabletop RPG — Eldoria",
      description: "Play a solo tabletop RPG in the browser.",
    })
    expect(data["@type"]).toEqual(["WebApplication", "VideoGame"])
    expect(data.offers).toEqual({ "@type": "Offer", price: "0", priceCurrency: "USD" })
    expect(JSON.stringify(data)).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("builds a three-level breadcrumb", () => {
    const data = breadcrumbJsonLd({
      origin: "https://eldoria.app",
      slug: "rivervale",
      title: "Rivervale",
    })
    const items = data.itemListElement as { item: string }[]
    expect(items.map((i) => i.item)).toEqual([
      "https://eldoria.app",
      "https://eldoria.app/world",
      "https://eldoria.app/world/rivervale",
    ])
  })
})
```

In `tests/seo/public-routes.test.ts`, replace the `toEqual` array with:

```ts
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
      "/world",
      "/play/fantasy-romance",
      "/play/solo-rpg",
    ])
```

Import `allPublicSitemapPaths` and add:

```ts
it("adds lore urls without app surfaces", () => {
  const paths = allPublicSitemapPaths()
  expect(paths).toContain("/world")
  expect(paths).toContain("/world/rivervale")
  expect(paths).toContain("/world/kael_rivervale")
  expect(paths).toContain("/play/fantasy-romance")
  expect(paths).toContain("/play/solo-rpg")
  expect(new Set(paths).size).toBe(paths.length)
  expect(paths.join(" ")).not.toMatch(/\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\//)
})
```

Import `allPublicSitemapPaths` in that test.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/world/lore-pages.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts`

Expected: FAIL because `lorePages`, `regionIdForLocation`, `audienceJsonLd`, and `allPublicSitemapPaths` are not exported.

- [ ] **Step 3: Implement the catalog**

`regionIdForLocation` in `lib/world/eldoria-bible.ts`, after `ELDORIA_FACTIONS`:

```ts
export function regionIdForLocation(location: string): (typeof ELDORIA_REGIONS)[number]["id"] | undefined {
  const hay = location.toLowerCase()
  if (!hay.trim()) return undefined
  for (const region of ELDORIA_REGIONS) {
    const spaced = region.id.replaceAll("_", " ")
    if (hay.includes(region.name.toLowerCase()) || hay.includes(spaced) || hay.includes(region.id)) {
      return region.id
    }
  }
  if (hay.includes("ashbound") || hay.includes("marches")) return "ashbound_marches"
  return undefined
}
```

`lib/world/lore-pages.ts` exports:

```ts
export type LoreKind = "mystery" | "region" | "faction" | "companion"

export interface LoreRelatedLink {
  href: string
  label: string
}

export interface LorePage {
  slug: string
  kind: LoreKind
  title: string
  kicker: string
  summary: string
  body: string[]
  related: LoreRelatedLink[]
}
```

Build order: mystery `hollow-crown`, then each `ELDORIA_REGIONS` entry using its `id` as the slug, then each `ELDORIA_FACTIONS` id, then each `ELDORIA_NPC_CAST` id.

Mystery summary is `ELDORIA_CENTRAL_MYSTERY.hook`. Body is the two `arcs` strings. Kicker is `The central mystery`.

Region summary is `mood`. Body is one paragraph: `${name} is one of Eldoria's realms. ${mood}` Kicker is `Realm`.

Faction summary is `want`. Body is one paragraph: `${name} wants ${want}` Kicker is `Faction`. Related companions are cast members whose `faction` equals the faction id. Href `/world/${npc.id}`, label `npc.name`.

Companion summary is `${role} in ${region}.` Body is:

```ts
[
  `${name} is ${role} in ${region}.`,
  `Voice: ${voice}.`,
  `What they want: ${want}`,
]
```

Do not read `secret`, `gender`, or `romanceable` when building the strings. Kicker is `Companion`. Related link: the region whose `name` equals `npc.region`, href `/world/${region.id}`.

Every page's `related` also includes `{ href: "/world", label: "All of Eldoria" }` and `{ href: "/", label: "Play free" }`.

`lorePageBySlug` returns the first match.

`lib/seo/json-ld.ts`:

```ts
export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Eldoria", item: origin },
      { "@type": "ListItem", position: 2, name: "World", item: `${origin}/world` },
      { "@type": "ListItem", position: 3, name: input.title, item: `${origin}/world/${input.slug}` },
    ],
  }
}

export function audienceJsonLd(input: { origin: string; path: string; name: string; description: string }) {
  const origin = input.origin.replace(/\/$/, "")
  return {
    "@context": "https://schema.org",
    "@type": ["WebApplication", "VideoGame"],
    name: input.name,
    description: input.description,
    url: `${origin}${input.path}`,
    applicationCategory: "Game",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  }
}
```

`lib/seo/public-routes.ts`:

- Append to `PUBLIC_SITEMAP_PATHS`, after `"/affiliate-terms"`: `"/world"`, `"/play/fantasy-romance"`, `"/play/solo-rpg"`.
- Change `publicPageMetadata` so `path` is `string`.
- Add:

```ts
import { lorePages } from "@/lib/world/lore-pages"

export function allPublicSitemapPaths(): string[] {
  const lore = lorePages().map((page) => `/world/${page.slug}`)
  return [...PUBLIC_SITEMAP_PATHS, ...lore]
}
```

`app/sitemap.ts` imports `allPublicSitemapPaths` instead of `PUBLIC_SITEMAP_PATHS` and maps that array. Keep the `/` versus `origin + path` rule.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm exec vitest run tests/world/lore-pages.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/world/lore-pages.ts lib/world/eldoria-bible.ts lib/seo/json-ld.ts lib/seo/public-routes.ts app/sitemap.ts tests/world/lore-pages.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts
git commit -m "feat: catalog PG-13 Eldoria lore urls for the sitemap"
```

---

### Task 2: Static world and audience pages

**Files:**
- Create: `components/marketing/public-shell.tsx`
- Create: `components/marketing/world-index.tsx`
- Create: `components/marketing/lore-article.tsx`
- Create: `components/marketing/play-landing.tsx`
- Create: `app/world/page.tsx`
- Create: `app/world/[slug]/page.tsx`
- Create: `app/play/fantasy-romance/page.tsx`
- Create: `app/play/solo-rpg/page.tsx`
- Modify: `components/legal/site-footer.tsx`
- Modify: `tests/lib/copy-lint.test.ts`
- Modify: `lib/ai/dm-context.ts`
- Modify: `tests/ai/dm-context.test.ts`

**Interfaces:**
- Consumes: `lorePages`, `lorePageBySlug`, `publicPageMetadata`, `siteOriginFromEnv`, `breadcrumbJsonLd`, `audienceJsonLd`, `regionIdForLocation`, `SiteFooter`.
- Produces: routes `/world`, `/world/[slug]`, `/play/fantasy-romance`, `/play/solo-rpg`. Footer link `{ href: "/world", label: "World" }`.

- [ ] **Step 1: Write the failing prompt test and extend copy-lint**

Add to `tests/ai/dm-context.test.ts` inside `describe("buildDmSystemPrompt")`:

```ts
it("focuses the bible on Frosthold instead of listing every realm", () => {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "women" })
  const prompt = buildDmSystemPrompt({
    mature: false,
    loveInterest: "women",
    memory,
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location: "Frosthold",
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
  expect(prompt).toMatch(/Current region focus/)
  expect(prompt).toMatch(/Frosthold/)
  expect(prompt).not.toMatch(/Silkwood/)
})
```

The existing Rivervale test must still pass. Rivervale's focused bible still includes the Hollow Crown hook. Kael Thornmantle still comes from story memory, not from the region list.

In `tests/lib/copy-lint.test.ts`, append these paths to `PUBLIC_MARKETING_SURFACES`:

```ts
"app/world/page.tsx",
"app/world/[slug]/page.tsx",
"app/play/fantasy-romance/page.tsx",
"app/play/solo-rpg/page.tsx",
"components/marketing/public-shell.tsx",
"components/marketing/world-index.tsx",
"components/marketing/lore-article.tsx",
"components/marketing/play-landing.tsx",
"lib/world/lore-pages.ts",
"lib/world/eldoria-bible.ts",
"lib/world/npc-cast.ts",
"lib/seo/json-ld.ts",
"components/legal/site-footer.tsx",
```

`site-footer.tsx` is already in `USER_FACING_AGE_COPY`. Adding it to `PUBLIC_MARKETING_SURFACES` also bans `mature` and `nsfw`, which the current footer does not contain. Confirmed on `main`.

The copy-lint test already skips missing files with `existsSync`. After the pages exist, a banned word fails the test.

- [ ] **Step 2: Run the Frosthold test to verify it fails**

Run: `pnpm exec vitest run tests/ai/dm-context.test.ts`

Expected: the new test FAIL because the Frosthold prompt still contains `Silkwood` (full bible). The Rivervale tests PASS.

- [ ] **Step 3: Point the DM prompt at the matched region**

In `lib/ai/dm-context.ts`, import `regionIdForLocation` from `@/lib/world/eldoria-bible`. Replace the `formatWorldBibleForPrompt(...)` argument:

```ts
formatWorldBibleForPrompt(regionIdForLocation(location))
```

Delete the `location.toLowerCase().includes("rivervale")` ternary. Unknown locations still pass `undefined` and keep the full bible.

- [ ] **Step 4: Build the pages**

`components/marketing/public-shell.tsx` is a server component. Props:

```ts
export function PublicShell({
  title,
  kicker,
  children,
}: {
  title: string
  kicker: string
  children: React.ReactNode
})
```

Root: `min-h-dvh bg-arcane grain text-foreground overflow-x-hidden`. Inner: `max-w-2xl mx-auto px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Back link to `/` with `min-h-11`, label `Back to Eldoria`, matching `LegalShell`. `h1` uses `font-display text-3xl text-gilt`. Kicker uses `eyebrow`. Children follow. Then a Play free link:

```tsx
<Link href="/" className="inline-flex items-center justify-center min-h-11 px-4 btn-ember border-0 font-display">
  Play free
</Link>
```

Then `<SiteFooter />`.

`WorldIndex` props: `{ pages: LorePage[] }`. `h1` is not inside this component; the page passes title `Eldoria` and kicker `Realms, factions, and companions` to `PublicShell`. Intro paragraph, exact:

`Seven realms, five factions, and ten companions share one mystery: the Hollow Crown. Read a page, then play the story free in your browser.`

Three sections, kickers `Realms`, `Factions`, `Companions`. Each entry is a `Link` to `/world/${slug}` with `min-h-11`, the title, and the summary in `text-sm text-muted-foreground`. Filter `pages` by `kind`. Mystery is a single link above the sections, label `The Hollow Crown`, href `/world/hollow-crown`.

`LoreArticle` props: `{ page: LorePage; jsonLd: Record<string, unknown> }`. Renders the JSON-LD script, the summary, each body paragraph, and related links with `min-h-11`. Script:

```tsx
<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
```

`PlayLanding` props:

```ts
export function PlayLanding({
  heading,
  lede,
  points,
  jsonLd,
}: {
  heading: string
  lede: string
  points: string[]
  jsonLd: Record<string, unknown>
})
```

It wraps `PublicShell` with `title={heading}` and `kicker="Play free in the browser"`, renders the lede, a `ul` of points, and the JSON-LD script. The shell already includes Play free.

`app/world/page.tsx`:

```ts
import { publicPageMetadata } from "@/lib/seo/public-routes"
import { lorePages } from "@/lib/world/lore-pages"
import { PublicShell } from "@/components/marketing/public-shell"
import { WorldIndex } from "@/components/marketing/world-index"

export const dynamic = "force-static"

export const metadata = publicPageMetadata({
  title: "The World of Eldoria",
  path: "/world",
  description: "Realms, factions, and companions of Eldoria, a free fantasy RPG you play in the browser.",
})

export default function WorldPage() {
  return (
    <PublicShell title="Eldoria" kicker="Realms, factions, and companions">
      <WorldIndex pages={lorePages()} />
    </PublicShell>
  )
}
```

`WorldIndex` must not render a second `h1`. The shell owns the `h1`.

`app/world/[slug]/page.tsx`:

```ts
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { PublicShell } from "@/components/marketing/public-shell"
import { LoreArticle } from "@/components/marketing/lore-article"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return lorePages().map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = lorePageBySlug(slug)
  if (!page) return {}
  return publicPageMetadata({
    title: `${page.title} — Eldoria`,
    path: `/world/${page.slug}`,
    description: page.summary.slice(0, 160),
  })
}

export default async function WorldSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = lorePageBySlug(slug)
  if (!page) notFound()
  return (
    <PublicShell title={page.title} kicker={page.kicker}>
      <LoreArticle
        page={page}
        jsonLd={breadcrumbJsonLd({ origin: siteOriginFromEnv(), slug: page.slug, title: page.title })}
      />
    </PublicShell>
  )
}
```

`app/play/fantasy-romance/page.tsx` metadata:

```ts
export const dynamic = "force-static"
export const metadata = publicPageMetadata({
  title: "Fantasy Romance RPG — Eldoria",
  path: "/play/fantasy-romance",
  description: "A free fantasy romance RPG in the browser. Make choices, meet companions, and keep a story that remembers you.",
})
```

`PlayLanding` heading `A fantasy romance you play`. Lede, exact:

`Eldoria is a fantasy romance told one choice at a time. You meet companions with their own wants, and the story remembers who you trusted.`

Points, exact:

- `Play in the browser. Nothing to install.`
- `Twelve turns a day are free.`
- `Dice, danger, and a slow story. The public tale stays PG-13.`

`app/play/solo-rpg/page.tsx` metadata title `Solo Tabletop RPG — Eldoria`, path `/play/solo-rpg`, description `A free solo tabletop RPG in the browser. One hero, real dice, and a story that remembers you.`

Heading `A solo tabletop RPG in your browser`. Lede, exact:

`You do not need a table or a party. Eldoria deals the dice, keeps the rules, and writes the next scene from what you do.`

Points, exact:

- `One hero. You can still meet companions on the road.`
- `Rolls are real. Failed checks change the scene.`
- `Twelve turns a day are free.`

Both pages pass `audienceJsonLd({ origin: siteOriginFromEnv(), path, name: metadata title, description })`. Build the JSON-LD in the page function from those same strings so the script cannot drift from the meta description.

Footer: in `FOOTER_LINKS`, insert `{ href: "/world", label: "World" }` immediately before `{ href: "/pricing", label: "Pricing" }`. Keep `min-h-11` on the link. Do not add `/play/*` links to the footer.

- [ ] **Step 5: Run the tests**

Run: `pnpm exec vitest run tests/ai/dm-context.test.ts tests/world/lore-pages.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. Copy-lint fails if any new file contains `mature`, `nsfw`, or `21+`.

- [ ] **Step 6: Commit**

```bash
git add components/marketing app/world app/play components/legal/site-footer.tsx lib/ai/dm-context.ts tests/ai/dm-context.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add PG-13 world lore and audience landing pages"
```

---

### Task 3: AI spend circuit breaker

**Files:**
- Create: `lib/billing/spend-breaker-math.ts`
- Create: `lib/billing/spend-breaker.ts`
- Create: `tests/billing/spend-breaker.test.ts`
- Modify: `app/actions/game-engine-actions.ts`
- Modify: `app/api/dm/route.ts`
- Modify: `app/api/dm/narrate/route.ts`
- Modify: `app/api/generate-scene/route.ts`
- Modify: `app/api/generate-portrait/route.ts`
- Modify: `app/api/art/[assetKey]/route.ts`
- Modify: `components/game-board.tsx`
- Modify: `app/admin/margins/page.tsx`
- Modify: `components/admin/margin-dashboard.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `USD_MICROCENTS`, `microcentsToCents`, `dayStartUtc`, `getUserTier`, `formatUsdFromCents`, `db.execute` result shape `result.rows` (same as `lib/ai/xai-failover.ts`).
- Produces:

```ts
export const SPEND_BREAKER_FREE_MESSAGE =
  "High demand right now — try again shortly or upgrade for priority access."
export const SPEND_BREAKER_GLOBAL_MESSAGE =
  "Eldoria's storytellers are at capacity. Try again shortly."

export type SpendBreakerCode = "AI_SPEND_BREAKER_FREE" | "AI_SPEND_BREAKER_GLOBAL"

export interface SpendBreakerDecision {
  allowed: boolean
  scope: "open" | "free_pool" | "global"
  code: SpendBreakerCode | null
  playerMessage: string | null
}

export function parseUsdCap(raw: string | undefined, fallback: number): number
export function usdToMicrocents(usd: number): number
export function decideSpendBreaker(input: {
  globalMicrocents: number
  freeMicrocents: number
  globalCapMicrocents: number
  freeCapMicrocents: number
  exemptFromFreePool: boolean
  inFlightFollowUp: boolean
}): SpendBreakerDecision

export interface DailySpendView {
  unavailable: boolean
  globalCents: number
  globalCapCents: number
  freeCents: number
  freeCapCents: number
  globalTripped: boolean
  freeTripped: boolean
}

export async function evaluateSpendBreaker(input: {
  tier: Tier
  inFlightFollowUp?: boolean
  exemptFromFreePool?: boolean
  now?: Date
}): Promise<SpendBreakerDecision>

export async function loadDailySpendView(now?: Date): Promise<DailySpendView>
export function resetSpendBreakerForTests(): void
```

`evaluateSpendBreaker` resolves the flag as `input.exemptFromFreePool ?? input.tier !== "free"`. The art warmer passes `exemptFromFreePool: true` and `tier: "free"` so only the global cap applies. A caller that omits the flag exempts every tier other than `"free"`.

- [ ] **Step 1: Write the failing decision tests**

`tests/billing/spend-breaker.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  SPEND_BREAKER_FREE_MESSAGE,
  SPEND_BREAKER_GLOBAL_MESSAGE,
  decideSpendBreaker,
  parseUsdCap,
  usdToMicrocents,
} from "@/lib/billing/spend-breaker-math"

const GLOBAL = usdToMicrocents(25)
const FREE = usdToMicrocents(5)

describe("spend breaker math", () => {
  it("uses 25 and 5 when env is empty, and keeps an explicit 0", () => {
    expect(parseUsdCap(undefined, 25)).toBe(25)
    expect(parseUsdCap("  ", 25)).toBe(25)
    expect(parseUsdCap("nope", 5)).toBe(5)
    expect(parseUsdCap("-3", 25)).toBe(25)
    expect(parseUsdCap("0", 25)).toBe(0)
    expect(usdToMicrocents(25)).toBe(2_500_000_000)
    expect(usdToMicrocents(5)).toBe(500_000_000)
  })

  it("lets subscribers through a tripped free pool and blocks them on the global cap", () => {
    const freeTripped = decideSpendBreaker({
      globalMicrocents: usdToMicrocents(4),
      freeMicrocents: usdToMicrocents(5),
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: false,
      inFlightFollowUp: false,
    })
    expect(freeTripped.allowed).toBe(false)
    expect(freeTripped.code).toBe("AI_SPEND_BREAKER_FREE")
    expect(freeTripped.playerMessage).toBe(SPEND_BREAKER_FREE_MESSAGE)

    const subscriber = decideSpendBreaker({
      ...{
        globalMicrocents: usdToMicrocents(4),
        freeMicrocents: usdToMicrocents(5),
        globalCapMicrocents: GLOBAL,
        freeCapMicrocents: FREE,
        inFlightFollowUp: false,
      },
      exemptFromFreePool: true,
    })
    expect(subscriber.allowed).toBe(true)
    expect(subscriber.code).toBeNull()

    const globalHit = decideSpendBreaker({
      globalMicrocents: GLOBAL,
      freeMicrocents: 0,
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: true,
      inFlightFollowUp: false,
    })
    expect(globalHit.code).toBe("AI_SPEND_BREAKER_GLOBAL")
    expect(globalHit.playerMessage).toBe(SPEND_BREAKER_GLOBAL_MESSAGE)
  })

  it("lets an in-flight dice follow-up finish", () => {
    const decision = decideSpendBreaker({
      globalMicrocents: GLOBAL,
      freeMicrocents: FREE,
      globalCapMicrocents: GLOBAL,
      freeCapMicrocents: FREE,
      exemptFromFreePool: false,
      inFlightFollowUp: true,
    })
    expect(decision.allowed).toBe(true)
    expect(decision.code).toBeNull()
  })

  it("does not mention mature mode", () => {
    expect(`${SPEND_BREAKER_FREE_MESSAGE} ${SPEND_BREAKER_GLOBAL_MESSAGE}`).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

Add `lib/billing/spend-breaker-math.ts` to `PUBLIC_MARKETING_SURFACES` in `tests/lib/copy-lint.test.ts`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/billing/spend-breaker.test.ts`

Expected: FAIL with the module not found.

- [ ] **Step 3: Implement the pure decision**

`decideSpendBreaker` order:

1. If `inFlightFollowUp`, return `{ allowed: true, scope: "open", code: null, playerMessage: null }`.
2. Coerce non-finite spend to `0`. Coerce a non-finite or negative cap to `0` (tripped).
3. If `globalMicrocents >= globalCapMicrocents`, return the global denial.
4. If `!exemptFromFreePool` and `freeMicrocents >= freeCapMicrocents`, return the free denial.
5. Otherwise allow, `scope: "open"`.

`parseUsdCap`: trim, empty or non-finite or negative returns `fallback`. `0` returns `0`.

`usdToMicrocents`: `Math.round(usd * USD_MICROCENTS)`. Non-finite or negative returns `0`.

Default constants in the math module:

```ts
export const DEFAULT_GLOBAL_DAILY_CAP_USD = 25
export const DEFAULT_FREE_DAILY_CAP_USD = 5
```

Env names, read only inside `lib/billing/spend-breaker.ts` (server):

- `AI_DAILY_SPEND_CAP_USD` → `parseUsdCap(..., DEFAULT_GLOBAL_DAILY_CAP_USD)`
- `AI_FREE_TIER_DAILY_CAP_USD` → `parseUsdCap(..., DEFAULT_FREE_DAILY_CAP_USD)`

- [ ] **Step 4: Implement the cached reader**

`lib/billing/spend-breaker.ts` starts with `import "server-only"`.

Cache:

```ts
const FRESH_MS = 60_000
const ERROR_MS = 15_000

interface SpendCache {
  dayKey: string
  fetchedAt: number
  globalMicrocents: number
  freeMicrocents: number
  failed: boolean
}

let cache: SpendCache | null = null

export function resetSpendBreakerForTests(): void {
  cache = null
}
```

`dayKey` is `dayStart.toISOString().slice(0, 10)`.

Query, once per fresh cache, via `db.execute`:

```sql
SELECT
  coalesce(sum(a.estimated_cost_microcents), 0)::bigint AS global_microcents,
  coalesce(sum(a.estimated_cost_microcents) FILTER (
    WHERE a.user_id IS NULL
       OR NOT EXISTS (
         SELECT 1 FROM subscription s
         WHERE s."referenceId" = a.user_id
           AND s.status IN ('active', 'trialing')
       )
  ), 0)::bigint AS free_microcents
FROM ai_audit_log a
WHERE a.created_at >= ${dayStart}
```

Read `result.rows[0]`. Coerce both fields with `Number`. Non-finite becomes `0`.

On throw: `logger.error("spend_breaker_query_failed", { err: String(err) })`, store `{ failed: true, globalMicrocents: 0, freeMicrocents: 0 }` for `ERROR_MS`, and let `evaluateSpendBreaker` return allowed. A `failed` cache entry must not be reused as a real zero against the caps. `evaluateSpendBreaker` checks `failed` and returns allowed before `decideSpendBreaker`.

`loadDailySpendView` uses the same snapshot. On failure return `{ unavailable: true, globalCents: 0, globalCapCents: 0, freeCents: 0, freeCapCents: 0, globalTripped: false, freeTripped: false }`. On success, cents come from `microcentsToCents`. Tripped flags use `decideSpendBreaker` with `exemptFromFreePool: false` and `inFlightFollowUp: false` for the free flag, and a second call with `exemptFromFreePool: true` is unnecessary: set `freeTripped` from `freeMicrocents >= freeCap` and `globalTripped` from `globalMicrocents >= globalCap`.

- [ ] **Step 5: Gate the AI entry points**

`sendPlayerAction`, after the credit spend and before `recordAiCall` (today just after the `AI_QUOTA_EXCEEDED` throws, around the `effectiveNsfw` block):

```ts
if (!isDiceResult) {
  const breaker = await evaluateSpendBreaker({ tier: quota.tier, inFlightFollowUp: false })
  if (!breaker.allowed && breaker.code) throw new Error(breaker.code)
}
```

Do this even when the quota check failed open. Do not insert an audit row on denial.

Opening narration, immediately after `openingQuota.allowed` is true and any credit spend succeeded, before `recordAiCall`:

```ts
const openingBreaker = await evaluateSpendBreaker({ tier: openingQuota.tier, inFlightFollowUp: false })
if (!openingBreaker.allowed) {
  narration = OPENING_FALLBACK_NARRATION
  const parsedOpening = parseDMResponse(narration)
  const openingChoices = splitChoicesFromDmText(parsedOpening.narration)
  await addGameEvent(
    session_id,
    "narration",
    encodeNarrationMessage(openingChoices.narration, openingChoices.choices),
  )
  await addGameEvent(session_id, "system", openingBreaker.playerMessage ?? SPEND_BREAKER_GLOBAL_MESSAGE)
  return
}
```

Reuse the same event helpers the quota-exhausted branch already uses. Do not call the model.

`app/api/dm/route.ts` and `app/api/dm/narrate/route.ts`: treat `AI_SPEND_BREAKER_FREE` and `AI_SPEND_BREAKER_GLOBAL` like `AI_QUOTA_EXCEEDED` (status 429). Leave every other error on its current status.

`components/game-board.tsx` `applyTurnError`, before the generic branch:

```ts
if (message === "AI_SPEND_BREAKER_FREE") {
  setError(SPEND_BREAKER_FREE_MESSAGE)
  return
}
if (message === "AI_SPEND_BREAKER_GLOBAL") {
  setError(SPEND_BREAKER_GLOBAL_MESSAGE)
  return
}
```

Do not call `setUpgradeOpen(true)` for these codes. Quota exhaustion still opens the modal.

`app/api/generate-scene/route.ts`: after the quota and rate-limit checks, before `loadXaiFailover` / the model call. If `peek`/cache already returned, do not evaluate. On denial return:

```ts
return Response.json({ error: decision.playerMessage, code: decision.code }, { status: 429 })
```

`app/api/generate-portrait/route.ts`: the early `peekGeneratedArt` return stays. After the plan, portrait-cap, and rate checks, and only when there is no cached URL, evaluate with the `tier` already loaded. Same 429 JSON. Do not call `getOrCreateGeneratedArt` when denied.

`app/api/art/[assetKey]/route.ts`: the cached-byte return stays. On a miss, before `getArtImagePayload`, call `evaluateSpendBreaker({ tier: "free", exemptFromFreePool: warm, inFlightFollowUp: false })`. `warm` is the existing `x-eldoria-art-warm` match. Denial returns the same 429 JSON and does not call the generator.

Do not gate `updateStoryMemoryFromTurn`. It runs only after a turn the breaker already allowed.

- [ ] **Step 6: Show today's spend on `/admin/margins`**

`app/admin/margins/page.tsx` calls `loadDailySpendView()` next to `loadMarginDashboard`. Pass `breaker={view}` into `MarginDashboardView`.

`MarginDashboardView` gains `breaker: DailySpendView`. Render it above the negative-margin banner, inside the existing `min-w-0` stack. Card title `Today's AI spend`. When `unavailable`, one line: `Daily spend is unavailable right now.` Otherwise two lines, using `formatUsdFromCents`:

- `All players: ${spend} of ${cap}`
- `Free and guest pool: ${spend} of ${cap}`

When `globalTripped`, a `role="status"` line: `Global cap is on. New AI calls are paused.` When `freeTripped` and not `globalTripped`: `Free-tier cap is on. Subscribers still play.` No other copy. Do not write `mature` or `21+`.

The month pager stays month-scoped. This card is always UTC today, ignoring `?month=`.

- [ ] **Step 7: Run the tests**

Run: `pnpm exec vitest run tests/billing/spend-breaker.test.ts tests/lib/copy-lint.test.ts tests/ai/dm-context.test.ts`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/billing/spend-breaker-math.ts lib/billing/spend-breaker.ts tests/billing/spend-breaker.test.ts app/actions/game-engine-actions.ts app/api/dm/route.ts app/api/dm/narrate/route.ts app/api/generate-scene/route.ts app/api/generate-portrait/route.ts app/api/art/[assetKey]/route.ts components/game-board.tsx app/admin/margins/page.tsx components/admin/margin-dashboard.tsx tests/lib/copy-lint.test.ts
git commit -m "feat: trip an AI spend breaker before free-tier bills spike"
```

---

### Task 4: Consent-gated funnel and lifecycle email

**Files:**
- Create: `lib/growth/funnel-math.ts`
- Create: `lib/growth/funnel-query.ts`
- Create: `lib/growth/funnel-client.ts`
- Create: `app/api/growth/funnel/route.ts`
- Create: `components/admin/funnel-card.tsx`
- Create: `tests/growth/funnel-math.test.ts`
- Create: `tests/growth/lifecycle-email.test.ts`
- Modify: `lib/email.ts`
- Modify: `lib/auth-server.ts`
- Modify: `lib/billing/processor.ts`
- Modify: `app/admin/page.tsx`
- Modify: `components/auth/auth-form.tsx`
- Modify: `app/pricing/pricing-client.tsx`
- Modify: `components/game/in-game-upgrade-modal.tsx`
- Modify: `components/marketing/lobby-pricing-teaser.tsx`
- Modify: `components/game-lobby.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `analyticsAllowed`, `parseCookiePrefs`, `readCookiePrefsFromDocument`, `sendEmail`, `checkRateLimit`, `clientIp`, `rejectCrossOrigin`, `isAdmin`.
- Produces:

```ts
export const FUNNEL_WINDOW_DAYS = 30
export type ServerFunnelStageId = "signup" | "first_turn" | "fifth_turn" | "paid"
export interface FunnelStage {
  id: ServerFunnelStageId
  label: string
  count: number
}
export interface FunnelUserFacts {
  anonymous: boolean
  createdAt: Date
  turnCount: number
  paid: boolean
}
export function foldServerFunnel(users: FunnelUserFacts[], windowStart: Date): FunnelStage[]
export function funnelRate(count: number, signup: number): string

export type ClientFunnelStage = "landing" | "signup" | "upgrade_click"
export function trackFunnel(stage: ClientFunnelStage): void

export type LifecycleKind = "welcome" | "activation" | "receipt" | "winback"
export function lifecycleEmailHtml(kind: LifecycleKind, origin: string): { subject: string; html: string }
export async function sendLifecycleEmail(kind: LifecycleKind, to: string): Promise<boolean>
```

- [ ] **Step 1: Write the failing funnel and email tests**

`tests/growth/funnel-math.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { foldServerFunnel, funnelRate } from "@/lib/growth/funnel-math"

describe("server funnel", () => {
  it("counts a 30-day cohort and ignores guests and older accounts", () => {
    const start = new Date("2026-12-01T00:00:00.000Z")
    const stages = foldServerFunnel(
      [
        { anonymous: false, createdAt: new Date("2026-12-02T00:00:00.000Z"), turnCount: 0, paid: false },
        { anonymous: false, createdAt: new Date("2026-12-03T00:00:00.000Z"), turnCount: 1, paid: false },
        { anonymous: false, createdAt: new Date("2026-12-04T00:00:00.000Z"), turnCount: 5, paid: true },
        { anonymous: true, createdAt: new Date("2026-12-04T00:00:00.000Z"), turnCount: 9, paid: false },
        { anonymous: false, createdAt: new Date("2026-11-01T00:00:00.000Z"), turnCount: 8, paid: true },
      ],
      start,
    )
    expect(stages.map((s) => [s.id, s.count])).toEqual([
      ["signup", 3],
      ["first_turn", 2],
      ["fifth_turn", 1],
      ["paid", 1],
    ])
    expect(funnelRate(2, 3)).toBe("67%")
    expect(funnelRate(0, 0)).toBe("—")
  })
})
```

`tests/growth/lifecycle-email.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { lifecycleEmailHtml, sendLifecycleEmail } from "@/lib/email"

describe("lifecycle email", () => {
  it("renders four PG-13 notes with a legal footer", () => {
    const origin = "https://eldoria.app"
    for (const kind of ["welcome", "activation", "receipt", "winback"] as const) {
      const mail = lifecycleEmailHtml(kind, origin)
      expect(mail.subject.length).toBeGreaterThan(0)
      expect(mail.html).toContain(`${origin}/privacy`)
      expect(mail.html).toContain(`${origin}/terms`)
      expect(mail.html).toContain(`${origin}/account`)
      expect(mail.html).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("does not send when Resend is unset", async () => {
    const previous = process.env.RESEND_API_KEY
    delete process.env.RESEND_API_KEY
    const sent = await sendLifecycleEmail("welcome", "ada@example.com")
    expect(sent).toBe(false)
    if (previous === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = previous
  })
})
```

Add `lib/email.ts` and `components/admin/funnel-card.tsx` to `PUBLIC_MARKETING_SURFACES`. The funnel card is admin-only, but its copy must still avoid `mature` and `21+`. `lib/email.ts` on `main` does not contain those words. Confirmed.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/growth/funnel-math.test.ts tests/growth/lifecycle-email.test.ts`

Expected: FAIL because the exports do not exist.

- [ ] **Step 3: Implement the fold, the templates, and the beacon**

`foldServerFunnel` keeps users with `!anonymous` and `createdAt >= windowStart`.

- `signup`: that set's length. Label `Signed up`.
- `first_turn`: `turnCount >= 1`. Label `Played a turn`.
- `fifth_turn`: `turnCount >= 5`. Label `Played five turns`.
- `paid`: `paid`. Label `Paid`.

`funnelRate`: signup `<= 0` returns `"—"`. Else `` `${Math.round((count / signup) * 100)}%` ``.

`lib/growth/funnel-query.ts` is `server-only`. `loadFunnelStages(now = new Date())` computes `windowStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)`.

One query for cohort users:

```sql
SELECT u.id, u.email, u."createdAt" AS created_at
FROM "user" u
WHERE u."createdAt" >= ${windowStart}
```

One query for turn counts, `kind = 'turn'` only, grouped by `user_id`, for those ids. One query for distinct `billing_revenue_ledger.user_id` where `event_type = 'charge'` and `user_id` is in the cohort. Fold in memory with `foldServerFunnel`. Anonymous means `email` ends with `@anonymous.eldoria`. Do not count `turn_followup`. A user with no audit rows has `turnCount: 0`. A user with no charge has `paid: false`.

If the query throws, `logger.error("funnel_query_failed")` and return four stages with count `0`. Do not throw into the admin page.

`lib/growth/funnel-client.ts` has no `server-only` import (the lobby and pricing client import it).

```ts
const CLIENT_STAGES = ["landing", "signup", "upgrade_click"] as const

export function trackFunnel(stage: (typeof CLIENT_STAGES)[number]): void {
  if (typeof window === "undefined") return
  const gpc =
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  if (!analyticsAllowed(readCookiePrefsFromDocument(), gpc)) return
  try {
    const key = `eldoria_funnel_${stage}`
    if (sessionStorage.getItem(key) === "1") return
    sessionStorage.setItem(key, "1")
  } catch {
    /* privacy mode: still attempt one send */
  }
  const body = JSON.stringify({ stage })
  if (typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon("/api/growth/funnel", new Blob([body], { type: "application/json" }))
    return
  }
  void fetch("/api/growth/funnel", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  })
}
```

`app/api/growth/funnel/route.ts`:

- `rejectCrossOrigin` first.
- Parse JSON. If `stage` is not one of `landing`, `signup`, `upgrade_click`, return 400 `{ error: "Unknown stage" }`.
- Read cookie `eldoria_cookie_prefs` from the `cookie` header and `Sec-GPC`. `gpc` is true when the header is `1`.
- If `!analyticsAllowed(parseCookiePrefs(raw), gpc)`, return 204 with an empty body and do not log.
- `checkRateLimit(\`funnel:${clientIp(req)}\`, { limit: 30, windowSeconds: 3600 })`. When denied, return 204 and do not log.
- `logger.info("funnel_beacon", { stage })`. Return 204.
- No database call.

`lifecycleEmailHtml` builds on the same inline styles as `actionEmailHtml` (Georgia, background `#1a1612`, text `#e8dcc8`, heading `#d4af37`, button `#8b3a1f`). Subjects and bodies, exact:

| Kind | Subject | Body | CTA href | CTA label |
|---|---|---|---|---|
| `welcome` | `Your Eldoria story is ready` | `Your account is ready. Twelve turns a day are free. The tale starts in Rivervale.` | `${origin}/` | `Play free` |
| `activation` | `Your adventure is still waiting in Rivervale` | `You started an Eldoria account and the first chapter is still open. Twelve turns a day are free.` | `${origin}/` | `Return to Eldoria` |
| `receipt` | `Your Eldoria purchase` | `Your payment went through. Your turns are ready whenever you are.` | `${origin}/account` | `View account` |
| `winback` | `Rivervale still has your name` | `Your Eldoria story is saved. Come back and take the next turn.` | `${origin}/` | `Play free` |

Footer under the button, exact text, with real hrefs:

`Privacy` → `${origin}/privacy`. `Terms` → `${origin}/terms`. `Account` → `${origin}/account`. Then the sentence `To stop account email, delete your account on the Account page.`

`sendLifecycleEmail` calls `lifecycleEmailHtml(kind, (process.env.BETTER_AUTH_URL?.trim() || "https://eldoria.app").replace(/\/$/, ""))` and then `sendEmail`. It does not fetch Resend itself.

Wire welcome at the end of the existing `databaseHooks.user.create.after` callback in `lib/auth-server.ts`, after affiliate attribution, in its own try/catch that logs `lifecycle_welcome_failed` and does not throw. Call `sendLifecycleEmail("welcome", created.email)`. Guests never hit this hook. `sendEmail` still drops internal addresses.

Wire the receipt in `onInvoicePaid`: if `object.customer_email` is a non-empty string, `void sendLifecycleEmail("receipt", email)` inside try/catch. Do not throw. The webhook must still return success when email fails.

Pack checkout: in `dispatchBillingEvent`, the `checkout.session.completed` / `checkout.session.async_payment_succeeded` branch already calls `grantTurnPackFromCheckout`. After that grant, if `details.object` has a string email at `customer_email` or `customer_details.email`, send the same receipt. Missing email logs `lifecycle_email_skipped` and continues. Do not send a receipt for subscription checkouts here if `mode === "subscription"` (the invoice path covers those). Send only when `mode` is missing or `mode === "payment"`.

Do not call `activation` or `winback` from any route or cron. They exist so a later wave can send them after an unsubscribe store exists.

`FunnelCard` props: `{ stages: FunnelStage[] }`. Section `panel-ornate p-5`. `h2` `Conversion funnel — last 30 days`. Each stage is a row: label, count, `funnelRate(count, signupCount)`. Footnote, exact:

`Landing and upgrade clicks are counted only in the log, and only after analytics consent. The numbers here come from accounts, turns, and payments.`

`app/admin/page.tsx`: after the stat grid and before the AI usage section, `const stages = await loadFunnelStages()` and `<FunnelCard stages={stages} />`. The page is already `force-dynamic` and behind `isAdmin`.

Call sites for `trackFunnel`:

- `components/game-lobby.tsx`: a `useEffect` with empty deps calls `trackFunnel("landing")`.
- `components/auth/auth-form.tsx`: inside `if (isSignup)` after `recordLegalAcceptance()` succeeds, call `trackFunnel("signup")`. Do not await it. Do not call it on sign-in.
- `app/pricing/pricing-client.tsx`: first line of `handleSubscribe` and of `handlePack` is `trackFunnel("upgrade_click")`, including when `handleSubscribe` redirects unsigned visitors to `/signup`.
- `components/game/in-game-upgrade-modal.tsx`: first line of `startCheckout` is `trackFunnel("upgrade_click")`.
- `components/marketing/lobby-pricing-teaser.tsx`: the existing `Link` to `/pricing` gets `onClick={() => trackFunnel("upgrade_click")}`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/growth/funnel-math.test.ts tests/growth/lifecycle-email.test.ts tests/lib/copy-lint.test.ts tests/legal/cookie-prefs.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/growth lib/email.ts lib/auth-server.ts lib/billing/processor.ts app/api/growth app/admin/page.tsx components/admin/funnel-card.tsx components/auth/auth-form.tsx app/pricing/pricing-client.tsx components/game/in-game-upgrade-modal.tsx components/marketing/lobby-pricing-teaser.tsx components/game-lobby.tsx tests/growth tests/lib/copy-lint.test.ts
git commit -m "feat: add a consent-gated funnel and lifecycle email templates"
```

---

### Task 5: iOS Safari Add to Home Screen prompt

**Files:**
- Create: `lib/pwa/ios-install.ts`
- Create: `components/pwa/ios-install-prompt.tsx`
- Create: `tests/pwa/ios-install.test.ts`
- Modify: `components/game-lobby.tsx`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: lobby `<main>` in `components/game-lobby.tsx` (the name field is the `text-base` input around the Play free card). `app/manifest.ts` already sets `display: "standalone"` and `app/layout.tsx` already sets `appleWebApp.capable`.
- Produces:

```ts
export function isIosSafari(input: {
  userAgent: string
  maxTouchPoints: number
  standalone: boolean
}): boolean

export function noteLobbySession(local: Pick<Storage, "getItem" | "setItem">, session: Pick<Storage, "getItem" | "setItem">): number

export function iosInstallDismissed(local: Pick<Storage, "getItem">): boolean
export function dismissIosInstall(local: Pick<Storage, "setItem">): void

export function shouldShowIosInstallPrompt(input: {
  iosSafari: boolean
  visits: number
  dismissed: boolean
}): boolean
```

Storage keys, exact: `eldoria_lobby_visits`, `eldoria_lobby_visit_marked` (sessionStorage), `eldoria_ios_install_dismissed`.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from "vitest"
import {
  dismissIosInstall,
  isIosSafari,
  noteLobbySession,
  shouldShowIosInstallPrompt,
} from "@/lib/pwa/ios-install"

function mem(): Pick<Storage, "getItem" | "setItem"> {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
  }
}

describe("ios install prompt", () => {
  it("detects iPhone Safari and ignores Chrome and standalone", () => {
    expect(isIosSafari({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      maxTouchPoints: 5,
      standalone: false,
    })).toBe(true)
    expect(isIosSafari({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.153 Mobile/15E148 Safari/604.1",
      maxTouchPoints: 5,
      standalone: false,
    })).toBe(false)
    expect(isIosSafari({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      maxTouchPoints: 5,
      standalone: true,
    })).toBe(false)
  })

  it("shows on the second lobby session and stays dismissed", () => {
    const local = mem()
    const first = mem()
    const second = mem()
    expect(noteLobbySession(local, first)).toBe(1)
    expect(noteLobbySession(local, first)).toBe(1)
    expect(noteLobbySession(local, second)).toBe(2)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 1, dismissed: false })).toBe(false)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 2, dismissed: false })).toBe(true)
    dismissIosInstall(local)
    expect(shouldShowIosInstallPrompt({ iosSafari: true, visits: 4, dismissed: true })).toBe(false)
    expect(shouldShowIosInstallPrompt({ iosSafari: false, visits: 4, dismissed: false })).toBe(false)
  })
})
```

Add `components/pwa/ios-install-prompt.tsx` to `PUBLIC_MARKETING_SURFACES`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/pwa/ios-install.test.ts`

Expected: FAIL with the module not found.

- [ ] **Step 3: Implement the helpers and the banner**

`isIosSafari`:

- `standalone === true` returns false.
- iOS is `/iPad|iPhone|iPod/` in the UA, or (`maxTouchPoints > 1` and `/Macintosh/` in the UA).
- Safari is `/Safari/` and not `/CriOS|FxiOS|EdgiOS|OPiOS/`.
- Return iOS and Safari.

`noteLobbySession`: if `session.getItem("eldoria_lobby_visit_marked") === "1"`, return the current local count (or `0` when missing or non-numeric). Otherwise set the session mark, add 1 to the local count, store it, and return it. A negative or non-numeric stored count counts as `0` before the increment.

`dismissIosInstall` sets `eldoria_ios_install_dismissed` to `"1"`. `iosInstallDismissed` is that value. `shouldShowIosInstallPrompt` is `iosSafari && visits >= 2 && !dismissed`.

`components/pwa/ios-install-prompt.tsx` is `"use client"`. On mount, in `useEffect`:

- `standalone` is `window.matchMedia("(display-mode: standalone)").matches` or `(navigator as Navigator & { standalone?: boolean }).standalone === true`.
- `iosSafari = isIosSafari({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints ?? 0, standalone })`.
- `visits = noteLobbySession(localStorage, sessionStorage)` inside try/catch. Storage throwing means do not show.
- Show only when `shouldShowIosInstallPrompt` is true.

The banner is not fixed. It is a `section` with `role="region"`, `aria-label="Add Eldoria to your Home Screen"`, classes `panel-ornate p-4 space-y-2`. Copy, exact:

- Heading: `Play Eldoria from your Home Screen`
- Step 1: `Tap the Share button in Safari.`
- Step 2: `Tap Add to Home Screen.`

Dismiss button: `type="button"`, label `Not now`, classes `min-h-11 min-w-11`, variant `outline`. On click, `dismissIosInstall(localStorage)` and hide. No image. No prompt text.

`GameLobby`: render `<IosInstallPrompt />` as the first child inside `<main className="relative z-10 -mt-7 ...">`, above the resume list and the name field. Do not render it in the hero, the footer, or `GameHeader`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/pwa/ios-install.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/pwa/ios-install.ts components/pwa/ios-install-prompt.tsx components/game-lobby.tsx tests/pwa/ios-install.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: hint iPhone Safari to add Eldoria to the Home Screen"
```

---

## Verification

Run from the repo root after Task 5:

```bash
pnpm typecheck
pnpm test
pnpm build
```

Expected:

- `tsc --noEmit` exits 0.
- Vitest exits 0. Coverage stays at or above the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29).
- `next build` exits 0 and emits static pages for `/world`, `/world/rivervale`, `/world/hollow-crown`, `/world/kael_rivervale`, `/play/fantasy-romance`, and `/play/solo-rpg`.

Targeted runs used while implementing:

```bash
pnpm exec vitest run tests/world/lore-pages.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/ai/dm-context.test.ts tests/billing/spend-breaker.test.ts tests/growth/funnel-math.test.ts tests/growth/lifecycle-email.test.ts tests/pwa/ios-install.test.ts tests/lib/copy-lint.test.ts
```

Manual checks, iPhone width 390:

- `/world` and `/play/solo-rpg` have no horizontal scroll. Play free and footer links are at least 44px tall. Source contains no `mature`, no `nsfw`, and no `21+`.
- View source on `/play/fantasy-romance`: one `application/ld+json` script whose `@type` array is `WebApplication` and `VideoGame`, and whose offer price is `0`.
- `/sitemap.xml` contains `/world`, `/world/frosthold`, `/play/fantasy-romance`, and `/play/solo-rpg`, and still omits `/login`, `/game/`, and `/account/`.
- `/robots.txt` still disallows `/game/` and does not disallow `/play/` or `/world`.
- With `AI_FREE_TIER_DAILY_CAP_USD=0` and `AI_DAILY_SPEND_CAP_USD=25`, a free turn returns the free-pool sentence and HTTP 429, not 500. A subscribed user (`tier !== "free"`) still receives narration. With `AI_DAILY_SPEND_CAP_USD=0`, a subscribed user's next new turn shows the global sentence. A dice follow-up already in progress still completes.
- `/admin/margins` shows today's all-player spend and the free-pool spend against the caps. A database error on that query leaves the rest of the month dashboard up.
- With no `eldoria_cookie_prefs` cookie, `POST /api/growth/funnel` returns 204 and does not log. With `{"v":1,"analytics":true}` and no `Sec-GPC`, it logs `funnel_beacon`. With `Sec-GPC: 1`, it does not log.
- `/admin` shows Signed up, Played a turn, Played five turns, and Paid for accounts created in the last 30 days. Guests are not in Signed up.
- Unset `RESEND_API_KEY`. Signing up does not throw. The welcome send returns false. A paid invoice does not fail the webhook.
- iPhone Safari, second lobby session, not standalone: the in-flow banner appears above the name field and does not cover it. Not now hides it on later sessions. It does not appear on `/game/[id]`. Desktop Chrome does not show it.

## Spec self-review

- Batch 1 covers `/world`, `/world/[slug]`, both `/play` pages, sitemap, robots left intact, footer, JSON-LD, and copy-lint.
- Batch 2 covers the breaker, both env caps, subscriber bypass, friendly 429s, margins card, and the Frosthold context trim. It does not invent `cost_usd_micros`.
- Batch 3 covers consent, GPC, the six named stages (three server-counted, three consent-logged), the admin card, and four email templates. Welcome and receipt are called. Activation and win-back are not cron-wired, on purpose.
- Batch 4 covers iOS Safari, second session, dismiss, lobby-only, and the existing manifest.
- No task adds a migration, a dependency, or a paid service.
- Player-facing breaker strings, lore secrets, and email subjects are written out above. No step says "add appropriate handling" without the code.

## Out of scope

- A `funnel_events` table, a daily spend index, and any edit to `scripts/`.
- Automatic activation or win-back sends.
- Web push, a new app icon, or a change to `app/manifest.ts`.
- Rewriting DM history length, memory budgets, or quota windows.
- Mentioning Mature Mode on the new public pages in order to explain that it exists.

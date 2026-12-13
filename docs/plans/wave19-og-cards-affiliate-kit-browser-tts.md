# Wave 19 — Dynamic OG Social Cards, Affiliate Promo Kit, and $0 Browser Read-Aloud

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every public world and play page a PG-13 1200×630 social card, give approved affiliates four copyable promo posts plus an illustrative 25% net-profit estimate, and let any player read a DM narration turn aloud with the browser speech engine.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure slug lookup plus two `ImageResponse` routes that paint that lookup. It does not fetch fonts or images. Batch 2 is a pure promo-copy builder and a pure monthly estimate that reads the live plan catalog, the integer Stripe-fee helper, the full-allowance AI cost helper, and `DEFAULT_COMMISSION_RATE_BPS`. The affiliate dashboard renders it. Batch 3 is a pure, SSR-safe wrapper around `window.speechSynthesis` and a per-turn button. No migration. No new paid service. No new npm dependency. No new LLM call. No new API route. No call to `/api/tts`.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6` in `package.json`), React 19, `ImageResponse` from `next/og` (already used by `app/opengraph-image.tsx`), Vitest node environment (`tests/**/*.test.ts` only), existing `PLANS` / `getPlan` / `FEATURED_PLAN_ID` in `lib/billing/plans.ts`, existing `worstCaseMonthlyAiUsd` in `lib/billing/cost.ts`, existing `estimateStripeFeeCents` in `lib/billing/net-profit.ts`, existing `DEFAULT_COMMISSION_RATE_BPS` (2500) and `HOLDBACK_DAYS` (45) in `lib/affiliates/constants.ts`, existing `decodeNarrationMessage` in `lib/game/dm-choices.ts`, existing `useTTS` Listen control in `components/hud/narration-panel.tsx`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `e765b91` (`Wave 18: Pinned DM Facts, Writing Length Presets & Account Adventurer Stats (#78)`). The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`. Do not add a column or a table.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` on this repo's dynamic pages are already `Promise<{ slug: string }>`. Keep that shape. Do not revert it to the Next.js 14 synchronous `{ slug: string }` form.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every new interactive control uses `min-h-[44px]` (and `min-w-[44px]` when it is an icon-only control). New `<input>`, `<textarea>`, and `<select>` elements use `text-base`. Do not use `@/components/ui/input` for them. Do not use `@/components/ui/button` for the new promo or read-aloud controls: `buttonVariants` sets `text-sm` and `whitespace-nowrap`, and Tailwind source order can let those beat a `className` override. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Do not add `maximumScale` or `userScalable: false`. No new `position: fixed` bar. No `whitespace-nowrap` on a label or template that must fit at 375px. No `min-w-[640px]`. No `md:text-sm` on a new control. New cards use `min-w-0 max-w-full overflow-x-hidden` and `break-words`.
- The affiliate page shell already has safe-area padding: `pt-[max(1rem,env(safe-area-inset-top))]` and `pb-[max(1.5rem,env(safe-area-inset-bottom))]` on `app/affiliates/page.tsx`. The story scroller already has `overflow-x-hidden` (`game-story-scroll` on `NarrationPanel`). Leave both in place. The new UI sits in normal flow inside those shells.
- Public, affiliate, and OG copy stays PG-13 fantasy adventure. The new source files listed in the copy-lint checklist must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `18+`, or `21+`, including comments. Do not put art-prompt text, portrait instructions, `lookVibe`, or `formatAppearanceForPrompt` on a card, in a promo template, or in `lib/seo/og-card-data.ts`. Do not import `@/lib/game/character-meta`. Tests may contain the banned-word regex. Do not copy a constraint sentence that spells those words into a production file.
- Zero new paid services. Zero new SQL files. The estimate reads catalog numbers already in the repo. Speech uses `window.speechSynthesis` only. Do not call `fetch`, `/api/tts`, `generateText`, an external font host, or an external image host from any new file. `app/api/tts/route.ts` stays the existing 410 stub. Do not revive it.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are covered by `lib/**/*.ts`. The verification command is `pnpm typecheck && pnpm test && pnpm build`.
- Do not invent plan names, prices, turn counts, or a commission rate. Live catalog (`lib/billing/catalog.json`, exposed as `PLANS`): Adventurer `basic` $22/mo, 200 turns, 0 images, 0 portraits; Hero `medium` $45/mo, featured, 450 turns, 28 images, 4 portraits; Legend `advanced` $72/mo, 720 turns, 55 images, 10 portraits; Sovereign `max` $120/mo, 1100 turns, 90 images, 20 portraits. Annual list price is `plan.annualPriceUsd` (10× monthly). This wave's estimator is monthly only. Commission is `DEFAULT_COMMISSION_RATE_BPS` = 2500, applied in integer cents the same way `buildLine` in `lib/affiliates/commission-engine.ts` does: `Math.floor((Math.max(0, netCents) * rateBps) / 10000)` per paying subscriber. Do not use 20%, 30%, or 25% of gross. Do not copy the retired design numbers (Basic 500 turns, Medium 1500, free 25, unlimited).
- Do not edit `lib/billing/catalog.json`, `lib/billing/cost.ts`, `lib/billing/net-profit.ts`, `lib/affiliates/constants.ts`, `lib/affiliates/commission-engine.ts`, or `app/api/tts/route.ts`. Call them. Do not import `lib/billing/stripe-prices.ts` or `lib/billing/stripe-client.ts` (server-only, and not needed).

## Locked decisions

1. **OG data never throws.** `getWorldOgCardData(slug)` and `getPlayOgCardData(slug)` always return an `OgCardData`. A non-string slug is treated as `""`. The slug is trimmed. An empty slug, an unknown slug, or a thrown lookup returns the fallback object for that surface. The image routes do not call `notFound()`.
2. **World lookup order matches the page.** `app/world/[slug]/page.tsx` checks `worldRealmBySlug` first, then `lorePageBySlug`. The helper does the same. Realm slugs on `main` are `sunken-court`, `ironspire-heist`, `blackmere-castle`, `starfall-academy`, `briarwood-mystery`, `ashen-frontier`. They do not collide with lore slugs. A realm card's badge is `Realm`, its title is `realm.title`, and its subtitle is `realm.summary`. A lore card's badge comes from `LoreKind`: `mystery` → `Mystery`, `region` → `Realm`, `faction` → `Faction`, `companion` → `Companion`. Title is `page.title`. Subtitle is `page.summary`. Unknown world badge is `Living realms`, title `Eldoria`, subtitle `A free fantasy story where you are the hero. Make a choice. Roll the dice.`
3. **Play cards use the landing heading, not the SEO title.** `page.heading` is the title (the SEO title repeats "Eldoria" and would duplicate the mark). `page.lede` is the subtitle. Badges: `fantasy-romance` → `Fantasy romance`, `solo-rpg` → `Solo RPG`, `gothic-romance` → `Gothic romance`, `cozy-fantasy` → `Cozy fantasy`, `dark-fantasy` → `Dark fantasy`, `coop-rpg` → `Co-op RPG`. A known landing with no badge entry uses `Play`. Unknown play badge is `Play free`, title `Play Eldoria`, subtitle `A free fantasy story in your browser. Make a choice. Roll the dice.`
4. **Lines are clamped in the helper, not in the image.** Collapse whitespace. Title max 72. Subtitle max 140. If a cut is required, keep `max - 1` characters, trim the end, and append the single character `…`. The returned string length is then `<= max`. A badge is one of the fixed words above and is not clamped. An empty title or subtitle after clamping falls back to that field on the fallback card.
5. **The PNG follows `app/opengraph-image.tsx` and does not touch the network.** Both new routes export `size = { width: 1200, height: 630 }`, `contentType = "image/png"`, a static `alt` string, `generateStaticParams()` with the same slugs as the matching `page.tsx`, and a default async function whose argument is `{ params: Promise<{ slug: string }> }`. Next.js 16.2 keeps dynamic `params` as a Promise. This matches `generateMetadata` on `app/world/[slug]/page.tsx` (lines 21–26) and `app/play/[slug]/page.tsx` (lines 14–15). Do not export `generateImageMetadata`. Do not export `runtime`. Do not set `dynamic`. Do not pass a `fonts` array to `ImageResponse`. Do not `fetch`. The root `app/opengraph-image.tsx` stays the home-page card. Do not add `openGraph.images` to `publicPageMetadata`. The file convention is enough, and `twitter.card` is already `summary_large_image`. Static `alt` is the file-convention shape in this repo (`app/opengraph-image.tsx` line 3). Per-slug words are painted into the PNG. World `alt` is `Eldoria world`. Play `alt` is `Play an Eldoria story`.
6. **Card pixels.** Root background `linear-gradient(160deg, #0d0d14 0%, #1a1428 52%, #0d0d14 100%)`. Mark `ELDORIA` at 28px, letter-spacing 8, color `#e4c27a`. Badge is gold text `#e4c27a` inside a gold border. Title 64px `#f4efe4`. Subtitle 28px `#f4efe4`, `maxWidth` 900. Padding 72. Every `div` sets `display: "flex"` so Satori does not reject the tree. No `<img>`, no Tailwind, no `className`, no remote URL.
7. **Promo templates are four strings with the caller's URL inserted once.** `buildAffiliatePromoTemplates(referralUrl)` trims the argument and interpolates that exact string. It does not build an origin, does not invent a code, and does not rewrite `/r/`. The dashboard passes `dash.referralPath`, which `loadAffiliateDashboard` already sets to `` `${origin}/r/${code}` `` (`lib/affiliates/queries.ts`). That is the affiliate link. Do not use `/invite/`. Each template also contains this sentence, character for character, matching the portal disclosure: `I earn a commission if you subscribe to Eldoria through my link.` Export it as `AFFILIATE_PROMO_DISCLOSURE`. Replace the local `FTC_DISCLOSURE` in `components/affiliates/portal.tsx` with that export so the apply view, the dashboard disclosure, and the templates share one string. Templates do not state a price, a percent, or a turn count.
8. **The estimate is illustrative and uses statement math.** `estimateMonthlyAffiliateEarnings(subscribers, planId)` accepts only the exact ids `basic`, `medium`, `advanced`, and `max`. `basic_annual` and any other string return a zero commission and `planId: null`. Do not route those through `getPlan`, because `getPlan` maps `basic_annual` onto the monthly tier. Subscribers: non-finite → 0, `Math.floor`, negatives → 0, cap at `AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS` (500). The slider stops at `AFFILIATE_ESTIMATE_SLIDER_MAX` (100) and starts at 10. For one subscriber, `priceCents = Math.round(plan.priceUsd * 100)`, `stripeFeeCents = estimateStripeFeeCents(priceCents)`, `aiCents = Math.round(worstCaseMonthlyAiUsd({ aiTurnsPerMonth: plan.aiTurnsPerMonth, sceneImagesPerMonth: plan.limits.sceneImagesPerMonth, portraitsPerMonth: plan.limits.portraitsPerMonth }) * 100)`, `netCents = priceCents - stripeFeeCents - aiCents`, `perSubscriber = Math.floor((Math.max(0, netCents) * DEFAULT_COMMISSION_RATE_BPS) / 10000)`. Total commission is `perSubscriber * subscribers` (floor per subscriber, then multiply, matching a month of identical referred users). Refunds, disputes, and carry are not in this illustration. At the catalog on `e765b91` this is 455¢ / 900¢ / 1435¢ / 2430¢ for one Adventurer / Hero / Legend / Sovereign subscriber. The UI says it is an illustrative estimate after card fees and AI costs, and that it is not a guarantee. It names the percent from `DEFAULT_COMMISSION_RATE_BPS / 100` and the hold from `HOLDBACK_DAYS`. It does not say the player will be paid that amount.
9. **The kit is dashboard-only.** Render `PromoKitCard` inside `DashboardView`, after the campaign-link button and before the existing disclosure panel. Pass `referralUrl={dash.referralPath}`. Do not render it from `ApplyView` or `StatusView`. Copy buttons show `Copied` for 2000ms and clear the timer on unmount and on the next copy. `navigator.share` is detected after mount (so the server render does not diverge) and is hidden when missing. A rejection whose `name` is `AbortError` returns without a message. Any other rejection is also swallowed. Share the X template text only, so the link is not duplicated by a separate `url` field. The range and the plan `<select>` are native controls with `text-base` and `min-h-[44px]`.
10. **Read aloud is a second control, not a replacement for Listen.** The header `Listen` / `Stop` button stays. It still uses `useTTS` and still renders only when `enableVoice && latestNarration`. Legend voice is unchanged. The new button is on every persisted `event_type === "narration"` row, including when `enableVoice` is false. It is not on the streaming "Now writing…" block, and not on combat, dice, loot, system, or player-action rows. It reads `displayMessage` (already passed through `decodeNarrationMessage`). One module-level utterance is active. Starting a turn while another is active settles the previous turn's `onEnd` first, then `speechSynthesis.cancel()`, then `speak`, all synchronously. The first speak on a quiet engine does not call `cancel()`. Do not `await`, `setTimeout`, or `queueMicrotask` before `speak`. iOS drops speech that is not started in the click turn, and it also drops `speak()` in the same turn as a needless `cancel()`. An `interrupted` or `canceled` error settles as `onEnd`, not `onError`. The same ignore is added to `useTTS`'s `onerror`, so cancelling Listen does not surface `Could not play narration audio.` A 10s `pause()` / `resume()` interval covers the iPhone stall on long utterances and is cleared when speech ends or stops. The utterance object is stored on the module so Safari cannot collect it mid-sentence. The button returns `null` until a client effect confirms `isBrowserTtsSupported()`, and returns `null` when the sanitized text is empty. Unmount calls `stopNarrationTurn(turnId)` so a different turn keeps speaking.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/seo/og-card-data.ts` | Create | Pure world and play card copy. Never throws. |
| `app/world/[slug]/opengraph-image.tsx` | Create | 1200×630 world card. |
| `app/play/[slug]/opengraph-image.tsx` | Create | 1200×630 play card. |
| `tests/seo/og-card-data.test.ts` | Create | Lookup, clamp, fallback, PG-13 strings, image-route source. |
| `lib/affiliates/promo-kit.ts` | Create | Four templates and the monthly estimate. |
| `components/affiliates/promo-kit-card.tsx` | Create | Copy, share, slider, plan select. |
| `components/affiliates/portal.tsx` | Modify | Mount the card on the dashboard. Share the disclosure constant. |
| `tests/affiliates/promo-kit.test.ts` | Create | Templates, URL, estimate pins, PG-13. |
| `tests/affiliates/promo-kit-markup.test.ts` | Create | Tap targets, share, portal wiring. |
| `lib/audio/browser-tts.ts` | Create | SSR-safe speech wrapper. |
| `components/hud/read-aloud-button.tsx` | Create | `Read aloud` / `Stop reading`. |
| `components/hud/narration-panel.tsx` | Modify | Mount the button on narration rows. |
| `hooks/useTTS.ts` | Modify | Ignore `interrupted` and `canceled`. |
| `tests/audio/browser-tts.test.ts` | Create | Sanitize, speak, stop, one-turn, Safari errors. |
| `tests/audio/browser-tts-markup.test.ts` | Create | Button, no `/api/tts`, narration wiring. |
| `tests/lib/copy-lint.test.ts` | Modify | New public files exist and stay clean. |

## Verified contracts (do not rename)

These symbols exist on `main` at `e765b91`.

```ts
// app/opengraph-image.tsx
import { ImageResponse } from "next/og"
export const alt = "Eldoria — a free fantasy RPG you play in the browser"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export default function OpenGraphImage() {
  return new ImageResponse((<div style={{ /* #0d0d14, #e4c27a, #f4efe4 */ }} />), { ...size })
}

// app/world/[slug]/page.tsx
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata>
export default async function WorldSlugPage({ params }: { params: Promise<{ slug: string }> })
// body: worldRealmBySlug(slug) first, else lorePageBySlug(slug), else notFound()
// generateStaticParams: lorePages().map(slug) then WORLD_REALMS.map(slug)
export const dynamic = "force-static"
export const dynamicParams = false

// app/play/[slug]/page.tsx
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> })
export default async function PlaySlugPage({ params }: { params: Promise<{ slug: string }> })
// generateStaticParams: PLAY_LANDINGS.map(slug)

// lib/seo/world-realms.ts
export interface WorldRealm { slug: string; title: string; kicker: string; summary: string }
export const WORLD_REALMS: readonly WorldRealm[]
export function worldRealmBySlug(slug: string): WorldRealm | undefined

// lib/world/lore-pages.ts
export type LoreKind = "mystery" | "region" | "faction" | "companion"
export interface LorePage { slug: string; kind: LoreKind; title: string; kicker: string; summary: string }
export function lorePages(): LorePage[]
export function lorePageBySlug(slug: string): LorePage | undefined

// lib/seo/play-landings.ts
export interface PlayLandingPage { slug: string; title: string; heading: string; lede: string }
export const PLAY_LANDINGS: readonly PlayLandingPage[]
export function playLandingBySlug(slug: string): PlayLandingPage | undefined

// lib/affiliates/constants.ts
export const DEFAULT_COMMISSION_RATE_BPS = 2500
export const HOLDBACK_DAYS = 45
export const MIN_PAYOUT_CENTS = 5000

// lib/affiliates/queries.ts
export interface AffiliateDashboard { referralPath: string /* `${origin}/r/${code}` */ }

// lib/affiliates/commission-engine.ts — per referred user, do not reimplement differently
// net = computeUserMonthlyNetProfitCents(...)
// commission = Math.floor((Math.max(0, net + carry) * commissionRateBps) / 10000)

// lib/billing/net-profit.ts
export function estimateStripeFeeCents(grossCents: number): number
// Math.floor((grossCents * 29 + 500) / 1000) + 30
// Throws if grossCents is not a non-negative integer. Only pass Math.round(priceUsd * 100).

// lib/billing/plans.ts
export const FEATURED_PLAN_ID: TierId // "medium"
export const PLANS: Plan[] // id, name, priceUsd, aiTurnsPerMonth, limits.sceneImagesPerMonth, limits.portraitsPerMonth
export function getPlan(id: string): Plan | undefined

// lib/billing/cost.ts
export function worstCaseMonthlyAiUsd(plan: {
  aiTurnsPerMonth: number
  sceneImagesPerMonth: number
  portraitsPerMonth: number
}): number

// lib/affiliates/format.ts
export function formatUsdFromCents(cents: number): string // "$4.55"

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }
// Strips a trailing __choices__:[...] suffix. The read-aloud sanitizer calls this first.

// components/hud/narration-panel.tsx
// NarrationPanel already calls useTTS. The Listen button is inside `enableVoice && latestNarration`.
// EventMessage already decodes displayMessage and renders narration when isNarration.
// data-message-id and id={`story-message-${event.id}`} stay on the outer event div.

// hooks/useTTS.ts
export function useTTS(options?: { speed?: number; enabled?: boolean }): {
  speak: (text: string) => Promise<void>
  stop: () => void
  isPlaying: boolean
}
// utterance.onerror currently always setError("Could not play narration audio.").

// app/affiliates/page.tsx
// AffiliatePortal view={{ kind: "dashboard", dash }} only when status === "active".
// Shell already applies safe-area insets. Do not add another shell.
```

Catalog pins the tests must keep, read from `getPlan` rather than retyped in the UI:

| id | name | priceUsd | cents | one-subscriber commission cents |
| --- | --- | --- | --- | --- |
| `basic` | Adventurer | 22 | 2200 | 455 |
| `medium` | Hero | 45 | 4500 | 900 |
| `advanced` | Legend | 72 | 7200 | 1435 |
| `max` | Sovereign | 120 | 12000 | 2430 |

Those commission cents are `perSubscriber` from decision 8 at this catalog. Two Adventurer subscribers are 910¢. If a pin fails, print `estimateStripeFeeCents` and `Math.round(worstCaseMonthlyAiUsd(...) * 100)` and fix the formula. Do not change the rate, the catalog, or the fee helper to make the pin pass.

## Mobile Safari checks

Run these as source assertions in the markup tests. Vitest has no jsdom. A browser pass, if one is available during implementation, is extra. It is not a new dependency.

- Promo copy buttons, the share button, the range, and the plan `<select>` use `min-h-[44px]`. The range and the select also use `text-base`. They are native elements, not `@/components/ui/input` or `@/components/ui/button`.
- Template text uses `whitespace-pre-wrap break-words`. The card root uses `min-w-0 max-w-full overflow-x-hidden`. There is no `whitespace-nowrap`, no `min-w-[640px]`, and no `fixed`.
- The share control is absent from the server render path: `canShare` starts `false` and is set in `useEffect`.
- The read-aloud button uses `type="button"`, `min-h-[44px]`, `text-base`, `max-w-full`, and `touch-manipulation`. Labels are exactly `Read aloud` and `Stop reading`.
- `speakNarration` calls `speechSynthesis.speak` synchronously. The button's `onClick` calls `speakNarration` directly, with no `await` before it.
- The affiliates shell keeps its existing `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` classes. The narration scroller keeps `overflow-x-hidden`.

## Copy-lint checklist

Add every path below to `PUBLIC_MARKETING_SURFACES` in Task 1. That loop skips a path until the file exists, and it only checks `/mature|nsfw|21\+/i`. The stricter regex `/mature|adult|nsfw|18\+|21\+/i` is a separate `it`. Task 1 adds the OG `it` and requires those three files to exist. Task 2 adds the promo `it` and requires the promo files to exist. Do not put the promo paths in the Task 1 `it`, or Task 1's test run fails before those files are created. Do not add `components/hud/narration-panel.tsx`, `components/hud/read-aloud-button.tsx`, `lib/audio/browser-tts.ts`, `hooks/useTTS.ts`, `components/game-board.tsx`, or `components/hud/settings-panel.tsx` to `PUBLIC_MARKETING_SURFACES`. `settings-panel.tsx` contains a content-mode flag and is not a public page.

Task 1 `it` files:

- `lib/seo/og-card-data.ts`
- `app/world/[slug]/opengraph-image.tsx`
- `app/play/[slug]/opengraph-image.tsx`

Task 2 `it` files:

- `lib/affiliates/promo-kit.ts`
- `components/affiliates/promo-kit-card.tsx`
- `components/affiliates/portal.tsx`

Also assert `lib/seo/og-card-data.ts` does not contain `formatAppearance`, `lookVibe`, or `character-meta`.

---

### Task 1: Dynamic PG-13 Open Graph cards

**Files:**
- Create: `lib/seo/og-card-data.ts`
- Create: `app/world/[slug]/opengraph-image.tsx`
- Create: `app/play/[slug]/opengraph-image.tsx`
- Test: `tests/seo/og-card-data.test.ts`
- Modify: `tests/lib/copy-lint.test.ts` (add paths to `PUBLIC_MARKETING_SURFACES`, and add the test below)

**Interfaces:**
- Consumes: `worldRealmBySlug`, `lorePageBySlug`, `lorePages`, `WORLD_REALMS`, `playLandingBySlug`, `PLAY_LANDINGS`, `ImageResponse` from `next/og`.
- Produces:

```ts
export interface OgCardData {
  title: string
  subtitle: string
  badge: string
}
export const OG_TITLE_MAX = 72
export const OG_SUBTITLE_MAX = 140
export function getWorldOgCardData(slug: string): OgCardData
export function getPlayOgCardData(slug: string): OgCardData
```

- [ ] **Step 1: Write the failing test**

Create `tests/seo/og-card-data.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { lorePages } from "@/lib/world/lore-pages"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { getPlayOgCardData, getWorldOgCardData, OG_SUBTITLE_MAX, OG_TITLE_MAX } from "@/lib/seo/og-card-data"

const banned = /mature|adult|nsfw|18\+|21\+/i

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("og card data", () => {
  it("describes a realm without throwing", () => {
    const card = getWorldOgCardData("sunken-court")
    expect(card.title).toBe("The Sunken Court")
    expect(card.badge).toBe("Realm")
    expect(card.subtitle).toBe(
      "A tide-flooded palace in Llerivalen, where masked clerks keep a dripping ledger and the lamps gutter at every stair.",
    )
    expect(getWorldOgCardData("  ashen-frontier  ").title).toBe("The Ashen Frontier")
  })

  it("describes lore after realms, including the mystery", () => {
    expect(getWorldOgCardData("hollow-crown")).toMatchObject({
      title: "The Hollow Crown",
      badge: "Mystery",
    })
    expect(getWorldOgCardData("llerivalen").badge).toBe("Realm")
    expect(getWorldOgCardData("llerivalen").title).toBe("Llerivalen")
    expect(getWorldOgCardData("crown").badge).toBe("Faction")
    const companion = lorePages().find((page) => page.kind === "companion")
    expect(companion).toBeTruthy()
    expect(getWorldOgCardData(companion!.slug).badge).toBe("Companion")
    expect(getWorldOgCardData(companion!.slug).title).toBe(companion!.title)
  })

  it("falls back for an unknown world slug", () => {
    const fallback = {
      title: "Eldoria",
      subtitle: "A free fantasy story where you are the hero. Make a choice. Roll the dice.",
      badge: "Living realms",
    }
    expect(getWorldOgCardData("no-such-realm")).toEqual(fallback)
    expect(getWorldOgCardData("")).toEqual(fallback)
    expect(getWorldOgCardData("   ")).toEqual(fallback)
    expect(getWorldOgCardData(undefined as unknown as string)).toEqual(fallback)
  })

  it("uses the play heading and a fixed badge", () => {
    expect(getPlayOgCardData("fantasy-romance")).toMatchObject({
      title: "A fantasy romance you play",
      badge: "Fantasy romance",
    })
    expect(getPlayOgCardData("solo-rpg").badge).toBe("Solo RPG")
    expect(getPlayOgCardData("gothic-romance").badge).toBe("Gothic romance")
    expect(getPlayOgCardData("cozy-fantasy").badge).toBe("Cozy fantasy")
    expect(getPlayOgCardData("dark-fantasy").badge).toBe("Dark fantasy")
    expect(getPlayOgCardData("coop-rpg").badge).toBe("Co-op RPG")
    expect(getPlayOgCardData("gothic-romance").title).toBe("A gothic romance you can play tonight")
    expect(getPlayOgCardData("  cozy-fantasy  ").title).toBe("A cozy fantasy RPG by the fire")
  })

  it("falls back for an unknown play slug", () => {
    const fallback = {
      title: "Play Eldoria",
      subtitle: "A free fantasy story in your browser. Make a choice. Roll the dice.",
      badge: "Play free",
    }
    expect(getPlayOgCardData("nope")).toEqual(fallback)
    expect(getPlayOgCardData("")).toEqual(fallback)
  })

  it("clamps long lines and stays PG-13 for every public slug", () => {
    for (const realm of WORLD_REALMS) {
      const card = getWorldOgCardData(realm.slug)
      expect(card.title.length).toBeLessThanOrEqual(OG_TITLE_MAX)
      expect(card.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    for (const page of lorePages()) {
      const card = getWorldOgCardData(page.slug)
      expect(card.title.length).toBeGreaterThan(0)
      expect(card.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    for (const page of PLAY_LANDINGS) {
      const card = getPlayOgCardData(page.slug)
      expect(card.title).toBe(page.heading)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    const long = getWorldOgCardData("hollow-crown")
    expect(long.subtitle.endsWith("…")).toBe(true)
    expect(long.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
  })

  it("paints cards with ImageResponse and does not fetch", () => {
    for (const rel of ["app/world/[slug]/opengraph-image.tsx", "app/play/[slug]/opengraph-image.tsx"]) {
      const source = read(rel)
      expect(source).toMatch(/from "next\/og"/)
      expect(source).toMatch(/width: 1200/)
      expect(source).toMatch(/height: 630/)
      expect(source).toMatch(/image\/png/)
      expect(source).toMatch(/params: Promise<\{ slug: string \}>/)
      expect(source).toMatch(/await params/)
      expect(source).toMatch(/ELDORIA/)
      expect(source).toMatch(/linear-gradient\(160deg, #0d0d14/)
      expect(source).toMatch(/#e4c27a/)
      expect(source).toMatch(/#f4efe4/)
      expect(source).not.toMatch(/fetch\(|fonts:|https?:\/\//)
      expect(source).not.toMatch(banned)
      expect(source).not.toMatch(/generateImageMetadata|notFound\(/)
    }
    expect(read("app/world/[slug]/opengraph-image.tsx")).toMatch(/getWorldOgCardData/)
    expect(read("app/play/[slug]/opengraph-image.tsx")).toMatch(/getPlayOgCardData/)
    expect(read("app/world/[slug]/opengraph-image.tsx")).toMatch(/export const alt = "Eldoria world"/)
    expect(read("app/play/[slug]/opengraph-image.tsx")).toMatch(/export const alt = "Play an Eldoria story"/)
    const data = read("lib/seo/og-card-data.ts")
    expect(data).not.toMatch(/formatAppearance|lookVibe|character-meta/)
    expect(data).not.toMatch(banned)
  })
})
```

In `tests/lib/copy-lint.test.ts`, add these five strings to the `PUBLIC_MARKETING_SURFACES` array (portal is already listed):

```ts
    "lib/seo/og-card-data.ts",
    "app/world/[slug]/opengraph-image.tsx",
    "app/play/[slug]/opengraph-image.tsx",
    "lib/affiliates/promo-kit.ts",
    "components/affiliates/promo-kit-card.tsx",
```

Add this test immediately before the test named `keeps unrendered portrait age anchors`:

```ts
  it("keeps wave 19 OG cards free of banned wording", () => {
    const files = [
      "lib/seo/og-card-data.ts",
      "app/world/[slug]/opengraph-image.tsx",
      "app/play/[slug]/opengraph-image.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
    expect(read("lib/seo/og-card-data.ts")).not.toMatch(/formatAppearance|lookVibe|character-meta/)
  })
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/seo/og-card-data.test.ts tests/lib/copy-lint.test.ts`

Expected: FAIL because `lib/seo/og-card-data.ts` does not exist.

- [ ] **Step 3: Write the implementation**

Create `lib/seo/og-card-data.ts`:

```ts
import { playLandingBySlug } from "@/lib/seo/play-landings"
import { worldRealmBySlug } from "@/lib/seo/world-realms"
import { lorePageBySlug, type LoreKind } from "@/lib/world/lore-pages"

export interface OgCardData {
  title: string
  subtitle: string
  badge: string
}

export const OG_TITLE_MAX = 72
export const OG_SUBTITLE_MAX = 140

const WORLD_FALLBACK: OgCardData = {
  title: "Eldoria",
  subtitle: "A free fantasy story where you are the hero. Make a choice. Roll the dice.",
  badge: "Living realms",
}

const PLAY_FALLBACK: OgCardData = {
  title: "Play Eldoria",
  subtitle: "A free fantasy story in your browser. Make a choice. Roll the dice.",
  badge: "Play free",
}

const LORE_BADGE: Record<LoreKind, string> = {
  mystery: "Mystery",
  region: "Realm",
  faction: "Faction",
  companion: "Companion",
}

const PLAY_BADGE: Record<string, string> = {
  "fantasy-romance": "Fantasy romance",
  "solo-rpg": "Solo RPG",
  "gothic-romance": "Gothic romance",
  "cozy-fantasy": "Cozy fantasy",
  "dark-fantasy": "Dark fantasy",
  "coop-rpg": "Co-op RPG",
}

function clampLine(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1).trimEnd()}…`
}

function slugKey(slug: string): string {
  return typeof slug === "string" ? slug.trim() : ""
}

export function getWorldOgCardData(slug: string): OgCardData {
  try {
    const key = slugKey(slug)
    if (!key) return WORLD_FALLBACK
    const realm = worldRealmBySlug(key)
    if (realm) {
      return {
        title: clampLine(realm.title, OG_TITLE_MAX) || WORLD_FALLBACK.title,
        subtitle: clampLine(realm.summary, OG_SUBTITLE_MAX) || WORLD_FALLBACK.subtitle,
        badge: "Realm",
      }
    }
    const lore = lorePageBySlug(key)
    if (!lore) return WORLD_FALLBACK
    return {
      title: clampLine(lore.title, OG_TITLE_MAX) || WORLD_FALLBACK.title,
      subtitle: clampLine(lore.summary, OG_SUBTITLE_MAX) || WORLD_FALLBACK.subtitle,
      badge: LORE_BADGE[lore.kind] ?? "Lore",
    }
  } catch {
    return WORLD_FALLBACK
  }
}

export function getPlayOgCardData(slug: string): OgCardData {
  try {
    const key = slugKey(slug)
    if (!key) return PLAY_FALLBACK
    const page = playLandingBySlug(key)
    if (!page) return PLAY_FALLBACK
    return {
      title: clampLine(page.heading, OG_TITLE_MAX) || PLAY_FALLBACK.title,
      subtitle: clampLine(page.lede, OG_SUBTITLE_MAX) || PLAY_FALLBACK.subtitle,
      badge: PLAY_BADGE[page.slug] ?? "Play",
    }
  } catch {
    return PLAY_FALLBACK
  }
}
```

Create `app/world/[slug]/opengraph-image.tsx` and `app/play/[slug]/opengraph-image.tsx` with the same `OgCard` function body. World file:

```tsx
import { ImageResponse } from "next/og"
import { getWorldOgCardData, type OgCardData } from "@/lib/seo/og-card-data"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { lorePages } from "@/lib/world/lore-pages"

export const alt = "Eldoria world"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return [
    ...lorePages().map((page) => ({ slug: page.slug })),
    ...WORLD_REALMS.map((realm) => ({ slug: realm.slug })),
  ]
}

function OgCard({ card }: { card: OgCardData }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background: "linear-gradient(160deg, #0d0d14 0%, #1a1428 52%, #0d0d14 100%)",
        padding: "72px",
      }}
    >
      <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#e4c27a" }}>ELDORIA</div>
      <div style={{ display: "flex", marginTop: 28 }}>
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: 2,
            color: "#e4c27a",
            border: "2px solid #e4c27a",
            padding: "8px 16px",
            borderRadius: 999,
          }}
        >
          {card.badge}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 64,
          color: "#f4efe4",
          marginTop: 28,
          lineHeight: 1.15,
        }}
      >
        {card.title}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 28,
          color: "#f4efe4",
          marginTop: 24,
          maxWidth: 900,
          lineHeight: 1.35,
        }}
      >
        {card.subtitle}
      </div>
    </div>
  )
}

export default async function WorldOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const card = getWorldOgCardData(slug)
  return new ImageResponse(<OgCard card={card} />, { ...size })
}
```

Play file: same `OgCard`, these differences only.

```tsx
import { ImageResponse } from "next/og"
import { getPlayOgCardData, type OgCardData } from "@/lib/seo/og-card-data"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"

export const alt = "Play an Eldoria story"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return PLAY_LANDINGS.map((page) => ({ slug: page.slug }))
}

export default async function PlayOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const card = getPlayOgCardData(slug)
  return new ImageResponse(<OgCard card={card} />, { ...size })
}
```

Paste the same `OgCard` function between the imports and the default export. Do not add `fonts`, `fetch`, or `runtime`.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/seo/og-card-data.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/og-card-data.ts app/world/\[slug\]/opengraph-image.tsx app/play/\[slug\]/opengraph-image.tsx tests/seo/og-card-data.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add PG-13 Open Graph cards for world and play pages"
```

---

### Task 2: Affiliate promo kit and illustrative earnings estimate

**Files:**
- Create: `lib/affiliates/promo-kit.ts`
- Create: `components/affiliates/promo-kit-card.tsx`
- Modify: `components/affiliates/portal.tsx`
- Modify: `tests/lib/copy-lint.test.ts` (add the promo `it` below; the surface list already names these paths)
- Test: `tests/affiliates/promo-kit.test.ts`
- Test: `tests/affiliates/promo-kit-markup.test.ts`

**Interfaces:**
- Consumes: `OgCardData` is not used here. Consumes `DEFAULT_COMMISSION_RATE_BPS`, `HOLDBACK_DAYS`, `PLANS`, `FEATURED_PLAN_ID`, `worstCaseMonthlyAiUsd`, `estimateStripeFeeCents`, `formatUsdFromCents`, `AffiliateDashboard.referralPath`.
- Produces:

```ts
export const AFFILIATE_PROMO_DISCLOSURE: string
export const AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS = 500
export const AFFILIATE_ESTIMATE_SLIDER_MAX = 100
export const AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS = 10

export type AffiliatePromoChannel = "x" | "tiktok" | "community" | "youtube"
export interface AffiliatePromoTemplate {
  id: AffiliatePromoChannel
  label: string
  text: string
}
export function buildAffiliatePromoTemplates(referralUrl: string): AffiliatePromoTemplate[]

export interface AffiliateEarningsEstimate {
  planId: "basic" | "medium" | "advanced" | "max" | null
  planName: string
  subscribers: number
  priceCents: number
  commissionCents: number
  rateBps: number
}
export function estimateMonthlyAffiliateEarnings(
  subscribers: number,
  planId: string,
): AffiliateEarningsEstimate
```

- [ ] **Step 1: Write the failing test**

Create `tests/affiliates/promo-kit.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import {
  AFFILIATE_PROMO_DISCLOSURE,
  buildAffiliatePromoTemplates,
  estimateMonthlyAffiliateEarnings,
} from "@/lib/affiliates/promo-kit"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan } from "@/lib/billing/plans"

const banned = /mature|adult|nsfw|18\+|21\+/i
const url = "https://eldoria.app/r/mira-1"

function expectedPerSubscriber(planId: "basic" | "medium" | "advanced" | "max"): number {
  const plan = getPlan(planId)!
  const priceCents = Math.round(plan.priceUsd * 100)
  const aiCents = Math.round(
    worstCaseMonthlyAiUsd({
      aiTurnsPerMonth: plan.aiTurnsPerMonth,
      sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
      portraitsPerMonth: plan.limits.portraitsPerMonth,
    }) * 100,
  )
  const net = priceCents - estimateStripeFeeCents(priceCents) - aiCents
  return Math.floor((Math.max(0, net) * DEFAULT_COMMISSION_RATE_BPS) / 10000)
}

describe("affiliate promo kit", () => {
  it("builds four PG-13 templates with the exact referral url", () => {
    const templates = buildAffiliatePromoTemplates(`  ${url}  `)
    expect(templates.map((t) => t.id)).toEqual(["x", "tiktok", "community", "youtube"])
    expect(templates.map((t) => t.label)).toEqual([
      "X / Twitter",
      "TikTok / Reels",
      "Discord / Reddit",
      "YouTube description",
    ])
    for (const template of templates) {
      expect(template.text.split(url).length - 1).toBe(1)
      expect(template.text).toContain(AFFILIATE_PROMO_DISCLOSURE)
      expect(template.text).not.toMatch(banned)
      expect(template.text).not.toMatch(/\$\d/)
    }
    expect(AFFILIATE_PROMO_DISCLOSURE).toBe(
      "I earn a commission if you subscribe to Eldoria through my link.",
    )
  })

  it("does not invent a referral code when the url is empty", () => {
    const templates = buildAffiliatePromoTemplates("   ")
    expect(templates).toHaveLength(4)
    expect(templates.map((template) => template.text).join("\n")).not.toMatch(/\/r\/[a-z0-9]/)
  })

  it("estimates 25% of net after fees and full-allowance AI cost", () => {
    expect(getPlan("basic")!.priceUsd).toBe(22)
    expect(getPlan("basic")!.name).toBe("Adventurer")
    expect(getPlan("medium")!.priceUsd).toBe(45)
    expect(getPlan("advanced")!.priceUsd).toBe(72)
    expect(getPlan("max")!.priceUsd).toBe(120)
    expect(estimateMonthlyAffiliateEarnings(1, "basic")).toMatchObject({
      planId: "basic",
      planName: "Adventurer",
      subscribers: 1,
      priceCents: 2200,
      commissionCents: 455,
      rateBps: 2500,
    })
    expect(estimateMonthlyAffiliateEarnings(1, "medium").commissionCents).toBe(900)
    expect(estimateMonthlyAffiliateEarnings(1, "advanced").commissionCents).toBe(1435)
    expect(estimateMonthlyAffiliateEarnings(1, "max").commissionCents).toBe(2430)
    expect(estimateMonthlyAffiliateEarnings(2, "basic").commissionCents).toBe(910)
    expect(estimateMonthlyAffiliateEarnings(1, "basic").commissionCents).toBe(expectedPerSubscriber("basic"))
    expect(estimateMonthlyAffiliateEarnings(1, "medium").commissionCents).toBe(expectedPerSubscriber("medium"))
    const one = estimateMonthlyAffiliateEarnings(1, "hero" as string)
    expect(one.planId).toBeNull()
    expect(one.commissionCents).toBe(0)
  })

  it("rejects annual ids, junk counts, and the subscriber cap", () => {
    expect(estimateMonthlyAffiliateEarnings(3, "basic_annual").commissionCents).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(0, "medium").commissionCents).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(-4, "medium").subscribers).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(Number.NaN, "medium").subscribers).toBe(0)
    expect(estimateMonthlyAffiliateEarnings(1.9, "basic").subscribers).toBe(1)
    expect(estimateMonthlyAffiliateEarnings(1.9, "basic").commissionCents).toBe(455)
    const capped = estimateMonthlyAffiliateEarnings(10000, "basic")
    expect(capped.subscribers).toBe(500)
    expect(capped.commissionCents).toBe(455 * 500)
    expect(estimateMonthlyAffiliateEarnings(0, "basic").priceCents).toBe(2200)
    expect(estimateMonthlyAffiliateEarnings(0, "basic").planName).toBe("Adventurer")
  })
})
```

Create `tests/affiliates/promo-kit-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("affiliate promo kit markup", () => {
  it("uses 44px native controls and does not call the network", () => {
    const card = read("components/affiliates/promo-kit-card.tsx")
    expect(card).toMatch(/min-h-\[44px\]/)
    expect(card).toMatch(/type="range"/)
    expect(card).toMatch(/text-base/)
    expect(card).toMatch(/AbortError/)
    expect(card).toMatch(/navigator\.share/)
    expect(card).toMatch(/Copied/)
    expect(card).toMatch(/clearTimeout/)
    expect(card).toMatch(/Illustrative estimate/)
    expect(card).toMatch(/Not a guarantee/)
    expect(card).toMatch(/DEFAULT_COMMISSION_RATE_BPS/)
    expect(card).toMatch(/overflow-x-hidden/)
    expect(card).toMatch(/whitespace-pre-wrap/)
    expect(card).not.toMatch(/whitespace-nowrap|min-w-\[640px\]|md:text-sm|position:\s*fixed|\bfixed\b/)
    expect(card).not.toMatch(/@\/components\/ui\/(button|input)/)
    expect(card).not.toMatch(/fetch\(|\/api\/tts/)
    expect(card).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const kit = read("lib/affiliates/promo-kit.ts")
    expect(kit).not.toMatch(/fetch\(|\/api\/tts|stripe-prices|stripe-client/)
    expect(kit).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
  })

  it("mounts the kit only on the signed-in dashboard", () => {
    const portal = read("components/affiliates/portal.tsx")
    expect(portal).toMatch(/AFFILIATE_PROMO_DISCLOSURE/)
    expect(portal).not.toMatch(/const FTC_DISCLOSURE/)
    expect(portal).toMatch(/<PromoKitCard referralUrl=\{dash\.referralPath\} \/>/)
    const applyStart = portal.indexOf("function ApplyView")
    const dashStart = portal.indexOf("function DashboardView")
    expect(applyStart).toBeGreaterThan(-1)
    expect(dashStart).toBeGreaterThan(applyStart)
    expect(portal.slice(applyStart, dashStart)).not.toMatch(/PromoKitCard/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/affiliates/promo-kit.test.ts tests/affiliates/promo-kit-markup.test.ts`

Expected: FAIL because `lib/affiliates/promo-kit.ts` does not exist.

- [ ] **Step 3: Write the implementation**

Create `lib/affiliates/promo-kit.ts`:

```ts
import { DEFAULT_COMMISSION_RATE_BPS } from "@/lib/affiliates/constants"
import { worstCaseMonthlyAiUsd } from "@/lib/billing/cost"
import { estimateStripeFeeCents } from "@/lib/billing/net-profit"
import { getPlan, type TierId } from "@/lib/billing/plans"

export const AFFILIATE_PROMO_DISCLOSURE =
  "I earn a commission if you subscribe to Eldoria through my link."

export const AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS = 500
export const AFFILIATE_ESTIMATE_SLIDER_MAX = 100
export const AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS = 10

export type AffiliatePromoChannel = "x" | "tiktok" | "community" | "youtube"

export interface AffiliatePromoTemplate {
  id: AffiliatePromoChannel
  label: string
  text: string
}

export interface AffiliateEarningsEstimate {
  planId: TierId | null
  planName: string
  subscribers: number
  priceCents: number
  commissionCents: number
  rateBps: number
}

const MONTHLY_PLAN_IDS: readonly TierId[] = ["basic", "medium", "advanced", "max"]

function isMonthlyPlanId(planId: string): planId is TierId {
  return (MONTHLY_PLAN_IDS as readonly string[]).includes(planId)
}

function clampSubscribers(value: number): number {
  if (!Number.isFinite(value)) return 0
  const whole = Math.floor(value)
  if (whole <= 0) return 0
  return Math.min(whole, AFFILIATE_ESTIMATE_MAX_SUBSCRIBERS)
}

export function buildAffiliatePromoTemplates(referralUrl: string): AffiliatePromoTemplate[] {
  const url = typeof referralUrl === "string" ? referralUrl.trim() : ""
  const disclosure = AFFILIATE_PROMO_DISCLOSURE
  return [
    {
      id: "x",
      label: "X / Twitter",
      text: `Play Eldoria, a free fantasy RPG in your browser. You are the hero. Make a choice. Roll the dice.\n\n${url}\n\n${disclosure}`,
    },
    {
      id: "tiktok",
      label: "TikTok / Reels",
      text: `A free fantasy RPG you play in the browser. No download. You make the choice, the dice decide the rest.\n\nPlay Eldoria: ${url}\n\n#Eldoria #FantasyRPG #BrowserGame\n\n${disclosure}`,
    },
    {
      id: "community",
      label: "Discord / Reddit",
      text: `I have been playing Eldoria, a free fantasy RPG that runs in the browser. You are the hero, you make choices, and the dice change the scene.\n\nHere is my link: ${url}\n\n${disclosure}`,
    },
    {
      id: "youtube",
      label: "YouTube description",
      text: `Play Eldoria, a free fantasy RPG in your browser: ${url}\n\nYou are the hero. Make a choice. Roll the dice. Nothing to install.\n\n${disclosure}`,
    },
  ]
}

export function estimateMonthlyAffiliateEarnings(
  subscribers: number,
  planId: string,
): AffiliateEarningsEstimate {
  const count = clampSubscribers(subscribers)
  const empty: AffiliateEarningsEstimate = {
    planId: null,
    planName: "",
    subscribers: count,
    priceCents: 0,
    commissionCents: 0,
    rateBps: DEFAULT_COMMISSION_RATE_BPS,
  }
  if (!isMonthlyPlanId(planId)) return empty
  const plan = getPlan(planId)
  if (!plan || plan.id !== planId) return empty
  const priceCents = Math.round(plan.priceUsd * 100)
  if (count === 0) {
    return {
      planId: plan.id,
      planName: plan.name,
      subscribers: 0,
      priceCents,
      commissionCents: 0,
      rateBps: DEFAULT_COMMISSION_RATE_BPS,
    }
  }
  const stripeFeeCents = estimateStripeFeeCents(priceCents)
  const aiCents = Math.round(
    worstCaseMonthlyAiUsd({
      aiTurnsPerMonth: plan.aiTurnsPerMonth,
      sceneImagesPerMonth: plan.limits.sceneImagesPerMonth,
      portraitsPerMonth: plan.limits.portraitsPerMonth,
    }) * 100,
  )
  const netCents = priceCents - stripeFeeCents - aiCents
  const perSubscriber = Math.floor((Math.max(0, netCents) * DEFAULT_COMMISSION_RATE_BPS) / 10000)
  return {
    planId: plan.id,
    planName: plan.name,
    subscribers: count,
    priceCents,
    commissionCents: perSubscriber * count,
    rateBps: DEFAULT_COMMISSION_RATE_BPS,
  }
}
```

Create `components/affiliates/promo-kit-card.tsx`:

```tsx
"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { DEFAULT_COMMISSION_RATE_BPS, HOLDBACK_DAYS } from "@/lib/affiliates/constants"
import { formatUsdFromCents } from "@/lib/affiliates/format"
import {
  AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS,
  AFFILIATE_ESTIMATE_SLIDER_MAX,
  buildAffiliatePromoTemplates,
  estimateMonthlyAffiliateEarnings,
} from "@/lib/affiliates/promo-kit"
import { FEATURED_PLAN_ID, PLANS } from "@/lib/billing/plans"

export function PromoKitCard({ referralUrl }: { referralUrl: string }) {
  const templates = useMemo(() => buildAffiliatePromoTemplates(referralUrl), [referralUrl])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [canShare, setCanShare] = useState(false)
  const [subscribers, setSubscribers] = useState(AFFILIATE_ESTIMATE_DEFAULT_SUBSCRIBERS)
  const [planId, setPlanId] = useState<string>(FEATURED_PLAN_ID)
  const timer = useRef<number | null>(null)
  const estimate = estimateMonthlyAffiliateEarnings(subscribers, planId)
  const ratePercent = DEFAULT_COMMISSION_RATE_BPS / 100

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function")
    return () => {
      if (timer.current != null) window.clearTimeout(timer.current)
    }
  }, [])

  async function copyTemplate(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    setCopiedId(id)
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopiedId(null), 2000)
  }

  async function shareFirst() {
    if (!canShare) return
    const text = templates[0]?.text ?? referralUrl
    try {
      await navigator.share({ text })
    } catch (error) {
      const name =
        error && typeof error === "object" && "name" in error ? String((error as { name: string }).name) : ""
      if (name === "AbortError") return
    }
  }

  return (
    <section className="panel-ornate p-4 space-y-4 min-w-0 max-w-full overflow-x-hidden">
      <h2 className="font-display text-lg text-gilt">Creator promo kit</h2>
      <div className="space-y-3 min-w-0">
        {templates.map((template) => (
          <div key={template.id} className="space-y-2 min-w-0">
            <p className="text-sm text-muted-foreground">{template.label}</p>
            <p className="text-base whitespace-pre-wrap break-words min-w-0">{template.text}</p>
            <button
              type="button"
              className="inline-flex w-full sm:w-auto min-h-[44px] max-w-full items-center justify-center rounded-md border border-primary/30 px-3 text-base"
              onClick={() => void copyTemplate(template.id, template.text)}
            >
              {copiedId === template.id ? "Copied" : `Copy ${template.label}`}
            </button>
          </div>
        ))}
      </div>
      {canShare ? (
        <button
          type="button"
          className="inline-flex w-full min-h-[44px] items-center justify-center rounded-md border border-primary/30 px-3 text-base"
          onClick={() => void shareFirst()}
        >
          Share
        </button>
      ) : null}
      <div className="space-y-3 min-w-0 border-t border-primary/15 pt-4">
        <label className="block space-y-1 min-w-0" htmlFor="affiliate-plan">
          <span className="text-base">Plan</span>
          <select
            id="affiliate-plan"
            className="w-full min-h-[44px] text-base rounded-md border border-primary/20 bg-background px-3"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
          >
            {PLANS.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} · ${plan.priceUsd}/mo
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1 min-w-0" htmlFor="affiliate-subscribers">
          <span className="text-base">Paying subscribers</span>
          <span className="ml-2 text-base tabular-nums">{subscribers}</span>
          <input
            id="affiliate-subscribers"
            type="range"
            min={0}
            max={AFFILIATE_ESTIMATE_SLIDER_MAX}
            step={1}
            value={subscribers}
            aria-label="Paying subscribers"
            className="w-full min-h-[44px] text-base"
            onChange={(event) => setSubscribers(Number.parseInt(event.target.value, 10) || 0)}
          />
        </label>
        <p className="text-base break-words">
          Illustrative estimate: {formatUsdFromCents(estimate.commissionCents)} per month
        </p>
        <p className="text-sm text-muted-foreground break-words">
          {ratePercent}% of net profit after card fees and AI costs, if {subscribers} paying{" "}
          {estimate.planName || "plan"} subscribers use their full monthly allowance. Not a guarantee.
          Statements use that month&apos;s payments, refunds, and AI cost, then a {HOLDBACK_DAYS}-day hold.
        </p>
      </div>
    </section>
  )
}
```

In `components/affiliates/portal.tsx`:

- Add imports:

```tsx
import { AFFILIATE_PROMO_DISCLOSURE } from "@/lib/affiliates/promo-kit"
import { PromoKitCard } from "@/components/affiliates/promo-kit-card"
```

- Delete `const FTC_DISCLOSURE = "I earn a commission if you subscribe to Eldoria through my link."`
- Replace every remaining `FTC_DISCLOSURE` identifier with `AFFILIATE_PROMO_DISCLOSURE`.
- Inside `DashboardView`, immediately after the campaign-link button (`Copy campaign link`) and before the disclosure `panel-ornate` block, add:

```tsx
      <PromoKitCard referralUrl={dash.referralPath} />
```

Do not mount it in `ApplyView` or `StatusView`.

In `tests/lib/copy-lint.test.ts`, immediately after the Task 1 test `keeps wave 19 OG cards free of banned wording`, add:

```ts
  it("keeps wave 19 affiliate promo copy free of banned wording", () => {
    const files = [
      "lib/affiliates/promo-kit.ts",
      "components/affiliates/promo-kit-card.tsx",
      "components/affiliates/portal.tsx",
    ]
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(banned)
    }
  })
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/affiliates/promo-kit.test.ts tests/affiliates/promo-kit-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The 455 / 900 / 1435 / 2430 pins match decision 8. If a pin fails, fix the formula in `estimateMonthlyAffiliateEarnings`. Do not edit the catalog or the fee helper.

- [ ] **Step 5: Commit**

```bash
git add lib/affiliates/promo-kit.ts components/affiliates/promo-kit-card.tsx components/affiliates/portal.tsx tests/affiliates/promo-kit.test.ts tests/affiliates/promo-kit-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: add affiliate promo templates and an illustrative earnings estimate"
```

---

### Task 3: $0 browser read-aloud on DM narration

**Files:**
- Create: `lib/audio/browser-tts.ts`
- Create: `components/hud/read-aloud-button.tsx`
- Modify: `components/hud/narration-panel.tsx`
- Modify: `hooks/useTTS.ts` (the `utterance.onerror` handler only)
- Test: `tests/audio/browser-tts.test.ts`
- Test: `tests/audio/browser-tts-markup.test.ts`

**Interfaces:**
- Consumes: `decodeNarrationMessage`. Does not consume `useTTS`. The button does not read `enableVoice`.
- Produces:

```ts
export interface NarrationSpeechCallbacks {
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}
export interface SpeakNarrationOptions extends NarrationSpeechCallbacks {
  turnId?: string
}
export function isBrowserTtsSupported(): boolean
export function sanitizeNarrationForSpeech(text: string): string
export function speakNarration(text: string, options?: SpeakNarrationOptions): boolean
export function stopNarration(): void
export function stopNarrationTurn(turnId: string): void
export function activeNarrationTurnId(): string | null
```

`ReadAloudButton` props: `{ text: string; turnId: string }`.

- [ ] **Step 1: Write the failing test**

Create `tests/audio/browser-tts.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  activeNarrationTurnId,
  isBrowserTtsSupported,
  sanitizeNarrationForSpeech,
  speakNarration,
  stopNarration,
  stopNarrationTurn,
} from "@/lib/audio/browser-tts"

class FakeUtterance {
  text: string
  lang = ""
  rate = 1
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: ((event: { error?: string; utterance?: FakeUtterance }) => void) | null = null
  constructor(text: string) {
    this.text = text
  }
}

function installSpeech() {
  const spoken: string[] = []
  let current: FakeUtterance | null = null
  const synth = {
    speaking: false,
    paused: false,
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(() => {
      const utterance = current
      current = null
      synth.speaking = false
      utterance?.onerror?.({ error: "interrupted", utterance })
    }),
    speak: vi.fn((utterance: FakeUtterance) => {
      current = utterance
      synth.speaking = true
      spoken.push(utterance.text)
      utterance.onstart?.()
    }),
  }
  vi.stubGlobal("window", { speechSynthesis: synth, SpeechSynthesisUtterance: FakeUtterance })
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance)
  return { spoken, synth }
}

afterEach(() => {
  stopNarration()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("browser tts", () => {
  it("is unsupported when window is missing", () => {
    expect(isBrowserTtsSupported()).toBe(false)
    expect(speakNarration("Hello")).toBe(false)
  })

  it("strips markdown, brackets, dice marks, and choice payloads", () => {
    const raw = '**Watch** the *stairs*. A note [hidden] remains.\nRoll 🎲 1d20+4 to pass.\n__choices__:["Leap"]'
    expect(sanitizeNarrationForSpeech(raw)).toBe("Watch the stairs. A note remains. Roll to pass.")
    expect(sanitizeNarrationForSpeech("```\nhidden\n``` Keep this.")).toBe("Keep this.")
    expect(sanitizeNarrationForSpeech("See [the gate](https://example.test) ahead.")).toBe(
      "See the gate ahead.",
    )
    expect(sanitizeNarrationForSpeech("   ")).toBe("")
  })

  it("speaks sanitized text and stops on a second call for that turn", () => {
    const { spoken, synth } = installSpeech()
    const events: string[] = []
    expect(
      speakNarration("**Hello** there", {
        turnId: "turn-a",
        onStart: () => events.push("start"),
        onEnd: () => events.push("end"),
        onError: () => events.push("error"),
      }),
    ).toBe(true)
    expect(spoken).toEqual(["Hello there"])
    expect(events).toEqual(["start"])
    expect(activeNarrationTurnId()).toBe("turn-a")
    stopNarrationTurn("turn-b")
    expect(synth.cancel).not.toHaveBeenCalled()
    stopNarrationTurn("turn-a")
    expect(synth.cancel).toHaveBeenCalledOnce()
    expect(events).toEqual(["start", "end"])
    expect(activeNarrationTurnId()).toBeNull()
  })

  it("lets a new turn replace the previous one", () => {
    installSpeech()
    const first: string[] = []
    const second: string[] = []
    speakNarration("First line", { turnId: "a", onEnd: () => first.push("end") })
    speakNarration("Second line", { turnId: "b", onStart: () => second.push("start") })
    expect(first).toEqual(["end"])
    expect(second).toEqual(["start"])
    expect(activeNarrationTurnId()).toBe("b")
  })

  it("treats a real speech error as onError and keeps the iPhone resume interval", () => {
    vi.useFakeTimers()
    const { synth } = installSpeech()
    const events: string[] = []
    speakNarration("A long page", {
      turnId: "long",
      onError: () => events.push("error"),
      onEnd: () => events.push("end"),
    })
    vi.advanceTimersByTime(10000)
    expect(synth.pause).toHaveBeenCalled()
    expect(synth.resume).toHaveBeenCalled()
    const utterance = synth.speak.mock.calls[0][0] as FakeUtterance
    utterance.onerror?.({ error: "synthesis-failed", utterance })
    expect(events).toEqual(["error"])
    expect(activeNarrationTurnId()).toBeNull()
  })

  it("does not speak empty text and does not cancel the active turn", () => {
    const { synth } = installSpeech()
    speakNarration("Stay", { turnId: "stay" })
    expect(speakNarration("   ", { turnId: "empty" })).toBe(false)
    expect(activeNarrationTurnId()).toBe("stay")
    expect(synth.cancel).not.toHaveBeenCalled()
  })
})
```

Create `tests/audio/browser-tts-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("read aloud markup", () => {
  it("hides the control when speech is missing and never calls server tts", () => {
    const button = read("components/hud/read-aloud-button.tsx")
    expect(button).toMatch(/min-h-\[44px\]/)
    expect(button).toMatch(/text-base/)
    expect(button).toMatch(/type="button"/)
    expect(button).toMatch(/Read aloud/)
    expect(button).toMatch(/Stop reading/)
    expect(button).toMatch(/if \(!supported\) return null/)
    expect(button).toMatch(/isBrowserTtsSupported/)
    expect(button).toMatch(/stopNarrationTurn\(turnId\)/)
    expect(button).not.toMatch(/await /)
    expect(button).not.toMatch(/fetch\(|\/api\/tts/)
    expect(button).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const audio = read("lib/audio/browser-tts.ts")
    expect(audio).not.toMatch(/fetch\(|\/api\/tts/)
    expect(audio).toMatch(/speechSynthesis\.speak/)
    expect(audio).toMatch(/interrupted/)
    expect(audio).toMatch(/canceled/)
    expect(audio).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const hook = read("hooks/useTTS.ts")
    expect(hook).toMatch(/interrupted/)
    expect(hook).toMatch(/canceled/)
    expect(hook).not.toMatch(/\/api\/tts/)
  })

  it("mounts the button on narration rows and keeps Listen", () => {
    const narration = read("components/hud/narration-panel.tsx")
    expect(narration).toMatch(/useTTS/)
    expect(narration).toMatch(/Listen/)
    expect(narration).toMatch(/ReadAloudButton/)
    const block = narration.slice(narration.indexOf("{isNarration && ("))
    expect(block).toMatch(/<ReadAloudButton text=\{displayMessage\} turnId=\{event\.id\} \/>/)
    expect(narration).not.toMatch(/\/api\/tts/)
    expect(narration).toMatch(/overflow-x-hidden/)
  })
})
```

The `speak` mock must keep the spoken utterance available as `synth.speak.mock.calls[0][0]`. `vi.fn` records calls. The cancel mock fires `interrupted` on the utterance it captured. `stopNarration` in `afterEach` must be safe when `window` was unstubbed: call `stopNarration()` before `vi.unstubAllGlobals()`, which the snippet does.

One implementation note for the test `treats a real speech error`: `stopNarration()` in `afterEach` runs while fake timers may still be active. `afterEach` calls `stopNarration` first, then `useRealTimers`. The real-error test must leave `synth.speaking` true until `onerror`, and the keep-alive must call `pause` only when `speaking` is true. Set `synth.speaking = true` inside `speak` (the stub above does).

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/audio/browser-tts.test.ts tests/audio/browser-tts-markup.test.ts`

Expected: FAIL because `lib/audio/browser-tts.ts` does not exist.

- [ ] **Step 3: Write the implementation**

Create `lib/audio/browser-tts.ts`:

```ts
import { decodeNarrationMessage } from "@/lib/game/dm-choices"

export interface NarrationSpeechCallbacks {
  onStart?: () => void
  onEnd?: () => void
  onError?: () => void
}

export interface SpeakNarrationOptions extends NarrationSpeechCallbacks {
  turnId?: string
}

let activeUtterance: SpeechSynthesisUtterance | null = null
let activeTurnId: string | null = null
let activeCallbacks: NarrationSpeechCallbacks | null = null
let keepAlive: ReturnType<typeof setInterval> | null = null

export function isBrowserTtsSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance === "function"
  )
}

export function activeNarrationTurnId(): string | null {
  return activeTurnId
}

export function sanitizeNarrationForSpeech(text: string): string {
  if (typeof text !== "string") return ""
  const narration = decodeNarrationMessage(text).narration
  return narration
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[([^\]]*)\]/g, " ")
    .replace(/🎲/g, " ")
    .replace(/\b\d*d\d+(?:\s*[+-]\s*\d+)?\b/gi, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function clearKeepAlive() {
  if (keepAlive != null) {
    clearInterval(keepAlive)
    keepAlive = null
  }
}

function settle(kind: "end" | "error") {
  const callbacks = activeCallbacks
  clearKeepAlive()
  activeUtterance = null
  activeTurnId = null
  activeCallbacks = null
  if (kind === "end") callbacks?.onEnd?.()
  else callbacks?.onError?.()
}

export function stopNarration(): void {
  const hadUtterance = activeUtterance != null
  settle("end")
  if (!hadUtterance || typeof window === "undefined" || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
}

export function stopNarrationTurn(turnId: string): void {
  if (activeTurnId !== turnId) return
  stopNarration()
}

export function speakNarration(text: string, options?: SpeakNarrationOptions): boolean {
  if (!isBrowserTtsSupported()) return false
  const spoken = sanitizeNarrationForSpeech(text)
  if (!spoken) return false
  const synth = window.speechSynthesis
  if (activeUtterance) {
    settle("end")
    synth.cancel()
  }
  if (synth.paused) synth.resume()

  const utterance = new SpeechSynthesisUtterance(spoken)
  utterance.lang = "en-US"
  utterance.rate = 1
  activeUtterance = utterance
  activeTurnId = options?.turnId ?? null
  activeCallbacks = options ?? null

  utterance.onstart = () => {
    if (activeUtterance !== utterance) return
    options?.onStart?.()
  }
  utterance.onend = () => {
    if (activeUtterance !== utterance) return
    settle("end")
  }
  utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
    if (activeUtterance !== utterance) return
    const reason = event?.error
    if (reason === "interrupted" || reason === "canceled") {
      settle("end")
      return
    }
    settle("error")
  }

  synth.speak(utterance)
  keepAlive = setInterval(() => {
    if (typeof window === "undefined" || !window.speechSynthesis?.speaking) {
      clearKeepAlive()
      return
    }
    window.speechSynthesis.pause()
    window.speechSynthesis.resume()
  }, 10_000)
  return true
}
```

`stopNarration` settles before `cancel`, so the `interrupted` error from `cancel` sees `activeUtterance !== utterance` and does not settle twice. `speakNarration` cancels only when an utterance is already active, then calls `speak` synchronously in that same turn. The first tap of a quiet engine does not call `cancel`, because a same-tick `cancel()` plus `speak()` is dropped by iPhone Safari.

Create `components/hud/read-aloud-button.tsx`:

```tsx
"use client"

import { useEffect, useState } from "react"
import {
  isBrowserTtsSupported,
  sanitizeNarrationForSpeech,
  speakNarration,
  stopNarrationTurn,
} from "@/lib/audio/browser-tts"

export function ReadAloudButton({ text, turnId }: { text: string; turnId: string }) {
  const [supported, setSupported] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    setSupported(isBrowserTtsSupported())
    return () => {
      stopNarrationTurn(turnId)
    }
  }, [turnId])

  if (!supported) return null
  if (!sanitizeNarrationForSpeech(text)) return null

  return (
    <button
      type="button"
      className="inline-flex min-h-[44px] max-w-full items-center rounded-md border border-primary/30 px-3 text-base touch-manipulation"
      aria-pressed={speaking}
      onClick={() => {
        if (speaking) {
          setSpeaking(false)
          stopNarrationTurn(turnId)
          return
        }
        const ok = speakNarration(text, {
          turnId,
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
          onError: () => setSpeaking(false),
        })
        if (ok) setSpeaking(true)
      }}
    >
      {speaking ? "Stop reading" : "Read aloud"}
    </button>
  )
}
```

The markup test forbids the characters `await ` (with a trailing space) in this file. Do not add an async handler.

In `components/hud/narration-panel.tsx`:

- Import `ReadAloudButton` from `@/components/hud/read-aloud-button`.
- Inside the narration block, after the `formatNarration(displayMessage)` wrapper and before `event.dice_data`, add:

```tsx
          <div className="mt-3 min-w-0">
            <ReadAloudButton text={displayMessage} turnId={event.id} />
          </div>
```

Leave the `useTTS` header button, `handleVoiceToggle`, and the `Listen` / `Stop` label in place. Leave `overflow-x-hidden` on the `ScrollArea` className.

In `hooks/useTTS.ts`, replace the `utterance.onerror` assignment with:

```ts
      utterance.onerror = (event) => {
        const reason = event?.error
        if (reason === "interrupted" || reason === "canceled") {
          setIsPlaying(false)
          setIsLoading(false)
          return
        }
        setError("Could not play narration audio.")
        setIsPlaying(false)
        setIsLoading(false)
      }
```

Do not change `speak`, voice picking, or the rate clamp in that hook.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/audio/browser-tts.test.ts tests/audio/browser-tts-markup.test.ts`

Expected: PASS.

The sanitizer expectation is exact: `Watch the stairs. A note remains. Roll to pass.` Bracket contents are removed, not spoken. The dice emoji and a `1d20+4` token are removed, and the words around them stay. `__choices__` is removed by `decodeNarrationMessage` before those replacements. Do not leave `**`, `*`, `[hidden]`, `🎲`, or `__choices__` in the spoken string.

- [ ] **Step 5: Commit**

```bash
git add lib/audio/browser-tts.ts components/hud/read-aloud-button.tsx components/hud/narration-panel.tsx hooks/useTTS.ts tests/audio/browser-tts.test.ts tests/audio/browser-tts-markup.test.ts
git commit -m "feat: add a browser read-aloud button on DM narration"
```

---

### Task 4: Verify the wave

**Files:** none new.

- [ ] **Step 1: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three exit 0. `pnpm build` pre-renders `/world/[slug]` and `/play/[slug]` Open Graph images for the slugs from `generateStaticParams`. A build failure that mentions a font fetch or a network request means a `fonts` array or a `fetch` slipped into an image route. Remove it. Do not lower coverage thresholds to get `pnpm test` green.

- [ ] **Step 2: Scan the new public files**

Run:

```bash
rg -n -i "mature|adult|nsfw|18\\+|21\\+" \
  lib/seo/og-card-data.ts \
  "app/world/[slug]/opengraph-image.tsx" \
  "app/play/[slug]/opengraph-image.tsx" \
  lib/affiliates/promo-kit.ts \
  components/affiliates/promo-kit-card.tsx \
  components/affiliates/portal.tsx \
  lib/audio/browser-tts.ts \
  components/hud/read-aloud-button.tsx
```

Expected: no matches. Also confirm `rg -n "/api/tts" lib/audio components/hud/read-aloud-button.tsx components/affiliates/promo-kit-card.tsx` finds nothing.

- [ ] **Step 3: Commit only if Step 1 or Step 2 forced a fix**

Do not create an empty commit. If the gate required a fix, commit that fix with a message that names the failure.

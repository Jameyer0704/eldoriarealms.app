# Wave 25 — Platform Redesign and Account Gate

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release 1 of the overhaul in `docs/plans/eldoria-overhaul-roadmap.md`. Finish three systems and stop: the Quiet Court design on every surface, a server-side account gate before any play or token spend, and The Thread (a choice the player can read before they tap, a consequence in the next scene, and one safe line waiting when they come back).

**Architecture:** Three batches, one implementation pass. Batch 1 replaces the theme tokens, the two Google fonts, and four small primitives, then each listed surface keeps a single primary action and moves the rest into an existing sheet or a `<details>`. Batch 2 stops `getUserId()` from inserting anonymous users, checks the Better Auth session before any model or image call, and redirects signed-out play entry to `/signup?next=`. Batch 3 teaches the existing DM prompt to stamp each choice with `risk`, `heart`, or `wit`, stores that stamp on `story_memory`, and shows one filtered promise on the return card. No migration. No new paid API. No new LLM call. No new npm dependency.

Quality outranks speed. Do not add a fourth system. Character craft, new places, the 500-item library, and prompt caching are Releases 2–5 in the roadmap. If a surface cannot be made to match the checklist, fix it. Do not ship a rough version and do not widen the release to compensate.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, `next/font/google` (`Fraunces`, `Outfit`), existing Tailwind v4 tokens in `app/globals.css`, existing `components/ui/sheet.tsx`, existing `sanitizeAuthReturnPath` in `lib/auth-return-path.ts`, existing Better Auth `getAuthSession()` in `lib/auth.ts`, Vitest node environment (`tests/**/*.test.ts` only).

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `origin/main` at `cfdcd8b` (`docs: plan the homepage visual redesign (#86)`). Do not add `scripts/025_*.sql`. Do not add a column or a table. Do not add `middleware.ts`.

Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. Dynamic `params` and `searchParams` are already `Promise`s. Do not put `"use client"` on a server page that is currently a server page.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. The visual QA viewports are **390×844** and **1280×800**. Every interactive control uses `min-h-11` (44px) and, when it is icon-only, `min-w-11`. New buttons set `text-base` and `h-auto`. Do not put `whitespace-nowrap` on a label. Do not add `min-w-[640px]`, `md:text-sm`, `maximumScale`, or `userScalable: false`. New sections use `min-w-0 max-w-full overflow-x-hidden` and `break-words`. Page shells use `min-h-[100dvh]`.
- `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. `app/layout.tsx` viewport has `initialScale: 1`, `viewportFit: "cover"`, and no `maximumScale`. Leave that shape. You may change `themeColor` only.
- `.game-composer` already translates by `--ios-keyboard-offset`, and the play shell already uses `h-[var(--app-height,100dvh)]`. Do not remove either. Do not add a second `position: fixed` composer.
- Zero new paid services. Zero new SQL files. Zero new LLM calls. Zero new image-model calls. Do not revive `/api/tts` (it stays HTTP 410, `TTS_CLIENT_ONLY`). Do not import a font that is not in `next/font/google`. Do not add an npm UI kit.
- Public, marketing, SEO, billing, share, and auth copy stays PG-13 fantasy. Those files must not contain the contiguous substrings `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, including comments. The audience (women 18–25) is a design constraint, not a headline. Do not write an age range or "for women" on `/`, `/signup`, `/login`, `/pricing`, `/worlds`, `/world`, `/guides`, `/play`, `/faq`, `/adventures`, affiliates, or the footer. The existing account date-of-birth control stays on `/account` only. Do not add a 21 age. Do not put prompt text, `lookVibe`, `formatAppearance`, or `formatGender` on an image, card, or alt.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). The verification command is `pnpm typecheck && pnpm test && pnpm build`.

## Quality bar

This release merges only when the visual QA table and the playtest checklist in Task 8 both pass. A failing row is a failed release.

- One filled action on screen. Secondary work lives in a sheet. The continue card's button is that action when a tale exists. Do not also render a second continue button in the start section.
- Story titles use Fraunces. UI uses Outfit. Story body uses `.story-prose` at 18px / 1.7.
- The primary button has a press state (`active:scale-[0.98]`). Sheet motion uses `--dur-court`. Under `prefers-reduced-motion`, that duration is 0. Do not add another animation.
- Every new control is a real button or link, at least 44px, with a visible focus ring and an accessible name. Choice names include the lane: "Heart: Ask him to wait."
- Text on the ink background meets WCAG 2.2 AA. If the dusty rose label fails AA, darken the label color. Do not lighten the page into a second theme.
- Public copy is specific and short. No lorem, no "TODO," no second headline that competes with the primary action.
- The return line and the streak card never show a narration excerpt that `quoteShareState` would mark private.

## Locked decisions

1. **One type pairing.** Display and story prose use Fraunces. UI chrome uses Outfit. Remove Cinzel and Crimson Text from `app/layout.tsx`. Do not add a third font.
2. **One accent.** Dusty rose is the only marketing accent. Emerald stays available as `--chart-2` for in-game success numbers. Do not paint marketing cards gold, crimson, and emerald at once. `.dark` must copy the same `:root` values. Today `.dark` snaps the theme back to blue-black; that is the bug this task fixes.
3. **One primary action per screen.** Everything else is a quiet text link or lives inside `DisclosureSheet` / `<details>`. Do not delete the scenario, chronicle, custom-world, or party functions. Hide them.
4. **No new anonymous user.** `getUserId()` returns the Better Auth user id or throws `AuthRequiredError`. It must not call `db.insert`, must not write `eldoria_user_id`, and must not contain `anonymous.eldoria`. `getAnonUserId()` and `claimGuestGames()` stay, so an old guest cookie can still be claimed after sign-up. They are not a play path.
5. **Spend routes return 401 before the model.** The check is `getAuthSession()`, and it runs before `sendPlayerAction`, `streamGameStoryOpening`, `resolvePendingRoll`, `generateText`, `generateOpenRouterImage`, `getOrCreateGeneratedArt`, and `getArtImagePayload`. A missing session does not fall through to `getUserId()`.
6. **Play entry redirects.** `/game/[sessionId]`, `/join/[sessionId]`, and `/adventures` call `redirect(signupRedirect(path))` when there is no session, before any call that would have minted a guest. The return path goes through `sanitizeAuthReturnPath`. After sign-up, `app/auth/continue/page.tsx` already claims guest games and follows `next`. Do not invent a second return-url parser.
7. **Library art cache is not a new call.** `GET /api/art/[assetKey]` may return bytes that `peekGeneratedArt` already stored, with no session. On a cache miss it returns 401 and does not call `getArtImagePayload`, unless the existing `x-eldoria-art-warm` header matches `ART_WARM_SECRET`. Do not put the prompt in the JSON body.
8. **`/api/tts` and `/invite/[code]` are not spend routes.** TTS stays 410. The invite route only sets a cookie and redirects to `/`. Do not add a session check to either.
9. **Homepage tests move with the markup.** Update `tests/marketing/homepage-lobby-markup.test.ts`. Keep `createGameWithEmptyPlayer(...)` inside `components/game-lobby.tsx` so `tests/game/scenario-gallery-markup.test.ts` and `tests/game/daily-chronicle-markup.test.ts` still match. Do not reformat the chronicle call. Do not remove `<SaveStoryBanner` from `components/game-board.tsx` (two markup tests require it). It stays invisible because `shouldShowSaveStoryBanner` is already false when `isGuest` is false.
10. **Server actions cannot emit HTTP 401.** They throw `AuthRequiredError` (`message === "AUTH_REQUIRED"`) before any model call. Pages redirect. Route handlers return 401. Do not rewrite every action's return type into a result object.
11. **The Thread is the only new play system.** Three lanes, shown before the tap: Risk, Heart, Wit. The next narration's first sentence shows the consequence. The return card shows at most one open promise, and only when `quoteShareState` returns `"public"`. One bond word, from affection that already exists. Do not add a pace slider, a heat control, a new meter, or a fourth choice. The prompt grows by a short instruction and one last-stake line, on the order of 150 input tokens, inside `buildDmSystemPrompt`. Do not add a `generateText` call.
12. **When a tale exists, the continue card is the primary action.** Its label is "Continue this tale". The start section does not render a second filled continue button. Signed out, that button's destination is `signupRedirect("/game/" + sessionId)`, not a direct play call.

## Design system (Quiet Court)

Locked values. Copy them. Do not pick a different palette.

| Token | Value | Use |
| --- | --- | --- |
| `--background` | `oklch(0.16 0.02 15)` | Page ink, plum-black |
| `--foreground` | `oklch(0.96 0.012 80)` | Ivory text |
| `--card` | `oklch(0.20 0.022 15)` | The one elevated surface |
| `--card-foreground` | `oklch(0.96 0.012 80)` | |
| `--popover` | `oklch(0.22 0.022 15)` | Sheets and menus |
| `--popover-foreground` | `oklch(0.96 0.012 80)` | |
| `--primary` | `oklch(0.72 0.09 15)` | Dusty rose, the only button fill |
| `--primary-foreground` | `oklch(0.18 0.02 15)` | Label on that fill |
| `--secondary` | `oklch(0.24 0.02 15)` | |
| `--secondary-foreground` | `oklch(0.92 0.012 80)` | |
| `--muted` | `oklch(0.22 0.016 15)` | |
| `--muted-foreground` | `oklch(0.78 0.02 50)` | Secondary copy, still readable on a phone |
| `--accent` | `oklch(0.72 0.09 15)` | Same rose. Not emerald. |
| `--accent-foreground` | `oklch(0.18 0.02 15)` | |
| `--destructive` | `oklch(0.55 0.18 25)` | Errors only |
| `--destructive-foreground` | `oklch(0.97 0.01 80)` | |
| `--border` | `oklch(0.32 0.02 20)` | Hairline |
| `--input` | `oklch(0.20 0.018 15)` | |
| `--ring` | `oklch(0.72 0.09 15)` | |
| `--gold` `--gold-bright` `--gold-deep` | `oklch(0.80 0.06 70)` | One quiet gilt. Do not add a second gold. |
| `--crimson` | `oklch(0.50 0.16 25)` | Destructive only |
| `--ink` | `oklch(0.14 0.02 15)` | |
| `--radius` | `1rem` | Cards and inputs |
| `--ease-court` | `cubic-bezier(0.22, 1, 0.36, 1)` | |
| `--dur-court` | `200ms` | `0ms` under `prefers-reduced-motion: reduce` |
| `themeColor` | `#1a1216` | Matches the ink |

Spacing scale, and the only spacing classes new layout may use: `1` (4px), `2` (8px), `3` (12px), `4` (16px), `6` (24px), `10` (40px), `16` (64px). Primary column is `max-w-xl`. Page is `max-w-5xl`. Vertical rhythm on a screen is `py-10` and `lg:py-16`.

Chart tokens stay for the in-game HUD. Do not use `chart-1` through `chart-5` on marketing pages.

## Screen contract

| Surface | Files | The one primary action | What leaves the first screen |
| --- | --- | --- | --- |
| `/` | `app/page.tsx`, `components/home-page-client.tsx`, `components/game-lobby.tsx` | Signed out: link "Create your free account". Signed in with a tale: link "Continue this tale". Signed in without one: button "Begin a tale" | Name field, difficulty, scenarios, chronicle, sample turn, custom world, party, install prompt, content advisory, coach, and the three chips. All of that moves into one "Choose a tale" sheet. Worlds and Pricing stay as quiet footer links. |
| `/signup`, `/login` | `components/auth/auth-form.tsx` | The submit button already on the form | Delete the "Continue as guest" link. Social buttons stay under the form, not beside a second card. |
| `/pricing` | `app/pricing/pricing-client.tsx` | The featured plan's button. Signed out label stays "Sign Up to Subscribe" and navigates to sign-up. Signed in label stays "Subscribe". | The other plans move into `<details>` "Other plans". Do not change prices, turn counts, or plan ids. |
| `/worlds`, `/world`, `/world/[slug]` | `components/marketing/public-shell.tsx` and the pages that already use it | One `PrimaryAction`. Worlds hub: "Browse a realm" is not a second button; the first realm link is the action, and the shell's extra play button is removed. World page: "Play this tale". | Keep one paragraph and the list. No card grid of equal weight. |
| `/guides`, `/play/[slug]` | `app/guides/page.tsx`, `components/marketing/play-landing.tsx` | "Play this tale" via `signupRedirect` when signed out, or the existing scenario start when signed in | Related links stay in the footer only. |
| `/faq` | `app/faq/page.tsx` | "Create your free account" | Questions stay as the existing accordions. No extra cards. |
| `/adventures` | `app/adventures/page.tsx`, `app/adventures/adventures-client.tsx` | "Continue" on the latest tale | Search and filters move behind a "Filter" button that opens `DisclosureSheet`. Signed-out users never see the empty library. |
| Play | `app/game/[sessionId]/page.tsx`, `components/game-board.tsx` | The composer (choices and the input) | Do not auto-open the sidebar (`leftSidebarOpen` already starts `false`). Do not render `FirstGameTutorialBanner` on load. Leave `SaveStoryBanner` mounted and invisible. Dice, journal, map, notes, and settings stay in the header menu and the mobile drawer. |
| `/account` | `app/account/page.tsx`, `app/account/account-client.tsx` | "Continue your tale" when they own a campaign, otherwise "Begin a tale" linking to `/` | Stack the existing sections. Do not remove the date-of-birth control. Do not copy its wording onto a public page. Redirect target becomes `/login?next=/account`. |
| Join | `app/join/[sessionId]/page.tsx`, `app/join/[sessionId]/client.tsx` | "Take a seat" after the redirect | Signed-out users never reach the form. |
| Affiliates | `app/affiliates/page.tsx`, `components/affiliates/portal.tsx` | "Apply" when they have no account link, otherwise "Copy your link" | Do not change commission math, holdback days, or the promo kit data. Collapse the kit behind "Promo kit". |
| Invite cookie | `app/invite/[code]/route.ts` | none | Do not edit this file. |

Play links from public pages use `signupRedirect("/?scenario=" + id)` when signed out. Do not call `createGameWithEmptyPlayer` from a public page. The lobby sheet still calls it, and only after `signedIn` is true.

Exact public strings to add, and no others on those screens:

- "Create your free account"
- "Continue this tale"
- "Begin a tale"
- "Choose a tale"
- "A free account keeps your tale."
- "Other plans"
- "Take a seat"
- "Filter"
- "Promo kit"

Delete the lobby string "No account needed". Delete the three chips ("Choices, not a script", "Dice when it matters", "Your story stays in this browser"). Delete the auth-form string "Continue as guest".

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `app/layout.tsx` | Modify | Fraunces + Outfit. `themeColor` `#1a1216`. |
| `app/globals.css` | Modify | Quiet Court tokens in `:root` and `.dark`. Font variables. Motion. |
| `components/ui/button.tsx` | Modify | `text-base`, `min-h-11`, no `whitespace-nowrap` on the base. |
| `components/ui/input.tsx` | Modify | `h-11 min-h-11 text-base`. Remove `md:text-sm`. |
| `components/ui/card.tsx` | Modify | `rounded-2xl shadow-none`. |
| `components/ui/page-frame.tsx` | Create | Safe-area page shell. |
| `components/ui/primary-action.tsx` | Create | The one button or link. |
| `components/ui/quiet-link.tsx` | Create | 44px text link. |
| `components/ui/disclosure-sheet.tsx` | Create | Bottom sheet wrapper around `components/ui/sheet.tsx`. |
| `lib/auth.ts` | Modify | `AuthRequiredError`, `requireSignedInAccount`, `getUserId` no longer mints. |
| `lib/auth-return-path.ts` | Modify | `signupRedirect`. `guestContinueHref` points at sign-up. |
| `app/api/dm/route.ts` | Modify | 401 before `sendPlayerAction`. |
| `app/api/dm/narrate/route.ts` | Modify | Same. |
| `app/api/dm/stream/route.ts` | Modify | 401 before `ReadableStream` and before any engine call. |
| `app/api/generate-scene/route.ts` | Modify | 401 before `generateText` and `generateOpenRouterImage`. |
| `app/api/generate-portrait/route.ts` | Modify | 401 before cache peek and `getOrCreateGeneratedArt`. |
| `app/api/art/[assetKey]/route.ts` | Modify | Cache hit unchanged. Miss returns 401 unless warm. |
| `app/api/game/[sessionId]/events/route.ts` | Modify | 401. No guest mint. |
| `app/api/game/[sessionId]/broadcast/route.ts` | Modify | 401. |
| `app/api/game/[sessionId]/export/route.ts` | Modify | 401. Keep the ownership check. |
| `app/actions/game-engine-actions.ts` | Modify | `requireSignedInAccount()` before `streamText` / `generateText` / `getUserId()`. |
| `app/actions/game-actions.ts` | Modify | Create, join, and read paths use `requireSignedInAccount()`. |
| `app/actions/character-actions.ts` | Modify | Same. |
| `app/game/[sessionId]/page.tsx` | Modify | Redirect first. |
| `app/join/[sessionId]/page.tsx` | Modify | Redirect first. |
| `app/adventures/page.tsx` | Modify | Redirect first. |
| `app/page.tsx` | Modify | Pass `signedIn`. Load the library only when signed in. |
| `components/home-page-client.tsx` | Modify | Pass `signedIn`. |
| `components/game-lobby.tsx` | Modify | One action, one sheet. |
| `components/auth/auth-form.tsx` | Modify | Remove the guest link. |
| `components/marketing/public-shell.tsx` | Modify | Use `PageFrame`. One action. |
| `components/game-board.tsx` | Modify | Do not mount the tutorial banner on load. |
| `tests/design/quiet-court.test.ts` | Create | Tokens, fonts, primitives. |
| `tests/auth/signed-in-gate.test.ts` | Create | No mint, 401 before spend. |
| `tests/auth/play-entry-redirect.test.ts` | Create | Redirect source order. |
| `tests/marketing/homepage-lobby-markup.test.ts` | Modify | New first-screen strings. |
| `tests/auth/claim-guest-source.test.ts` | Modify | Guest link is gone. |
| `tests/auth/social-providers.test.ts` | Modify | `guestContinueHref` expects sign-up. |
| `tests/game/save-story.test.ts` | Modify | Same. |
| `tests/lib/copy-lint.test.ts` | Modify | New public files stay clean. Do not add `game-board.tsx` or account client to the public list. |

Do not edit `app/api/tts/route.ts`, `app/invite/[code]/route.ts`, `app/sitemap.ts`, `lib/billing/plans.ts`, `lib/game/story-export.ts`, `scripts/`, or `vitest.config.ts`.

## Verified contracts (do not rename)

These symbols exist on `main` at `cfdcd8b`.

```ts
// lib/auth.ts
export async function getAuthSession(): Promise<Session | null> // returns null on failure
export async function isGuest(): Promise<boolean>
export async function getAnonUserId(): Promise<string | null> // cookie only, never inserts
export async function getUserId(): Promise<string> // TODAY inserts @anonymous.eldoria — this plan stops that

// lib/auth-return-path.ts
export function sanitizeAuthReturnPath(raw: string | null | undefined, fallback = "/"): string
export function authSwitchHref(mode: "login" | "signup", returnPath: string): string
export function guestContinueHref(returnPath: string): string // TODAY returns /game/:id — this plan sends sign-up

// app/actions/auth-actions.ts
export async function claimGuestGames(): Promise<{ claimed: number }> // uses getAnonUserId, not getUserId

// app/actions/game-engine-actions.ts
export async function sendPlayerAction(session_id: string, action: string, nsfwMode?: boolean, opts?: {...}): Promise<void>
export async function streamGameStoryOpening(session_id: string, opts?: {...}): Promise<void>
export async function resolvePendingRoll(session_id: string, opts?: {...}): Promise<DiceRoll>
// processPlayerAction is the private function that calls getUserId() at the line before the model.
// streamGameStoryOpening already calls requireAuth(), and requireAuth() currently calls getUserId().

// app/actions/game-actions.ts
export async function createGameWithEmptyPlayer(sessionName: string, isSinglePlayer?: boolean, matureMode?: boolean, difficulty?: DifficultyMode, scenarioId?: string, customWorldRaw?: unknown): Promise<GameSession>

// app/api/art/[assetKey]/route.ts
// peekGeneratedArt(key) returns a URL or null BEFORE any generation.
// getArtImagePayload is the call that spends. The warm header is x-eldoria-art-warm.

// components/ui/sheet.tsx
// Sheet, SheetContent, SheetHeader, SheetTitle. side="bottom". data-slot="sheet-content".
```

`FREE_DAILY_AI_TURNS` is 12. Do not write a different free-turn number. Featured paid plan id is `medium` (the catalog's `featured` plan). Do not hardcode a price in a new component. Read it from the existing pricing client.

`tests/game/daily-chronicle-markup.test.ts` matches this call shape inside `components/game-lobby.tsx`. Leave the call as it is:

```ts
createGameWithEmptyPlayer(view.title, true, false, difficulty, undefined, chronicleSeed(view))
```

`tests/game/scenario-gallery-markup.test.ts` requires the literal `Play this scenario` and `createGameWithEmptyPlayer` with `scenario?.id` in the lobby file.

`tests/game/save-story-markup.test.ts` requires `<SaveStoryBanner` in `components/game-board.tsx`. `tests/game/chapter-recap-markup.test.ts` requires that mount to stay above `<ChapterRecapBanner`.

---

### Task 1: Quiet Court tokens

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`
- Modify: `components/ui/button.tsx`
- Modify: `components/ui/input.tsx`
- Modify: `components/ui/card.tsx`
- Test: `tests/design/quiet-court.test.ts`

**Interfaces:**
- Consumes: `next/font/google` named exports `Fraunces` and `Outfit`.
- Produces: CSS variables `--font-fraunces`, `--font-outfit`, `--ease-court`, `--dur-court`, and the token table above. `--font-sans` resolves to Outfit. `--font-display` resolves to Fraunces.

- [ ] **Step 1: Write the failing token test**

Create `tests/design/quiet-court.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Quiet Court design system", () => {
  it("loads Fraunces and Outfit and drops the old display pair", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/Fraunces/)
    expect(layout).toMatch(/Outfit/)
    expect(layout).toMatch(/--font-fraunces/)
    expect(layout).toMatch(/--font-outfit/)
    expect(layout).not.toMatch(/Cinzel|Crimson_Text|Crimson Text/)
    expect(layout).toMatch(/themeColor: "#1a1216"/)
    expect(layout).not.toMatch(/maximumScale|userScalable/)
  })

  it("sets the rose ink tokens in both :root and .dark", () => {
    const css = read("app/globals.css")
    const root = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"))
    const dark = css.slice(css.indexOf(".dark {"), css.indexOf("@theme inline"))
    for (const block of [root, dark]) {
      expect(block).toMatch(/--background:\s*oklch\(0\.16 0\.02 15\)/)
      expect(block).toMatch(/--primary:\s*oklch\(0\.72 0\.09 15\)/)
      expect(block).toMatch(/--foreground:\s*oklch\(0\.96 0\.012 80\)/)
      expect(block).toMatch(/--radius:\s*1rem/)
    }
    expect(css).toMatch(/--font-sans:\s*var\(--font-outfit\)/)
    expect(css).toMatch(/--font-display:\s*var\(--font-fraunces\)/)
    expect(css).toMatch(/--ease-court:\s*cubic-bezier\(0\.22, 1, 0\.36, 1\)/)
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toMatch(/font-size:\s*max\(16px, 1rem\)/)
    expect(css).toMatch(/\.game-composer/)
    expect(css).toMatch(/--ios-keyboard-offset/)
  })

  it("makes Button and Input 44px and 16px", () => {
    const button = read("components/ui/button.tsx")
    expect(button).not.toMatch(/whitespace-nowrap/)
    expect(button).toMatch(/text-base/)
    expect(button).toMatch(/min-h-11/)
    const input = read("components/ui/input.tsx")
    expect(input).not.toMatch(/md:text-sm/)
    expect(input).toMatch(/min-h-11/)
    expect(input).toMatch(/text-base/)
    const card = read("components/ui/card.tsx")
    expect(card).toMatch(/rounded-2xl/)
    expect(card).toMatch(/shadow-none/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/design/quiet-court.test.ts`

Expected: FAIL because the layout still imports Cinzel.

- [ ] **Step 3: Replace the fonts**

In `app/layout.tsx`, replace the Cinzel and Crimson imports and the two `const` font declarations with:

```ts
import { Fraunces, Outfit } from "next/font/google"

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
})

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
})
```

On the `<html>` element, replace `${cinzel.variable} ${crimsonText.variable}` with `${fraunces.variable} ${outfit.variable}`.

Set `themeColor: "#1a1216"`. Do not add `maximumScale`.

- [ ] **Step 4: Replace the tokens**

In `app/globals.css`, replace the declarations inside `:root` and the declarations inside `.dark` so both blocks set every color in the token table, including `--radius: 1rem`. Add next to the colors, in `:root` only:

```css
  --ease-court: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-court: 200ms;
```

Add at the end of the file:

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-court: 0ms;
  }
}

.story-prose {
  font-family: var(--font-fraunces), Georgia, serif;
  font-size: 1.125rem;
  line-height: 1.7;
}
```

In the `@theme inline` block, set:

```css
  --font-sans: var(--font-outfit), "Outfit", ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-fraunces), Georgia, serif;
```

Remove the comment that names Cinzel and Crimson Text. Do not remove the `input, textarea, select` font-size rule. Do not remove `.game-composer`.

Search the repo for `--font-cinzel` and `--font-crimson`. Point any leftover `var(--font-cinzel)` at `var(--font-fraunces)` and any leftover `var(--font-crimson)` at `var(--font-outfit)`. Do not leave a reference to a variable the layout no longer defines.

- [ ] **Step 5: Fix Button, Input, and Card**

In `components/ui/button.tsx`, in the base `cva` string, replace `whitespace-nowrap` with `whitespace-normal` and replace `text-sm` with `text-base`. In `size.default`, replace `h-9 px-4 py-2` with `min-h-11 h-auto px-4 py-2`. In `size.icon`, replace `size-9` with `min-h-11 min-w-11 size-11`. Leave the variants' colors alone so they inherit `bg-primary`.

In `components/ui/input.tsx`, replace `h-9` with `h-11 min-h-11` and delete the `md:text-sm` class. Keep `text-base`.

In `components/ui/card.tsx`, add `rounded-2xl shadow-none` to the root card class string. If the file already has `rounded-xl` and `shadow-sm`, replace those two classes. Do not add a border color that is not `border-border`.

- [ ] **Step 6: Run the token test**

Run: `pnpm exec vitest run tests/design/quiet-court.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add app/layout.tsx app/globals.css components/ui/button.tsx components/ui/input.tsx components/ui/card.tsx tests/design/quiet-court.test.ts
git commit -m "feat: set the Quiet Court type and color tokens"
```

---

### Task 2: Page primitives

**Files:**
- Create: `components/ui/page-frame.tsx`
- Create: `components/ui/primary-action.tsx`
- Create: `components/ui/quiet-link.tsx`
- Create: `components/ui/disclosure-sheet.tsx`
- Test: `tests/design/quiet-court.test.ts` (extend)

**Interfaces:**
- Consumes: `Sheet`, `SheetContent`, `SheetHeader`, `SheetTitle` from `components/ui/sheet.tsx`. `cn` from `lib/utils`.
- Produces:
  - `PageFrame({ children, width }: { children: React.ReactNode; width?: "prose" | "page" })`
  - `PrimaryAction({ href, type, children, disabled, onClick }: { href?: string; type?: "button" | "submit"; children: React.ReactNode; disabled?: boolean; onClick?: () => void })`
  - `QuietLink({ href, children }: { href: string; children: React.ReactNode })`
  - `DisclosureSheet({ trigger, title, children }: { trigger: React.ReactNode; title: string; children: React.ReactNode })`

- [ ] **Step 1: Extend the failing test**

Add this `it` to `tests/design/quiet-court.test.ts`:

```ts
  it("ships the four primitives with 44px targets and a 100dvh sheet", () => {
    const frame = read("components/ui/page-frame.tsx")
    expect(frame).toMatch(/100dvh/)
    expect(frame).toMatch(/safe-area-inset-top/)
    expect(frame).toMatch(/safe-area-inset-bottom/)
    expect(frame).toMatch(/overflow-x-hidden/)
    expect(frame).toMatch(/max-w-5xl/)
    expect(frame).toMatch(/max-w-xl/)

    const action = read("components/ui/primary-action.tsx")
    expect(action).toMatch(/min-h-11/)
    expect(action).toMatch(/text-base/)
    expect(action).not.toMatch(/whitespace-nowrap|md:text-sm|Button/)

    const link = read("components/ui/quiet-link.tsx")
    expect(link).toMatch(/min-h-11/)

    const sheet = read("components/ui/disclosure-sheet.tsx")
    expect(sheet).toMatch(/100dvh/)
    expect(sheet).toMatch(/side="bottom"/)
    expect(sheet).toMatch(/SheetTitle/)
    expect(sheet).not.toMatch(/mature|nsfw|erotica|18\+|21\+/i)
  })
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/design/quiet-court.test.ts`

Expected: FAIL because the primitive files do not exist.

- [ ] **Step 3: Write the primitives**

`components/ui/page-frame.tsx`:

```tsx
import type React from "react"
import { cn } from "@/lib/utils"

export function PageFrame({
  children,
  width = "page",
}: {
  children: React.ReactNode
  width?: "prose" | "page"
}) {
  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background text-foreground">
      <div
        className={cn(
          "mx-auto w-full min-w-0 px-4 py-10 lg:py-16",
          "pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]",
          width === "prose" ? "max-w-xl" : "max-w-5xl",
        )}
      >
        {children}
      </div>
    </div>
  )
}
```

`components/ui/primary-action.tsx`:

```tsx
import type React from "react"
import Link from "next/link"

const className =
  "inline-flex w-full min-h-11 items-center justify-center rounded-full bg-primary px-4 text-base font-medium text-primary-foreground sm:w-auto"

export function PrimaryAction({
  href,
  type = "button",
  children,
  disabled,
  onClick,
}: {
  href?: string
  type?: "button" | "submit"
  children: React.ReactNode
  disabled?: boolean
  onClick?: () => void
}) {
  if (href) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={className} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
```

`components/ui/quiet-link.tsx`:

```tsx
import type React from "react"
import Link from "next/link"

export function QuietLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center text-base text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      {children}
    </Link>
  )
}
```

`components/ui/disclosure-sheet.tsx` is a client component. It uses `useState`. The trigger is a `button` with `min-h-11 text-base`. `SheetContent` uses `side="bottom"`, `className="h-[100dvh] max-h-[100dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"`. `SheetTitle` renders `title`. Do not import `Button` from `components/ui/button`.

- [ ] **Step 4: Run the primitive test**

Run: `pnpm exec vitest run tests/design/quiet-court.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/ui/page-frame.tsx components/ui/primary-action.tsx components/ui/quiet-link.tsx components/ui/disclosure-sheet.tsx tests/design/quiet-court.test.ts
git commit -m "feat: add the Quiet Court page primitives"
```

---

### Task 3: Stop minting guests

**Files:**
- Modify: `lib/auth.ts`
- Modify: `lib/auth-return-path.ts`
- Test: `tests/auth/signed-in-gate.test.ts`
- Test: `tests/auth/social-providers.test.ts`
- Test: `tests/game/save-story.test.ts`

**Interfaces:**
- Produces:
  - `export class AuthRequiredError extends Error` with `name === "AuthRequiredError"` and `message === "AUTH_REQUIRED"`
  - `export async function requireSignedInAccount(): Promise<{ id: string }>`
  - `export function signupRedirect(returnPath: string): string`
- `getUserId()` becomes `return (await requireSignedInAccount()).id`.
- `requireAuth()` loads that id's row and throws `AuthRequiredError` when the row is missing. It must not call `getUserId()`'s old insert path.
- `guestContinueHref` returns `authSwitchHref("signup", returnPath)`.

- [ ] **Step 1: Write the failing auth unit and update the two href tests**

Create `tests/auth/signed-in-gate.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("signed-in account gate", () => {
  it("does not create an anonymous user", () => {
    const src = read("lib/auth.ts")
    const start = src.indexOf("export async function getUserId")
    const end = src.indexOf("export async function getCurrentUser")
    const fn = src.slice(start, end)
    expect(fn).toMatch(/requireSignedInAccount/)
    expect(fn).not.toMatch(/db\.insert|anonymous\.eldoria|cookieStore\.set|randomUUID/)
    expect(src).toMatch(/class AuthRequiredError/)
    expect(src).toMatch(/AUTH_REQUIRED/)
    const gate = src.slice(src.indexOf("export async function requireSignedInAccount"))
    expect(gate.indexOf("getAuthSession")).toBeGreaterThan(-1)
    expect(gate.slice(0, gate.indexOf("export async function getCurrentUser") === -1 ? undefined : gate.indexOf("export async function getCurrentUser"))).not.toMatch(/getUserId/)
  })
})
```

The slice around `requireSignedInAccount` must not call `getUserId`. Place `requireSignedInAccount` above `getUserId` so the slice stays honest.

In `tests/auth/social-providers.test.ts`, replace the `guestContinueHref("/game/...")` expectation with:

```ts
expect(guestContinueHref("/game/00000000-0000-4000-8000-000000000001?x=1")).toBe(
  "/signup?next=%2Fgame%2F00000000-0000-4000-8000-000000000001%3Fx%3D1",
)
```

In `tests/game/save-story.test.ts`, replace the three `guestContinueHref` expectations with:

```ts
expect(guestContinueHref(`/game/${SESSION}`)).toBe(
  `/signup?next=${encodeURIComponent(`/game/${SESSION}`)}`,
)
expect(guestContinueHref("/pricing")).toBe("/signup?next=%2Fpricing")
expect(guestContinueHref("/auth/continue")).toBe("/signup")
```

Rename that test's title so it no longer says the guest is sent back into the game.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/auth/signed-in-gate.test.ts tests/auth/social-providers.test.ts tests/game/save-story.test.ts`

Expected: FAIL. `getUserId` still inserts. `guestContinueHref` still returns a game path.

- [ ] **Step 3: Implement the gate**

Add this above `getUserId` in `lib/auth.ts`:

```ts
export class AuthRequiredError extends Error {
  constructor() {
    super("AUTH_REQUIRED")
    this.name = "AuthRequiredError"
  }
}

/** Signed-in Better Auth user. Does not create a guest and does not read the anon cookie. */
export async function requireSignedInAccount(): Promise<{ id: string }> {
  const session = await getAuthSession()
  if (!session?.user?.id) throw new AuthRequiredError()
  return { id: session.user.id }
}
```

Replace the body of `getUserId` with:

```ts
export async function getUserId(): Promise<string> {
  return (await requireSignedInAccount()).id
}
```

Replace `requireAuth` with:

```ts
export async function requireAuth() {
  const { id } = await requireSignedInAccount()
  const [existingUser] = await db.select().from(user).where(eq(user.id, id))
  if (!existingUser) throw new AuthRequiredError()
  return existingUser
}
```

Update the file comment so it no longer says guest play works without an account. Delete the `randomUUID` import if nothing else in the file uses it. Keep `getAnonUserId` and `clearAnonCookies` unchanged.

In `lib/auth-return-path.ts` add:

```ts
export function signupRedirect(returnPath: string): string {
  return authSwitchHref("signup", returnPath)
}
```

Replace `guestContinueHref` with:

```ts
export function guestContinueHref(returnPath: string): string {
  return authSwitchHref("signup", returnPath)
}
```

- [ ] **Step 4: Run the auth tests**

Run: `pnpm exec vitest run tests/auth/signed-in-gate.test.ts tests/auth/social-providers.test.ts tests/game/save-story.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/auth.ts lib/auth-return-path.ts tests/auth/signed-in-gate.test.ts tests/auth/social-providers.test.ts tests/game/save-story.test.ts
git commit -m "feat: require a signed-in account instead of minting a guest"
```

---

### Task 4: 401 on every spend route

**Files:**
- Modify: the nine route files in the file map (`dm`, `dm/narrate`, `dm/stream`, `generate-scene`, `generate-portrait`, `art/[assetKey]`, `game/[sessionId]/events`, `broadcast`, `export`)
- Modify: `app/actions/game-engine-actions.ts`
- Modify: `app/actions/game-actions.ts`
- Modify: `app/actions/character-actions.ts`
- Test: `tests/auth/signed-in-gate.test.ts` (extend)

**Interfaces:**
- Consumes: `getAuthSession`, `AuthRequiredError` from `lib/auth.ts`.
- Produces: `Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })` before any spend.

- [ ] **Step 1: Extend the failing route test**

Add this `it` to `tests/auth/signed-in-gate.test.ts`:

```ts
  const routes: { file: string; before: string }[] = [
    { file: "app/api/dm/route.ts", before: "sendPlayerAction" },
    { file: "app/api/dm/narrate/route.ts", before: "sendPlayerAction" },
    { file: "app/api/dm/stream/route.ts", before: "streamGameStoryOpening" },
    { file: "app/api/generate-scene/route.ts", before: "generateText" },
    { file: "app/api/generate-portrait/route.ts", before: "getOrCreateGeneratedArt" },
    { file: "app/api/art/[assetKey]/route.ts", before: "getArtImagePayload" },
    { file: "app/api/game/[sessionId]/events/route.ts", before: "getUserId" },
    { file: "app/api/game/[sessionId]/broadcast/route.ts", before: "getUserId" },
    { file: "app/api/game/[sessionId]/export/route.ts", before: "getUserId" },
  ]

  it("returns 401 before any token spend", () => {
    for (const route of routes) {
      const src = read(route.file)
      const gate = src.indexOf('code: "AUTH_REQUIRED"')
      const status = src.indexOf("status: 401")
      const spend = src.indexOf(route.before)
      expect(gate, route.file).toBeGreaterThan(-1)
      expect(status, route.file).toBeGreaterThan(-1)
      expect(gate, route.file).toBeLessThan(spend)
    }
    const tts = read("app/api/tts/route.ts")
    expect(tts).toMatch(/status: 410/)
    expect(tts).not.toMatch(/generateText|generateOpenRouterImage/)
    const engine = read("app/actions/game-engine-actions.ts")
    const processStart = engine.indexOf("async function processPlayerAction")
    const processEnd = engine.indexOf("export async function prepareGameStoryOpening")
    const processFn = engine.slice(processStart, processEnd)
    expect(processFn.indexOf("requireSignedInAccount")).toBeGreaterThan(-1)
    expect(processFn.indexOf("requireSignedInAccount")).toBeLessThan(processFn.indexOf("streamText"))
    expect(processFn).not.toMatch(/getUserId\(/)
  })
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/auth/signed-in-gate.test.ts`

Expected: FAIL because the routes have no `AUTH_REQUIRED` response.

- [ ] **Step 3: Add the same guard to each route**

After the existing `rejectCrossOrigin` check, and before the body is parsed into a model call, add:

```ts
  const session = await getAuthSession()
  if (!session?.user?.id) {
    return Response.json({ error: "Sign in required", code: "AUTH_REQUIRED" }, { status: 401 })
  }
  const userId = session.user.id
```

Use `userId` in place of `await getUserId()` in that handler. Do not call `getUserId()` in these nine files.

Special cases:

- `app/api/dm/stream/route.ts`: the guard runs after `parseDmStreamFields` succeeds and before `new ReadableStream`. A 401 is a normal `Response.json`, not an SSE error inside the stream. Do not call `streamGameStoryOpening`, `sendPlayerAction`, or `resolvePendingRoll` until the guard has passed.
- `app/api/generate-portrait/route.ts`: the guard runs before `peekGeneratedArt`. A signed-out POST does not read or create art.
- `app/api/generate-scene/route.ts`: the guard runs before `generateText` and before `generateOpenRouterImage`. Keep the existing quota and tier checks after the guard.
- `app/api/art/[assetKey]/route.ts`: keep the cache-hit return exactly where it is (no session required). On a miss, if the warm header does not match, return 401 and do not call `getArtImagePayload`. If it matches, keep the existing warm generation. Delete the `getAnonUserId()` branch. Do not include `prompt` in any JSON error.
- `events`, `broadcast`, and `export`: the guard replaces `getUserId()`. Export still checks `owner_user_id` and `players.user_id` and can still return 403 and 404. `tests/game/story-export-route-source.test.ts` expects the source to match `/getUserId/`. Change that expectation to `/getAuthSession/` and add `expect(src).toMatch(/status: 401/)`. Keep the other expectations in that file.

- [ ] **Step 4: Gate the engine and the play mutations**

In `processPlayerAction`, delete `const userId = await getUserId()` and use:

```ts
  const { id: userId } = await requireSignedInAccount()
```

That line stays above the `streamText` call.

In `streamGameStoryOpening` and `prepareGameStoryOpening`, `requireAuth()` now throws `AuthRequiredError` because Task 3 changed it. Leave those calls.

Where `ensureGameStoryInitialized` (the function that contains `const actorUserId = await getUserId()`) and `resolvePendingRoll` call `getUserId()`, replace each with `requireSignedInAccount()` and use the returned `id`. The replacement must appear before `generateText` / `streamText` in that function.

In `app/actions/game-actions.ts` and `app/actions/character-actions.ts`, replace every `await getUserId()` with `(await requireSignedInAccount()).id`. Import `requireSignedInAccount`. Remove `getUserId` from the import if the file no longer calls it. Do not catch `AuthRequiredError` inside these actions. Do not insert a session or a player when it throws.

`listCampaignLibrary` in `app/actions/campaign-library-actions.ts` also calls `getUserId()`. Leave it. Task 5 stops the homepage and `/adventures` from calling it when signed out, and the throw is the backstop. The homepage already catches that throw.

- [ ] **Step 5: Run the gate tests and the export source test**

Run: `pnpm exec vitest run tests/auth/signed-in-gate.test.ts tests/game/story-export-route-source.test.ts tests/game/starter-opening-source.test.ts tests/integration/solo-story-turn.test.ts`

Expected: PASS. The integration test mocks `getUserId` and does not need a session.

- [ ] **Step 6: Commit**

```bash
git add app/api app/actions/game-engine-actions.ts app/actions/game-actions.ts app/actions/character-actions.ts tests/auth/signed-in-gate.test.ts tests/game/story-export-route-source.test.ts
git commit -m "feat: reject unsigned token-spending requests with 401"
```

---

### Task 5: Redirect play entry and remove the guest door

**Files:**
- Modify: `app/game/[sessionId]/page.tsx`
- Modify: `app/join/[sessionId]/page.tsx`
- Modify: `app/adventures/page.tsx`
- Modify: `app/page.tsx`
- Modify: `components/auth/auth-form.tsx`
- Test: `tests/auth/play-entry-redirect.test.ts`
- Test: `tests/auth/claim-guest-source.test.ts`

**Interfaces:**
- Consumes: `signupRedirect` from `lib/auth-return-path.ts`, `getAuthSession` from `lib/auth.ts`.
- Produces: a redirect to `/signup?next=` that `sanitizeAuthReturnPath` would accept. `next` for a game is `/game/${sessionId}`.

- [ ] **Step 1: Write the failing redirect test**

Create `tests/auth/play-entry-redirect.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play entry redirects", () => {
  it("sends a signed-out game, join, and adventures request to sign-up first", () => {
    const game = read("app/game/[sessionId]/page.tsx")
    expect(game.indexOf("signupRedirect")).toBeGreaterThan(-1)
    expect(game.indexOf("signupRedirect")).toBeLessThan(game.indexOf("getGameSession"))
    expect(game).toMatch(/\/game\/\$\{sessionId\}/)

    const join = read("app/join/[sessionId]/page.tsx")
    expect(join.indexOf("signupRedirect")).toBeGreaterThan(-1)
    expect(join.indexOf("signupRedirect")).toBeLessThan(join.indexOf("getUserId") === -1 ? join.length : join.indexOf("getUserId"))
    expect(join).not.toMatch(/getUserId\(/)

    const adventures = read("app/adventures/page.tsx")
    expect(adventures.indexOf("signupRedirect")).toBeLessThan(adventures.indexOf("listCampaignLibrary"))
    expect(adventures).toMatch(/\/adventures/)
  })

  it("does not offer guest play on the auth form", () => {
    const form = read("components/auth/auth-form.tsx")
    expect(form).not.toMatch(/Continue as guest/)
    expect(form).not.toMatch(/guestContinueHref/)
  })
})
```

In `tests/auth/claim-guest-source.test.ts`, replace `expect(form).toMatch(/guestContinueHref/)` with `expect(form).not.toMatch(/guestContinueHref/)`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/auth/play-entry-redirect.test.ts tests/auth/claim-guest-source.test.ts`

Expected: FAIL.

- [ ] **Step 3: Redirect before any play read**

`app/game/[sessionId]/page.tsx`, at the start of `GamePage`, after `sessionId` is awaited:

```tsx
  const authSession = await getAuthSession()
  if (!authSession?.user?.id) {
    redirect(signupRedirect(`/game/${sessionId}`))
  }
```

Import `getAuthSession` from `@/lib/auth` and `signupRedirect` from `@/lib/auth-return-path`. Do not call `isGuest()` before this redirect. `GameContent` may stay as it is. It only runs for a signed-in account, so `isGuest()` is false and the save-story banner stays hidden.

`app/join/[sessionId]/page.tsx`: at the start of `JoinGamePage`, after `sessionId` is awaited and before `getUserId()`:

```tsx
  const authSession = await getAuthSession()
  if (!authSession?.user?.id) {
    redirect(signupRedirect(`/join/${sessionId}`))
  }
  const userId = authSession.user.id
```

Delete the `getUserId()` call. `generateMetadata` stays public and must not call `getUserId`.

`app/adventures/page.tsx`:

```tsx
  const authSession = await getAuthSession()
  if (!authSession?.user?.id) {
    redirect(signupRedirect("/adventures"))
  }
```

This runs before `listCampaignLibrary()`.

`app/page.tsx`: read `getAuthSession()` once. Pass `signedIn={Boolean(authSession?.user?.id)}` to `HomePageClient`. Call `listCampaignLibrary()` only when that id exists. Keep the existing `try/catch`. Keep `loadLobbyRecap` as it is (it uses `getAuthSession` and `getAnonUserId`, and it does not create a user).

In `components/auth/auth-form.tsx`, delete the `Link` whose text is `Continue as guest` and delete the `guestContinueHref` import if nothing else uses it. Do not delete `claimGuestGames()`.

- [ ] **Step 4: Run the redirect tests**

Run: `pnpm exec vitest run tests/auth/play-entry-redirect.test.ts tests/auth/claim-guest-source.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The auth form is already on the public copy scan. Do not add the banned substrings while editing it.

- [ ] **Step 5: Commit**

```bash
git add app/game app/join app/adventures/page.tsx app/page.tsx components/auth/auth-form.tsx tests/auth/play-entry-redirect.test.ts tests/auth/claim-guest-source.test.ts
git commit -m "feat: send signed-out play entry to sign-up"
```

---

### Task 6: One action on every surface

**Files:**
- Modify: `components/home-page-client.tsx`
- Modify: `components/game-lobby.tsx`
- Modify: `components/marketing/public-shell.tsx`
- Modify: `components/marketing/play-landing.tsx`
- Modify: `app/guides/page.tsx`
- Modify: `app/worlds/page.tsx`
- Modify: `app/world/page.tsx`
- Modify: `app/world/[slug]/page.tsx`
- Modify: `app/faq/page.tsx`
- Modify: `app/pricing/pricing-client.tsx`
- Modify: `app/adventures/adventures-client.tsx`
- Modify: `app/account/page.tsx`
- Modify: `app/account/account-client.tsx`
- Modify: `components/affiliates/portal.tsx`
- Modify: `components/game-board.tsx`
- Modify: `app/join/[sessionId]/client.tsx`
- Test: `tests/marketing/homepage-lobby-markup.test.ts`
- Test: `tests/design/quiet-court.test.ts` (one markup sweep)
- Test: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `PageFrame`, `PrimaryAction`, `QuietLink`, `DisclosureSheet`, `signupRedirect`, and the `signedIn` boolean from Task 5.
- Produces: the screen contract. No new routes.

- [ ] **Step 1: Rewrite the homepage markup expectations**

Replace the body of the `"puts the start card on screen 1 and widens the page"` test in `tests/marketing/homepage-lobby-markup.test.ts` with:

```ts
    const lobby = read("components/game-lobby.tsx")
    const start = lobby.indexOf('id="start-adventure-heading"')
    const play = lobby.indexOf("Create your free account")
    const begin = lobby.indexOf("Begin a tale")
    const sheet = lobby.indexOf("Choose a tale")
    expect(start).toBeGreaterThan(-1)
    expect(play).toBeGreaterThan(start)
    expect(begin).toBeGreaterThan(start)
    expect(sheet).toBeGreaterThan(play)
    expect(lobby).not.toMatch(/Continue this tale/)
    expect(lobby.indexOf("<ScenarioGallery")).toBeGreaterThan(sheet)
    expect(lobby.indexOf("<SampleTurnPreview")).toBeGreaterThan(sheet)
    expect(lobby.indexOf("<DailyChronicleCard")).toBeGreaterThan(sheet)
    expect(lobby).toMatch(/max-w-5xl/)
    expect(lobby).toMatch(/max-w-xl/)
    expect(lobby).toMatch(/id="lobby-player-name"/)
    expect(lobby).toMatch(/min-h-11/)
    expect(lobby).toMatch(/variant="pills"/)
    expect(lobby).toMatch(/A free account keeps your tale\./)
    expect(lobby).toMatch(/FREE_DAILY_AI_TURNS\} free turns daily/)
    expect(lobby).not.toMatch(/No account needed/)
    expect(lobby).not.toMatch(/Play Free/)
    expect(lobby).not.toMatch(/Your story stays in this browser/)
    expect(lobby).toMatch(/signedIn/)
    expect(lobby).toMatch(/signupRedirect/)
    expect(lobby).toMatch(/href="\/worlds"/)
    expect(lobby).toMatch(/href="\/pricing"/)
    expect(lobby).toMatch(/hasAdventures[\s\S]{0,200}<CampaignLibrary/)
    expect(lobby).toMatch(/coachNonce > 0[\s\S]{0,80}<Onboarding/)
```

Keep the rest of that file's assertions (empty library returns null, banned-word scan, cookie bar). The banned-word scan must still read `components/game-lobby.tsx`.

Add this `it` to `tests/design/quiet-court.test.ts`:

```ts
  it("wraps the public shells in PageFrame and keeps a single primary action", () => {
    const shell = read("components/marketing/public-shell.tsx")
    expect(shell).toMatch(/PageFrame/)
    expect(shell).toMatch(/PrimaryAction/)
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/DisclosureSheet/)
    const board = read("components/game-board.tsx")
    expect(board).not.toMatch(/<FirstGameTutorialBanner/)
    expect(board.indexOf("<SaveStoryBanner")).toBeGreaterThan(-1)
    expect(board.indexOf("<SaveStoryBanner")).toBeLessThan(board.indexOf("<ChapterRecapBanner"))
  })
```

- [ ] **Step 2: Run the markup tests to verify they fail**

Run: `pnpm exec vitest run tests/marketing/homepage-lobby-markup.test.ts tests/design/quiet-court.test.ts tests/game/scenario-gallery-markup.test.ts tests/game/daily-chronicle-markup.test.ts`

Expected: the homepage and Quiet Court tests FAIL. The scenario and chronicle tests still PASS. If a scenario or chronicle test fails, you moved a call out of `game-lobby.tsx` or reformatted it. Put it back.

- [ ] **Step 3: Rebuild the lobby first screen**

`HomePageClient` accepts `signedIn: boolean` and passes it to `GameLobby`.

`GameLobby` accepts `signedIn: boolean`.

The first `<section>` keeps `id="start-adventure-heading"`. Its heading text becomes "Your tale". Inside it, in this order:

1. When `signedIn` is false and there is no continue card: `PrimaryAction` with `href={signupRedirect("/")}` and the text "Create your free account". Under it, a `p` with `{FREE_DAILY_AI_TURNS} free turns daily. A free account keeps your tale.`
2. When a continue card is on screen, do not render another filled button. The card is the primary action (Task 7).
3. When `signedIn` is true and there is no continue target: a `PrimaryAction` button "Begin a tale" that opens the sheet.
4. A `QuietLink` or the sheet trigger "Choose a tale" is always present, below the primary action. It is not a second filled button.

Move the name input, `DifficultyPicker`, `IosInstallPrompt`, `SampleTurnPreview`, `DailyChronicleCard`, `ScenarioGallery`, custom world, party cards, `ContentWarning`, and the "How this works" button into that one `DisclosureSheet` titled "Choose a tale". Keep their handlers (`startSolo`, `startChronicle`, `startCustomWorld`, `handleCreateGame`, `handleJoinWithCode`). At the top of each of those handlers, if `!signedIn`, call `router.push(signupRedirect("/"))` and return before `createGameWithEmptyPlayer`.

Keep `ContinueAdventureCard`, `StreakRecapCard`, and `CampaignLibrary` only when `hasAdventures` is true, below the start section, still inside `max-w-xl`. Do not show them as a row of equal cards on an empty visit.

Delete the three chip spans.

Do not add a word from the banned list. Do not call `generateText`.

- [ ] **Step 4: Apply the shell to the rest of the surfaces**

`PublicShell` renders `PageFrame` instead of its own outer `div`. It renders one `PrimaryAction`. Remove the second full-width play link if both the page body and the shell render one. Each page passes the single label:

- Worlds hub and guides hub: the first content link is the action. The shell does not add another.
- World and play landing: `PrimaryAction` text "Play this tale". `href` is `signupRedirect("/?scenario=" + scenarioId)` when you do not have a session on the server. Thread a `signedIn` boolean from the server page the same way as the homepage. When signed in, `href` is `/?scenario=` + that id so the lobby sheet can start it. Do not call `createGameWithEmptyPlayer` in the marketing component.
- FAQ: one `PrimaryAction` "Create your free account" with `href={signupRedirect("/")}`. Questions stay as they are.
- Pricing: the featured plan card stays. Its button uses `PrimaryAction` styles (`min-h-11 text-base`). Signed out, `onClick` does `router.push(signupRedirect("/pricing"))` and does not call the checkout action. Other plans go inside `<details>` with summary "Other plans". Do not change `handleSubscribe` for a signed-in user. Do not change prices.
- Adventures client: the first card's continue control is the primary. Add a "Filter" button that opens `DisclosureSheet` containing the existing search and filter controls. Do not change filter behavior.
- Account: one `PrimaryAction`. If the page already loaded an owned campaign, `href` is `/game/` plus that id and the text is "Continue your tale". Otherwise `href` is `/` and the text is "Begin a tale". Change the signed-out `redirect("/login")` to `redirect(authSwitchHref("login", "/account"))`. Keep the date-of-birth control in the account client. Do not add that control's wording to a file in the public copy-lint list.
- Join client: the submit control's text is "Take a seat". It is the only filled button. `min-h-11` and `text-base` on the name input.
- Affiliates portal: one filled button. "Apply" or "Copy your link", whichever the component already chooses based on state. Move the promo kit markup into a `<details>` whose summary is "Promo kit". Do not edit rate or holdback constants.
- Game board: delete the JSX line that renders `FirstGameTutorialBanner`. Leave the import deleted only if nothing else references it. Do not move `SaveStoryBanner`. Do not set `leftSidebarOpen` to `true` on mount. Add `story-prose` to the narration text wrapper in `components/hud/narration-panel.tsx` if it does not already use a serif body. Do not show choice text over the scene image. Alt text stays the location or the hero name.

- [ ] **Step 5: Extend the public copy scan**

In `tests/lib/copy-lint.test.ts`, add the new primitive files and any new public component file to the existing public-file list if they are imported by a public page. The assertion is the existing banned-substring regex. Do not add `components/game-board.tsx`, `components/hud/settings-panel.tsx`, or `app/account/account-client.tsx`.

- [ ] **Step 6: Run the surface tests**

Run: `pnpm exec vitest run tests/marketing/homepage-lobby-markup.test.ts tests/design/quiet-court.test.ts tests/game/scenario-gallery-markup.test.ts tests/game/daily-chronicle-markup.test.ts tests/game/save-story-markup.test.ts tests/game/chapter-recap-markup.test.ts tests/lib/copy-lint.test.ts tests/pwa/mobile-a11y-source.test.ts`

Expected: PASS. `mobile-a11y-source` must still fail the build if scene art renders `lookVibe` or `formatAppearance`. Do not add those strings.

- [ ] **Step 7: Commit**

```bash
git add components app tests/marketing/homepage-lobby-markup.test.ts tests/design/quiet-court.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: give every surface one primary action"
```

---

### Task 7: The Thread

**Files:**
- Modify: `lib/ai/dm-context.ts`
- Modify: `lib/game/dm-choices.ts`
- Modify: `lib/game/story-memory.ts`
- Modify: `components/story/story-choice-cards.tsx`
- Modify: `lib/game/continue-adventure.ts`
- Modify: `components/game/continue-adventure-card.tsx`
- Modify: `app/actions/retention-actions.ts`
- Modify: `components/game/streak-recap-card.tsx`
- Modify: `components/game/game-header.tsx` (one bond line; if the header has no quiet subtitle slot, put the line in `components/hud/narration-panel.tsx` directly above the choice list)
- Test: `tests/game/choice-stakes.test.ts`
- Test: `tests/game/continue-adventure.test.ts`
- Test: `tests/game/continue-card-markup.test.ts`
- Test: `tests/ai/dm-context.test.ts` (one assertion, do not rewrite the file)

**Interfaces:**
- Consumes: `splitChoicesFromDmText`, `quoteShareState`, `StoryMemory.promises`, companion `affection`.
- Produces:
  - `parseStakedChoice(line: string, index: number): { text: string; stake: "risk" | "heart" | "wit" }`
  - `bondWord(affection: number): "Strangers" | "Warm" | "Close" | "Devoted"`
  - `publicReturnLine(text: string | null | undefined, contentMode: "standard" | "mature"): string | null`
  - Optional `lastChoice?: { stake: "risk" | "heart" | "wit"; text: string }` on `StoryMemory`. Version stays `1`.

- [ ] **Step 1: Write the failing tests**

Create `tests/game/choice-stakes.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { bondWord, parseStakedChoice, publicReturnLine } from "@/lib/game/dm-choices"
import { quoteShareState } from "@/lib/game/quote-share"

describe("choice stakes", () => {
  it("reads a lane prefix and falls back by index", () => {
    expect(parseStakedChoice("heart: Ask him to wait", 0)).toEqual({
      text: "Ask him to wait",
      stake: "heart",
    })
    expect(parseStakedChoice("Draw the sword", 0).stake).toBe("risk")
    expect(parseStakedChoice("Draw the sword", 1).stake).toBe("heart")
    expect(parseStakedChoice("Draw the sword", 2).stake).toBe("wit")
  })

  it("names a bond without a number", () => {
    expect(bondWord(0)).toBe("Strangers")
    expect(bondWord(2)).toBe("Warm")
    expect(bondWord(4)).toBe("Close")
    expect(bondWord(6)).toBe("Devoted")
  })

  it("hides a return line the lobby must not show", () => {
    expect(publicReturnLine("Meet me at the bridge.", "standard")).toBe("Meet me at the bridge.")
    expect(publicReturnLine("Meet me at the bridge.", "mature")).toBeNull()
    expect(publicReturnLine("   ", "standard")).toBeNull()
    const explicit = ["cock", "tail"].join(" ")
    expect(quoteShareState({ contentMode: "standard", excerpt: explicit })).toBe("private")
    expect(publicReturnLine(explicit, "standard")).toBeNull()
  })
})
```

Build the explicit fixture inside the test file the way the snippet does, so this plan and any public component stay free of that word as a bare token. Do not copy the fixture into a marketing file.

In `tests/game/continue-adventure.test.ts`, add `returnLine: null` to the `toEqual` object. Add a case: a non-empty safe line is copied through, and a line that `publicReturnLine` rejects becomes `null`.

In `tests/game/continue-card-markup.test.ts`, replace the expected label `Continue adventure` with `Continue this tale`. Assert the card calls `signupRedirect` when `signedIn` is false, and that it renders `view.returnLine` only inside a conditional.

In `tests/ai/dm-context.test.ts`, add one test that builds a prompt with `memory.lastChoice = { stake: "heart", text: "Ask him to wait" }` and expects the prompt to contain `heart` and the sentence `The first sentence of this narration must show the consequence`. Also expect the choice instructions to require the prefixes `risk:`, `heart:`, and `wit:` and to ask for exactly 3 choices.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/choice-stakes.test.ts tests/game/continue-adventure.test.ts tests/game/continue-card-markup.test.ts tests/ai/dm-context.test.ts`

Expected: FAIL. The helpers do not exist. The prompt does not mention the consequence sentence.

- [ ] **Step 3: Implement the loop**

Put `parseStakedChoice`, `bondWord`, and `publicReturnLine` in `lib/game/dm-choices.ts` so the choice test has one import. `publicReturnLine` returns null when the text is blank, when `contentMode` is `"mature"`, when `quoteShareState` is `"private"`, or when the trimmed text is longer than 120 characters after a cut at the last space before 120. It does not add an ellipsis that changes meaning. A safe line is returned trimmed.

`bondWord`: 0–1 Strangers, 2–3 Warm, 4–5 Close, 6 or more Devoted.

`parseStakedChoice` accepts `heart:`, `risk:`, `wit:` with a colon and optional space. Without a prefix, index 0 is risk, 1 is heart, 2 is wit, and any later index is risk.

`StoryChoiceCards` parses each stored string. The button's accessible name is `${label}: ${text}` where the labels are Risk, Heart, and Wit. The visible control shows the label in Outfit at 16px and the action in Fraunces. `onSelect` still receives the stored string so the server can read the prefix. The button stays `min-h-11`, full width, and `active:scale-[0.98]`.

In `processPlayerAction`, before the model call, if the action starts with a stake prefix, set `memory.lastChoice` to `{ stake, text }` using the stripped text, and send only the stripped text to the model. Keep the raw prefix out of the narration the player reads back.

In `buildDmSystemPrompt`, replace the "3–4 numbered choices" instruction with exactly 3 lines, each starting with `risk: `, `heart: `, or `wit: `, max 9 words after the prefix, one of each lane. If `memory.lastChoice` is set, add one line: `The player's last stake was ${stake}. The first sentence of this narration must show the consequence of "${text}", then move on. Do not name the stake word.` Do not add a second system message. Do not raise `maxOutputTokens`.

`parseStoryMemory` copies `lastChoice` when the stake is one of the three and the text is a non-empty string under 200 characters. Otherwise it drops the field. Do not bump `version`.

`buildContinueAdventureView` gains an optional `returnLine?: string | null` and puts `publicReturnLine(input.returnLine, input.contentMode ?? "standard")` on the view. Add `contentMode` to the input, default `"standard"`. Update the existing `toEqual` with `returnLine: null`.

`loadLobbyRecap` passes the first open promise's `text` as `returnLine`, and the session's content mode. It passes the streak quote through `quoteShareState` and sets `quote` to null when the result is `"private"`. `StreakRecapCard` may keep the day count. It must not render a quote that skipped that filter. The simplest correct UI is to stop rendering `recap.quote` on the lobby card entirely, and let the continue card carry `returnLine`. Do that.

`ContinueAdventureCard` takes `signedIn: boolean`. The single button says "Continue this tale", stays `min-h-12 w-full text-base`, and navigates to `/game/${id}` when signed in and to `signupRedirect("/game/" + id)` when not. Above the button, if `view.returnLine` is non-null, one `<p>` shows it, clamped to 3 lines. No second button.

The bond line reads the recruited or primary companion with the highest affection, or, if none, the NPC with the highest affection at 2 or above. Render `{name} · {bondWord(affection)}` once, as quiet text, not a card. If nobody qualifies, render nothing.

- [ ] **Step 4: Run the thread tests and the prompt tests**

Run: `pnpm exec vitest run tests/game/choice-stakes.test.ts tests/game/continue-adventure.test.ts tests/game/continue-card-markup.test.ts tests/ai/dm-context.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The new public strings are "Continue this tale", "Risk", "Heart", "Wit", and the bond words. None of those are banned. Do not import the choice helper's test fixtures into a marketing file.

- [ ] **Step 5: Commit**

```bash
git add lib/ai/dm-context.ts lib/game/dm-choices.ts lib/game/story-memory.ts lib/game/continue-adventure.ts components/story/story-choice-cards.tsx components/game/continue-adventure-card.tsx components/game/streak-recap-card.tsx components/game/game-header.tsx components/hud/narration-panel.tsx app/actions/retention-actions.ts app/actions/game-engine-actions.ts tests/game/choice-stakes.test.ts tests/game/continue-adventure.test.ts tests/game/continue-card-markup.test.ts tests/ai/dm-context.test.ts
git commit -m "feat: show the stake of a choice and the promise that brings a player back"
```

---

### Task 8: Verify and stop

- [ ] **Step 1: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: all three succeed. Do not lower coverage thresholds to get there. If a test still expects `guestContinueHref` to return `/game/` or the lobby to contain `Play Free` or `No account needed`, update that test to the contracts in this plan. Do not restore guest play to make the test pass.

- [ ] **Step 2: Visual QA**

Check every row at **390×844** and again at **1280×800**. A row fails if the screen scrolls sideways, if a control is under 44px, if an input is under 16px, if more than one filled button is visible without opening a sheet, or if the play composer sits under the keyboard.

| Surface | 390×844 | 1280×800 |
| --- | --- | --- |
| `/` signed out | One rose button, "Create your free account". No scenario grid, no name field, no chips. Footer links wrap and are 44px tall. | The button sits in a `max-w-xl` column inside `max-w-5xl`. Side margins are empty. Type is Fraunces for the title and Outfit for the button. |
| `/` signed in, with a tale | "Continue this tale" is the only filled button. Library is below, not beside a second equal card. | Same column. No horizontal card carousel. |
| `/` signed in, no tale | "Begin a tale" opens "Choose a tale". The sheet is `100dvh`, scrolls inside, and clears the home indicator. | The sheet is still a sheet, not a second page of cards beside the hero. |
| `/signup` and `/login` | One submit. No "Continue as guest". Inputs are 16px and 44px. Keyboard does not zoom the page. | The form stays `max-w-xl`, centered. |
| `/pricing` | Featured plan only, one subscribe button. "Other plans" is closed. | Featured plan is not a four-up grid. The others stay inside the disclosure. |
| `/worlds`, `/world`, `/world/[slug]`, `/guides`, `/play/[slug]`, `/faq` | One primary action. No sideways overflow. Safe area above the title and below the last link. | `max-w-5xl` with a prose column. Footer links visible. |
| `/adventures` signed out | Lands on `/signup?next=%2Fadventures`, not an empty library. | Same redirect. |
| `/adventures` signed in | One continue button. Filter is closed. | The list is a single column, not a dense card mosaic. |
| `/game/[id]` signed out | Lands on `/signup?next=%2Fgame%2F...`. | Same redirect. |
| `/game/[id]` signed in | Story uses Fraunces at 18px. Composer is the action. Sidebar is closed. No tutorial banner. No prompt text on the scene image. Sheet and drawer clear the home indicator. | Story column stays readable. Sidebar stays closed until the menu is opened. No second column of competing cards. |
| Keyboard open on play | Composer moves with `--ios-keyboard-offset`. The latest choice is visible. The page does not grow sideways. | n/a |
| `/account` | One primary action. Date-of-birth control still present. | Sections stack. They do not become a dashboard grid. |
| `/join/[id]` signed out | Lands on `/signup?next=%2Fjoin%2F...`. | Same redirect. |
| `/join/[id]` signed in | "Take a seat" is the only filled button. | Form stays narrow. |
| `/affiliates` | One filled button. Promo kit is closed. | Same. The kit does not sit beside the apply button as a second card. |
| `/invite/[code]` | Still redirects home and does not ask for a password. | Same. |

Also confirm a signed-out `POST` to `/api/dm`, `/api/dm/stream`, `/api/dm/narrate`, `/api/generate-scene`, and `/api/generate-portrait` returns 401 and that the dev server log shows no model request. Confirm `GET /api/art/[assetKey]` for a cached key still returns bytes.

- [ ] **Step 2b: Playtest checklist**

Play a fresh signed-out visit and a signed-in tale at **390×844**, then repeat the layout rows that differ at **1280×800**. The release does not merge while any line is open.

| Check | Pass |
| --- | --- |
| Signed-out primary action is "Create your free account". No second filled button. | |
| Sign-up with `next` set to a game path lands in that game. A direct visit to the game while signed out returns to sign-up. | |
| A signed-out POST to `/api/dm` is 401 and does not call the model. | |
| Three choices are on screen. Each name starts with Risk, Heart, or Wit. The button is at least 44px tall. | |
| After a Heart choice, the next scene's first sentence follows from that action. The stake word itself is not spoken back. | |
| Leave and return. The continue card is the only filled button, labeled "Continue this tale". If a promise is safe, it is the line above the button. A private or opt-in-mode line is absent, not hinted at. | |
| The streak card does not show a raw narration quote. | |
| One bond word appears, or nothing. It is not a row of numbers. | |
| The composer stays above the keyboard. No sideways scroll. Inputs are 16px. Focus rings are visible. | |
| Reduced motion: the sheet and the button do not travel. | |
| Public pages have one primary action, Fraunces titles, Outfit UI, and no banned substring. | |
| Desktop at 1280×800 keeps the same primary action inside a narrow column with empty margins. The sidebar on the play screen stays closed until opened. | |

- [ ] **Step 3: Commit any test fixes from the full run**

```bash
git add -u
git commit -m "test: align wave 25 redesign and auth-gate checks"
```

Skip this commit if Step 1 was already clean.

---

## Out of scope

- Implementing this plan in the docs PR that adds this file.
- Releases 2–5: the deeper character creator, the 21 places, the 500-item library, and the cache split. See `docs/plans/eldoria-overhaul-roadmap.md`.
- A new SQL migration, a new table, or a column. `lastChoice` is optional on the existing JSON.
- A new LLM call, a new image prompt, or turning `/api/tts` back on.
- Mentioning the in-game age-gated mode on a public, marketing, SEO, billing, or share surface.
- A heat control, a second pace slider, a random bond, a streak-loss threat, or a fake countdown.
- Rewriting all 56 files in `components/ui`. Tokens and the four primitives are the system. The shadcn files inherit them.
- Deleting old anonymous rows. `claimGuestGames` still attaches them after sign-up.

## Requirement map

| Requirement | Task |
| --- | --- |
| Palette, type pairing, spacing, radius, motion | Task 1 |
| Primitives in `components/ui` | Task 2 |
| Applied to every listed surface, one action, sheets for the rest | Task 6 |
| The Thread: stake, consequence, safe return line, one bond word | Task 7 |
| iPhone 44px, 16px inputs, safe area, 100dvh, no overflow | Tasks 1, 2, 6, Task 8 |
| Desktop still composed | Task 6 widths, Task 8 |
| PG-13 public copy, no prompt text on images, filtered return line | Tasks 6 and 7, copy-lint |
| Account required to start, continue, or spend | Tasks 3, 4, 5 |
| Server-side, not only UI | Task 4 routes and engine, Task 3 `getUserId` |
| Redirect to `/signup` with a return URL | Task 5 |
| Tests for 401 and redirect | Tasks 3, 4, 5 |
| Quality bar and merge checklist | Quality bar, Task 8 |
| $0 stack, no new SQL, no extra model call | Global constraints, Task 4 leaves TTS at 410, Task 7 reuses the DM call |

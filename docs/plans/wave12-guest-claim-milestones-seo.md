# Wave 12 — Guest Claim Polish, Adventurer Milestones, and Play SEO

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After two turns, a guest on iPhone sees one dismissible path back into the same campaign through signup or Google, trophies fall out of data the game already stores, and six PG-13 `/play` pages advertise those tales with FAQ rich results.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure banner gate plus a transactional guest claim that already exists, pointed at `/game/[sessionId]` instead of `/auth/continue`. Batch 2 is a pure milestone function over events, `story_memory`, and the existing UTC streak. Batch 3 replaces the two static play pages with one static `[slug]` catalog. No migration. No new paid service. No new npm dependency. No new LLM call.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `sonner` toasts, existing `playSfx` in `lib/audio/sfx.ts`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `2727eae` (`docs: Wave 11 plan for campaigns, world builder, and approach (#71)`). There is no `app/play/[slug]/page.tsx`. Play URLs are two static routes: `app/play/fantasy-romance/page.tsx` and `app/play/solo-rpg/page.tsx`. There is no `submitPlayerAction`. The turn entry is `sendPlayerAction` in `app/actions/game-engine-actions.ts`. There is no `playDiceSfx` replacement to invent for trophies. Dice audio is already `playDiceSfx` → `playSfx("dice", enabled)`. Add a fourth recipe id `"milestone"`. Do not add `scripts/023_*.sql`. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`.

Before editing `app/play/[slug]/page.tsx`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. `params` in this repo is already a `Promise` (`app/game/[sessionId]/page.tsx`). The play page stays a server component. Do not add a `"use client"` directive to it or to `components/marketing/play-landing.tsx`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets are at least 44px (`min-h-11 min-w-11`). The play-page primary CTA and the save-story primary CTA are 48px (`min-h-12`). Text inputs stay at least 16px. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule. Page roots this wave touches stay `min-h-dvh` or `h-[var(--app-height,100dvh)]` and `overflow-x-hidden`. The game shell is already `max-w-[100vw] overflow-x-hidden`. `PublicShell` already uses `pt-[max(1.5rem,env(safe-area-inset-top))]` and `pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Do not add a new `position: fixed` bar. The save-story banner sits in normal flow under `FirstGameTutorialBanner`. Trophy chips scroll inside `overflow-x-auto` with `min-w-0` so eight labels cannot widen the page at 375px. No `maximumScale`. No `userScalable: false`.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`. Do not call that helper from any new file. Do not change it.
- Mature Mode is never mentioned on `/`, `/pricing`, `/world`, `/world/[slug]`, `/play/*`, `/invite/*`, guest signup prompts, milestone copy, `/sitemap.xml`, JSON-LD, or any public marketing or billing surface. `tests/lib/copy-lint.test.ts` must stay green. New public files are listed in Task 3 and must not contain the substring `mature`, `nsfw`, or `21+`, including comments. Do not add `components/game-board.tsx`, `components/game/game-sidebar.tsx`, `app/account/account-client.tsx`, or `app/actions/auth-actions.ts` to `PUBLIC_MARKETING_SURFACES`. Those files already contain those words for in-game settings, the account date-of-birth toast, or the adult gate.
- Zero new paid services. Zero new SQL files. Do not add columns. Do not add tables. Milestones are computed. The save-story dismiss flag lives in `sessionStorage`, not in Postgres. Sound stays a Web Audio recipe. No `.mp3`, `.wav`, or `.ogg`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. Server actions stay thin and call those functions. The verification command for this wave is `pnpm typecheck && pnpm test && pnpm build`. `package.json` already defines `typecheck`, `test`, and `build`.
- Never render art-prompt text on, under, or as the `alt` of an image. Do not pass narration, `lookVibe`, `formatAppearanceForPrompt`, `formatAppearanceSummary`, a generate-scene prompt, or FAQ answers as `alt`, as a caption, or as children of `CachedArtImage` / `Image`. Trophy chips are text. The save-story banner has no image. Play-page JSON-LD is a script tag, not an overlay.
- Do not invent player counts, star ratings, testimonials, countdown timers, or "only N left" scarcity.
- Do not delete `game_events` rows, `ai_audit_log` rows, or `game_engine_outputs` rows. Claim updates `owner_user_id`, `players.user_id`, and `ai_audit_log.user_id`. It does not delete the anonymous `user` row.

## Locked decisions

1. **`/signup?next=/auth/continue` is the wrong link.** `sanitizeAuthReturnPath` (`lib/auth-return-path.ts`) returns `"/"` when the path is `/auth/continue` or starts with `/auth/continue/`. `tests/auth/social-providers.test.ts` already asserts that, including `/auth/continue?next=/pricing`. A banner that used that URL would claim the guest, then send the player to the lobby. The banner href is `/signup?next=` plus `encodeURIComponent("/game/" + sessionId)`. Email signup already calls `claimGuestGames()` and then `window.location.assign(returnPath)` (`components/auth/auth-form.tsx`). Google and Apple already call `buildSocialAuthCallbackURL(returnPath)`, which becomes `/auth/continue?next=%2Fgame%2F{id}` and only then assigns `next`. Do not start OAuth from the banner. Signup still requires the legal checkbox before `SocialSignInButtons` enables Google.
2. **Who counts as a guest.** `isGuest()` in `lib/auth.ts` is true when `getAuthSession()` returns null. Anonymous cookie users are guests. Pass that boolean from `app/game/[sessionId]/page.tsx` through `GameRoom` into `GameBoard`. Do not infer it from email on the client. The player row has no email.
3. **The banner shows only on the board, only after two saved turns.** `GameRoom` mounts `GameBoard` only after `currentPlayer.character_name` is set and `session.status !== "waiting"`. Count `events` whose `event_type === "player_action"`. Do not count `optimisticAction`. Threshold constant is `2`. Hide while `isInitializing` is true. Dismiss writes `sessionStorage` key `eldoria_save_story_dismissed:` + `sessionId` and hides until that tab closes. Storage failures are ignored. Signed-in players never see it.
4. **Claim stays one function.** `claimGuestGames` in `app/actions/auth-actions.ts` already moves `game_sessions.owner_user_id`, `players.user_id`, and `ai_audit_log.user_id` from the anon cookie id to the Better Auth user id, then calls `clearAnonCookies()`. No-op when there is no session, no anon cookie, or the ids match. Wrap the three writes in `db.transaction`. Clear cookies only after the transaction commits. Do not add a rate limit. Do not call `grantCredits`, `maybeGrantPlayerReferralOnFirstTurn`, or any AI function. A different browser has no anon cookie, so `claimed` is `0`. That case still navigates. It cannot be fixed without a new table.
5. **A failed claim does not navigate away from the story.** Today both `AuthForm` and `/auth/continue` swallow errors and still assign `returnPath`. If `getGameSession` then runs as the new account, access fails (`owner_user_id` and `players.user_id` are still the guest) and `app/game/[sessionId]/page.tsx` redirects to `/join/${sessionId}` when `getMyPlayer` returns null. On throw: stay on the auth screen, show the error copy below, and offer Try again. Try again calls `claimGuestGames()` and, on success, `window.location.assign(returnPath)`. A secondary control may leave. Its label is `Go to the lobby` and its href is `/`, not the game, so it does not look like the story was saved.
6. **Auth cross-links keep `next`.** `AuthForm` currently links to `/login`, `/signup`, and `/` with no query. When `returnPath` is not `/`, the switch link is `/login?next=` or `/signup?next=` with the encoded sanitized path. `Continue as guest` uses the return path when it starts with `/game/`, otherwise `/`.
7. **Trophies are derived, never stored.** `lib/game/milestones.ts` is pure. No `localStorage` unlock set. No column. The in-game sheet evaluates the open session's events and `storyMemory`, plus the numeric streak passed from the server. The account page evaluates every campaign the signed-in user owns or sits, plus the same streak. Same eight ids, same titles. A fresh visit does not toast trophies that are already unlocked.
8. **Thresholds, using helpers that already exist.** `first-steps`: `turnCount >= 1`. `natural-20`: a `dice_roll` event whose `d20BannerModel` (`lib/game/dice-summary.ts`) returns `natural === 20`. Non-d20 dice, including a `2d6` that totals 20, stay locked. The kept face is `results[0]`, which is what `d20BannerModel` already uses, so a dropped 20 on disadvantage does not count. `chronicler`: `turnCount >= 10`. `deep-legend`: `turnCount >= 25`. `heartbound`: any `StoryMemoryCompanion` whose `milestoneForScore(affection) !== "none"` (affection `>= 2`, the existing `warm` step). NPC affection does not count. A new Hollow Crown memory has Miri Vale at affection `1` and Ashfang at `0`, so it starts locked. `world-wanderer`: `buildAdventureJournal(memory).places.length >= 3` (that function already trims, case-folds, and includes `scene.where`). `devoted-reader`: `(memory.bookmarks ?? []).length >= 3`. `flame-keeper`: `streakDays >= 3`, where streak days are `consecutiveUtcStreak` over `ai_audit_log` rows with `kind = "turn"` for that user, the same query `loadLobbyRecap` uses. Do not count `tts` or `image` rows.
9. **Where the strip appears.** `components/hud/milestones-strip.tsx` is presentational. `CharacterSheet` renders it under the portrait row and above `CharacterPanel`, on both `GameSidebar` and `MobileDrawerContent`, because both already render `CharacterSheet`. `AccountClient` renders it as the first block inside its `space-y-4` wrapper, above the subscription section. Account is already signed-in only (`app/account/page.tsx` redirects when `getAuthSession()` has no user). Guests do not get an account strip.
10. **One chime, opt-in.** Add `SfxKind` `"milestone"` and `playMilestoneSfx(enabled)` as `return playSfx("milestone", enabled)`. Gain per tone stays `<= 0.05`. The chime stays under half a second. `playSfx` already returns `"muted"` when `enabled` is false and `"unavailable"` when `window` or `AudioContext` is missing. Call it from `GameBoard` only when an id flips from locked to unlocked after the first evaluation. Seed the seen set on mount with no toast and no chime. `sfxEnabled` comes from `useReaderPreferences` and defaults false. `unlockSfx()` is already called from the send and bookmark click paths. The effect may call `unlockSfx()` before `playMilestoneSfx`; it must not throw. The strip and the account page do not import `sfx.ts`.
11. **Play URLs are one catalog.** `lib/seo/play-landings.ts` holds six entries. `app/play/[slug]/page.tsx` uses `generateStaticParams`, `dynamic = "force-static"`, and `dynamicParams = false`. Unknown slugs call `notFound()` from both `generateMetadata` and the page. Delete `app/play/fantasy-romance/page.tsx` and `app/play/solo-rpg/page.tsx`. A specific folder would shadow `[slug]` and those two URLs would miss the FAQ. Existing title, description, heading, lede, and points for the two current pages are copied verbatim into the catalog.
12. **JSON-LD is two objects, safely serialized.** Keep `audienceJsonLd` (`@type` `["WebApplication", "VideoGame"]`). Add `faqPageJsonLd`. Add `serializeJsonLd`, which is `JSON.stringify(data).replace(/</g, "\\u003c")`. `PlayLanding` uses that helper for every script tag. Do not pass raw `JSON.stringify` into `dangerouslySetInnerHTML`. Do not build a `<script>` string by concatenation. No `BreadcrumbList` on play pages. That helper stays for `/world/[slug]`.
13. **Every play CTA is `/?scenario=` plus a real `STARTER_SCENARIOS` id.** The lobby already selects that id in `components/game-lobby.tsx` and does not auto-create a session, so a crawler GET does not start a game. `PublicShell`'s default CTA stays `Play free` → `/` at `min-h-11` for `/world` pages. Play pages pass a 48px label and the scenario href, and `PublicShell` renders one CTA, not two.
14. **Co-op copy stays true.** `/?scenario=ironspire-heist` preselects a solo scenario. Party play is the lobby control labeled `Play with friends`, which creates a campaign or joins with an invite code. The co-op FAQ says that. It does not say the button itself opens a multiplayer session.
15. **Copy that ships.** Banner heading `Save your story`. Banner body `Two turns in, this tale still lives on this guest play. An account keeps it on your login.` Primary CTA `Continue with Google / Sign Up`. Secondary `I already have an account`. Dismiss accessible name `Dismiss save reminder`. Claim error `We saved your login, but the guest story is not attached yet. Try again.` Try again `Try again`. Escape `Go to the lobby`. Toast `Trophy unlocked: {title}`. Strip heading `Trophies`. Locked chip accessible name `{title}, locked`. Unlocked chip accessible name `{title}, unlocked`.

## File map

| File | Responsibility |
| --- | --- |
| `lib/game/save-story.ts` | Banner gate, signup and login hrefs. Pure. |
| `lib/auth-return-path.ts` | `authSwitchHref`, `guestContinueHref`. |
| `components/game/save-story-banner.tsx` | Dismissible banner. No fetch. |
| `app/actions/auth-actions.ts` | Transaction around the existing claim writes. |
| `components/auth/auth-form.tsx` | Preserve `next`. Do not navigate when claim throws. |
| `app/auth/continue/page.tsx` | Same failure behavior after Google or Apple. |
| `app/game/[sessionId]/page.tsx` | Pass `isGuest` and `playStreak`. |
| `components/game-room.tsx` | Forward those props. |
| `components/game-board.tsx` | Mount the banner. Compute trophies. Toast and chime. |
| `lib/game/milestones.ts` | Pure evaluator and session/account reducers. |
| `lib/audio/sfx.ts` | `"milestone"` recipe and `playMilestoneSfx`. |
| `app/actions/milestone-actions.ts` | Read streak and account signals. No writes. |
| `components/hud/milestones-strip.tsx` | Horizontal trophy scroller. |
| `components/hud/character-sheet.tsx` | Host the strip. |
| `components/game/game-sidebar.tsx`, `components/game/mobile-drawer-content.tsx` | Pass `milestones`. |
| `app/account/page.tsx`, `app/account/account-client.tsx` | Account strip. |
| `lib/seo/play-landings.ts` | Six landing records. |
| `lib/seo/json-ld.ts` | `faqPageJsonLd`, `serializeJsonLd`. |
| `lib/seo/public-routes.ts` | Four new sitemap paths. |
| `components/marketing/play-landing.tsx`, `components/marketing/public-shell.tsx` | FAQ and one 48px CTA. |
| `app/play/[slug]/page.tsx` | Static slug page. |
| Delete `app/play/fantasy-romance/page.tsx`, `app/play/solo-rpg/page.tsx` | They would shadow the dynamic route. |

## Verified contracts (do not rename)

These symbols exist on `main` at `2727eae`. Call them. Do not invent a second claim function or a second streak function with different day math.

```ts
// lib/auth.ts
export async function isGuest(): Promise<boolean> // true when getAuthSession() is null
export async function getAuthSession(): Promise<Session | null>
export async function getAnonUserId(): Promise<string | null> // cookie eldoria_user_id, does not create
export async function getUserId(): Promise<string> // session id, else anon cookie, else create anon user
export async function clearAnonCookies(): Promise<void>

// app/actions/auth-actions.ts
export async function claimGuestGames(): Promise<{ claimed: number }>
export async function recordLegalAcceptance(): Promise<{ ok: true } | { ok: false }>

// lib/auth-return-path.ts
export function sanitizeAuthReturnPath(raw: string | null | undefined, fallback = "/"): string
export function resolveAuthReturnFromSearchParams(input: { next?: string | null; redirect?: string | null }): string
export function buildSocialAuthCallbackURL(returnPath: string, opts?: { recordLegal?: boolean }): string
// buildSocialAuthCallbackURL("/game/uuid") === "/auth/continue?next=%2Fgame%2Fuuid"

// app/signup/page.tsx and app/login/page.tsx
// searchParams: Promise<{ next?: string; redirect?: string }>
// returnPath = resolveAuthReturnFromSearchParams(params)
// <AuthForm mode returnPath={returnPath} providers={providers} />

// app/actions/game-actions.ts
export async function getGameSession(session_id: string): Promise<GameSession | null>
// owner_user_id === userId OR a players row with that user_id. Otherwise throw
// "You don't have access to this game session"
export async function getMyPlayer(session_id: string): Promise<Player | null>
// matches players.session_id + players.user_id. Null sends the page to /join/[sessionId].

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
export interface DiceRoll {
  dice: string
  results: number[]
  modifier?: number
  total: number
  purpose?: string
  success?: boolean
  dc?: number
  advantage?: boolean
  disadvantage?: boolean
  dropped?: number[]
}

// lib/game/dice-summary.ts
export function d20BannerModel(roll: DiceRoll): D20BannerModel | null
// null unless dice is d20 or 1d20. natural is results[0] when that value is finite, else total.

// lib/game/story-memory.ts
export interface StoryMemory {
  version: 1
  companions: StoryMemoryCompanion[] // affection: number
  npcs: StoryMemoryNpc[]
  places: string[]
  scene: StoryMemoryScene // { where, present, timeOfDay, tension, beat }
  bookmarks?: StoryBookmark[]
  // also threads, quests, facts, player, lastTurn, archivedAt, customWorld, ...
}
export function milestoneForScore(score: number): BondMilestone
// "intimacy" >= 8, "trust" >= 5, "warm" >= 2, else "none"
export type BondMilestone = "none" | "warm" | "trust" | "intimacy"

// lib/game/adventure-journal.ts
export function buildAdventureJournal(memory: StoryMemory | null | undefined): AdventureJournal
// places: { name: string }[], deduped trim + lower-case, including scene.where
// null memory returns places: []

// lib/game/story-bookmarks.ts
export interface StoryBookmark {
  id: string
  eventId: string
  excerpt: string
  scene: string
  savedAt: string
  contentMode: "standard" | "mature" // do not print this word in milestone UI
}

// lib/game/play-streak.ts
export function utcDayKey(date: Date): string
export function consecutiveUtcStreak(playDays: string[], now?: Date): { count: number; continuesToday: boolean }

// app/actions/retention-actions.ts loadLobbyRecap
// streak source, do not change its null contract:
// ai_audit_log.created_at where user_id = current user AND kind = "turn" AND created_at >= now - 400 days
// days = those timestamps through utcDayKey, then consecutiveUtcStreak

// lib/db/schema.ts
// gameSessions.owner_user_id text
// gameSessions.story_memory jsonb
// players.user_id text, players.session_id text
// aiAuditLog.user_id text, aiAuditLog.kind varchar(20) default "turn"
// gameEvents.event_type varchar(50), gameEvents.dice_data json, gameEvents.session_id

// lib/audio/sfx.ts
export type SfxKind = "dice" | "level_up" | "bookmark" // add "milestone"
export function playSfx(kind: SfxKind, enabled: boolean): "played" | "muted" | "unavailable"
export function playDiceSfx(enabled: boolean): "played" | "muted" | "unavailable"
export function unlockSfx(): void
export function sfxRecipe(kind: SfxKind): readonly ToneStep[]

// hooks/useReaderPreferences.ts
// prefs.sfxEnabled defaults false

// lib/seo/public-routes.ts
export const PUBLIC_SITEMAP_PATHS // includes "/play/fantasy-romance" and "/play/solo-rpg" only
export function allPublicSitemapPaths(): string[]
export function publicPageMetadata(input: { title: string; path: string; description?: string }): Metadata
export function siteOriginFromEnv(): string

// lib/seo/json-ld.ts
export function audienceJsonLd(input: { origin: string; path: string; name: string; description: string }): object
export function breadcrumbJsonLd(input: { origin: string; slug: string; title: string }): object

// lib/game/starter-scenarios.ts
export const STARTER_SCENARIOS: readonly StarterScenario[]
export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined
// ids used by this wave:
// blackmere-castle, starfall-academy, sunken-court, briarwood-mystery, ashen-frontier, ironspire-heist

// components/marketing/play-landing.tsx
export function PlayLanding({ heading, lede, points, jsonLd }: { ... jsonLd: Record<string, unknown> }): JSX
// Today one <script type="application/ld+json"> via JSON.stringify. Replace that call.

// app/sitemap.ts
// maps allPublicSitemapPaths() to absolute urls. Do not hand-list paths here.

// components/game-board.tsx
// {!isInitializing && <FirstGameTutorialBanner />}  — insert the save-story banner immediately after this line
// const { prefs } = useReaderPreferences()
// events, storyMemory, initialSession.id are already in scope
```

## Catalog (Batch 3 copy — use these strings verbatim)

`scenarioId` values are `STARTER_SCENARIOS` ids. `path` is `/play/` + `slug`. Button `min-h-12`. Href is `/?scenario=` + `scenarioId`.

### `fantasy-romance` (existing words, do not rewrite the marketing paragraph)

- title: `Fantasy Romance RPG — Eldoria`
- description: `A free fantasy romance RPG in the browser. Make choices, meet companions, and keep a story that remembers you.`
- heading: `A fantasy romance you play`
- lede: `Eldoria is a fantasy romance told one choice at a time. You meet companions with their own wants, and the story remembers who you trusted.`
- points:
  - `Play in the browser. Nothing to install.`
  - `Twelve turns a day are free.`
  - `Dice, danger, and a slow story. The public tale stays PG-13.`
- scenarioId: `blackmere-castle`
- playLabel: `Play Blackmere Castle`
- faqs:
  1. Q `Is this a romance I play?` A `Yes. You make choices, roll dice, and meet companions with their own wants. The button opens the lobby with Blackmere Castle selected.`
  2. Q `What does the public tale include?` A `A slow story, danger, and dice. The public tale stays PG-13.`
  3. Q `How many turns are free?` A `Twelve turns a day are free. Nothing to install.`

### `solo-rpg` (existing words, do not rewrite the marketing paragraph)

- title: `Solo Tabletop RPG — Eldoria`
- description: `A free solo tabletop RPG in the browser. One hero, real dice, and a story that remembers you.`
- heading: `A solo tabletop RPG in your browser`
- lede: `You do not need a table or a party. Eldoria deals the dice, keeps the rules, and writes the next scene from what you do.`
- points:
  - `One hero. You can still meet companions on the road.`
  - `Rolls are real. Failed checks change the scene.`
  - `Twelve turns a day are free.`
- scenarioId: `starfall-academy`
- playLabel: `Play a solo story`
- faqs:
  1. Q `Do I need a game master or a group?` A `No. Eldoria deals the dice and writes the next scene from what you do. The button selects Starfall Academy. You can pick another scenario in the lobby.`
  2. Q `Are the rolls real?` A `Yes. Failed checks change the scene.`
  3. Q `How many turns are free?` A `Twelve turns a day are free.`

### `gothic-romance` (new)

- title: `Gothic Romance RPG — Eldoria`
- description: `A free gothic romance RPG in the browser. A night palace, a masked court, and a story that remembers you.`
- heading: `A gothic romance you can play tonight`
- lede: `The Sunken Court is a tide-flooded palace where the lamps gutter and one companion already knows your name. You choose what happens next.`
- points:
  - `Play in the browser. Nothing to install.`
  - `A night palace, a dripping ledger, and a slow courtship.`
  - `The public tale stays PG-13. Twelve turns a day are free.`
- scenarioId: `sunken-court`
- playLabel: `Play The Sunken Court`
- faqs:
  1. Q `Can I play this gothic romance alone?` A `Yes. You are one hero. The button opens the lobby with The Sunken Court selected.`
  2. Q `What tone is the public tale?` A `A night court, danger, and a slow story. The public tale stays PG-13.`
  3. Q `How do I keep the story?` A `You can start as a guest. Create an account when you want the tale kept on your login.`

### `cozy-fantasy` (new)

- title: `Cozy Fantasy RPG — Eldoria`
- description: `A free cozy fantasy RPG in the browser. A warm tavern, a quiet mystery, and a story that remembers you.`
- heading: `A cozy fantasy RPG by the fire`
- lede: `The Briarwood keeps a stool for a regular who did not come back, and the cider is still warm. You decide whether to sit or step into the rain.`
- points:
  - `One hero in a warm tavern mystery.`
  - `Companions speak. You choose the next step.`
  - `Twelve turns a day are free. Nothing to install.`
- scenarioId: `briarwood-mystery`
- playLabel: `Play The Briarwood Mystery`
- faqs:
  1. Q `What kind of cozy fantasy is this?` A `A tavern mystery in Rivervale. The button opens the lobby with The Briarwood Mystery selected.`
  2. Q `Do I need a party?` A `No. One hero is enough. Companions can join the scene as the story goes.`
  3. Q `How many turns are free?` A `Twelve turns a day are free.`

### `dark-fantasy` (new)

- title: `Dark Fantasy RPG — Eldoria`
- description: `A free dark fantasy RPG in the browser. Ash on the road, real dice, and a story that remembers you.`
- heading: `A dark fantasy RPG with real dice`
- lede: `The Ashen Frontier is a burned mile of border road and a storm that will hide the tracks. You pick a road. Failed checks change the night.`
- points:
  - `Ash, weather, and a choice that will not wait.`
  - `Rolls are real. The scene changes when you miss.`
  - `The public tale stays PG-13. Twelve turns a day are free.`
- scenarioId: `ashen-frontier`
- playLabel: `Play The Ashen Frontier`
- faqs:
  1. Q `How dark is the public tale?` A `Ash, storms, and hard choices. The public tale stays PG-13.`
  2. Q `Which story does the button open?` A `The Ashen Frontier, selected in the lobby. You can still choose another scenario before you begin.`
  3. Q `How many turns are free?` A `Twelve turns a day are free. Nothing to install.`

### `coop-rpg` (new)

- title: `Co-op RPG Online — Eldoria`
- description: `A free co-op fantasy RPG in the browser. Start a tale, then invite friends to the same table.`
- heading: `A co-op RPG you play in the browser`
- lede: `Start with a heist on a ticking bell, or open a table and send your friends an invite. The story remembers the table you are at.`
- points:
  - `The Ironspire Heist is one way in: one vault, one companion, one shift bell.`
  - `Play with friends on the lobby opens a campaign and an invite.`
  - `Twelve turns a day are free. Nothing to install.`
- scenarioId: `ironspire-heist`
- playLabel: `Play The Ironspire Heist`
- faqs:
  1. Q `Can friends share a story?` A `Yes. On the lobby, Play with friends lets you name a campaign and invite them, or join with their code. The button on this page selects The Ironspire Heist so you can also start alone.`
  2. Q `Does that button open a multiplayer session by itself?` A `No. It opens the lobby with The Ironspire Heist selected. Party play is the Play with friends control on that page.`
  3. Q `Do we each need an account first?` A `You can start as a guest. An account keeps the campaign on your login when you want it saved. Twelve turns a day are free.`

None of these strings contain `mature`, `nsfw`, `21+`, a star rating, a player count, or a countdown.

---

### Task 1: Save-story gate and guest-claim return path

**Files:**
- Create: `lib/game/save-story.ts`
- Create: `components/game/save-story-banner.tsx`
- Create: `tests/game/save-story.test.ts`
- Create: `tests/game/save-story-markup.test.ts`
- Create: `tests/auth/claim-guest-source.test.ts`
- Modify: `lib/auth-return-path.ts`
- Modify: `tests/auth/social-providers.test.ts`
- Modify: `app/actions/auth-actions.ts` (`claimGuestGames`)
- Modify: `components/auth/auth-form.tsx`
- Modify: `app/auth/continue/page.tsx`
- Modify: `app/game/[sessionId]/page.tsx`
- Modify: `components/game-room.tsx`
- Modify: `components/game-board.tsx` (banner only; trophies are Task 2)
- Modify: `tests/lib/copy-lint.test.ts` (banner file only; play paths are Task 3)

**Interfaces:**
- Consumes: `sanitizeAuthReturnPath`, `claimGuestGames`, `isGuest`, `GameEvent.event_type`
- Produces:
  - `SAVE_STORY_TURN_THRESHOLD = 2`
  - `shouldShowSaveStoryBanner({ isGuest, playerActionCount, dismissed }): boolean`
  - `countPlayerActions(events: { event_type: string }[]): number`
  - `saveStorySignupHref(sessionId: string): string`
  - `saveStoryLoginHref(sessionId: string): string`
  - `authSwitchHref(mode: "login" | "signup", returnPath: string): string`
  - `guestContinueHref(returnPath: string): string`
  - `SaveStoryBanner({ sessionId, visible }: { sessionId: string; visible: boolean })`

- [ ] **Step 1: Write the failing unit tests**

Create `tests/game/save-story.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { sanitizeAuthReturnPath } from "@/lib/auth-return-path"
import { authSwitchHref, guestContinueHref } from "@/lib/auth-return-path"
import {
  SAVE_STORY_TURN_THRESHOLD,
  countPlayerActions,
  saveStoryLoginHref,
  saveStorySignupHref,
  shouldShowSaveStoryBanner,
} from "@/lib/game/save-story"

const SESSION = "00000000-0000-4000-8000-000000000001"

describe("save story banner gate", () => {
  it("shows for a guest at two saved turns and hides otherwise", () => {
    expect(SAVE_STORY_TURN_THRESHOLD).toBe(2)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 1, dismissed: false })).toBe(false)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 2, dismissed: false })).toBe(true)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 9, dismissed: true })).toBe(false)
    expect(shouldShowSaveStoryBanner({ isGuest: false, playerActionCount: 4, dismissed: false })).toBe(false)
  })

  it("counts persisted player actions only", () => {
    expect(
      countPlayerActions([
        { event_type: "narration" },
        { event_type: "player_action" },
        { event_type: "dice_roll" },
        { event_type: "player_action" },
      ]),
    ).toBe(2)
  })

  it("points signup at the campaign, which the sanitizer allows", () => {
    const href = saveStorySignupHref(SESSION)
    expect(href).toBe(`/signup?next=${encodeURIComponent(`/game/${SESSION}`)}`)
    expect(saveStoryLoginHref(SESSION)).toBe(`/login?next=${encodeURIComponent(`/game/${SESSION}`)}`)
    const next = new URL(href, "https://eldoria.app").searchParams.get("next")
    expect(sanitizeAuthReturnPath(next)).toBe(`/game/${SESSION}`)
    expect(href).not.toContain("/auth/continue")
  })

  it("refuses a session id that is not a uuid-shaped token", () => {
    expect(saveStorySignupHref("/login")).toBe("/signup")
    expect(saveStorySignupHref("https://evil.test")).toBe("/signup")
    expect(saveStoryLoginHref("../admin")).toBe("/login")
  })

  it("keeps the auth switch on the campaign and sends a guest back into the game", () => {
    expect(authSwitchHref("login", `/game/${SESSION}`)).toBe(
      `/login?next=${encodeURIComponent(`/game/${SESSION}`)}`,
    )
    expect(authSwitchHref("signup", "/")).toBe("/signup")
    expect(guestContinueHref(`/game/${SESSION}`)).toBe(`/game/${SESSION}`)
    expect(guestContinueHref("/pricing")).toBe("/")
    expect(guestContinueHref("/auth/continue")).toBe("/")
  })
})
```

Create `tests/game/save-story-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("save story banner markup", () => {
  it("is an in-flow 44px prompt with the locked copy", () => {
    const src = read("components/game/save-story-banner.tsx")
    expect(src).toMatch(/Save your story/)
    expect(src).toMatch(/Continue with Google \/ Sign Up/)
    expect(src).toMatch(/I already have an account/)
    expect(src).toMatch(/Dismiss save reminder/)
    expect(src).toMatch(/min-h-12/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).toMatch(/text-base/)
    expect(src).toMatch(/eldoria_save_story_dismissed:/)
    expect(src).toMatch(/saveStorySignupHref/)
    expect(src).not.toMatch(/position:\s*fixed|fixed inset|mature|nsfw|21\+/i)
    expect(src).not.toMatch(/<img|CachedArtImage|prompt/i)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/SaveStoryBanner/)
    expect(board).toMatch(/shouldShowSaveStoryBanner/)
    expect(board).toMatch(/countPlayerActions/)
  })
})
```

Create `tests/auth/claim-guest-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("claim guest games source", () => {
  it("moves owner, seat, and turn audit rows in one transaction", () => {
    const src = read("app/actions/auth-actions.ts")
    const start = src.indexOf("export async function claimGuestGames")
    const end = src.indexOf("export async function setDateOfBirth")
    const fn = src.slice(start, end)
    expect(fn).toMatch(/db\.transaction/)
    expect(fn).toMatch(/gameSessions/)
    expect(fn).toMatch(/owner_user_id/)
    expect(fn).toMatch(/players/)
    expect(fn).toMatch(/aiAuditLog/)
    expect(fn).toMatch(/clearAnonCookies/)
    expect(fn.indexOf("db.transaction")).toBeLessThan(fn.indexOf("clearAnonCookies"))
    expect(fn).not.toMatch(/grantCredits|generateText|maybeGrantPlayerReferralOnFirstTurn/)
  })

  it("does not leave the auth screens when claim throws", () => {
    const form = read("components/auth/auth-form.tsx")
    const cont = read("app/auth/continue/page.tsx")
    expect(form).toMatch(/We saved your login, but the guest story is not attached yet/)
    expect(form).toMatch(/authSwitchHref/)
    expect(form).toMatch(/guestContinueHref/)
    expect(cont).toMatch(/We saved your login, but the guest story is not attached yet/)
    expect(cont).toMatch(/Try again/)
    expect(cont).toMatch(/Go to the lobby/)
    expect(cont).toMatch(/min-h-12/)
    expect(cont).toMatch(/overflow-x-hidden/)
    expect(cont).toMatch(/safe-area-inset-bottom/)
    expect(cont).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

Append to `tests/auth/social-providers.test.ts` inside the existing `sanitizeAuthReturnPath` describe, or as a sibling describe in that file:

```ts
describe("auth switch hrefs", () => {
  it("encodes a safe next and drops the continue loop", () => {
    expect(authSwitchHref("signup", "/game/00000000-0000-4000-8000-000000000001")).toBe(
      "/signup?next=%2Fgame%2F00000000-0000-4000-8000-000000000001",
    )
    expect(authSwitchHref("login", "//evil.test")).toBe("/login")
    expect(guestContinueHref("/game/00000000-0000-4000-8000-000000000001?x=1")).toBe(
      "/game/00000000-0000-4000-8000-000000000001?x=1",
    )
  })
})
```

Import `authSwitchHref` and `guestContinueHref` from `@/lib/auth-return-path` in that test file.

- [ ] **Step 2: Run the new tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/save-story.test.ts tests/game/save-story-markup.test.ts tests/auth/claim-guest-source.test.ts tests/auth/social-providers.test.ts`

Expected: FAIL because `lib/game/save-story.ts` does not exist and `authSwitchHref` is not exported.

- [ ] **Step 3: Implement the pure helpers**

Create `lib/game/save-story.ts`:

```ts
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const SAVE_STORY_TURN_THRESHOLD = 2

export function countPlayerActions(events: { event_type: string }[]): number {
  return events.reduce((n, event) => n + (event.event_type === "player_action" ? 1 : 0), 0)
}

export function shouldShowSaveStoryBanner(input: {
  isGuest: boolean
  playerActionCount: number
  dismissed: boolean
}): boolean {
  return input.isGuest && !input.dismissed && input.playerActionCount >= SAVE_STORY_TURN_THRESHOLD
}

export function saveStorySignupHref(sessionId: string): string {
  if (!SESSION_ID.test(sessionId)) return "/signup"
  return `/signup?next=${encodeURIComponent(`/game/${sessionId}`)}`
}

export function saveStoryLoginHref(sessionId: string): string {
  if (!SESSION_ID.test(sessionId)) return "/login"
  return `/login?next=${encodeURIComponent(`/game/${sessionId}`)}`
}
```

Add to `lib/auth-return-path.ts`:

```ts
export function authSwitchHref(mode: "login" | "signup", returnPath: string): string {
  const base = mode === "login" ? "/login" : "/signup"
  const next = sanitizeAuthReturnPath(returnPath)
  if (next === "/") return base
  return `${base}?next=${encodeURIComponent(next)}`
}

export function guestContinueHref(returnPath: string): string {
  const next = sanitizeAuthReturnPath(returnPath)
  if (next.startsWith("/game/")) return next
  return "/"
}
```

- [ ] **Step 4: Make the claim transactional and stop navigating on failure**

Replace the body of `claimGuestGames` so the three updates run inside `db.transaction(async (tx) => { ... })` using `tx.update`, and `clearAnonCookies()` stays after the transaction returns. Keep the early return `{ claimed: 0 }` before the transaction. Keep `revalidatePath("/")`. Keep the return `{ claimed: owned.length }` where `owned` is the `returning({ id })` array from the session update.

In `components/auth/auth-form.tsx`:

- Import `authSwitchHref` and `guestContinueHref`.
- Add state `const [claimFailed, setClaimFailed] = useState(false)`.
- In `handleSubmit`, do not wrap `claimGuestGames` in an empty `catch` that falls through to `window.location.assign`. On throw, `setClaimFailed(true)`, `setError("We saved your login, but the guest story is not attached yet. Try again.")`, and `return` before `window.location.assign`.
- Add `retryClaim` that calls `claimGuestGames()`, then `window.location.assign(returnPath)` on success, and sets the same error on throw.
- When `claimFailed` is true, render a `type="button"` `Try again` control with `min-h-12 w-full text-base` that calls `retryClaim`, and a `Link` `Go to the lobby` to `/` with `min-h-11`.
- Replace the login/signup switch `Link` hrefs with `authSwitchHref(isSignup ? "login" : "signup", returnPath)`.
- Replace `Continue as guest` href `/` with `guestContinueHref(returnPath)`.

In `app/auth/continue/page.tsx`:

- Track `phase`: `"working" | "failed" | "done"`.
- On `claimGuestGames` throw, set phase `failed` and do not call `window.location.assign`.
- On success, assign `next` as today (including `claimed === 0`).
- Failed UI: `min-h-dvh overflow-x-hidden`, padding `px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]`, message `We saved your login, but the guest story is not attached yet. Try again.` at `text-base`, a `min-h-12 w-full max-w-sm` button `Try again` that re-runs the claim then assigns `next`, and a `min-h-11` link `Go to the lobby` to `/`.
- Keep the legal-acceptance call when `legal=1`, before the claim. If legal record throws, ignore it the way the page ignores it today, and still attempt the claim. Only the claim throw blocks navigation.

- [ ] **Step 5: Mount the banner**

`app/game/[sessionId]/page.tsx` `GameContent` loads the session, the player, and the guest flag together:

```tsx
const [session, player, guest] = await Promise.all([
  getGameSession(sessionId),
  getMyPlayer(sessionId),
  isGuest(),
])
```

`isGuest` is imported from `@/lib/auth`. Pass `playStreak={0}` into `GameRoom` in this task. Task 2 Step 4 replaces that literal with `readPlayStreakDays()` inside the same `Promise.all`. Do not add a second streak query beside it, and do not leave the literal `0` in the page after Task 2.

If `!session`, `redirect("/")` as today. If `!player`, `redirect(`/join/${sessionId}`)` as today. Then `getSessionPlayers` and:

```tsx
<GameRoom session={session} currentPlayer={player} allPlayers={players} isGuest={guest} playStreak={0} />
```

`GameRoom` accepts `isGuest: boolean` and `playStreak: number` and forwards them only to `GameBoard`. The character creator and waiting room do not receive them.

`components/game/save-story-banner.tsx` (`"use client"`):

- Props `{ sessionId, visible }`.
- State `dismissed`, initial `false`. In `useEffect`, read `sessionStorage.getItem("eldoria_save_story_dismissed:" + sessionId) === "1"`. Catch and leave `dismissed` false.
- If `!visible || dismissed`, return null.
- Dismiss button sets state and `sessionStorage.setItem`. `aria-label="Dismiss save reminder"`, `min-h-11 min-w-11`, type `button`.
- Wrapper: `mx-3 mt-2 min-w-0 max-w-full overflow-x-hidden rounded-lg border p-3`. Not `fixed`.
- Heading `Save your story` (`font-display text-base`).
- Body, `text-base`: `Two turns in, this tale still lives on this guest play. An account keeps it on your login.`
- Primary `Link` `href={saveStorySignupHref(sessionId)}` class `inline-flex min-h-12 w-full items-center justify-center text-base` text `Continue with Google / Sign Up`.
- Secondary `Link` `href={saveStoryLoginHref(sessionId)}` class `inline-flex min-h-11 w-full items-center justify-center text-base` text `I already have an account`.

In `GameBoard`, after `{!isInitializing && <FirstGameTutorialBanner />}`:

```tsx
{!isInitializing && (
  <SaveStoryBanner
    sessionId={initialSession.id}
    visible={shouldShowSaveStoryBanner({
      isGuest,
      playerActionCount: countPlayerActions(events),
      dismissed: false,
    })}
  />
)}
```

The banner owns the storage dismiss flag. The parent passes `dismissed: false` always. Add `isGuest = false` to `GameBoardProps` so a missed prop hides the banner.

- [ ] **Step 6: Lint the banner**

In `tests/lib/copy-lint.test.ts`, add a test (do not rely on the skip-if-missing loop alone):

```ts
it("keeps the guest save-story prompt free of mature wording", () => {
  for (const rel of [
    "components/game/save-story-banner.tsx",
    "lib/game/save-story.ts",
    "app/auth/continue/page.tsx",
  ]) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
  }
})
```

`app/auth/continue/page.tsx` today has no banned substring. Keep it that way.

- [ ] **Step 7: Run the Task 1 tests**

Run: `pnpm exec vitest run tests/game/save-story.test.ts tests/game/save-story-markup.test.ts tests/auth/claim-guest-source.test.ts tests/auth/social-providers.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/game/save-story.ts components/game/save-story-banner.tsx lib/auth-return-path.ts app/actions/auth-actions.ts components/auth/auth-form.tsx app/auth/continue/page.tsx app/game/[sessionId]/page.tsx components/game-room.tsx components/game-board.tsx tests/game/save-story.test.ts tests/game/save-story-markup.test.ts tests/auth/claim-guest-source.test.ts tests/auth/social-providers.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: return guests to the same story after signup"
```

---

### Task 2: Zero-cost milestones and trophies

**Files:**
- Create: `lib/game/milestones.ts`
- Create: `app/actions/milestone-actions.ts`
- Create: `components/hud/milestones-strip.tsx`
- Create: `tests/game/milestones.test.ts`
- Create: `tests/game/milestones-markup.test.ts`
- Modify: `lib/audio/sfx.ts`
- Modify: `tests/audio/sfx.test.ts`
- Modify: `components/hud/character-sheet.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game-board.tsx`
- Modify: `components/game-room.tsx` (if Task 1 left `playStreak` unwired)
- Modify: `app/game/[sessionId]/page.tsx`
- Modify: `app/account/page.tsx`
- Modify: `app/account/account-client.tsx`
- Modify: `tests/game/character-sheet-markup.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `d20BannerModel`, `milestoneForScore`, `buildAdventureJournal`, `consecutiveUtcStreak`, `utcDayKey`, `playSfx`, `StoryMemory`, `DiceRoll`, `db`, `aiAuditLog`, `gameEvents`, `gameSessions`, `players`, `getUserId`, `getAuthSession`
- Produces:

```ts
export const MILESTONE_IDS = [
  "first-steps",
  "natural-20",
  "chronicler",
  "deep-legend",
  "heartbound",
  "world-wanderer",
  "devoted-reader",
  "flame-keeper",
] as const
export type MilestoneId = (typeof MILESTONE_IDS)[number]
export interface MilestoneInput {
  turnCount: number
  natural20: boolean
  bookmarkCount: number
  locationCount: number
  companionBond: boolean
  streakDays: number
}
export interface MilestoneStatus {
  id: MilestoneId
  title: string
  detail: string
  unlocked: boolean
}
export function evaluateMilestones(input: MilestoneInput): MilestoneStatus[]
export function newlyUnlocked(previous: MilestoneStatus[], next: MilestoneStatus[]): MilestoneStatus[]
export function rollIsNatural20(raw: unknown): boolean
export function milestoneInputFromSession(input: {
  events: { event_type: string; dice_data?: unknown }[]
  memory: StoryMemory | null
  streakDays: number
}): MilestoneInput
export function milestoneInputFromCampaigns(input: {
  sessions: { memory: StoryMemory | null; playerActionCount: number; dice: unknown[] }[]
  streakDays: number
}): MilestoneInput
export function playMilestoneSfx(enabled: boolean): "played" | "muted" | "unavailable"
export async function readPlayStreakDays(): Promise<number>
export async function loadAccountMilestones(): Promise<MilestoneStatus[]>
```

Titles and details, in `MILESTONE_IDS` order:

| id | title | detail | unlocked when |
| --- | --- | --- | --- |
| `first-steps` | `First Steps` | `You took a turn.` | `turnCount >= 1` |
| `natural-20` | `Natural 20` | `A d20 showed 20.` | `natural20` |
| `chronicler` | `Chronicler` | `Ten turns played.` | `turnCount >= 10` |
| `deep-legend` | `Deep Legend` | `Twenty-five turns played.` | `turnCount >= 25` |
| `heartbound` | `Heartbound` | `A companion's bond warmed.` | `companionBond` |
| `world-wanderer` | `World Wanderer` | `Three places found.` | `locationCount >= 3` |
| `devoted-reader` | `Devoted Reader` | `Three pages saved.` | `bookmarkCount >= 3` |
| `flame-keeper` | `Flame Keeper` | `Three days in a row.` | `streakDays >= 3` |

- [ ] **Step 1: Write the failing milestone tests**

Create `tests/game/milestones.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import {
  evaluateMilestones,
  milestoneInputFromCampaigns,
  milestoneInputFromSession,
  newlyUnlocked,
  rollIsNatural20,
} from "@/lib/game/milestones"

const empty = (): ReturnType<typeof createEmptyStoryMemory> =>
  createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })

describe("rollIsNatural20", () => {
  it("counts a kept d20 face of 20 and ignores other dice", () => {
    expect(rollIsNatural20({ dice: "d20", results: [20], total: 22, modifier: 2 })).toBe(true)
    expect(rollIsNatural20({ dice: "1d20", results: [20], total: 20 })).toBe(true)
    expect(
      rollIsNatural20({ dice: "d20", results: [15], total: 15, disadvantage: true, dropped: [20] }),
    ).toBe(false)
    expect(rollIsNatural20({ dice: "2d6", results: [10, 10], total: 20 })).toBe(false)
    expect(rollIsNatural20(null)).toBe(false)
    expect(rollIsNatural20({ dice: "d20" })).toBe(false)
  })
})

describe("evaluateMilestones", () => {
  it("locks a fresh session and unlocks each threshold on its own", () => {
    const base = milestoneInputFromSession({ events: [], memory: empty(), streakDays: 0 })
    expect(base.locationCount).toBe(buildAdventureJournal(empty()).places.length)
    expect(base.locationCount).toBe(1)
    expect(base.companionBond).toBe(false)
    const locked = evaluateMilestones(base)
    expect(locked.every((row) => row.unlocked === false)).toBe(true)

    const first = evaluateMilestones({ ...base, turnCount: 1 })
    expect(first.find((row) => row.id === "first-steps")?.unlocked).toBe(true)
    expect(first.find((row) => row.id === "chronicler")?.unlocked).toBe(false)

    expect(evaluateMilestones({ ...base, turnCount: 10 }).find((r) => r.id === "chronicler")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, turnCount: 9 }).find((r) => r.id === "chronicler")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, turnCount: 25 }).find((r) => r.id === "deep-legend")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, turnCount: 24 }).find((r) => r.id === "deep-legend")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, natural20: true }).find((r) => r.id === "natural-20")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, bookmarkCount: 3 }).find((r) => r.id === "devoted-reader")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, bookmarkCount: 2 }).find((r) => r.id === "devoted-reader")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, locationCount: 3 }).find((r) => r.id === "world-wanderer")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, streakDays: 3 }).find((r) => r.id === "flame-keeper")?.unlocked).toBe(true)
    expect(evaluateMilestones({ ...base, streakDays: 2 }).find((r) => r.id === "flame-keeper")?.unlocked).toBe(false)
    expect(evaluateMilestones({ ...base, companionBond: true }).find((r) => r.id === "heartbound")?.unlocked).toBe(true)
  })

  it("treats companion affection 2 as Heartbound and ignores npc affection", () => {
    const memory = empty()
    memory.companions = memory.companions.map((c) => ({ ...c, affection: c.id === "companion_squire" ? 2 : c.affection }))
    memory.npcs = memory.npcs.map((n) => ({ ...n, affection: 9 }))
    const input = milestoneInputFromSession({ events: [], memory, streakDays: 0 })
    expect(input.companionBond).toBe(true)
    memory.companions = memory.companions.map((c) => ({ ...c, affection: 1 }))
    expect(milestoneInputFromSession({ events: [], memory, streakDays: 0 }).companionBond).toBe(false)
  })

  it("reads a natural 20 and bookmarks from the session", () => {
    const memory = empty()
    memory.bookmarks = [
      { id: "a", eventId: "a", excerpt: "one", scene: "", savedAt: "1970-01-01T00:00:00.000Z", contentMode: "standard" },
      { id: "b", eventId: "b", excerpt: "two", scene: "", savedAt: "1970-01-01T00:00:00.000Z", contentMode: "standard" },
      { id: "c", eventId: "c", excerpt: "three", scene: "", savedAt: "1970-01-01T00:00:00.000Z", contentMode: "standard" },
    ]
    const input = milestoneInputFromSession({
      events: [
        { event_type: "player_action" },
        { event_type: "dice_roll", dice_data: { dice: "d20", results: [20], total: 20 } },
        { event_type: "dice_roll", dice_data: { dice: "2d6", results: [6, 6], total: 12 } },
      ],
      memory,
      streakDays: 1.9,
    })
    expect(input.turnCount).toBe(1)
    expect(input.natural20).toBe(true)
    expect(input.bookmarkCount).toBe(3)
    expect(input.streakDays).toBe(1)
  })

  it("toasts only ids that flip to unlocked", () => {
    const before = evaluateMilestones({
      turnCount: 1,
      natural20: false,
      bookmarkCount: 0,
      locationCount: 1,
      companionBond: false,
      streakDays: 0,
    })
    const after = evaluateMilestones({
      turnCount: 10,
      natural20: true,
      bookmarkCount: 0,
      locationCount: 1,
      companionBond: false,
      streakDays: 0,
    })
    expect(newlyUnlocked(before, after).map((row) => row.id)).toEqual(["natural-20", "chronicler"])
    expect(newlyUnlocked(after, after)).toEqual([])
  })

  it("unions places and sums turns across campaigns", () => {
    const a = empty()
    const b = empty()
    b.places = ["Rivervale", "Frosthold", "Emberforge"]
    b.scene = { ...b.scene, where: "Frosthold" }
    const input = milestoneInputFromCampaigns({
      streakDays: 3,
      sessions: [
        { memory: a, playerActionCount: 4, dice: [] },
        {
          memory: b,
          playerActionCount: 6,
          dice: [{ dice: "d20", results: [19], total: 19 }],
        },
      ],
    })
    expect(input.turnCount).toBe(10)
    expect(input.natural20).toBe(false)
    expect(input.locationCount).toBeGreaterThanOrEqual(3)
    expect(input.streakDays).toBe(3)
    expect(evaluateMilestones(input).find((row) => row.id === "chronicler")?.unlocked).toBe(true)
    expect(evaluateMilestones(input).find((row) => row.id === "world-wanderer")?.unlocked).toBe(true)
  })

  it("does not put banned words in trophy copy", () => {
    const blob = JSON.stringify(
      evaluateMilestones({
        turnCount: 25,
        natural20: true,
        bookmarkCount: 3,
        locationCount: 3,
        companionBond: true,
        streakDays: 3,
      }),
    )
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(blob).toMatch(/First Steps/)
    expect(blob).toMatch(/Flame Keeper/)
  })
})
```

The bookmark fixture must satisfy `StoryBookmark`. `contentMode: "standard"` is required by the type. The test file may contain the word `standard`. It must not contain `mature` as a content mode in this fixture. Heartbound does not read `contentMode`.

Create `tests/game/milestones-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("milestones markup", () => {
  it("scrolls trophies without a fixed bar and chimes from the board", () => {
    const strip = read("components/hud/milestones-strip.tsx")
    expect(strip).toMatch(/Trophies/)
    expect(strip).toMatch(/overflow-x-auto/)
    expect(strip).toMatch(/min-w-0/)
    expect(strip).toMatch(/min-h-11/)
    expect(strip).toMatch(/, locked/)
    expect(strip).toMatch(/, unlocked/)
    expect(strip).not.toMatch(/mature|nsfw|21\+|playSfx|playMilestoneSfx|position:\s*fixed/i)
    expect(strip).not.toMatch(/<img|CachedArtImage/)
    const sheet = read("components/hud/character-sheet.tsx")
    expect(sheet).toMatch(/MilestonesStrip/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/playMilestoneSfx\(prefs\.sfxEnabled\)/)
    expect(board).toMatch(/Trophy unlocked:/)
    expect(board).toMatch(/newlyUnlocked/)
  })
})
```

In `tests/audio/sfx.test.ts`, change `KINDS` to `["dice", "level_up", "bookmark", "milestone"]`. Add:

```ts
expect(playMilestoneSfx(false)).toBe("muted")
```

Import `playMilestoneSfx`.

In `tests/game/character-sheet-markup.test.ts`, add `expect(src).toMatch(/MilestonesStrip/)` to the first test. Keep the existing `not.toMatch(/mature|nsfw|21\+/i)`.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run tests/game/milestones.test.ts tests/game/milestones-markup.test.ts tests/audio/sfx.test.ts tests/game/character-sheet-markup.test.ts`

Expected: FAIL because `lib/game/milestones.ts` is missing and `SfxKind` has no `"milestone"`.

- [ ] **Step 3: Implement the pure module and the chime**

`lib/game/milestones.ts` implements the signatures above.

`finiteFloor`:

```ts
function finiteFloor(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.floor(value))
}
```

`rollIsNatural20` builds a `DiceRoll` only when `raw` is an object, `dice` is a string, and `results` is an array of numbers. Then `d20BannerModel(...)?.natural === 20`. Any throw returns false. Do not throw.

`companionBond` is `memory.companions.some((c) => milestoneForScore(c.affection) !== "none")`. Missing memory is false.

`locationCount` is `buildAdventureJournal(memory).places.length`.

`bookmarkCount` is `memory?.bookmarks?.length ?? 0`.

`milestoneInputFromSession` sets `turnCount` from `count` of `event_type === "player_action"`, `natural20` from `events.some((e) => e.event_type === "dice_roll" && rollIsNatural20(e.dice_data))`, and `streakDays` through `finiteFloor`.

`milestoneInputFromCampaigns` sums `finiteFloor(playerActionCount)`, ORs `dice.some(rollIsNatural20)`, sums bookmark lengths, and unions place names with `trim().toLowerCase()` into a `Set` (so Rivervale shared by two campaigns counts once). `streakDays` is `finiteFloor` once, not summed.

`evaluateMilestones` returns eight rows in `MILESTONE_IDS` order. Non-finite inputs are floored by the callers. Inside `evaluateMilestones`, still floor each numeric field so a direct call with `NaN` locks every numeric trophy.

`newlyUnlocked` returns next rows that are `unlocked` and whose id was not unlocked in `previous`. Missing previous id counts as locked. Preserve `MILESTONE_IDS` order.

`lib/audio/sfx.ts`:

```ts
export type SfxKind = "dice" | "level_up" | "bookmark" | "milestone"

// inside RECIPES
milestone: [
  { freq: 587.33, start: 0, dur: 0.07, type: "sine", gain: 0.035 },
  { freq: 880, start: 0.08, dur: 0.12, type: "triangle", gain: 0.03 },
],

export function playMilestoneSfx(enabled: boolean): "played" | "muted" | "unavailable" {
  return playSfx("milestone", enabled)
}
```

Do not import React. Do not fetch audio. The file is already on the public copy-lint list. No banned words.

- [ ] **Step 4: Read streak and account signals without a new table**

Create `app/actions/milestone-actions.ts` with `"use server"`.

`readPlayStreakDays`:

```ts
export async function readPlayStreakDays(): Promise<number> {
  try {
    const userId = await getUserId()
    const since = new Date(Date.now() - 400 * 86_400_000)
    const turnRows = await db
      .select({ created_at: aiAuditLog.created_at })
      .from(aiAuditLog)
      .where(and(eq(aiAuditLog.user_id, userId), eq(aiAuditLog.kind, "turn"), gte(aiAuditLog.created_at, since)))
    return consecutiveUtcStreak(turnRows.map((row) => utcDayKey(row.created_at)), new Date()).count
  } catch {
    return 0
  }
}
```

This is the same filter as `loadLobbyRecap`. Do not change `loadLobbyRecap`.

`loadAccountMilestones`:

- `const session = await getAuthSession()`. If `!session?.user?.id`, return `evaluateMilestones` of all zeros (the account page will not render that, but the action must not throw).
- Select `id, story_memory` from `gameSessions` where `owner_user_id = userId`.
- Select `session_id` from `players` where `user_id = userId`.
- Union the ids. If the list is empty, still attach `readPlayStreakDays()` (call the query inline with `userId`, do not recurse through `getUserId` a second way) and return the evaluated zeros-plus-streak.
- For the id list, `inArray(gameEvents.session_id, ids)`:
  - `count(*)` where `event_type = "player_action"`, grouped by `session_id`.
  - `dice_data` where `event_type = "dice_roll"`, plus `session_id`. Do not select `message`.
- Parse each `story_memory` with `parseStoryMemory`. Null means that campaign contributes no memory fields. Its turn count and dice still count.
- Pass the sessions into `milestoneInputFromCampaigns` and return `evaluateMilestones`.
- On any throw, return the all-locked evaluation with `streakDays: 0`. Do not log story text.

Replace Task 1's `playStreak={0}` by loading the number in the same `Promise.all`:

```tsx
const [session, player, guest, playStreak] = await Promise.all([
  getGameSession(sessionId),
  getMyPlayer(sessionId),
  isGuest(),
  readPlayStreakDays(),
])
```

Pass `playStreak={playStreak}` into `GameRoom`. The page must not keep a second literal `0`.

In `GameBoard`:

```tsx
const milestoneStatuses = useMemo(
  () =>
    evaluateMilestones(
      milestoneInputFromSession({
        events,
        memory: storyMemory,
        streakDays: playStreak,
      }),
    ),
  [events, storyMemory, playStreak],
)
```

Hold `seenMilestoneIds` in a ref, initial `null`. Effect:

```tsx
useEffect(() => {
  if (seenMilestoneIds.current === null) {
    seenMilestoneIds.current = new Set(
      milestoneStatuses.filter((row) => row.unlocked).map((row) => row.id),
    )
    return
  }
  const previous = milestoneStatuses.map((row) =>
    seenMilestoneIds.current?.has(row.id) ? row : { ...row, unlocked: false },
  )
  for (const row of newlyUnlocked(previous, milestoneStatuses)) {
    seenMilestoneIds.current.add(row.id)
    toast.success(`Trophy unlocked: ${row.title}`)
    unlockSfx()
    playMilestoneSfx(prefs.sfxEnabled)
  }
}, [milestoneStatuses, prefs.sfxEnabled])
```

The `previous` reconstruction marks already-seen ids as unlocked so `newlyUnlocked` only returns new ids. Do not toast on the seed pass.

Pass `milestones={milestoneStatuses}` into `GameSidebar` and `MobileDrawerContent`, and from each into `CharacterSheet`.

`CharacterSheet` requires `milestones: MilestoneStatus[]` and renders `<MilestonesStrip milestones={milestones} />` after the portrait `div` and before `<CharacterPanel`.

`MilestonesStrip`:

- `<section className="min-w-0 max-w-full space-y-2 overflow-x-hidden" aria-label="Trophies">`
- Heading `Trophies`, `text-xs font-semibold uppercase tracking-wide text-muted-foreground` (matches Equipped).
- Scroller `flex gap-2 overflow-x-auto min-w-0 pb-1`.
- Each chip is a `div` (not a link) `shrink-0 min-h-11 max-w-[10rem] rounded-md border px-3 py-2`.
- Both states show the title at `text-sm` and the detail at `text-xs`. Locked chips add `opacity-60`.
- Accessible name is `` `${title}, unlocked` `` or `` `${title}, locked` ``. The detail stays in the text content.
- No image. No button. No toast.

`app/account/page.tsx`: `const milestones = await loadAccountMilestones()` next to the other awaits, and pass `milestones={milestones}` to `AccountClient`.

`AccountClient`: add `milestones: MilestoneStatus[]` to props. First child inside the `space-y-4` div, above the subscription `<section>`:

```tsx
<section className="panel-ornate p-5 min-w-0 overflow-x-hidden">
  <MilestonesStrip milestones={milestones} />
</section>
```

Do not import `sfx.ts` here. Do not add a Mature Mode sentence to the strip.

- [ ] **Step 5: Lint the new copy**

Add to `tests/lib/copy-lint.test.ts` a test that requires the files to exist and bans `mature|nsfw|21+`:

```ts
"components/hud/milestones-strip.tsx",
"lib/game/milestones.ts",
"lib/audio/sfx.ts",
```

`lib/audio/sfx.ts` is already in `PUBLIC_MARKETING_SURFACES`. The new test's `existsSync` check still belongs on the strip and the milestones module because they are not in that list. Do not add `app/actions/milestone-actions.ts` if the action file must mention nothing banned; add it too, and do not write the word `mature` in it. Bookmark `contentMode` is not read by the action. Story memory JSON may contain the word in the database. The action source must not contain the substring. Parse via `parseStoryMemory` and pass the object through. That call does not require the source file to spell the banned word.

- [ ] **Step 6: Run the Task 2 tests**

Run: `pnpm exec vitest run tests/game/milestones.test.ts tests/game/milestones-markup.test.ts tests/audio/sfx.test.ts tests/game/character-sheet-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/game/milestones.ts lib/audio/sfx.ts app/actions/milestone-actions.ts components/hud/milestones-strip.tsx components/hud/character-sheet.tsx components/game/game-sidebar.tsx components/game/mobile-drawer-content.tsx components/game-board.tsx components/game-room.tsx app/game/[sessionId]/page.tsx app/account/page.tsx app/account/account-client.tsx tests/game/milestones.test.ts tests/game/milestones-markup.test.ts tests/audio/sfx.test.ts tests/game/character-sheet-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat: derive adventurer trophies from the current story"
```

---

### Task 3: Six `/play` landing pages and FAQ JSON-LD

**Files:**
- Create: `lib/seo/play-landings.ts`
- Create: `app/play/[slug]/page.tsx`
- Create: `tests/seo/play-landings.test.ts`
- Create: `tests/seo/json-ld.test.ts`
- Modify: `lib/seo/json-ld.ts`
- Modify: `lib/seo/public-routes.ts`
- Modify: `components/marketing/play-landing.tsx`
- Modify: `components/marketing/public-shell.tsx`
- Modify: `tests/seo/public-routes.test.ts`
- Modify: `tests/lib/copy-lint.test.ts`
- Delete: `app/play/fantasy-romance/page.tsx`
- Delete: `app/play/solo-rpg/page.tsx`

**Interfaces:**
- Consumes: `publicPageMetadata`, `siteOriginFromEnv`, `audienceJsonLd`, `starterScenarioById`, `PublicShell`, `STARTER_SCENARIOS`
- Produces:

```ts
export interface PlayFaq { question: string; answer: string }
export interface PlayLandingPage {
  slug: string
  path: string
  title: string
  description: string
  heading: string
  lede: string
  points: readonly string[]
  scenarioId: string
  playLabel: string
  faqs: readonly PlayFaq[]
}
export const PLAY_LANDINGS: readonly PlayLandingPage[]
export function playLandingBySlug(slug: string): PlayLandingPage | undefined
export function faqPageJsonLd(faqs: readonly PlayFaq[]): {
  "@context": "https://schema.org"
  "@type": "FAQPage"
  mainEntity: { "@type": "Question"; name: string; acceptedAnswer: { "@type": "Answer"; text: string } }[]
}
export function serializeJsonLd(data: unknown): string
```

- [ ] **Step 1: Write the failing SEO tests**

Create `tests/seo/json-ld.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { audienceJsonLd, faqPageJsonLd, serializeJsonLd } from "@/lib/seo/json-ld"

describe("json-ld serialization", () => {
  it("escapes angle brackets so a script tag cannot close early", () => {
    const raw = serializeJsonLd({ name: "</script><script>alert(1)</script>" })
    expect(raw).not.toContain("</")
    expect(raw).toContain("\\u003c")
    expect(JSON.parse(raw).name).toBe("</script><script>alert(1)</script>")
  })

  it("builds a FAQPage and keeps VideoGame on the audience object", () => {
    const faq = faqPageJsonLd([
      { question: "How many turns are free?", answer: "Twelve turns a day are free." },
    ])
    expect(faq["@type"]).toBe("FAQPage")
    expect(faq.mainEntity[0]?.acceptedAnswer.text).toMatch(/Twelve turns/)
    const game = audienceJsonLd({
      origin: "https://eldoria.app",
      path: "/play/cozy-fantasy",
      name: "Cozy Fantasy RPG — Eldoria",
      description: "A free cozy fantasy RPG in the browser.",
    })
    expect(game["@type"]).toEqual(["WebApplication", "VideoGame"])
  })
})
```

Create `tests/seo/play-landings.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { PUBLIC_SITEMAP_PATHS, allPublicSitemapPaths } from "@/lib/seo/public-routes"
import { starterScenarioById } from "@/lib/game/starter-scenarios"
import { serializeJsonLd } from "@/lib/seo/json-ld"

const SLUGS = [
  "fantasy-romance",
  "solo-rpg",
  "gothic-romance",
  "cozy-fantasy",
  "dark-fantasy",
  "coop-rpg",
] as const

describe("play landings", () => {
  it("registers six unique PG-13 pages on real scenarios", () => {
    expect(PLAY_LANDINGS.map((page) => page.slug)).toEqual([...SLUGS])
    const paths = PLAY_LANDINGS.map((page) => page.path)
    expect(new Set(paths).size).toBe(6)
    for (const page of PLAY_LANDINGS) {
      expect(page.path).toBe(`/play/${page.slug}`)
      expect(starterScenarioById(page.scenarioId)?.id).toBe(page.scenarioId)
      expect(page.faqs.length).toBe(3)
      expect(page.points.length).toBeGreaterThanOrEqual(3)
      const blob = JSON.stringify(page)
      expect(blob).not.toMatch(/mature|nsfw|21\+/i)
      expect(blob).not.toMatch(/\d\s*stars|testimonial|only \d+ left/i)
      expect(PUBLIC_SITEMAP_PATHS).toContain(page.path)
    }
    expect(playLandingBySlug("missing")).toBeUndefined()
    expect(allPublicSitemapPaths().filter((p) => p.startsWith("/play/")).sort()).toEqual(
      [...SLUGS].map((slug) => `/play/${slug}`).sort(),
    )
  })

  it("keeps the original fantasy-romance and solo-rpg paragraphs", () => {
    const romance = playLandingBySlug("fantasy-romance")
    expect(romance?.heading).toBe("A fantasy romance you play")
    expect(romance?.description).toMatch(/keep a story that remembers you/)
    expect(romance?.scenarioId).toBe("blackmere-castle")
    const solo = playLandingBySlug("solo-rpg")
    expect(solo?.heading).toBe("A solo tabletop RPG in your browser")
    expect(solo?.points[1]).toBe("Rolls are real. Failed checks change the scene.")
    expect(solo?.scenarioId).toBe("starfall-academy")
  })

  it("serializes FAQ JSON-LD from the dynamic route and does not keep the old pages", () => {
    const page = fs.readFileSync(path.join(process.cwd(), "app/play/[slug]/page.tsx"), "utf8")
    const landing = fs.readFileSync(path.join(process.cwd(), "components/marketing/play-landing.tsx"), "utf8")
    expect(page).toMatch(/generateStaticParams/)
    expect(page).toMatch(/dynamicParams = false/)
    expect(page).toMatch(/force-static/)
    expect(page).toMatch(/notFound\(\)/)
    expect(page).not.toMatch(/mature|nsfw|21\+/i)
    expect(landing).toMatch(/serializeJsonLd/)
    expect(landing).toMatch(/<details/)
    expect(landing).toMatch(/min-h-11/)
    expect(landing).not.toMatch(/dangerouslySetInnerHTML=\{\{ __html: JSON\.stringify/)
    expect(landing).not.toMatch(/mature|nsfw|21\+/i)
    expect(fs.existsSync(path.join(process.cwd(), "app/play/fantasy-romance/page.tsx"))).toBe(false)
    expect(fs.existsSync(path.join(process.cwd(), "app/play/solo-rpg/page.tsx"))).toBe(false)
    const shell = fs.readFileSync(path.join(process.cwd(), "components/marketing/public-shell.tsx"), "utf8")
    expect(shell).toMatch(/playHref = "\/"/)
    expect(shell).toMatch(/Play free/)
    const sample = PLAY_LANDINGS.find((item) => item.slug === "gothic-romance")
    expect(sample?.playLabel).toBe("Play The Sunken Court")
    expect(serializeJsonLd({ a: "<" })).toContain("\\u003c")
  })
})
```

Update `tests/seo/public-routes.test.ts` expected `PUBLIC_SITEMAP_PATHS` array. After `"/play/solo-rpg"` add:

```ts
"/play/gothic-romance",
"/play/cozy-fantasy",
"/play/dark-fantasy",
"/play/coop-rpg",
```

Also `expect(paths).toContain` each of those four in the lore-urls test.

In `tests/lib/copy-lint.test.ts`:

- Remove `"app/play/fantasy-romance/page.tsx"` and `"app/play/solo-rpg/page.tsx"` from `PUBLIC_MARKETING_SURFACES`.
- Add `"app/play/[slug]/page.tsx"` and `"lib/seo/play-landings.ts"`.
- Add a strict exists test. The marketing loop skips missing files, so a typo would pass. The strict test must `expect(fs.existsSync(...)).toBe(true)` for:
  - `app/play/[slug]/page.tsx`
  - `lib/seo/play-landings.ts`
  - `lib/seo/json-ld.ts`
  - `components/marketing/play-landing.tsx`
  - `components/marketing/public-shell.tsx`
  - `lib/seo/public-routes.ts`
  - `app/sitemap.ts`
- And `not.toMatch(/mature|nsfw|21\+/i)` on each.
- `expect(read("app/sitemap.ts")).not.toMatch(/gothic-romance/)` is wrong: sitemap.ts does not list slugs; `public-routes.ts` does. Do not assert the slugs are absent from sitemap.ts. Assert `read("lib/seo/public-routes.ts")` contains each new path.

`components/marketing/**` is already walked by `PRICING_SURFACES`, which bans `mature|nsfw` but not `21+`. The strict test covers `21+`.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run tests/seo/play-landings.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts`

Expected: FAIL because the catalog and `serializeJsonLd` do not exist, and the old page files still exist.

- [ ] **Step 3: Add the catalog, the serializer, and the route**

`lib/seo/play-landings.ts` exports `PLAY_LANDINGS` using the Catalog section verbatim, plus:

```ts
export function playLandingBySlug(slug: string): PlayLandingPage | undefined {
  return PLAY_LANDINGS.find((page) => page.slug === slug)
}
```

`path` on each row is `` `/play/${slug}` ``. Do not import `starter-scenarios.ts` from this file if that import pulls words you then have to keep out of the catalog. The test imports `starterScenarioById` separately. The page may import both.

`lib/seo/json-ld.ts`:

```ts
export function faqPageJsonLd(faqs: readonly { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  }
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
```

Leave `audienceJsonLd` and `breadcrumbJsonLd` as they are.

`lib/seo/public-routes.ts`: append the four paths to `PUBLIC_SITEMAP_PATHS` after `"/play/solo-rpg"`, in the order gothic, cozy, dark, coop.

`components/marketing/public-shell.tsx`: add optional props

```ts
playHref?: string
playLabel?: string
playClassName?: string
```

Defaults: `playHref = "/"`, `playLabel = "Play free"`, `playClassName = "min-h-11"`. The existing link uses `href={playHref}`, the label, and `className` that includes `inline-flex items-center justify-center px-4 btn-ember border-0 font-display w-full sm:w-auto text-center text-base` plus `playClassName`. World pages pass nothing, so they stay `Play free` at `min-h-11`.

`components/marketing/play-landing.tsx` props become:

```ts
{
  heading: string
  lede: string
  points: readonly string[]
  faqs: readonly { question: string; answer: string }[]
  jsonLd: readonly Record<string, unknown>[]
  playHref: string
  playLabel: string
}
```

Render one `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(block) }} />` per `jsonLd` entry. Render points as today. Render FAQs as:

```tsx
<div className="min-w-0 divide-y divide-border/60">
  {faqs.map((faq) => (
    <details key={faq.question} className="min-w-0">
      <summary className="flex min-h-11 cursor-pointer items-center text-base">
        {faq.question}
      </summary>
      <p className="pb-3 text-base text-muted-foreground">{faq.answer}</p>
    </details>
  ))}
</div>
```

Pass `playHref`, `playLabel`, and `playClassName="min-h-12"` into `PublicShell`. Do not add a second play link inside `PlayLanding`.

`app/play/[slug]/page.tsx`:

```tsx
import { notFound } from "next/navigation"
import { PlayLanding } from "@/components/marketing/play-landing"
import { audienceJsonLd, faqPageJsonLd } from "@/lib/seo/json-ld"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { publicPageMetadata, siteOriginFromEnv } from "@/lib/seo/public-routes"

export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return PLAY_LANDINGS.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = playLandingBySlug(slug)
  if (!page) notFound()
  return publicPageMetadata({ title: page.title, path: page.path, description: page.description })
}

export default async function PlaySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = playLandingBySlug(slug)
  if (!page) notFound()
  const origin = siteOriginFromEnv()
  return (
    <PlayLanding
      heading={page.heading}
      lede={page.lede}
      points={page.points}
      faqs={page.faqs}
      playHref={`/?scenario=${page.scenarioId}`}
      playLabel={page.playLabel}
      jsonLd={[
        audienceJsonLd({ origin, path: page.path, name: page.title, description: page.description }),
        faqPageJsonLd(page.faqs),
      ]}
    />
  )
}
```

Delete the two old page files.

`app/sitemap.ts` stays a map over `allPublicSitemapPaths()`. Do not edit it unless the build requires a type-only touch. The new paths arrive through `PUBLIC_SITEMAP_PATHS`.

- [ ] **Step 4: Run the Task 3 tests**

Run: `pnpm exec vitest run tests/seo/play-landings.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/seo/play-landings.ts lib/seo/json-ld.ts lib/seo/public-routes.ts app/play/[slug]/page.tsx components/marketing/play-landing.tsx components/marketing/public-shell.tsx tests/seo/play-landings.test.ts tests/seo/json-ld.test.ts tests/seo/public-routes.test.ts tests/lib/copy-lint.test.ts
git add -u app/play/fantasy-romance/page.tsx app/play/solo-rpg/page.tsx
git commit -m "feat: add PG-13 play landing pages with FAQ structured data"
```

---

### Task 4: Full verification

**Files:** none new, unless a test from Tasks 1–3 failed.

- [ ] **Step 1: Run the wave command**

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: all three exit 0. `pnpm test` includes the coverage thresholds only when the script is `pnpm coverage`. This wave's required gate is `pnpm test` (vitest run, no threshold) plus typecheck and build. If you also run `pnpm coverage`, do not lower `vitest.config.ts` thresholds to make it pass. Fix the uncovered new `lib/` lines by extending `tests/game/milestones.test.ts` and `tests/game/save-story.test.ts` instead.

- [ ] **Step 2: Search the diff for banned public copy**

```bash
git diff main --name-only
```

Confirm there is no `scripts/023_*.sql`, no new table, and no new dependency in `package.json`.

Confirm these source files do not match `/mature|nsfw|21\+/i`:

- `components/game/save-story-banner.tsx`
- `lib/game/save-story.ts`
- `lib/game/milestones.ts`
- `components/hud/milestones-strip.tsx`
- `lib/seo/play-landings.ts`
- `app/play/[slug]/page.tsx`
- `components/marketing/play-landing.tsx`
- `app/auth/continue/page.tsx`

- [ ] **Step 3: Browser pass on a real phone width**

Start the app and check 375px and 430px:

1. As a guest, open a playing session with fewer than 2 `player_action` events. The save-story banner is absent. Submit turns until two `player_action` rows exist. The banner appears under the tutorial, in flow, with no sideways scroll. Primary control is at least 48px tall. Dismiss hides it. Reload in the same tab keeps it hidden. A new tab shows it again.
2. Activate `Continue with Google / Sign Up`. The address is `/signup?next=%2Fgame%2F{sessionId}`. It is not `/auth/continue` as `next`. Complete email signup (legal checkbox on) or Google. The next document is `/game/{sessionId}` and `getMyPlayer` resolves. The story text from before signup is still there. Repeat from `I already have an account` through `/login?next=...`.
3. From signup, follow `Log in` and confirm the campaign id is still in `next`. Follow `Continue as guest` and confirm it returns to `/game/{sessionId}`.
4. Open the Hero sheet and the desktop sidebar. Eight trophies fit by scrolling sideways inside the sheet, not by widening the page. A first turn unlocks First Steps with toast `Trophy unlocked: First Steps`. With sound off, no chime. With sound on, one chime. Reload does not toast First Steps again.
5. Open `/account`. The same strip is the first card. It reflects turns across campaigns, not only the last one.
6. Open `/play/gothic-romance`, `/play/cozy-fantasy`, `/play/dark-fantasy`, `/play/coop-rpg`, `/play/fantasy-romance`, and `/play/solo-rpg`. Each shows an FAQ that opens, one 48px CTA, and no sideways scroll. View source contains two `application/ld+json` scripts and no raw `</script>` inside the JSON. The gothic CTA lands on `/?scenario=sunken-court` with The Sunken Court selected and no new session until Play is used. `/play/not-a-tale` is a 404. `/world` still says `Play free` and links to `/`.
7. Confirm `/`, `/pricing`, `/world`, and `/play/cozy-fantasy` do not show the words Mature Mode, NSFW, or 21+.

- [ ] **Step 4: Commit any verification fixes, then stop**

If Step 1 or Step 3 forced a code change, commit it with a message that names the fix. Do not start a Wave 13 feature.

## Self-review (planning pass)

Spec coverage:

- Guest banner after `>= 2` turns, dismissible, 44px+, Google/sign-up into the same campaign: Task 1.
- Claim edge cases (transaction, no navigate on throw, cross-links, `/auth/continue` rejection): Task 1 locked decisions 1–6.
- Pure milestones, eight trophies, sheet + account, chime when `sfxEnabled`: Task 2.
- Four new play URLs plus the two existing ones, FAQ, VideoGame + FAQPage, safe JSON, sitemap, copy-lint, public-routes test: Task 3.
- `pnpm typecheck && pnpm test && pnpm build`: Task 4.
- No SQL, no LLM, no art-prompt overlay, Mature Mode absent from public and guest-prompt surfaces: Global Constraints.

Placeholder scan: no TBD, no "implement later", no "similar to Task N" without the code that task needs.

Type consistency: `MilestoneStatus`, `playStreak`, `isGuest`, `saveStorySignupHref`, `playMilestoneSfx`, `serializeJsonLd`, and `PLAY_LANDINGS` use one spelling each. `readPlayStreakDays` is the only streak reader this wave adds. `claimGuestGames` keeps its name and `{ claimed: number }` result.

## Execution note

Implement Tasks 1, 2, and 3 in that order. Task 2's game-page streak call completes the `playStreak` prop Task 1 introduces. Do not ship Task 1's page with a hardcoded `0` left in place after Task 2.

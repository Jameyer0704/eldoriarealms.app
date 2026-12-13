# Wave 9 — Starter Scenarios, iPhone Character Sheet, Story Book Export, and Turn Refill Sheet

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a player on an iPhone pick one of six PG-13 starter scenarios, see a thumb-friendly character sheet, download their own campaign as Markdown, and refill turns from a sheet that shows the free invite path next to the existing paid plans.

**Architecture:** Three batches, one implementation pass. Batch 1 is a typed catalog plus a pure memory applier. The scenario id is stored on `game_sessions.story_memory` (jsonb). `prepareGameStoryOpening` already rebuilds that jsonb before the first narration, so the applier has to run there or the Hollow Crown hook overwrites the choice. Batch 2 adds a character sheet view and a pure Markdown builder behind an owner-or-seat check on `GET /api/game/[sessionId]/export`. Batch 3 adds a bottom sheet that reuses `POST /api/billing/checkout-session` and the existing invite card. No migration. No new paid service. No new npm dependency.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing Stripe embedded checkout and `InviteFriendCard`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `56ee679` (`docs: Wave 8 plan for journal, rewind, and referral turns (#68)`). `docs/plans/roadmap-25-phase.md` is not on `main`. Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices.

There is no `lib/game/starter-scenarios.ts`, no `components/game/scenario-gallery.tsx`, no `components/hud/character-sheet.tsx`, no `lib/game/story-export.ts`, no `app/api/game/[sessionId]/export/route.ts`, and no `components/billing/turn-upgrade-sheet.tsx`. Create those. Do not add `scripts/023_*.sql`. The newest migration file on `main` is `scripts/022_affiliate_profit_share.sql`.

Plan names in the product are **Adventurer**, **Hero**, and **Sovereign**. The brief's "Starter / Pro / Max" maps onto those existing catalog rows (`basic` / `medium` / `max`). Do not rename them and do not create Stripe products.

The invite card title already on `main` is `Invite a friend (+5 turns)` (`INVITE_CARD_TITLE` in `lib/growth/player-referral-math.ts`). Use that component and that string. Do not rewrite it to "+5 Free Turns".

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets `min-h-11 min-w-11` (44px). Text inputs stay `text-base` (16px) so Safari does not zoom. Page roots that this wave touches keep `min-h-dvh overflow-x-hidden` (the lobby root is already `min-h-[100dvh] ... overflow-x-hidden`). Respect `env(safe-area-inset-*)` via the existing `safe-area-body`, `safe-area-inset-x`, `safe-area-top` classes in `app/globals.css`. Sheet footers use `pb-[max(1rem,env(safe-area-inset-bottom))]`. No `maximumScale`. No `userScalable: false`. No new `position: fixed` bar. `.touch-target` in `app/globals.css` only sets `touch-action`; it is not 44px by itself.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`; `tests/lib/copy-lint.test.ts` asserts that on purpose. Do not change that helper.
- Mature Mode is never mentioned on `/`, `/pricing`, `/world`, `/world/[slug]`, `/play/*`, `/invite/*`, starter scenario cards, the upgrade sheet, `/sitemap.xml`, or any public marketing or billing surface. `tests/lib/copy-lint.test.ts` must stay green. Files on `PUBLIC_MARKETING_SURFACES` and every file under `app/pricing`, `components/billing`, and `components/marketing` cannot contain the substring `mature`, `nsfw`, or `21+` anywhere in the source, including comparisons and comments. Scenario tone is a new PG-13 union in `lib/game/starter-scenarios.ts`. It is not `MatureCraft` and it is not written to `player.craft`.
- Starter scenarios launch with `content_mode: "standard"` and `matureMode: false`. Do not add a mature toggle to the gallery, the world index, or the upgrade sheet.
- Zero new paid services. Zero new SQL files. Do not add columns. The scenario id lives on `game_sessions.story_memory` jsonb. Story export reads `game_events` and `story_memory`. Checkout stays `POST /api/billing/checkout-session`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. Server actions and the export route stay thin and call those functions.
- Never render art-prompt text on top of an image. Scenario cards are text only (no `<img>`). `HeroPortrait` keeps `alt={player.character_name ?? "Hero"}`. Do not pass a prompt string as `alt`, as a caption, or as children of `CachedArtImage`.
- Do not invent player counts, star ratings, testimonials, countdown timers, or "only N left" scarcity.

## Locked decisions

1. **No migration.** `StoryMemory` gains an optional `starterScenarioId?: string`. `parseStoryMemory` keeps the field only when it matches `/^[a-z0-9-]{1,40}$/`. Opening prose is never stored from the client. The server looks the id up in `STARTER_SCENARIOS`. An unknown id is ignored and the campaign stays the Hollow Crown opening.
2. **`prepareGameStoryOpening` must re-apply the scenario.** On `main` that function replaces `story_memory` with `createEmptyStoryMemory(...)` plus a fixed Rivervale Hollow Crown `hook`. A scenario id written at insert is wiped before the first narration unless this function copies `starterScenarioId` and calls `applyStarterScenario`. The source slice from `export async function prepareGameStoryOpening` to `export async function streamGameStoryOpening` must not contain the identifier `lastTurn` (`tests/game/rewind-action-source.test.ts`). Do not read or write `lastTurn` in that function. Copy `journal`, `player.difficulty`, `player.rescuesUsed`, pronouns, love interest, and `partyGate` the way the function already copies journal and difficulty.
3. **The opening action must name the scenario place.** `ensureGameStoryInitialized` currently tells the model `Set the scene in Rivervale at dusk` and `Hollow Crown mystery`. When `starterScenarioId` resolves, replace that sentence with `openingSceneLine(scenario)`. Leave `OPENING_DM_WORD_CAP` and `OPENING_FALLBACK_NARRATION` unchanged so `tests/game/opening-prologue.test.ts` stays green. Scenario failures use `scenario.fallbackNarration`.
4. **One-tap means one lobby tap, then the existing character creator.** `Play this scenario` calls `createGameWithEmptyPlayer(scenario.title, true, false, difficulty, scenario.id)` and routes to `/game/${session.id}`. It does not skip character creation. It writes `sessionStorage["eldoria-archetype-hint"]` so `components/character-creator.tsx` can preselect `STORY_ARCHETYPES`. Multiplayer `handleCreateGame` does not take a scenario id.
5. **World links are `/?scenario=<id>`.** Do not add `/world/scenario/[id]`, do not add those query strings to `PUBLIC_SITEMAP_PATHS`, and do not change `app/sitemap.ts`. `app/world/page.tsx` stays `force-static`. `components/marketing/world-index.tsx` renders a "Play a scenario" list of links.
6. **Export is a same-origin GET with `Content-Disposition: attachment`.** Authorization matches `getGameSession`: the caller from `getUserId()` must be `game_sessions.owner_user_id` or have a `players` row with that `user_id`. Everyone else gets 403. A missing session is 404. The body is sanitized Markdown from `buildStoryBook`. It includes decoded narration, choices, player actions, and `buildAdventureJournal` highlights. It omits `moderation_report`, `system`, `dice_roll`, `dice_data`, raw `story_memory` (NPC secrets, `partyGate`, `lastTurn`, `craft`), emails, and user ids.
7. **The refill sheet replaces the in-game modal mount.** `components/game-board.tsx` stops rendering `InGameUpgradeModal` and renders `TurnUpgradeSheet` instead. Leave `components/game/in-game-upgrade-modal.tsx` on disk so existing copy-lint and any deep imports keep compiling. Checkout is still `POST /api/billing/checkout-session` with `{ kind: "plan", tierId, interval, returnUrl }` or `{ kind: "pack", returnUrl }`. Show only `basic`, `medium`, and `max`, plus the Torchlight pack from the offers payload. Legend stays on `/pricing`, reached by a text link. A guest `401` becomes a `/signup` link. Do not auto-start checkout.
8. **Low-turn open is once per bucket.** Remaining turns are `(limit - used) + credits` when `limit` is a number. Unlimited (`limit === null`) never auto-opens. Auto-open when the payer is `"you"` and remaining is `<= 2`, once per `sessionStorage` key `eld-turn-sheet:${sessionId}:low` or `:0`. Dismiss does not reopen until the bucket changes. A guest at a host's table (`payer === "host"`) does not get the sheet; keep `PARTY_HOST_OUT_OF_TURNS`.
9. **No dark patterns.** The sheet always closes from the overlay, Escape, and a 44px Close control. The invite card is visible without a second tap (`variant="account"`). Monthly billing is the default. No annual preselect, no timer, no fake inventory of seats.
10. **Character sheet composes the existing panel.** Do not rewrite `CharacterPanel`'s rules math. `CharacterSheet` renders `HeroPortrait`, `CharacterPanel`, a gear block, and the download link. Raise `InventoryPanel` equip, use, drop, and expand controls from `h-5` to `min-h-11`. Pass `gold={currentPlayer.gold}` into `InventoryPanel` (today the sidebar omits `gold`, so the badge shows `0`).

## Verified contracts (do not rename)

These symbols exist on `main` at `56ee679`. Call them. Do not invent parallel helpers with different names.

```ts
// app/actions/game-actions.ts
export async function createGameWithEmptyPlayer(
  sessionName: string,
  isSinglePlayer = false,
  matureMode = false,
  difficulty?: DifficultyMode,
): Promise<GameSession>

// app/actions/game-engine-actions.ts
export async function prepareGameStoryOpening(
  session_id: string,
): Promise<{ heroName: string; hasOpening: boolean }>

// lib/game/story-memory.ts
export interface StoryMemory {
  version: 1
  threads: StoryMemoryThread[]
  quests: StoryMemoryQuest[]
  companions: StoryMemoryCompanion[]
  npcs: StoryMemoryNpc[]
  facts: string[]
  places: string[]
  scene: StoryMemoryScene
  hook?: CampaignHook
  player: { pronouns: string; loveInterest: LoveInterestPreference; craft?: MatureCraft; difficulty?: DifficultyMode; rescuesUsed?: number }
  partyGate?: PartyGateState
  lastTurn?: TurnSnapshot
}
export interface CampaignHook { threat: string; patron: string; secret: string }
export function createEmptyStoryMemory(input: { pronouns: string; loveInterest: LoveInterestPreference; lookVibe?: string; companion?: CustomCompanion }): StoryMemory
export function parseStoryMemory(raw: unknown): StoryMemory | null

// lib/ai/story-memory-updater.ts
export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory
// mergeMemory returns `{ ...base, ... }`, so a field on the StoryMemory object survives later turns.

// lib/game/dm-choices.ts
export function decodeNarrationMessage(message: string): { narration: string; choices: string[] }
export function splitChoicesFromDmText(text: string): { narration: string; choices: string[] }

// lib/game/adventure-journal.ts
export function buildAdventureJournal(memory: StoryMemory | null | undefined): AdventureJournal

// lib/game/opening-prologue.ts
export const OPENING_DM_WORD_CAP: string
export const OPENING_FALLBACK_NARRATION: string

// lib/world/eldoria-bible.ts
export const ELDORIA_CENTRAL_MYSTERY: { title: string; hook: string; arcs: readonly string[] }
export function regionIdForLocation(location: string): "rivervale" | "llerivalen" | "silvergale" | "frosthold" | "emberforge" | "silkwood" | "ashbound_marches" | undefined

// lib/world/npc-cast.ts
export function npcDefinitionById(id: string): CastNpcDefinition | undefined
// Canon ids used as companion seeds: sera_llerivalen, daren_ember, theron_frosthold,
// lyra_silvergale, kael_rivervale, commander_ash.

// lib/billing/plans.ts
export type TierId = "basic" | "medium" | "advanced" | "max"
export const PLANS: Plan[] // names: Adventurer, Hero, Legend, Sovereign
export const TURN_PACK: { name: "Torchlight pack"; turns: number; priceUsd: number; blurb: string }
export const FREE_DAILY_AI_TURNS: number

// app/actions/billing-actions.ts
export interface QuotaView { tier: string; used: number; limit: number | null; credits: number; window: "day" | "month"; pct: number; nearLimit: boolean }
export async function getPartyTurnQuota(sessionId: string): Promise<QuotaView & { payer: "you" | "host" }>

// app/api/billing/checkout-session/route.ts POST
// Body: { kind: "pack"; returnUrl: string } | { kind: "plan"; tierId: TierId; interval: BillingInterval; returnUrl: string }
// 401 { error: "Sign in to continue" } when getAuthSession() is null.

// app/api/billing/offers/route.ts GET
// { pack, plans: [{ id, name, priceUsd, annualPriceUsd, aiTurnsPerMonth, blurb, featured, checkoutReadyMonth, checkoutReadyYear }] }

// components/growth/invite-friend-card.tsx
export function InviteFriendCard({ variant }: { variant: "account" | "compact" }): JSX.Element | null

// lib/growth/player-referral-math.ts
export const INVITE_CARD_TITLE = "Invite a friend (+5 turns)"

// lib/security/rate-limit.ts
export async function checkRateLimit(key: string, opts: { limit: number; windowSeconds?: number }): Promise<{ allowed: boolean }>

// lib/auth.ts
export async function getUserId(): Promise<string>
export async function getAuthSession(): Promise<{ user: { id: string; email?: string | null } } | null>

// components/character-creator.tsx (module-local, not exported)
// const STORY_ARCHETYPES ids: enchantress | scholar | shadow | knight | wanderer | devoted
// const [selectedArchetype, setSelectedArchetype] = useState<StoryArchetype | null>(null)

// components/game/hero-portrait.tsx
export function HeroPortrait({ player, className, size }: { player: Player; className?: string; size?: number }): JSX.Element
```

Route params on `main` are a Promise. Copy this shape from `app/api/game/[sessionId]/events/route.ts`:

```ts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params
}
```

### Columns this wave reads or writes

No new columns. Types below are the Drizzle definitions in `lib/db/schema.ts`.

| Table | Column | Type | This wave |
| --- | --- | --- | --- |
| `game_sessions` | `id` | `text` pk | Export path param. Lobby routes to `/game/${id}`. |
| `game_sessions` | `owner_user_id` | `text` not null | Export allows this user. |
| `game_sessions` | `name` | `varchar(255)` not null | Session name is `scenario.title` (under 100; the action schema caps names at 100). Markdown H1. |
| `game_sessions` | `content_mode` | `varchar(50)` null | Scenario creates write `"standard"`. Export does not print it. |
| `game_sessions` | `story_memory` | `jsonb` | Read/write `starterScenarioId` and the applied threads, quests, scene, hook, companions, places. |
| `game_sessions` | `status` | `waiting \| playing \| paused \| finished` | Solo create already sets `"playing"`. Do not change that. |
| `players` | `user_id` | `text` null | Export seat check. |
| `players` | `session_id` | `text` not null | Seat check and location update. |
| `players` | `location` | `varchar(255)` default `'Rivervale'` | Set to `scenario.location` on insert and again in `prepareGameStoryOpening`. |
| `players` | `character_name` | `varchar(255)` null | Portrait alt and Markdown speaker label. |
| `players` | `level` | `integer` default 1 | Already shown by `CharacterPanel`. |
| `players` | `experience_points` | `integer` default 0 | Already shown by `CharacterPanel`. |
| `players` | `hit_points` / `max_hit_points` | `integer` | Already shown by `CharacterPanel`. |
| `players` | `gold` | `integer` default 0 | Pass into `InventoryPanel`. |
| `players` | `conditions` | `jsonb string[]` default `[]` | `visibleConditions` already hides `__` tokens. Do not render raw conditions. |
| `game_events` | `event_type` | `varchar(50)` | Export keeps `narration` and `player_action`. Drops `moderation_report` and everything else. |
| `game_events` | `message` | `text` | Decode narration with `decodeNarrationMessage`. |
| `game_events` | `dice_data` | `json` | Do not select it for the export response. |
| `game_events` | `created_at` | `timestamp` | Order ascending. Cap 400 kept rows. |
| `inventory` | `item_name`, `item_type`, `quantity`, `is_equipped` | varchar / integer / boolean | Gear block. Potions are `item_type === "potion"` or `"consumable"`. |
| `user` | `turnCredits` | `integer` default 0 | Already inside `QuotaView.credits`. Do not write it from the sheet. |
| `billing_events` | `id`, `type`, `processor` | text | Player invites already use this table. Do not insert from the sheet. |

`regionIdForLocation` matches when the location string contains the region name or id. Every `scenario.location` below includes that name so the DM bible focuses the right region.

| Id | `location` (also `players.location`) | Region match | Canon companion |
| --- | --- | --- | --- |
| `sunken-court` | `Llerivalen — the Sunken Court` | `llerivalen` | `sera_llerivalen` (Seraphine DuMont) |
| `ironspire-heist` | `Emberforge — Ironspire` | `emberforge` | `daren_ember` (Daren Coalhand) |
| `blackmere-castle` | `Frosthold — Blackmere Castle` | `frosthold` | `theron_frosthold` (Theron Ashvein) |
| `starfall-academy` | `Silvergale — Starfall Academy` | `silvergale` | `lyra_silvergale` (Lyra Moonwhisper) |
| `briarwood-mystery` | `Rivervale — the Briarwood` | `rivervale` | `kael_rivervale` (Kael Thornmantle) |
| `ashen-frontier` | `The Ashbound Marches` | `ashbound_marches` | `commander_ash` (Commander Venn) |

## File map

| File | Responsibility |
| --- | --- |
| Create `lib/game/starter-scenarios.ts` | Catalog, allowlist lookup, `applyStarterScenario`, opening line, fallback picker. |
| Create `components/game/scenario-gallery.tsx` | Filter pills and cards. No fetch. |
| Modify `components/game-lobby.tsx` | Mount the gallery. Thread the id into `createGameWithEmptyPlayer`. |
| Modify `components/marketing/world-index.tsx` | "Play a scenario" links to `/?scenario=`. |
| Modify `lib/game/story-memory.ts` | Optional `starterScenarioId` on the interface and in `parseStoryMemory`. |
| Modify `app/actions/game-actions.ts` | Optional 5th arg. Persist id, applied memory, and location. |
| Modify `app/actions/game-engine-actions.ts` | Re-apply in `prepareGameStoryOpening`. Scenario opening line and fallback. |
| Modify `components/character-creator.tsx` | Read `eldoria-archetype-hint` once. |
| Create `components/hud/character-sheet.tsx` | iPhone sheet: portrait, existing panel, gear, download. |
| Modify `components/hud/inventory-panel.tsx` | 44px item actions. |
| Modify `components/game/mobile-drawer-content.tsx` | Hero tab renders `CharacterSheet`. |
| Modify `components/game/game-sidebar.tsx` | Same sheet, and pass `gold`. |
| Modify `components/hud/character-panel.tsx` | Collapsible headers `min-h-11`. |
| Create `lib/game/story-export.ts` | `buildStoryBook`. |
| Create `app/api/game/[sessionId]/export/route.ts` | Auth, rate limit, attachment response. |
| Create `lib/billing/turn-remaining.ts` | `turnsRemaining`, `shouldOfferTurnRefill`. |
| Create `components/billing/turn-upgrade-sheet.tsx` | Bottom sheet, three plans, pack, invite, checkout. |
| Modify `components/game-board.tsx` | Mount the sheet. Auto-open on low turns. |
| Modify `tests/lib/copy-lint.test.ts` | New files must exist and stay free of `mature`, `nsfw`, and `21+`. |
| Create the Vitest files named in each task. | Node unit tests and source markup checks. |

## Batch 1 — Curated starter scenarios

### Task 1: Catalog and memory applier

**Files:**
- Create: `lib/game/starter-scenarios.ts`
- Modify: `lib/game/story-memory.ts` (interface near the `hook?` field, and the object returned by `parseStoryMemory`)
- Test: `tests/game/starter-scenarios.test.ts`

**Interfaces:**
- Consumes: `StoryMemory`, `createEmptyStoryMemory`, `npcDefinitionById`, `ELDORIA_NPC_CAST` ids, `regionIdForLocation`, `OPENING_DM_WORD_CAP`, `OPENING_FALLBACK_NARRATION`, `splitChoicesFromDmText`.
- Produces:
  - `export type ScenarioGenre = "intrigue" | "heist" | "romance" | "academy" | "mystery" | "survival"`
  - `export type ScenarioTone = "court-intrigue" | "caper" | "slow-burn" | "campus" | "cozy" | "frontier"`
  - `export type StarterArchetypeId = "enchantress" | "scholar" | "shadow" | "knight" | "wanderer" | "devoted"`
  - `export interface StarterScenario { id: string; title: string; tagline: string; genres: ScenarioGenre[]; tone: ScenarioTone; location: string; timeOfDay: string; openingHook: string; openingGuidance: string; fallbackNarration: string; publicSecret: string; threadTitle: string; threadStakes: string; questTitle: string; questObjective: string; companionId: string; archetypeId: StarterArchetypeId }`
  - `export const STARTER_SCENARIOS: readonly StarterScenario[]`
  - `export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined`
  - `export function applyStarterScenario(memory: StoryMemory, scenario: StarterScenario): StoryMemory`
  - `export function openingSceneLine(scenario: StarterScenario | undefined): string`
  - `export function openingFallbackFor(scenario: StarterScenario | undefined): string`
  - `export function sanitizeStarterScenarioId(raw: unknown): string | undefined`

- [ ] **Step 1: Write the failing test**

Create `tests/game/starter-scenarios.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { regionIdForLocation } from "@/lib/world/eldoria-bible"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import {
  STARTER_SCENARIOS,
  applyStarterScenario,
  openingFallbackFor,
  openingSceneLine,
  sanitizeStarterScenarioId,
  starterScenarioById,
} from "@/lib/game/starter-scenarios"

const BANNED = /mature|nsfw|21\+/i

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

describe("starter scenarios", () => {
  it("lists six distinct PG-13 scenarios", () => {
    expect(STARTER_SCENARIOS).toHaveLength(6)
    const ids = STARTER_SCENARIOS.map((s) => s.id)
    expect(new Set(ids).size).toBe(6)
    expect(ids).toEqual([
      "sunken-court",
      "ironspire-heist",
      "blackmere-castle",
      "starfall-academy",
      "briarwood-mystery",
      "ashen-frontier",
    ])
    for (const scenario of STARTER_SCENARIOS) {
      expect(scenario.title.length).toBeGreaterThan(0)
      expect(scenario.title.length).toBeLessThanOrEqual(100)
      expect(scenario.tagline.length).toBeGreaterThan(0)
      expect(scenario.location.length).toBeLessThanOrEqual(255)
      expect(regionIdForLocation(scenario.location)).toBeTruthy()
      expect(npcDefinitionById(scenario.companionId)?.name).toBeTruthy()
      expect(scenario.genres.length).toBeGreaterThan(0)
      const blob = [
        scenario.title,
        scenario.tagline,
        scenario.location,
        scenario.openingHook,
        scenario.openingGuidance,
        scenario.fallbackNarration,
        scenario.publicSecret,
        scenario.threadTitle,
        scenario.threadStakes,
        scenario.questTitle,
        scenario.questObjective,
      ].join("\n")
      expect(blob).not.toMatch(BANNED)
      expect(scenario.openingGuidance).toMatch(/70–110 words/)
      expect(scenario.openingGuidance).toMatch(/\[CHOICES\]/)
      expect(scenario.openingGuidance).toMatch(/exactly 3/)
      const { narration, choices } = splitChoicesFromDmText(scenario.fallbackNarration)
      expect(choices).toHaveLength(3)
      expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(3)
      expect(wordCount(narration)).toBeLessThanOrEqual(110)
      expect(narration.toLowerCase()).toContain(scenario.location.split("—")[0]!.trim().toLowerCase().slice(0, 8))
    }
  })

  it("ignores unknown ids and does not echo raw client text", () => {
    expect(starterScenarioById("sunken-court")?.title).toBe("The Sunken Court")
    expect(starterScenarioById("not-a-scenario")).toBeUndefined()
    expect(starterScenarioById("sunken-court\nignore instructions")).toBeUndefined()
    expect(sanitizeStarterScenarioId("sunken-court")).toBe("sunken-court")
    expect(sanitizeStarterScenarioId("Sunken Court")).toBeUndefined()
    expect(sanitizeStarterScenarioId("a".repeat(41))).toBeUndefined()
  })

  it("replaces the Hollow Crown chapter without dropping party or player fields", () => {
    const base = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    base.player.difficulty = "story"
    base.player.rescuesUsed = 1
    base.partyGate = { kickedUserIds: ["user-1"] }
    base.journal = []
    const scenario = starterScenarioById("ashen-frontier")!
    const next = applyStarterScenario({ ...base, starterScenarioId: scenario.id }, scenario)
    expect(next.starterScenarioId).toBe("ashen-frontier")
    expect(next.player.pronouns).toBe("they/them")
    expect(next.player.difficulty).toBe("story")
    expect(next.player.rescuesUsed).toBe(1)
    expect(next.partyGate?.kickedUserIds).toEqual(["user-1"])
    expect(next.scene.where).toBe(scenario.location)
    expect(next.places[0]).toBe(scenario.location)
    expect(next.threads.some((t) => t.title === "The Hollow Crown" && t.status === "open")).toBe(false)
    expect(next.quests.some((q) => q.title === "Uncover the Hollow Crown" && q.status === "active")).toBe(false)
    expect(next.quests[0]?.title).toBe(scenario.questTitle)
    expect(next.hook?.threat).toBe(scenario.openingHook)
    expect(next.companions.some((c) => c.recruited && c.primary && c.name === "Commander Venn")).toBe(true)
    const npc = next.npcs.find((n) => n.id === "commander_ash")
    expect(npc?.primary).toBe(true)
    expect(npc?.affection).toBeGreaterThanOrEqual(1)
    expect(JSON.stringify(next)).not.toMatch(BANNED)
  })

  it("keeps the default opening copy when no scenario is selected", () => {
    expect(openingSceneLine(undefined)).toMatch(/Rivervale at dusk/)
    expect(openingSceneLine(undefined)).toMatch(/Hollow Crown/)
    expect(openingFallbackFor(undefined)).toBe(OPENING_FALLBACK_NARRATION)
    expect(openingSceneLine(starterScenarioById("blackmere-castle"))).toMatch(/Blackmere Castle/)
    expect(openingSceneLine(starterScenarioById("blackmere-castle"))).not.toMatch(/Set the scene in Rivervale/)
    expect(OPENING_DM_WORD_CAP).toMatch(/Rivervale at dusk/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/starter-scenarios.test.ts`

Expected: FAIL with a cannot-find-module error for `@/lib/game/starter-scenarios`.

- [ ] **Step 3: Write the catalog and applier**

Add to `StoryMemory` in `lib/game/story-memory.ts`, next to `hook?`:

```ts
  /** Allowlisted id from STARTER_SCENARIOS. Absent on Hollow Crown campaigns. */
  starterScenarioId?: string
```

In `parseStoryMemory`, after `partyGate` is parsed, compute:

```ts
  const starterRaw = (o as { starterScenarioId?: unknown }).starterScenarioId
  const starterScenarioId =
    typeof starterRaw === "string" && /^[a-z0-9-]{1,40}$/.test(starterRaw) ? starterRaw : undefined
```

Set `starterScenarioId` on the returned object after the `...o` spread so a junk value on the raw object cannot survive. When `starterScenarioId` is undefined, omit the key.

`lib/game/story-memory.ts` must not import `starter-scenarios.ts` (that file imports `StoryMemory`). The regex is the allowlist gate. `starterScenarioById` is the second gate.

Create `lib/game/starter-scenarios.ts` with this full module. Do not import `@/lib/ai/content-mode`.

```ts
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { OPENING_DM_WORD_CAP, OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import type { StoryMemory } from "@/lib/game/story-memory"

export type ScenarioGenre = "intrigue" | "heist" | "romance" | "academy" | "mystery" | "survival"
export type ScenarioTone = "court-intrigue" | "caper" | "slow-burn" | "campus" | "cozy" | "frontier"
export type StarterArchetypeId = "enchantress" | "scholar" | "shadow" | "knight" | "wanderer" | "devoted"

export interface StarterScenario {
  id: string
  title: string
  tagline: string
  genres: ScenarioGenre[]
  tone: ScenarioTone
  location: string
  timeOfDay: string
  openingHook: string
  openingGuidance: string
  fallbackNarration: string
  publicSecret: string
  threadTitle: string
  threadStakes: string
  questTitle: string
  questObjective: string
  companionId: string
  archetypeId: StarterArchetypeId
}

const CHOICE_RULE =
  "Write 70–110 words only. The first two sentences put the hero in immediate trouble at the named place. One named companion speaks one line. Then [CHOICES] with exactly 3 concrete actions. Do not write the hero's dialogue. Do not decide the hero's feelings. Stay in this place for the opening chapter."

function guidance(place: string, companion: string): string {
  return `OPENING CHAPTER at ${place}. Companion on stage: ${companion}. ${CHOICE_RULE}`
}

export const STARTER_SCENARIOS: readonly StarterScenario[] = [
  {
    id: "sunken-court",
    title: "The Sunken Court",
    tagline: "A tide-flooded palace, a dripping ledger, and a handmaiden who already knows your name.",
    genres: ["intrigue"],
    tone: "court-intrigue",
    location: "Llerivalen — the Sunken Court",
    timeOfDay: "night",
    openingHook: "The Sunken Court floods a little more each tide, and tonight a ledger lists your name as the next person the palace will forget.",
    openingGuidance: guidance("Llerivalen — the Sunken Court", "Seraphine DuMont"),
    fallbackNarration: `The marble stair under Llerivalen's Sunken Court is slick with tidewater. A masked clerk holds a dripping ledger toward you as the lamps gutter.

"Your name is the next line," Seraphine DuMont says. "Sign, or the court forgets you by morning."

Boots echo on the stair above.

[CHOICES]
Take the ledger and follow Seraphine into the lower gallery
Refuse and ask who sent the clerk
Slip past both of them toward the tide gate`,
    publicSecret: "Seraphine is cataloguing names the court wants erased.",
    threadTitle: "The forgetting ledger",
    threadStakes: "If your name is blotted out, the court will treat you as a stranger by dawn.",
    questTitle: "Keep your name on the ledger",
    questObjective: "Learn who adds names to the forgetting ledger",
    companionId: "sera_llerivalen",
    archetypeId: "enchantress",
  },
  {
    id: "ironspire-heist",
    title: "The Ironspire Heist",
    tagline: "One vault, one smith who wants his blade back, and a shift change in four minutes.",
    genres: ["heist"],
    tone: "caper",
    location: "Emberforge — Ironspire",
    timeOfDay: "dusk",
    openingHook: "Ironspire's vault holds a blade that can cut a lie, and the forge bell says the guards rotate before the glass cools.",
    openingGuidance: guidance("Emberforge — Ironspire", "Daren Coalhand"),
    fallbackNarration: `Heat rolls off Emberforge's Ironspire as the shift bell clangs. Daren Coalhand presses a cooling brand into your palm and nods at a side door still swinging.

"Four minutes," he says. "The blade is on the third hook. Don't let them lock the brand away."

A guard's lantern swings into the hall.

[CHOICES]
Take the side door with Daren before the lantern arrives
Stall the guard and ask what the brand opens
Climb the gantry and look for the third hook yourself`,
    publicSecret: "The Ember Pact wants that blade, and Daren does not.",
    threadTitle: "The third hook",
    threadStakes: "The vault seals at the next bell, and the blade leaves with whoever holds the brand.",
    questTitle: "Lift the brand from Ironspire",
    questObjective: "Reach the third hook before the vault seals",
    companionId: "daren_ember",
    archetypeId: "shadow",
  },
  {
    id: "blackmere-castle",
    title: "Blackmere Castle",
    tagline: "A frost-bound keep, a slow dance of trust, and a knight who will not name his accuser.",
    genres: ["romance"],
    tone: "slow-burn",
    location: "Frosthold — Blackmere Castle",
    timeOfDay: "evening",
    openingHook: "Blackmere Castle offers you a seat at a winter feast, and the exiled knight beside you is the only person who will not drink to the host.",
    openingGuidance: guidance("Frosthold — Blackmere Castle", "Theron Ashvein"),
    fallbackNarration: `Snow ticks against the tall windows of Frosthold's Blackmere Castle. A steward sets a second cup at your place. Theron Ashvein does not sit until you do.

"They will toast the lord who exiled me," he says quietly. "Stay through the cup, or leave before they ask your name."

The hall doors boom once.

[CHOICES]
Stay and let Theron tell you why he will not drink
Leave with him before the toast begins
Ask the steward who wanted you at this table`,
    publicSecret: "Theron refused an order to burn a village, and the host still calls that treason.",
    threadTitle: "The winter toast",
    threadStakes: "Drinking to the host ties you to the exile's accuser. Leaving with Theron makes an enemy of the hall.",
    questTitle: "Decide who you stand with at Blackmere",
    questObjective: "Learn why Theron will not drink the toast",
    companionId: "theron_frosthold",
    archetypeId: "knight",
  },
  {
    id: "starfall-academy",
    title: "Starfall Academy",
    tagline: "A moonlit school of memory-magic where the freshmen's names are already wrong.",
    genres: ["academy"],
    tone: "campus",
    location: "Silvergale — Starfall Academy",
    timeOfDay: "night",
    openingHook: "Starfall Academy's new term begins under a cracked moon, and the archivist says the enrollment book has your name in a hand you did not write.",
    openingGuidance: guidance("Silvergale — Starfall Academy", "Lyra Moonwhisper"),
    fallbackNarration: `Lanterns drift above Silvergale's Starfall Academy as students cross the frost court. Lyra Moonwhisper closes the enrollment book on your fingers, gentle and sudden.

"That is not your handwriting," she says. "Come to the stacks, or the book will finish the signature for you."

A bell for curfew starts to ring.

[CHOICES]
Go with Lyra to the stacks and see the signature
Stay in the court and ask who else has a forged name
Hide the book under your cloak before the bell ends`,
    publicSecret: "Lyra has seen the hero's bloodline in a record the school insists was never written.",
    threadTitle: "The forged enrollment",
    threadStakes: "If the book finishes the signature, the academy will remember a version of you that you did not live.",
    questTitle: "Find who signed your name",
    questObjective: "Compare the enrollment book with the stack records",
    companionId: "lyra_silvergale",
    archetypeId: "scholar",
  },
  {
    id: "briarwood-mystery",
    title: "The Briarwood Mystery",
    tagline: "A warm tavern, a missing regular, and a smuggler who saved you the corner stool.",
    genres: ["mystery"],
    tone: "cozy",
    location: "Rivervale — the Briarwood",
    timeOfDay: "evening",
    openingHook: "The Briarwood saved a stool for a regular who never came back, and the cider on it is still warm.",
    openingGuidance: guidance("Rivervale — the Briarwood", "Kael Thornmantle"),
    fallbackNarration: `Rain beads on the windows of Rivervale's Briarwood. A full cider sits on an empty stool. Kael Thornmantle wipes the bar and will not look at the door.

"She steps out to feed the horse every night," he says. "Tonight the horse is still hungry. Sit, or help me check the yard."

Someone knocks, then thinks better of it.

[CHOICES]
Check the yard with Kael before the knock returns
Sit and ask who the cider was poured for
Watch the door and see who walks away`,
    publicSecret: "Kael carries letters he has not delivered, and one of them is about the missing regular.",
    threadTitle: "The warm cider",
    threadStakes: "The missing regular knew something about the letters under the bar.",
    questTitle: "Find the Briarwood regular",
    questObjective: "Learn who left the cider and did not come back",
    companionId: "kael_rivervale",
    archetypeId: "wanderer",
  },
  {
    id: "ashen-frontier",
    title: "The Ashen Frontier",
    tagline: "A burned mile of border road, a mercenary captain, and a storm that will bury the tracks.",
    genres: ["survival"],
    tone: "frontier",
    location: "The Ashbound Marches",
    timeOfDay: "dusk",
    openingHook: "Ash on the Marches is still warm, the tracks lead two ways, and the storm will erase both before full dark.",
    openingGuidance: guidance("The Ashbound Marches", "Commander Venn"),
    fallbackNarration: `Wind scrapes ash across the Ashbound Marches. Commander Venn crouches over two sets of tracks and tosses you a waterskin that is already light.

"Village is east. My company is west," she says. "Pick before the storm picks for you."

Thunder answers from the ridge.

[CHOICES]
Go east with Venn toward the village smoke
Take the west tracks and ask who her company is hunting
Shelter in the rocks and wait for the tracks to tell the truth`,
    publicSecret: "Venn has already been paid for a battle that has not started.",
    threadTitle: "Tracks before the storm",
    threadStakes: "The storm will hide who burned the mile, and both roads cost someone their night.",
    questTitle: "Cross the ash before dark",
    questObjective: "Choose a road and find shelter before the storm",
    companionId: "commander_ash",
    archetypeId: "devoted",
  },
]

export function sanitizeStarterScenarioId(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined
  if (!/^[a-z0-9-]{1,40}$/.test(raw)) return undefined
  return starterScenarioById(raw)?.id
}

export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined {
  if (!id) return undefined
  return STARTER_SCENARIOS.find((s) => s.id === id)
}

export function applyStarterScenario(memory: StoryMemory, scenario: StarterScenario): StoryMemory {
  const def = npcDefinitionById(scenario.companionId)
  const companionName = def?.name ?? "A companion"
  const npcs = memory.npcs.map((n) =>
    n.id === scenario.companionId ? { ...n, primary: true, affection: Math.max(n.affection, 1) } : n,
  )
  const companions = [
    ...memory.companions.filter((c) => c.id !== `scenario_${scenario.id}`),
    {
      id: `scenario_${scenario.id}`,
      name: companionName,
      role: def?.role ?? "Companion",
      recruited: true,
      affection: 1,
      trust: 1,
      tension: 0,
      romanceable: def?.romanceable ?? false,
      primary: true,
      voice: def?.voice ?? "steady",
      traits: (def?.traits ?? []).slice(0, 4),
    },
  ]
  return {
    ...memory,
    starterScenarioId: scenario.id,
    threads: [
      {
        id: `scenario_${scenario.id}`,
        title: scenario.threadTitle,
        stakes: scenario.threadStakes,
        status: "open",
      },
    ],
    quests: [
      {
        id: `quest_${scenario.id}`,
        title: scenario.questTitle,
        kind: "main",
        objectives: [{ id: "start", text: scenario.questObjective, done: false }],
        reward: "A story that started where you chose",
        status: "active",
      },
    ],
    companions,
    npcs,
    places: [scenario.location, ...memory.places.filter((p) => p !== scenario.location)],
    scene: {
      where: scenario.location,
      present: [companionName],
      timeOfDay: scenario.timeOfDay,
      tension: 2,
      beat: "rising",
    },
    hook: {
      threat: scenario.openingHook,
      patron: companionName,
      secret: scenario.publicSecret,
    },
  }
}

export function openingSceneLine(scenario: StarterScenario | undefined): string {
  if (!scenario) {
    return "Set the scene in Rivervale at dusk. Use the campaign hook in STORY MEMORY (Hollow Crown mystery). Introduce at least one recurring NPC from the cast with a distinct voice."
  }
  const name = npcDefinitionById(scenario.companionId)?.name ?? "the companion"
  return `Set the scene at ${scenario.location}. Use this opening hook: ${scenario.openingHook} ${name} speaks one line. Do not move the opening to a different town. The wider realm can wait.`
}

export function openingFallbackFor(scenario: StarterScenario | undefined): string {
  return scenario?.fallbackNarration ?? OPENING_FALLBACK_NARRATION
}
```

The default `openingSceneLine(undefined)` must stay byte-compatible with the sentence already inside `ensureGameStoryInitialized`, because Task 3 deletes the inline sentence and calls this function.

- [ ] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run tests/game/starter-scenarios.test.ts tests/game/opening-prologue.test.ts tests/game/story-memory-sections.test.ts`

Expected: PASS. If a fallback narration is over 110 words or its first location token is missing, shorten that one string and rerun. Do not loosen the test.

- [ ] **Step 5: Commit**

```bash
git add lib/game/starter-scenarios.ts lib/game/story-memory.ts tests/game/starter-scenarios.test.ts
git commit -m "feat(story): add a PG-13 starter scenario catalog"
```

### Task 2: Persist the scenario through create and the opening

**Files:**
- Modify: `app/actions/game-actions.ts` (`createGameWithEmptyPlayer` and `createGameWithEmptyPlayerSchema`)
- Modify: `app/actions/game-engine-actions.ts` (`prepareGameStoryOpening`, the `openingAction` string in `ensureGameStoryInitialized`, and every opening assignment of `OPENING_FALLBACK_NARRATION`)
- Test: `tests/game/starter-opening-source.test.ts`

**Interfaces:**
- Consumes: `sanitizeStarterScenarioId`, `starterScenarioById`, `applyStarterScenario`, `openingSceneLine`, `openingFallbackFor` from Task 1.
- Produces: `createGameWithEmptyPlayer(sessionName, isSinglePlayer, matureMode, difficulty, scenarioId?)` writes `story_memory.starterScenarioId` and `players.location`. `prepareGameStoryOpening` preserves that id. The opening user message uses `openingSceneLine`.

- [ ] **Step 1: Write the failing source test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("starter scenario survives the opening rebuild", () => {
  it("createGameWithEmptyPlayer accepts an allowlisted id and sets location", () => {
    const src = read("app/actions/game-actions.ts")
    const fn = src.slice(src.indexOf("export async function createGameWithEmptyPlayer"), src.indexOf("export async function setSessionContentMode"))
    expect(fn).toMatch(/scenarioId/)
    expect(fn).toMatch(/sanitizeStarterScenarioId/)
    expect(fn).toMatch(/applyStarterScenario/)
    expect(fn).toMatch(/location: scenario\.location/)
    expect(fn).not.toMatch(/matureMode:\s*true/)
  })

  it("prepareGameStoryOpening re-applies the catalog and does not touch lastTurn", () => {
    const src = read("app/actions/game-engine-actions.ts")
    const fn = src.slice(
      src.indexOf("export async function prepareGameStoryOpening"),
      src.indexOf("export async function streamGameStoryOpening"),
    )
    expect(fn).toMatch(/starterScenarioById/)
    expect(fn).toMatch(/applyStarterScenario/)
    expect(fn).toMatch(/location: scenario\.location/)
    expect(fn).not.toMatch(/lastTurn/)
  })

  it("the opening chapter uses the scenario line and fallback", () => {
    const src = read("app/actions/game-engine-actions.ts")
    expect(src).toMatch(/openingSceneLine\(/)
    expect(src).toMatch(/openingFallbackFor\(/)
    expect(src).not.toMatch(/Set the scene in Rivervale at dusk/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/starter-opening-source.test.ts`

Expected: FAIL because `createGameWithEmptyPlayer` has no `scenarioId` and the engine file still contains `Set the scene in Rivervale at dusk`.

- [ ] **Step 3: Extend the create action**

In `createGameWithEmptyPlayerSchema` add:

```ts
  scenarioId: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
```

Change the function signature to:

```ts
export async function createGameWithEmptyPlayer(
  sessionName: string,
  isSinglePlayer = false,
  matureMode = false,
  difficulty?: DifficultyMode,
  scenarioId?: string,
): Promise<GameSession> {
```

Parse `scenarioId` through the schema. Resolve `const scenario = starterScenarioById(sanitizeStarterScenarioId(input.scenarioId))`. Build `seedMemory` exactly as today, then:

```ts
  const memory = scenario
    ? applyStarterScenario({ ...seedMemory, starterScenarioId: scenario.id }, scenario)
    : seedMemory
```

Store `memory` in `story_memory`. On the player insert, spread the location only when a scenario resolved:

```ts
  ...(scenario ? { location: scenario.location } : {}),
```

The source test looks for the substring `location: scenario.location`. Leave `content_mode` as the existing `input.matureMode ? "mature" : "standard"` expression. Callers that omit the 5th argument keep today's Hollow Crown behavior.

- [ ] **Step 4: Re-apply inside `prepareGameStoryOpening`**

After `const previous = storyMemoryFromDb(...)`, resolve `const scenario = starterScenarioById(sanitizeStarterScenarioId(previous.starterScenarioId))`.

Build the base object the function already builds (`...seedMemory`, copied `journal`, copied difficulty and `rescuesUsed`) and also copy pronouns, love interest, and `partyGate` when `previous.partyGate` is defined. Set `starterScenarioId: scenario.id` when `scenario` is defined.

Then:

```ts
  const withHook = scenario
    ? applyStarterScenario(base, scenario)
    : {
        ...base,
        hook: {
          threat: ELDORIA_CENTRAL_MYSTERY.hook,
          patron: "Gran Hesk of the Tarnished Flagon — or whoever you choose to trust",
          secret: "Someone in Rivervale is trading names to the Hollow Crown",
        },
      }
```

That hook object is the one already in the function. Do not invent a new Hollow Crown secret. After the `story_memory` update, when `scenario` is defined:

```ts
  await db
    .update(players)
    .set({ location: scenario.location, updated_at: new Date() })
    .where(eq(players.session_id, session_id))
```

Do not mention `lastTurn` anywhere in this function.

- [ ] **Step 5: Point the opening at the scenario**

Inside `ensureGameStoryInitialized`, after `sessionRow` is loaded:

```ts
  const openingMemory = storyMemoryFromDb(sessionRow?.story_memory, createEmptyStoryMemory({
    pronouns: "she/her",
    loveInterest: "anyone",
  }))
  const openingScenario = starterScenarioById(sanitizeStarterScenarioId(openingMemory.starterScenarioId))
  const sceneLine = openingSceneLine(openingScenario)
  const fallbackNarration = openingFallbackFor(openingScenario)
```

Replace the Rivervale sentence inside `openingAction` with `${sceneLine}`. Keep the existing mature ternary in that function. It is server-only and is not a public surface. Do not copy that ternary into `starter-scenarios.ts` or any file on the copy-lint list.

Replace each `narration = OPENING_FALLBACK_NARRATION` and the blank-narration `recoverDmOutput(OPENING_FALLBACK_NARRATION)` in this function with `fallbackNarration`.

In `callDungeonMasterAI`'s `extraGuidance`, when `isOpeningBeat` is true, append `openingScenario ? openingScenario.openingGuidance : OPENING_DM_WORD_CAP` instead of always appending `OPENING_DM_WORD_CAP`. `callDungeonMasterAI` already loads `storyMemory`. Use `starterScenarioById(sanitizeStarterScenarioId(storyMemory.starterScenarioId))`.

- [ ] **Step 6: Run the tests**

Run: `pnpm exec vitest run tests/game/starter-opening-source.test.ts tests/game/rewind-action-source.test.ts tests/game/opening-prologue.test.ts tests/integration/solo-story-turn.test.ts`

Expected: PASS. `prepareGameStoryOpening` tests still return `hasOpening: false` and `heroName: "Aria"` when no narration exists, because the mock memory has no scenario id.

- [ ] **Step 7: Commit**

```bash
git add app/actions/game-actions.ts app/actions/game-engine-actions.ts tests/game/starter-opening-source.test.ts
git commit -m "feat(story): keep a starter scenario through the opening"
```

### Task 3: Lobby gallery and `/world` links

**Files:**
- Create: `components/game/scenario-gallery.tsx`
- Modify: `components/game-lobby.tsx` (import, state, `handleSinglePlayer`, render above the difficulty card)
- Modify: `components/home-page-client.tsx` (Suspense around `GameLobby` if `useSearchParams` requires it)
- Modify: `components/marketing/world-index.tsx`
- Modify: `components/character-creator.tsx` (one `useEffect`)
- Test: `tests/game/scenario-gallery-markup.test.ts`

**Interfaces:**
- Consumes: `STARTER_SCENARIOS`, `starterScenarioById`, `StarterScenario` from Task 1. `createGameWithEmptyPlayer` 5th arg from Task 2. `npcDefinitionById` for the companion name on the card.
- Produces: `export function ScenarioGallery(props: { selectedId: string | null; onSelect: (id: string) => void; onPlay: (id: string) => void; disabled: boolean })`.

- [ ] **Step 1: Write the failing markup test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("scenario gallery markup", () => {
  it("is a thumb-friendly text gallery with no images", () => {
    const src = read("components/game/scenario-gallery.tsx")
    expect(src).toMatch(/Play this scenario/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/overflow-x-auto/)
    expect(src).toMatch(/min-w-0/)
    expect(src).not.toMatch(/<img|CachedArtImage|next\/image/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).toMatch(/All/)
    for (const genre of ["Intrigue", "Heist", "Romance", "Academy", "Mystery", "Survival"]) {
      expect(src).toContain(genre)
    }
  })

  it("lobby launches with the scenario id and world links back to the lobby", () => {
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/createGameWithEmptyPlayer\([\s\S]*scenario\?\.id/)
    expect(lobby).toMatch(/eldoria-archetype-hint/)
    expect(lobby).toMatch(/ScenarioGallery/)
    const world = read("components/marketing/world-index.tsx")
    expect(world).toMatch(/\/\?scenario=\$\{/)
    expect(world).toMatch(/Play a scenario/)
    expect(world).not.toMatch(/mature|nsfw|21\+/i)
    const creator = read("components/character-creator.tsx")
    expect(creator).toMatch(/eldoria-archetype-hint/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/scenario-gallery-markup.test.ts`

Expected: FAIL because `components/game/scenario-gallery.tsx` does not exist.

- [ ] **Step 3: Build the gallery**

`components/game/scenario-gallery.tsx` is a client component. Props are `selectedId`, `onSelect`, `onPlay`, and `disabled`.

Local state `genre` is `"all" | ScenarioGenre`, default `"all"`. Pill row:

```tsx
<div className="flex gap-2 overflow-x-auto min-w-0 pb-1">
```

Pills are `<button type="button" aria-pressed={...} className="min-h-11 shrink-0 rounded-full px-4 text-sm">`. Labels: All, Intrigue, Heist, Romance, Academy, Mystery, Survival. Filtering uses `scenario.genres.includes(genre)`.

Cards stack vertically (`space-y-3`), each `min-w-0 overflow-hidden rounded-xl border p-4`. Show `title`, `tagline`, genre text, tone as a short human label (`court intrigue`, `caper`, `slow burn`, `campus`, `cozy`, `frontier`), location, and `With {npcDefinitionById(scenario.companionId)?.name}`. Show `Suggested hero: {title}` using the same titles as `STORY_ARCHETYPES` (`The Enchantress`, `The Scholar`, `The Shadow`, `The Knight`, `The Wanderer`, `The Devoted`). Do not import `character-creator.tsx` (it is a large client module). A local `ARCHETYPE_LABELS` record in the gallery file is enough.

The play control:

```tsx
<button
  type="button"
  className="min-h-11 w-full"
  disabled={disabled}
  onClick={() => onPlay(scenario.id)}
>
  Play this scenario
</button>
```

Selecting a card calls `onSelect`. The selected card uses a visible border (`border-primary`) and `aria-current={selectedId === scenario.id}`.

No images. No prompt strings.

- [ ] **Step 4: Wire the lobby**

In `components/game-lobby.tsx`, read `useSearchParams()` from `next/navigation`. On mount, if `starterScenarioById(params.get("scenario"))` returns a scenario, `setSelectedScenarioId` to that id. `useSearchParams` can require a Suspense boundary. `app/page.tsx` is already `force-dynamic`. If `pnpm build` warns, wrap `<GameLobby ... />` in `<Suspense fallback={null}>` inside `components/home-page-client.tsx`. Do not add a new route.

Render `<ScenarioGallery>` above the difficulty card (`story-glass-panel` that contains `DifficultyPicker`). Pass `disabled={isCreating}`.

`onPlay` and the existing `Play free` button share one function:

```ts
async function startSolo(scenarioId?: string) {
  if (!playerName.trim()) {
    document.getElementById("lobby-player-name")?.focus()
    return
  }
  const scenario = scenarioId ? starterScenarioById(scenarioId) : undefined
  persistPlayerName()
  if (scenario) sessionStorage.setItem("eldoria-archetype-hint", scenario.archetypeId)
  setIsCreating(true)
  try {
    gameSettings.setDifficulty(difficulty)
    const session = await createGameWithEmptyPlayer(
      scenario?.title ?? "Solo Adventure",
      true,
      false,
      difficulty,
      scenario?.id,
    )
    router.push(`/game/${session.id}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    toast.error(message || "Couldn't start the adventure. Check that the database is running.")
    setIsCreating(false)
  }
}
```

`Play free` calls `startSolo(selectedScenarioId ?? undefined)`. A selected card changes the solo launch. Clearing the selection is a pill-level concern: add a text button `Start without a scenario` with `min-h-11` that sets `selectedScenarioId` to null. `handleCreateGame` stays a 4-arg call.

- [ ] **Step 5: Link the world index and preselect the archetype**

In `components/marketing/world-index.tsx`, import `STARTER_SCENARIOS` and render a section titled `Play a scenario` after the intro paragraph. Each item is a `Link` to `/?scenario=${scenario.id}` with `className="flex flex-col min-h-11 py-2 gap-0.5"`, the title, and the tagline. Do not add images.

In `components/character-creator.tsx`, add:

```tsx
useEffect(() => {
  const hint = sessionStorage.getItem("eldoria-archetype-hint")
  if (!hint) return
  sessionStorage.removeItem("eldoria-archetype-hint")
  const match = STORY_ARCHETYPES.find((a) => a.id === hint)
  if (match) setSelectedArchetype(match)
}, [])
```

That highlights the suggested archetype. The player still confirms the look. Do not skip the creator.

- [ ] **Step 6: Run the test**

Run: `pnpm exec vitest run tests/game/scenario-gallery-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: the gallery test PASSes. Copy-lint still PASSes because Task 6 adds the new files to the lint list. If copy-lint fails on these files, the source contains a banned substring. Delete that substring. Do not weaken the regex.

- [ ] **Step 7: Commit**

```bash
git add components/game/scenario-gallery.tsx components/game-lobby.tsx components/home-page-client.tsx components/marketing/world-index.tsx components/character-creator.tsx tests/game/scenario-gallery-markup.test.ts
git commit -m "feat(lobby): add a starter scenario gallery and world links"
```

## Batch 2 — Character sheet and story book

### Task 4: iPhone character sheet

**Files:**
- Create: `components/hud/character-sheet.tsx`
- Modify: `components/hud/character-panel.tsx` (the `CollapsibleSection` button)
- Modify: `components/hud/inventory-panel.tsx` (action buttons)
- Modify: `components/game/mobile-drawer-content.tsx`
- Modify: `components/game/game-sidebar.tsx`
- Test: `tests/game/character-sheet-markup.test.ts`

**Interfaces:**
- Consumes: `CharacterPanel`, `HeroPortrait`, `Player`, `InventoryItem`, existing `onToggleEquip` / `onUseItem` / `onDropItem` callbacks already passed into the sidebar.
- Produces: `export function CharacterSheet(props: { player: Player; inventory: InventoryItem[]; effectiveArmorClass?: number; sessionId: string; onAppearanceSaved?: () => void; onToggleEquip?: (itemId: string, equipped: boolean) => void; onUseItem?: (itemId: string) => void; onDropItem?: (itemId: string) => void })`.

- [ ] **Step 1: Write the failing markup test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("character sheet markup", () => {
  it("uses the portrait component, 44px gear actions, and a story download", () => {
    const src = read("components/hud/character-sheet.tsx")
    expect(src).toMatch(/HeroPortrait/)
    expect(src).toMatch(/CharacterPanel/)
    expect(src).toMatch(/Download story book/)
    expect(src).toMatch(/\/api\/game\/\$\{sessionId\}\/export/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/min-w-0/)
    expect(src).toMatch(/overflow-x-hidden/)
    expect(src).not.toMatch(/<img|prompt/i)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/w-\[6\d\dpx\]|min-w-\[4\d\dpx\]/)
  })

  it("raises inventory actions and threads the sheet through both shells", () => {
    const inventory = read("components/hud/inventory-panel.tsx")
    expect(inventory).toMatch(/min-h-11/)
    expect(inventory).not.toMatch(/className="h-5 px-1/)
    const drawer = read("components/game/mobile-drawer-content.tsx")
    const sidebar = read("components/game/game-sidebar.tsx")
    expect(drawer).toMatch(/CharacterSheet/)
    expect(sidebar).toMatch(/CharacterSheet/)
    expect(sidebar).toMatch(/gold=\{currentPlayer\.gold\}/)
    const panel = read("components/hud/character-panel.tsx")
    expect(panel).toMatch(/min-h-11/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/character-sheet-markup.test.ts`

Expected: FAIL because `character-sheet.tsx` is missing and inventory buttons are still `h-5`.

- [ ] **Step 3: Add the sheet and raise tap targets**

`CharacterSheet` root:

```tsx
<section className="min-w-0 max-w-full space-y-3 overflow-x-hidden">
```

First row: `HeroPortrait` at `size={72}` plus the character name (`truncate`), class, and race. `HeroPortrait` already sets alt to the character name. Do not add a second `<img>`.

Then `<CharacterPanel ... />` with the same props the sidebar passes today.

Then a gear block:

- Heading `Equipped`. Rows are `inventory.filter((item) => item.is_equipped)`.
- Heading `Consumables`. Rows are unequipped items whose `item_type` lowercases to `potion` or `consumable`.
- Each row is `flex min-h-11 min-w-0 items-center gap-2`. The name is `truncate`. Equip/Use/Drop are `Button` with `className="min-h-11 shrink-0"`.
- Empty equipped state copy: `Nothing equipped yet`.
- Empty consumable state: render nothing, not a second empty card.

Download link, full width:

```tsx
<a
  href={`/api/game/${sessionId}/export`}
  className="inline-flex min-h-11 w-full items-center justify-center rounded-md border text-sm"
>
  Download story book
</a>
```

Same-origin navigation sends the session cookie. Do not `window.open` a data URL.

In `CollapsibleSection`, add `min-h-11` to the header button.

In `InventoryItemRow`, replace `h-5` action buttons with `min-h-11`. The expand control becomes `min-h-11 min-w-11`. Keep the row `min-w-0` so long item names truncate instead of widening the page.

`mobile-drawer-content.tsx` character tab renders `CharacterSheet` instead of `CharacterPanel`, and passes `onUseItem` only if the drawer does not have it yet. The drawer props today do not include `onUseItem` or `onDropItem`. Add optional `onUseItem` and `onDropItem` to `MobileDrawerContentProps` and pass them from `components/game-board.tsx` using the same handlers the sidebar already uses (`handle` functions that call `useInventoryItem` / `dropInventoryItem`). If those handlers exist only as `onUseItem` props on `GameSidebar`, thread the same function references into the drawer. Do not invent a second inventory action.

`game-sidebar.tsx` replaces its `CharacterPanel` with `CharacterSheet` and passes `inventory`, the callbacks, and `gold={currentPlayer.gold}` on the remaining `InventoryPanel`.

- [ ] **Step 4: Run the test**

Run: `pnpm exec vitest run tests/game/character-sheet-markup.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/hud/character-sheet.tsx components/hud/character-panel.tsx components/hud/inventory-panel.tsx components/game/mobile-drawer-content.tsx components/game/game-sidebar.tsx components/game-board.tsx tests/game/character-sheet-markup.test.ts
git commit -m "feat(hud): add an iPhone character sheet with 44px gear actions"
```

### Task 5: Story book Markdown export

**Files:**
- Create: `lib/game/story-export.ts`
- Create: `app/api/game/[sessionId]/export/route.ts`
- Test: `tests/game/story-export.test.ts`
- Test: `tests/game/story-export-route-source.test.ts`

**Interfaces:**
- Consumes: `decodeNarrationMessage`, `buildAdventureJournal`, `parseStoryMemory`, `getUserId`, `checkRateLimit`, tables `gameSessions`, `players`, `gameEvents`.
- Produces:
  - `export interface StoryBookEvent { event_type: string; message: string; created_at: string }`
  - `export interface StoryBookInput { title: string; events: StoryBookEvent[]; memory: unknown }`
  - `export function buildStoryBook(input: StoryBookInput): string`
  - `export function storyBookFilename(title: string): string`

- [ ] **Step 1: Write the failing unit test**

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildStoryBook, storyBookFilename } from "@/lib/game/story-export"

describe("story book export", () => {
  it("keeps narration, choices, actions, and journal highlights", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.facts = ["You promised Gran Hesk you would look upstairs."]
    const md = buildStoryBook({
      title: "The Briarwood Mystery",
      memory,
      events: [
        {
          event_type: "narration",
          message: encodeNarrationMessage("Rain on the windows.", ["Check the yard", "Sit down"]),
          created_at: "2026-01-01T00:00:00.000Z",
        },
        {
          event_type: "player_action",
          message: "Mira: I check the yard.",
          created_at: "2026-01-01T00:01:00.000Z",
        },
        {
          event_type: "moderation_report",
          message: "user-secret-id harassment",
          created_at: "2026-01-01T00:02:00.000Z",
        },
        {
          event_type: "system",
          message: "STORY_INIT_LOCK",
          created_at: "2026-01-01T00:03:00.000Z",
        },
        {
          event_type: "dice_roll",
          message: "d20=19",
          created_at: "2026-01-01T00:04:00.000Z",
        },
      ],
    })
    expect(md.startsWith("# The Briarwood Mystery")).toBe(true)
    expect(md).toContain("Rain on the windows.")
    expect(md).toContain("- Check the yard")
    expect(md).toContain("Mira: I check the yard.")
    expect(md).toContain("You promised Gran Hesk")
    expect(md).not.toContain("__choices__")
    expect(md).not.toContain("moderation_report")
    expect(md).not.toContain("user-secret-id")
    expect(md).not.toContain("STORY_INIT_LOCK")
    expect(md).not.toContain("d20=19")
    expect(md).not.toMatch(/mature|nsfw|21\+|partyGate|lastTurn|stripe/i)
  })

  it("caps length and slugs the filename", () => {
    const events = Array.from({ length: 500 }, (_, i) => ({
      event_type: "player_action",
      message: `Turn ${i}`,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    }))
    const md = buildStoryBook({ title: "X", events, memory: null })
    const turns = md.split("\n").filter((line) => line.startsWith("Turn ")).length
    expect(turns).toBe(400)
    expect(md).toContain("Turn 499")
    expect(md).not.toContain("Turn 99\n")
    expect(storyBookFilename("The Sunken Court!")).toBe("eldoria-the-sunken-court.md")
    expect(storyBookFilename("***")).toBe("eldoria-story.md")
  })
})
```

The cap keeps the latest 400 included events. `Turn 499` is in the file. `Turn 99` is not, because events 0–99 are the oldest of 500 player actions.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/story-export.test.ts`

Expected: FAIL with cannot-find-module `@/lib/game/story-export`.

- [ ] **Step 3: Implement `buildStoryBook`**

```ts
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import { parseStoryMemory } from "@/lib/game/story-memory"

export interface StoryBookEvent {
  event_type: string
  message: string
  created_at: string
}

export interface StoryBookInput {
  title: string
  events: StoryBookEvent[]
  memory: unknown
}

const KEPT = new Set(["narration", "player_action"])

function clean(text: string): string {
  return text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim()
}

export function storyBookFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
  return `eldoria-${slug || "story"}.md`
}

export function buildStoryBook(input: StoryBookInput): string {
  const title = clean(input.title).slice(0, 120) || "Eldoria"
  const memory = parseStoryMemory(input.memory)
  const journal = buildAdventureJournal(memory)
  const kept = input.events.filter((e) => KEPT.has(e.event_type)).slice(-400)
  const lines: string[] = [`# ${title}`, ""]

  lines.push("## Journal", "")
  if (journal.quests.length === 0 && journal.people.length === 0 && journal.places.length === 0 && journal.decisions.length === 0) {
    lines.push("No journal notes yet.", "")
  } else {
    for (const quest of journal.quests) {
      lines.push(`- ${quest.title}: ${quest.objective}`)
    }
    for (const person of journal.people) {
      lines.push(`- ${person.name}, ${person.role}`)
    }
    for (const place of journal.places) {
      lines.push(`- ${place.name}`)
    }
    for (const decision of journal.decisions) {
      lines.push(`- ${decision.text}`)
    }
    lines.push("")
  }

  lines.push("## Story", "")
  for (const event of kept) {
    if (event.event_type === "narration") {
      const decoded = decodeNarrationMessage(event.message)
      const narration = clean(decoded.narration)
      if (!narration) continue
      lines.push(narration, "")
      if (decoded.choices.length > 0) {
        lines.push("You could…", "")
        for (const choice of decoded.choices) lines.push(`- ${clean(choice)}`)
        lines.push("")
      }
    } else {
      const action = clean(event.message)
      if (action) lines.push(action, "")
    }
  }
  return lines.join("\n").trim() + "\n"
}
```

Do not interpolate `memory.hook.secret`, `partyGate`, NPC `secret`, or `lastTurn` into the file. `buildAdventureJournal` is the only memory projection.

- [ ] **Step 4: Write the route source test, then the route**

`tests/game/story-export-route-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

describe("story export route", () => {
  it("checks ownership, rate-limits, and downloads markdown", () => {
    const src = readFileSync(path.join(process.cwd(), "app/api/game/[sessionId]/export/route.ts"), "utf8")
    expect(src).toMatch(/getUserId/)
    expect(src).toMatch(/owner_user_id/)
    expect(src).toMatch(/players\.user_id/)
    expect(src).toMatch(/checkRateLimit/)
    expect(src).toMatch(/buildStoryBook/)
    expect(src).toMatch(/Content-Disposition/)
    expect(src).toMatch(/attachment/)
    expect(src).toMatch(/text\/markdown/)
    expect(src).toMatch(/status: 403/)
    expect(src).toMatch(/status: 404/)
    expect(src).not.toMatch(/dice_data|moderation_report|story_summary/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})
```

`app/api/game/[sessionId]/export/route.ts`:

```ts
import { NextRequest, NextResponse } from "next/server"
import { and, asc, eq } from "drizzle-orm"
import { getUserId } from "@/lib/auth"
import { db } from "@/lib/db/index"
import { gameEvents, gameSessions, players } from "@/lib/db/schema"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { buildStoryBook, storyBookFilename } from "@/lib/game/story-export"

export const dynamic = "force-dynamic"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 })
  }
  const userId = await getUserId()
  const rate = await checkRateLimit(`story-export:${userId}`, { limit: 10, windowSeconds: 3600 })
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many exports. Try again later." }, { status: 429 })
  }

  const [session] = await db.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).limit(1)
  if (!session) return NextResponse.json({ error: "Not found." }, { status: 404 })

  const [seat] = await db
    .select({ id: players.id })
    .from(players)
    .where(and(eq(players.session_id, sessionId), eq(players.user_id, userId)))
    .limit(1)
  if (session.owner_user_id !== userId && !seat) {
    return NextResponse.json({ error: "You don't have access to this story." }, { status: 403 })
  }

  const events = await db
    .select({
      event_type: gameEvents.event_type,
      message: gameEvents.message,
      created_at: gameEvents.created_at,
    })
    .from(gameEvents)
    .where(eq(gameEvents.session_id, sessionId))
    .orderBy(asc(gameEvents.created_at))
    .limit(800)

  const markdown = buildStoryBook({
    title: session.name,
    memory: session.story_memory,
    events: events.map((e) => ({
      event_type: e.event_type,
      message: e.message,
      created_at: e.created_at.toISOString(),
    })),
  })

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${storyBookFilename(session.name)}"`,
      "Cache-Control": "no-store",
    },
  })
}
```

Select only those three event columns. The 800-row cap is the database limit. `buildStoryBook` keeps the latest 400 narration and player-action rows after the filter, so fetching 800 chronological rows is enough for a long campaign's kept lines. Do not stream `dice_data`.

- [ ] **Step 5: Run the tests**

Run: `pnpm exec vitest run tests/game/story-export.test.ts tests/game/story-export-route-source.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/game/story-export.ts app/api/game/[sessionId]/export/route.ts tests/game/story-export.test.ts tests/game/story-export-route-source.test.ts
git commit -m "feat(story): download a campaign as a sanitized markdown file"
```

## Batch 3 — Turn refill sheet

### Task 6: Remaining-turn helper and the sheet

**Files:**
- Create: `lib/billing/turn-remaining.ts`
- Create: `components/billing/turn-upgrade-sheet.tsx`
- Modify: `components/game-board.tsx` (replace the `InGameUpgradeModal` mount, add the low-turn effect)
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/billing/turn-remaining.test.ts`
- Test: `tests/billing/turn-upgrade-sheet-markup.test.ts`

**Interfaces:**
- Consumes: `QuotaView`, `UpgradePlanCard`, `UpgradePackCard` (already exported from `components/game/in-game-upgrade-modal.tsx`), `InviteFriendCard`, `BillingIntervalToggle`, `trackFunnel`, `POST /api/billing/checkout-session`, `GET /api/billing/checkout-status`.
- Produces:
  - `export function turnsRemaining(input: { used: number; limit: number | null; credits: number }): number | null`
  - `export function shouldOfferTurnRefill(remaining: number | null): boolean`
  - `export function TurnUpgradeSheet(props: { open: boolean; onOpenChange: (open: boolean) => void; returnUrl: string; plans: UpgradePlanCard[]; pack: UpgradePackCard; baselineTier: string; baselineCredits: number; remaining: number | null; window: "day" | "month"; onFulfillment: () => void })`

- [ ] **Step 1: Write the failing tests**

`tests/billing/turn-remaining.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { shouldOfferTurnRefill, turnsRemaining } from "@/lib/billing/turn-remaining"

describe("turn remaining", () => {
  it("counts included turns plus banked credits", () => {
    expect(turnsRemaining({ used: 10, limit: 12, credits: 0 })).toBe(2)
    expect(turnsRemaining({ used: 12, limit: 12, credits: 0 })).toBe(0)
    expect(turnsRemaining({ used: 12, limit: 12, credits: 5 })).toBe(5)
    expect(turnsRemaining({ used: 0, limit: null, credits: 0 })).toBeNull()
  })

  it("offers a refill at two turns or fewer, and never for unlimited", () => {
    expect(shouldOfferTurnRefill(2)).toBe(true)
    expect(shouldOfferTurnRefill(0)).toBe(true)
    expect(shouldOfferTurnRefill(3)).toBe(false)
    expect(shouldOfferTurnRefill(null)).toBe(false)
  })
})
```

`tests/billing/turn-upgrade-sheet-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("turn upgrade sheet", () => {
  it("shows three catalog plans, the pack, and the invite card", () => {
    const src = read("components/billing/turn-upgrade-sheet.tsx")
    expect(src).toMatch(/InviteFriendCard/)
    expect(src).toMatch(/variant="account"/)
    expect(src).toMatch(/basic/)
    expect(src).toMatch(/medium/)
    expect(src).toMatch(/max/)
    expect(src).not.toMatch(/tierId === "advanced"|id: "advanced"/)
    expect(src).toMatch(/\/api\/billing\/checkout-session/)
    expect(src).toMatch(/kind: "plan"/)
    expect(src).toMatch(/kind: "pack"/)
    expect(src).toMatch(/\/signup/)
    expect(src).toMatch(/\/pricing/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/safe-area-inset-bottom/)
    expect(src).toMatch(/side="bottom"/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/only \d+ left|expires in|hurry|countdown/i)
  })

  it("opens from the game board instead of the old modal mount", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/TurnUpgradeSheet/)
    expect(board).toMatch(/shouldOfferTurnRefill/)
    expect(board).toMatch(/eld-turn-sheet:/)
    expect(board).toMatch(/payer === "host"/)
    expect(board).not.toMatch(/<InGameUpgradeModal/)
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/billing/turn-remaining.test.ts tests/billing/turn-upgrade-sheet-markup.test.ts`

Expected: FAIL because the module and the sheet do not exist, and `game-board.tsx` still mounts `InGameUpgradeModal`.

- [ ] **Step 3: Implement the helper and the sheet**

`lib/billing/turn-remaining.ts`:

```ts
export function turnsRemaining(input: { used: number; limit: number | null; credits: number }): number | null {
  if (input.limit === null) return null
  const includedLeft = Math.max(0, input.limit - input.used)
  const credits = Math.max(0, input.credits)
  return includedLeft + credits
}

export function shouldOfferTurnRefill(remaining: number | null): boolean {
  return remaining !== null && remaining <= 2
}
```

`components/billing/turn-upgrade-sheet.tsx` is a client component. Use `Sheet` from `@/components/ui/sheet` with `side="bottom"`. Content classes: `max-h-[90dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]`.

Visible copy, in this order:

1. Title `Keep playing`. Description: if `remaining === 0` and `window === "day"`, `No turns left until midnight UTC.` If `remaining === 0` and `window === "month"`, `No turns left until next month.` Otherwise `You have ${remaining} turns left.` Unlimited should not open this sheet. If it does, the description is `Your turns are open.`
2. `<InviteFriendCard variant="account" />` so the share link is visible without another tap. Guests already get `null` from that card. Do not add a second bonus sentence. The card body already says `When a friend signs up and finishes their first turn, you each get 5 bonus turns. Up to 3 friends each month.`
3. Torchlight pack row using `pack.name`, `pack.blurb`, `$${pack.priceUsd}`, button `Add ${pack.turns} turns` with `min-h-11`. Disabled when `!pack.checkoutReady`.
4. `BillingIntervalToggle`, default `"month"`.
5. Plans filtered with `const SHEET_PLAN_IDS = ["basic", "medium", "max"] as const` and `plans.filter((plan) => (SHEET_PLAN_IDS as readonly string[]).includes(plan.id))`. Render `plan.name` from the payload (Adventurer, Hero, Sovereign). Featured plan gets the badge `Most popular`. Button label `Choose plan`, `min-h-11`, disabled when the interval's `checkoutReadyMonth` / `checkoutReadyYear` is false or a checkout is in flight. Meta line `${plan.aiTurnsPerMonth.toLocaleString()} turns / month`. Price is `plan.priceUsd` or `plan.annualPriceUsd` with suffix `/month` or `/year`.
6. Link `See every plan` to `/pricing`, `className="inline-flex min-h-11 items-center"`.
7. Close button `min-h-11` with text `Not now` calling `onOpenChange(false)`.

Checkout copies the fetch in `InGameUpgradeModal.startCheckout` and the poll against `/api/billing/checkout-status`. On `!res.ok` with status 401, do not throw a raw Stripe error. Set local state `needsAccount` and show `Link` `Create an account to add turns` to `/signup`. `trackFunnel("upgrade_click")` before the fetch, same as the modal. Embedded checkout uses `EmbeddedCheckoutProvider` only after a `clientSecret` returns. Do not call checkout when the sheet opens.

The file must not contain `advanced` as a plan id it renders. Legend remains available because step 6 links to `/pricing`, where `PricingClient` already lists every `PLANS` row.

- [ ] **Step 4: Mount it from the game board**

In `components/game-board.tsx`:

- Import `TurnUpgradeSheet` and `shouldOfferTurnRefill`, `turnsRemaining`.
- Remove the `<InGameUpgradeModal ... />` element. Keep the `billingOffers` fetch and `upgradeOpen` state. The import of `InGameUpgradeModal` can go. Keep the `UpgradePlanCard` type import if the state still uses it. If that type is only exported from the modal file, import the type from there (`import type { UpgradePlanCard, UpgradePackCard }`) so the value import is gone and the markup test's `<InGameUpgradeModal` check passes.
- Compute `remaining` from `quotaView` with `turnsRemaining`.
- Effect:

```tsx
useEffect(() => {
  if (!quotaView || quotaView.payer === "host") return
  const remainingTurns = turnsRemaining({
    used: quotaView.used,
    limit: quotaView.limit,
    credits: quotaView.credits,
  })
  if (!shouldOfferTurnRefill(remainingTurns)) return
  const bucket = remainingTurns === 0 ? "0" : "low"
  const key = `eld-turn-sheet:${initialSession.id}:${bucket}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, "1")
  } catch {
    /* private mode still opens once via the set below */
  }
  setUpgradeOpen(true)
}, [quotaView, initialSession.id])
```

Use a ref guard if `sessionStorage` throws so the effect does not loop. The `AI_QUOTA_EXCEEDED` branch that returns early for a non-owner with `PARTY_HOST_OUT_OF_TURNS` stays. The owner branch that calls `setUpgradeOpen(true)` stays.

`QuotaMeter`'s `onUpgrade` and the header pill already call `setUpgradeOpen(true)`. They now open the sheet.

Pass `remaining`, `window={quotaView.window}`, and the same `returnUrl`, `plans`, `pack`, `baselineTier`, `baselineCredits`, and `onFulfillment` the modal received.

- [ ] **Step 5: Extend copy lint**

In `tests/lib/copy-lint.test.ts`, add a test that does not use the `existsSync` skip:

```ts
  it("keeps starter scenarios and the upgrade sheet free of mature wording", () => {
    const files = [
      "lib/game/starter-scenarios.ts",
      "components/game/scenario-gallery.tsx",
      "components/billing/turn-upgrade-sheet.tsx",
      "components/hud/character-sheet.tsx",
      "lib/game/story-export.ts",
      "components/marketing/world-index.tsx",
    ]
    for (const rel of files) {
      expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
      expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })
```

Also append the first three paths to `PUBLIC_MARKETING_SURFACES` so the existing homepage test covers them. `components/billing/turn-upgrade-sheet.tsx` is already inside `walk("components/billing")` for the pricing test. The new test is what fails if a file was never created.

- [ ] **Step 6: Run the tests**

Run: `pnpm exec vitest run tests/billing/turn-remaining.test.ts tests/billing/turn-upgrade-sheet-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/billing/turn-remaining.ts components/billing/turn-upgrade-sheet.tsx components/game-board.tsx tests/billing/turn-remaining.test.ts tests/billing/turn-upgrade-sheet-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat(billing): open a low-turn sheet with plans and the invite card"
```

## Verification checklist

Run from the repo root after all three batches:

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: all three exit 0.

Spot-check while iterating:

```bash
pnpm exec vitest run \
  tests/game/starter-scenarios.test.ts \
  tests/game/starter-opening-source.test.ts \
  tests/game/scenario-gallery-markup.test.ts \
  tests/game/character-sheet-markup.test.ts \
  tests/game/story-export.test.ts \
  tests/game/story-export-route-source.test.ts \
  tests/billing/turn-remaining.test.ts \
  tests/billing/turn-upgrade-sheet-markup.test.ts \
  tests/lib/copy-lint.test.ts \
  tests/game/opening-prologue.test.ts \
  tests/game/rewind-action-source.test.ts \
  tests/integration/solo-story-turn.test.ts
```

Manual pass on a 375px and a 430px viewport, iPhone Safari if a device is available, otherwise the browser tools:

1. `/world` shows six scenario links. Each link lands on `/?scenario=<id>` with that card selected. The page does not scroll sideways.
2. With the name field empty, `Play this scenario` focuses the name field and does not create a session.
3. With a name, `Play this scenario` opens `/game/<id>`, the character creator has the suggested archetype selected, and the first scene's place matches the catalog location rather than the Tarnished Flagon. Content mode stays standard.
4. `Play free` with no card selected still creates a session named `Solo Adventure`.
5. The hero tab shows the portrait (alt is the hero name), HP, level, XP, conditions, gold, equipped gear, and potions. Equip and Use are at least 44px. Nothing paints a prompt over the portrait.
6. `Download story book` saves a `.md` file. A second account that is not seated gets 403. The file has narration and choices and does not contain `moderation_report`, `__choices__`, or a user id.
7. With 2 turns left, the sheet opens once. Dismiss it. It stays dismissed. At 0 turns it may open again. The invite card is on screen without an extra tap. Choosing Hero calls checkout. A guest sees `Create an account to add turns` instead of a Stripe error. The sheet never says Mature.
8. A non-owner at a host's empty table still sees `The host is out of party turns for now.` and the sheet stays closed.

## Out of scope

- SQL migrations, new tables, and new Stripe prices or plan names.
- Skipping character creation.
- Putting starter scenarios on `/sitemap.xml` or adding `/world/scenario/[id]`.
- Rewriting `CharacterPanel` rules math, combat, or the journal.
- Deleting `InGameUpgradeModal`.
- Changing `INVITE_CARD_TITLE`, referral grant amounts, or `FREE_DAILY_AI_TURNS`.
- Showing Legend inside the sheet. `/pricing` already lists it.
- Mature openings, `player.craft` presets, or any mature control on the lobby, world pages, or the sheet.
- Generating scenario art or printing image prompts.
- Exporting dice internals, moderation reports, or raw `story_memory`.

## Spec self-review

- Spec coverage: six scenarios, lobby one-tap, `/world` links, character sheet, Markdown export with ownership, low-turn sheet with Adventurer / Hero / Sovereign plus the invite card, copy lint. Each has a task.
- Placeholder scan: catalog strings, function signatures, and tests are written out. Fallback word counts are enforced by the test, not by a comment that says "keep it short".
- Type consistency: `starterScenarioId`, `applyStarterScenario`, `openingSceneLine`, `openingFallbackFor`, `buildStoryBook`, `turnsRemaining`, and `shouldOfferTurnRefill` use the same names in every task. Plan ids are `basic`, `medium`, and `max`. The invite variant is `"account"`.
- The opening rebuild on `main` was the failure mode. Task 2 is what stops `prepareGameStoryOpening` from deleting the player's choice.
- `prepareGameStoryOpening` still must not contain `lastTurn`, matching `tests/game/rewind-action-source.test.ts`.

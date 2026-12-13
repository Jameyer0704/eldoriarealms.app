# Wave 8 — Adventure Journal, Solo Rewind, and Referral Bonus Turns

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give a solo iPhone player a journal of quests, people, and places drawn from the save they already have; a one-step undo of the last turn that does not refund the turn they spent; a one-tap resume card on the lobby; and a capped, non-cash invite that grants 5 banked turns to both people.

**Architecture:** Three batches, one implementation pass. Batch 1 is a pure selector over `game_sessions.story_memory` plus a journal panel in the existing drawer and sidebar. Batch 2 stores one previous-turn snapshot inside that same jsonb, rewinds from it, and adds a lobby card fed by the recap loader that already runs on `/`. Batch 3 signs a personal invite code with the existing auth secret, remembers it in `billing_events`, and grants existing `user.turnCredits`. No migration. No new npm dependency. No extra story-model call.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `grantCredits` / `checkAiQuota` / `evaluateSpendBreaker`, existing Better Auth `databaseHooks.user.create.after`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

Verified against `main` at `003c6a8` (`docs: Wave 7 plan for co-op invites, 18+ rooms, and DM evals`). Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/`. New route handlers copy the async `params` shape from `app/r/[code]/route.ts`.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets `min-h-11 min-w-11` (44px). The resume card's primary control is `min-h-12` (48px) and full width. Text inputs `text-base` (16px) so Safari does not zoom. Page roots that this wave touches stay inside the existing `min-h-[100dvh]` lobby and the existing game shell. Respect `env(safe-area-inset-*)` via the existing `safe-area-inset-x`, `safe-area-top`, and composer `pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]` classes in `app/globals.css` and `components/game-board.tsx`. No `maximumScale`. No `userScalable: false`. No new `position: fixed` bar. No horizontal overflow: panel roots use `min-w-0 max-w-full overflow-x-hidden`, and long titles wrap with `break-words`.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`. Do not call that helper from any new file. Do not change it.
- Mature Mode is never mentioned on `/`, `/pricing`, `/r/*`, `/invite/*`, referral invite copy, `/sitemap.xml`, or any public marketing or billing surface. `tests/lib/copy-lint.test.ts` must stay green. Add every new public file listed in Batch 2 and Batch 3 to `PUBLIC_MARKETING_SURFACES` in that test.
- Never render art-prompt text on, under, or as the `alt` of an image. Portrait `alt` is the character name. Do not render `lookVibe`, `formatGenderForPortrait`, or `formatAppearanceForPrompt`.
- Zero new paid services. Zero new SQL files. Do not add a `scripts/024_*.sql`. Do not add columns. Do not add tables. The journal reads jsonb that already exists. The rewind snapshot is one optional key on that jsonb. Referral grants add to `user.turnCredits` and write rows in `billing_events`.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or Playwright. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. Server actions stay thin and call those functions.
- Do not invent player counts, star ratings, or testimonials.
- Journal lines, rewind copy, resume copy, and invite copy are PG-13. Invite copy never says commission, payout, cash, dollars, or mature.

## Locked decisions

1. **No migration.** `game_sessions.story_memory` is `jsonb` (`lib/db/schema.ts` `gameSessions.story_memory`). `user.turnCredits` is `integer('turnCredits').notNull().default(0)`. `billing_events` is `id text PRIMARY KEY`, `type text NOT NULL`, `processor text NOT NULL DEFAULT 'stripe'`, `processed_at timestamp NOT NULL DEFAULT now()` (`scripts/017_billing_events.sql`). There is no check constraint on `processor`. Player-invite rows use `processor = 'eldoria'` so they cannot collide with a Stripe `evt_` id.
2. **The journal does not call a model.** `buildAdventureJournal` only reads the parsed `StoryMemory` already on the session. It does not import `lib/ai/story-memory-updater.ts`. `mergeMemory` already updates `quests`, `facts`, `threads`, `npcs`, and `scene`. `places` is the append-only string list seeded with `"Rivervale"`. The selector also appends `scene.where` when that string is new. Do not add a model call to invent locations.
3. **The journal is not the romance card.** `CompanionsPanel` stays mounted under the journal and keeps affection, trust, and relationship cues. The journal lists recruited or primary companions as "Traveling with you" and met NPCs as name, role, faction, and disposition. It never renders `secrets`, `npc.secret`, `hook.secret`, `journal[].cue`, `journal[].memory`, affection numbers, `want`, or `voice`.
4. **Quest log moves into the journal.** Replace the `QuestLogPanel` mount in `components/game/mobile-drawer-content.tsx` and `components/game/game-sidebar.tsx` with `JournalPanel`. Do not add a fifth drawer tab. The drawer already has four `min-h-11` tabs (Hero, Items, Party, Tools); a fifth overflows at 375px. Leave `components/hud/quest-log-panel.tsx` on disk, unmounted.
5. **An NPC counts as met** when any of these is true: `spokeRecently === true`, `affection !== 0`, `disposition` trimmed lower-case is not `"curious"`, or `lastSeen` trimmed lower-case differs from `npcDefinitionById(id).region`. Cast NPCs start at affection 0, disposition `"curious"`, `spokeRecently` false, and `lastSeen` equal to their region (`initialNpcStates` in `lib/world/npc-cast.ts`). Those untouched rows stay out of the journal.
6. **Rewind is solo and owner-only.** Allow it only when `game_sessions.max_players === 1`, the session `status === "playing"`, `owner_user_id` is the caller, and the session has exactly one `players` row whose `user_id` is the caller. A co-op table with one person still seated has `max_players` 4 and is rejected. `isMultiplayer` in `components/game-board.tsx` is `(initialSession.max_players ?? 1) > 1 && allPlayers.length > 1`; the button uses the stricter rule above, not that flag alone.
7. **One snapshot, stored on the jsonb, never sent to the model.** Before a non-dice player action is inserted, write `story_memory.lastTurn` with the pre-turn memory (itself without `lastTurn`), the player sheet, inventory ids, and the newest event id. `updateStoryMemoryFromTurn` must omit `lastTurn` from the JSON prompt the same way it already omits `partyGate`, and `mergeMemory`'s `{ ...base }` must keep `lastTurn` on the saved row. Dice-result follow-ups (`trustedDiceResult`) must not replace the snapshot, so a rewind removes the action, the reply, and the roll that followed.
8. **Rewind never refunds a turn.** Do not call `refundCredits`, `spendCredits`, `grantCredits`, `recordAiCall`, or `evaluateSpendBreaker`. Do not `DELETE` from `ai_audit_log` or `game_engine_outputs`. Do not change `user.turnCredits`, `story_summary`, or `summary_events_count`. The audit row from the spent turn stays, so `checkAiQuota` still counts it (`kind = 'turn'`).
9. **Snapshot restore beats a guess.** When `lastTurn` is present and its `priorEventId` is still in the log, restore `lastTurn.memory` (with `lastTurn` removed), restore the snapshotted player columns, delete inventory rows for that player whose ids are not in the snapshot, and delete events after `priorEventId`. When `lastTurn` is absent, delete the last `player_action` and every later event, and do not change the player row, inventory, or `story_memory`. When `lastTurn.priorEventId` is missing from the log, return `STALE` and change nothing. Never delete `event_type = 'moderation_report'` (`app/actions/party-actions.ts` inserts those). Never delete the opening narration unless it sits strictly after `priorEventId`. A log with no `player_action` returns `NO_TURN`.
10. **The client must replace the log, not merge it.** `loadGameData` in `hooks/useGameData.ts` calls `getGameEventsSince` once `eventCursorRef` is set and then `mergeEventsById`, which cannot drop deleted rows. Rewind success calls a new `reloadFromScratch` that sets `eventCursorRef.current = null` before `loadGameData`, and also drops the returned ids from local state immediately.
11. **The resume card is the most recently updated unfinished session the lobby already picks.** `app/page.tsx` passes `sessions.find((s) => s.status !== "finished")` into `loadLobbyRecap`. `getMyGameSessions` sorts by `updated_at` desc. Extend `LobbyRecap` with `continueAdventure`. Do not add a second homepage query path. Hide the card when the player row has no `character_name`. Keep the existing session list so delete and copy-invite still work; omit that row's Continue button when the card is showing it.
12. **Player invites are not affiliate links.** `app/r/[code]/route.ts` inserts `affiliate_clicks` and sets the `eld_ref` cookie. `attributeNewUser` turns that cookie into `affiliate_referrals` and cash commission. Do not send player invites through `/r/`. Do not insert into `affiliate_referrals`, `affiliate_clicks`, `affiliate_known_devices`, `affiliate_statement_lines`, or `affiliate_payouts`. The new route is `app/invite/[code]/route.ts`. It sets a different cookie, `eld_play_invite`.
13. **The invite code is a signed user id, not a new column.** HMAC-SHA256 with `affiliatePepper()` (`BETTER_AUTH_SECRET`). Prefix `pi_`, separator `~`. Underscore and tilde fail `CODE_RE` in `lib/affiliates/constants.ts`, so `/r/<player code>` cannot attribute a partner. Verify with `timingSafeEqual`. Reject user ids longer than 128 characters.
14. **Bonus is +5 turns each, cap 3 rewarded referrals per referrer per UTC calendar month, once per referred user, no self-referral.** Both grants go through `grantCredits` onto `user.turnCredits`. Idempotency key is `billing_events.id = 'player-invite-rewarded:' + referredUserId`. The referrer id lives in `billing_events.type = 'player_invite_reward:' + referrerId` because that table has no user column. A fourth friend in the same month inserts the idempotency row and grants 0, so the first turn is not retried next month. Self-referral is the same user id or equal `normalizeEmail` results (`lib/affiliates/email.ts`). Do not compare IP addresses.
15. **The grant happens on the first successful player turn, not the opener.** Call it from `processPlayerAction` only when `trustedDiceResult` is false and the narration row has been inserted. Do not call it from `initializeGameStory`, fiction-limit early return, or a failed DM call. Await it inside try/catch so a ledger error does not fail the turn. The actor is `getUserId()`, not `billableUserId`.
16. **Bonus turns still hit the Wave 6 breaker.** Do not pass `exemptFromFreePool`. Do not skip `evaluateSpendBreaker`. Do not write a `subscription` row. Free-tier calls stay in the free pool. The existing order in `processPlayerAction` stays: `checkAiQuota`, then `spendCredits` when `creditSpend > 0`, then `evaluateSpendBreaker`. Banked referral turns are spent only after the included allowance (`quotaDecision` in `lib/billing/quota-math.ts`) and still die when `decideSpendBreaker` returns `AI_SPEND_BREAKER_FREE` or `AI_SPEND_BREAKER_GLOBAL`.
17. **Existing users do not get the bonus.** The pending ledger row is written only from `databaseHooks.user.create.after` in `lib/auth-server.ts`, after the existing affiliate try/catch, in its own try/catch. A signed-in visit to one's own code sets no cookie.
18. **Invite UI is account + in-game quota, not the homepage.** `InviteFriendCard` renders in `app/account/account-client.tsx` under the quota block and under `QuotaMeter` when the viewer has a real Better Auth session. It returns null for guests (`@anonymous.eldoria`). It does not render on `/`, `/pricing`, or `/r/*`.
19. **`/invite` is not a public page.** No `page.tsx`. Do not add it to `PUBLIC_SITEMAP_PATHS`. Add `/invite/` to `ROBOTS_DISALLOW` in `lib/seo/public-routes.ts`. The route always 302s to `/`.
20. **Disclose the cookie.** Add one sentence to the Essential list in `app/cookies/page.tsx`, next to the existing `eld_ref` sentence. PG-13. No mature language.

## Verified contracts (do not rename)

These symbols exist on `main` at `003c6a8`. Call them. Do not invent parallel helpers with different names.

```ts
// lib/game/story-memory.ts
export interface StoryMemoryQuest {
  id: string
  title: string
  kind: "main" | "side"
  objectives: { id: string; text: string; done: boolean }[]
  reward: string
  status: "active" | "complete"
}
export interface StoryMemory {
  version: 1
  threads: { id: string; title: string; stakes: string; status: "open" | "resolved" }[]
  quests: StoryMemoryQuest[]
  companions: { id: string; name: string; role: string; recruited: boolean; affection: number; romanceable: boolean; primary?: boolean }[]
  npcs: { id: string; name: string; role: string; affection: number; disposition: string; lastSeen: string; spokeRecently?: boolean; secret: string }[]
  facts: string[]
  places: string[]
  scene: { where: string; present: string[]; timeOfDay: string; tension: 1 | 2 | 3 | 4 | 5; beat: string }
  secrets?: string[]
  journal?: { id: string; cue: string; memory: string }[]
  player: { pronouns: string; loveInterest: string; difficulty?: string; rescuesUsed?: number; craft?: unknown }
  partyGate?: unknown
  // lastTurn is added by this wave
}
export function createEmptyStoryMemory(input: { pronouns: string; loveInterest: LoveInterestPreference; lookVibe?: string; companion?: CustomCompanion }): StoryMemory
export function parseStoryMemory(raw: unknown): StoryMemory | null
export function compactMemoryForPrompt(memory: StoryMemory, budgetChars?: number): string
export function pushRecentOpener(memory: StoryMemory, opener: string): StoryMemory

// lib/ai/story-memory-updater.ts
export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory
export async function updateStoryMemoryFromTurn(input: {
  memory: StoryMemory
  playerAction: string
  dmNarration: string
  mature: boolean
}): Promise<{ memory: StoryMemory; attempts: unknown[] }>
// mergeMemory is private and returns { ...base, scene, facts, npcs, companions, threads, quests, promises, secrets }

// lib/world/npc-cast.ts
export function npcDefinitionById(id: string): { id: string; region: string; faction?: string } | undefined
export function initialNpcStates(): StoryMemoryNpc[]

// lib/world/eldoria-bible.ts
export const ELDORIA_FACTIONS: readonly { id: string; name: string; want: string }[]

// lib/game/character-meta.ts
export const CHARACTER_META_PREFIX = "__char_meta:"
export function characterMetaFromConditions(conditions: string[] | undefined): CharacterMeta | null
// CharacterMeta.portraitUrl?: string; CharacterMeta.archetypeId?: string
// Do NOT call formatGenderForPortrait from new files.

// components/game/hero-portrait.tsx
export function heroPortraitAssetKey(meta: CharacterMeta | null): string | null

// lib/game/play-streak.ts
export function consecutiveUtcStreak(playDays: string[], now?: Date): { count: number; continuesToday: boolean }

// app/actions/retention-actions.ts
export interface LobbyRecap {
  streak: number
  continuesToday: boolean
  chapterTitle: string | null
  quote: string | null
  characterName: string | null
  // continueAdventure is added by this wave
}
export async function loadLobbyRecap(sessionId: string | null): Promise<LobbyRecap | null>

// app/actions/game-actions.ts
export async function getMyGameSessions(): Promise<GameSession[]>
export async function getSessionStoryMemory(session_id: string): Promise<Record<string, unknown> | null | undefined>
export async function createGameWithEmptyPlayer(sessionName: string, isSinglePlayer?: boolean, matureMode?: boolean, difficulty?: DifficultyMode): Promise<GameSession>
// solo insert sets max_players: 1 and status: "playing"

// app/actions/game-engine-actions.ts
export async function sendPlayerAction(session_id: string, action: string, nsfwMode?: boolean, opts?: { onDelta?: (text: string) => void; onNarrationReady?: () => void }): Promise<void>
export async function getGameEvents(session_id: string)
// processPlayerAction, addGameEvent, persistStoryMemoryAfterTurn are private.
// addGameEvent event_type union: "narration" | "combat" | "player_action" | "system" | "dice_roll" | "loot" | "level_up"

// hooks/useGameData.ts
// loadGameData, eventCursorRef, mergeEventsById from lib/game/events.ts

// lib/billing/quota.ts
export async function checkAiQuota(userId: string, opts?: { failOpen?: boolean; cost?: number }): Promise<QuotaStatus>
export async function spendCredits(userId: string, amount: number): Promise<boolean>
export async function refundCredits(userId: string, amount: number): Promise<void>
export async function grantCredits(userId: string, amount: number): Promise<void>

// lib/billing/quota-math.ts
export function quotaDecision(input: { used: number; limit: number; credits: number; cost: number }): { allowed: boolean; creditSpend: number }
export function dayStartUtc(now?: Date): Date

// lib/billing/plans.ts
export function monthStartUtc(now?: Date): Date

// lib/billing/spend-breaker-math.ts
export function decideSpendBreaker(input: {
  globalMicrocents: number
  freeMicrocents: number
  globalCapMicrocents: number
  freeCapMicrocents: number
  exemptFromFreePool: boolean
  inFlightFollowUp: boolean
}): { allowed: boolean; code: "AI_SPEND_BREAKER_FREE" | "AI_SPEND_BREAKER_GLOBAL" | null }
export function usdToMicrocents(usd: number): number

// lib/billing/party-quota.ts
export function isAnonymousEmail(email: string | null | undefined): boolean
export function billableUserId(input: { actorUserId: string; ownerUserId: string | null; seatedPlayers: number }): string

// lib/affiliates/email.ts
export function normalizeEmail(email: string): string

// lib/affiliates/pepper.ts
export function affiliatePepper(): string

// lib/affiliates/constants.ts
export const AFFILIATE_COOKIE_NAME = "eld_ref"
export const CODE_RE: RegExp

// lib/affiliates/code.ts
export function isAffiliateCode(code: string): boolean

// lib/auth-server.ts
// auth = betterAuth({ databaseHooks: { user: { create: { after: async (created) => { ... attributeNewUser ... } } } } })

// app/r/[code]/route.ts
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> })

// components/hud/quota-meter.tsx
export function QuotaMeter({ refreshKey, onUpgrade, sessionId }: { refreshKey?: number; onUpgrade?: () => void; sessionId?: string }): JSX.Element | null

// app/account/account-client.tsx
// props.quota: { used: number; limit: number | null; credits: number; window: "day" | "month" }
```

### Columns this wave reads or writes

| Table | Column | Type on `main` | This wave |
| --- | --- | --- | --- |
| `game_sessions` | `story_memory` | `jsonb` | Read for the journal. Add optional `lastTurn`. |
| `game_sessions` | `owner_user_id` | `text NOT NULL` | Rewind owner check. |
| `game_sessions` | `max_players` | `integer NOT NULL DEFAULT 4` | Solo means `=== 1`. |
| `game_sessions` | `status` | `varchar` `'waiting' \| 'playing' \| 'paused' \| 'finished'` | Rewind only while `'playing'`. Resume card skips `'finished'`. |
| `game_sessions` | `name`, `updated_at` | `varchar(255)`, `timestamp` | Card title. Sort already done by `getMyGameSessions`. |
| `players` | `user_id`, `character_name`, `location`, `conditions` | `text`, `varchar(255)`, `varchar(255)`, `jsonb string[]` | Seat check, card, portrait meta inside `conditions`. |
| `players` | `hit_points`, `max_hit_points`, `experience_points`, `level`, `gold`, `spell_slots`, `spell_slots_max`, `is_dying`, `death_save_successes`, `death_save_failures` | integers / jsonb / boolean as in `lib/db/schema.ts` `players` | Snapshot and restore. |
| `game_events` | `id`, `session_id`, `event_type`, `message`, `created_at` | `text`, `text`, `varchar(50)`, `text`, `timestamp` | Delete the rewound exchange. Keep `moderation_report`. |
| `inventory` | `id`, `player_id` | `text`, `text` | Snapshot ids. Delete rows gained on the rewound turn. |
| `user` | `id`, `email`, `turnCredits` | `text`, `text unique`, `integer NOT NULL DEFAULT 0` | Invite subject, self-email check, `grantCredits`. |
| `billing_events` | `id`, `type`, `processor`, `processed_at` | see decision 1 | Pending row and reward row. |
| `ai_audit_log` | `user_id`, `kind`, `created_at`, `session_id` | existing | Read-only. Streak already counts `kind = 'turn'`. Rewind does not delete rows. |

Do not write `affiliate_referrals.referred_user_id`. It is `UNIQUE`. A player-bonus row there would block a real partner attribution or create a cash ledger.

## File map

| File | Responsibility |
| --- | --- |
| `lib/game/adventure-journal.ts` | Pure journal selector. No I/O. |
| `components/hud/journal-panel.tsx` | Quests / People / World tabs. |
| `components/game/mobile-drawer-content.tsx` | Mount the journal where the quest log sits. |
| `components/game/game-sidebar.tsx` | Same mount on desktop. |
| `lib/game/turn-snapshot.ts` | Snapshot types, prompt stripping, event-id selection. |
| `app/actions/rewind-actions.ts` | `rewindLastTurn`. Owner, solo, restore, no refund. |
| `app/actions/game-engine-actions.ts` | Capture `lastTurn` inside `processPlayerAction`. Omit it from the memory prompt via the updater. |
| `lib/ai/story-memory-updater.ts` | One destructure so `lastTurn` is not stringified into the prompt. |
| `lib/game/story-memory.ts` | Optional `lastTurn` on `StoryMemory`. `parseStoryMemory` keeps a valid snapshot and drops a corrupt one. |
| `hooks/useGameData.ts` | `reloadFromScratch`. |
| `components/game/rewind-last-turn.tsx` | Inline confirm. |
| `components/game-board.tsx` | Render the button above the composer. |
| `lib/game/continue-adventure.ts` | Pure resume view. |
| `app/actions/retention-actions.ts` | Fill `continueAdventure` inside `loadLobbyRecap`. |
| `components/game/continue-adventure-card.tsx` | 48px primary tap. |
| `components/game-lobby.tsx` | Place the card above the existing list. |
| `lib/growth/player-referral-math.ts` | Code sign/verify, grant decision, copy strings. |
| `lib/growth/player-referral.ts` | Cookie, pending row, grant. `server-only`. |
| `app/invite/[code]/route.ts` | 302 home. Set `eld_play_invite` only. |
| `lib/auth-server.ts` | Remember the cookie when a user is created. |
| `app/actions/growth-actions.ts` | `getMyPlayerInvite` for the card. |
| `components/growth/invite-friend-card.tsx` | Share + copy. |
| `components/hud/quota-meter.tsx` | Compact invite under the meter. |
| `app/account/account-client.tsx` | Full invite card under the quota block. |
| `app/cookies/page.tsx` | One Essential sentence. |
| `lib/seo/public-routes.ts` | Disallow `/invite/`. |
| `tests/lib/copy-lint.test.ts` | Scan the new public files. |

## Batch 1 — Adventure journal

### Task 1: Pure journal selector

**Files:**
- Create: `lib/game/adventure-journal.ts`
- Test: `tests/game/adventure-journal.test.ts`

**Interfaces:**
- Consumes: `StoryMemory`, `npcDefinitionById`, `ELDORIA_FACTIONS`
- Produces: `buildAdventureJournal(memory: StoryMemory | null | undefined): AdventureJournal`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"

function memory() {
  return createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
}

describe("buildAdventureJournal", () => {
  it("returns an empty journal for null", () => {
    expect(buildAdventureJournal(null)).toEqual({ quests: [], people: [], places: [], decisions: [] })
  })

  it("lists the seeded quest as active and keeps Rivervale", () => {
    const journal = buildAdventureJournal(memory())
    expect(journal.quests[0]).toMatchObject({
      id: "main_hollow_crown",
      status: "active",
      kind: "main",
      objective: "Learn why names are vanishing in Rivervale",
      objectiveDone: false,
    })
    expect(journal.places.map((p) => p.name)).toEqual(["Rivervale"])
    expect(journal.people).toEqual([])
  })

  it("puts completed quests after active ones and shows the open objective", () => {
    const m = memory()
    m.quests = [
      {
        id: "done",
        title: "Old road",
        kind: "side",
        status: "complete",
        reward: "",
        objectives: [{ id: "a", text: "Walk", done: true }],
      },
      {
        id: "now",
        title: "Lantern",
        kind: "main",
        status: "active",
        reward: "",
        objectives: [
          { id: "a", text: "Find the wick", done: true },
          { id: "b", text: "Light it", done: false },
        ],
      },
    ]
    const journal = buildAdventureJournal(m)
    expect(journal.quests.map((q) => q.id)).toEqual(["now", "done"])
    expect(journal.quests[0].objective).toBe("Light it")
    expect(journal.quests[0].objectiveDone).toBe(false)
    expect(journal.quests[1].objectiveDone).toBe(true)
  })

  it("dedupes quests and places and appends the current scene", () => {
    const m = memory()
    m.quests = [...m.quests, m.quests[0]]
    m.places = ["Rivervale", "rivervale", "Frosthold"]
    m.scene = { ...m.scene, where: "Silkwood" }
    const journal = buildAdventureJournal(m)
    expect(journal.quests.filter((q) => q.id === "main_hollow_crown")).toHaveLength(1)
    expect(journal.places.map((p) => p.name)).toEqual(["Rivervale", "Frosthold", "Silkwood"])
  })

  it("lists recruited companions without bond numbers and met NPCs with a faction", () => {
    const m = memory()
    m.companions = m.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true, affection: 6 } : c,
    )
    const kael = m.npcs.find((n) => n.id === "kael_rivervale")
    if (!kael) throw new Error("missing Kael")
    kael.disposition = "wary"
    kael.affection = 2
    const journal = buildAdventureJournal(m)
    const miri = journal.people.find((p) => p.id === "companion_squire")
    expect(miri).toMatchObject({ kind: "companion", detail: "Traveling with you", factionName: null })
    expect(JSON.stringify(miri)).not.toMatch(/affection|6/)
    const met = journal.people.find((p) => p.id === "kael_rivervale")
    expect(met).toMatchObject({ kind: "npc", factionName: "The Veiled Circle", detail: "wary" })
    expect(journal.people.find((p) => p.id === "sera_llerivalen")).toBeUndefined()
  })

  it("hides secrets, cues, and untouched cast", () => {
    const m = memory()
    m.secrets = ["The queen is the thief"]
    m.journal = [
      {
        id: "j1",
        subjectId: "kael_rivervale",
        subjectName: "Kael Thornmantle",
        kind: "confession",
        title: "A vow",
        memory: "He promised the inn",
        cue: "DM ONLY CUE PHRASE",
        consumed: false,
      },
    ]
    m.facts = ["You spared the courier", "You spared the courier", "You kept the letter"]
    m.threads = [{ id: "hollow_crown", title: "The Hollow Crown", stakes: "x", status: "resolved" }]
    m.promises = [{ id: "p1", who: "Miri", text: "Wait by the gate", status: "kept" }]
    const journal = buildAdventureJournal(m)
    const blob = JSON.stringify(journal)
    expect(blob).not.toMatch(/DM ONLY CUE PHRASE|The queen is the thief|He promised the inn/)
    expect(journal.decisions.map((d) => d.text)).toEqual([
      "You spared the courier",
      "You kept the letter",
      "The Hollow Crown — resolved",
      "Miri: Wait by the gate — kept",
    ])
    expect(journal.people).toEqual([])
  })
})
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm exec vitest run tests/game/adventure-journal.test.ts`

Expected: FAIL, cannot find module `@/lib/game/adventure-journal`.

- [ ] **Step 3: Implement `lib/game/adventure-journal.ts`**

Export `AdventureJournal`, `JournalQuest`, `JournalPerson`, `JournalPlace`, `JournalDecision`, and `buildAdventureJournal`.

Rules encoded in the test:

- `null` / `undefined` returns four empty arrays.
- Skip a quest whose `status` is not `active` or `complete`, or whose `kind` is not `main` or `side`. First id wins.
- Sort quests: active before complete, then `main` before `side`, then title `localeCompare`.
- Objective text is the first objective with `done === false`, else the last objective. Empty objectives use `"The story will name the next step."`
- Collapse whitespace and cap title 80, objective 180, names 60, role 80, disposition 80, place 80, decision 180.
- Companions with `recruited` or `primary` become `kind: "companion"`, `detail: "Traveling with you"`, `factionName: null`. Do not copy `affection`.
- NPCs pass the met rule in locked decision 5. Faction label is `ELDORIA_FACTIONS` name for `npcDefinitionById(id)?.faction`, else `null`. `detail` is the disposition.
- Places: trim, case-insensitive dedupe, keep the first spelling, then append `scene.where` the same way.
- Decisions, in order: deduped `facts` (case-insensitive, first wins), then threads with `status === "resolved"` as `` `${title} — resolved` ``, then promises with status `kept` or `broken` as `` `${who}: ${text} — ${status}` ``. Return at most 24.
- Do not read `secrets`, `hook`, `journal`, `npc.secret`, `npc.want`, or `npc.voice`.

- [ ] **Step 4: Re-run the test**

Run: `pnpm exec vitest run tests/game/adventure-journal.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/adventure-journal.ts tests/game/adventure-journal.test.ts
git commit -m "feat(journal): derive quests, people, and places from story memory"
```

### Task 2: iPhone journal panel

**Files:**
- Create: `components/hud/journal-panel.tsx`
- Modify: `components/game/mobile-drawer-content.tsx` (the `QuestLogPanel` import and the `<QuestLogPanel memory={storyMemory} />` inside the character tab)
- Modify: `components/game/game-sidebar.tsx` (the same import and the mount under `CharacterPanel`)
- Test: `tests/game/journal-panel-markup.test.ts`

**Interfaces:**
- Consumes: `buildAdventureJournal`, `StoryMemory`
- Produces: `export function JournalPanel({ memory }: { memory: StoryMemory | null })`

- [ ] **Step 1: Write the markup test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("journal panel markup", () => {
  it("uses 44px tabs and does not scroll sideways", () => {
    const text = read("components/hud/journal-panel.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/Quests/)
    expect(text).toMatch(/People/)
    expect(text).toMatch(/World/)
    expect(text).not.toMatch(/formatGenderForPortrait|lookVibe|clearly 21\+|mature|nsfw/i)
  })

  it("replaces the quest log in the drawer and the sidebar", () => {
    for (const rel of [
      "components/game/mobile-drawer-content.tsx",
      "components/game/game-sidebar.tsx",
    ]) {
      const text = read(rel)
      expect(text).toMatch(/JournalPanel/)
      expect(text).not.toMatch(/QuestLogPanel/)
    }
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/game/journal-panel-markup.test.ts`

Expected: FAIL, file missing.

- [ ] **Step 3: Build the panel and mount it**

`components/hud/journal-panel.tsx` is a client component. Call `buildAdventureJournal(memory)` during render. Use `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` from `@/components/ui/tabs`.

Root: `className="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-border bg-card/80"`.

Header text: `Journal`.

`TabsList`: `className="grid w-full grid-cols-3 h-auto min-h-11 p-1 gap-1"`.

Three triggers, each `className="min-h-11 min-w-0 px-2 text-sm"`, values `quests` | `people` | `world`, labels `Quests`, `People`, `World`. Default value `quests`.

Quest row: title `text-sm break-words`, a `Badge` whose text is `Active` or `Complete`, a second badge `Main` or `Side`, then the objective as `text-xs break-words` with a leading `✓` or `○`. Empty quests: `Quests appear as the story unfolds.`

Person row: name and role, `break-words`. Companion detail `Traveling with you`. NPC detail is `detail`, and when `factionName` is set append ` · {factionName}`. Empty people: `People you meet will be remembered here.`

World: a `Places` label, then place names as wrapping chips (`inline-flex max-w-full break-words`), then a `So far` label and the decision strings. No places and no decisions: `Places and choices show up as you travel.` Decisions empty while places exist: `Choices you make will be remembered here.`

Do not import `QuestLogPanel`. Do not render images.

In the drawer, the character tab becomes `CharacterPanel`, then `JournalPanel`, then `CompanionsPanel`. In the sidebar, the same order. Pass `storyMemory` through. Do not change the four drawer tab values (`character | inventory | party | tools`).

- [ ] **Step 4: Re-run the markup test and the journal unit test**

Run: `pnpm exec vitest run tests/game/journal-panel-markup.test.ts tests/game/adventure-journal.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/hud/journal-panel.tsx components/game/mobile-drawer-content.tsx components/game/game-sidebar.tsx tests/game/journal-panel-markup.test.ts
git commit -m "feat(journal): show the codex in the drawer and sidebar"
```

## Batch 2 — Solo rewind and resume card

### Task 3: Snapshot and rewind selection

**Files:**
- Create: `lib/game/turn-snapshot.ts`
- Modify: `lib/game/story-memory.ts` (`StoryMemory` gains optional `lastTurn`; `parseStoryMemory` assigns it only when `sanitizeTurnSnapshot` returns a value)
- Test: `tests/game/turn-snapshot.test.ts`
- Test: extend `tests/game/story-memory-sections.test.ts` with one case that a legacy row without `lastTurn` still parses

**Interfaces:**
- Consumes: `StoryMemory` (type only)
- Produces:
  - `TurnSnapshot`, `PlayerSheetSnapshot`
  - `sanitizeTurnSnapshot(raw: unknown): TurnSnapshot | undefined`
  - `memoryWithoutTurnSnapshot(memory: StoryMemory): StoryMemory`
  - `rewindEventIds(events, priorEventId): { ok: true; ids: string[] } | { ok: false; code: "NO_TURN" | "STALE" }`
  - `fallbackRewindEventIds(events): { ok: true; ids: string[] } | { ok: false; code: "NO_TURN" }`

`PlayerSheetSnapshot` fields, matching `players` columns the turn mutates: `hit_points`, `max_hit_points`, `experience_points`, `level`, `gold`, `location` (`string | null`), `spell_slots`, `spell_slots_max` (both `Record<string, number>`), `conditions` (`string[]`, including `__char_meta:` entries), `is_dying`, `death_save_successes`, `death_save_failures`, `inventoryIds` (`string[]`).

`TurnSnapshot` fields: `capturedAt` (ISO string), `priorEventId` (`string | null`), `memory` (`StoryMemory` with no nested `lastTurn`), `player` (`PlayerSheetSnapshot`).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory, compactMemoryForPrompt, pushRecentOpener } from "@/lib/game/story-memory"
import {
  fallbackRewindEventIds,
  memoryWithoutTurnSnapshot,
  rewindEventIds,
  sanitizeTurnSnapshot,
} from "@/lib/game/turn-snapshot"

const events = [
  { id: "open", event_type: "narration", created_at: "2026-01-01T00:00:00.000Z" },
  { id: "act", event_type: "player_action", created_at: "2026-01-01T00:01:00.000Z" },
  { id: "dm", event_type: "narration", created_at: "2026-01-01T00:01:02.000Z" },
  { id: "roll", event_type: "dice_roll", created_at: "2026-01-01T00:01:03.000Z" },
  { id: "report", event_type: "moderation_report", created_at: "2026-01-01T00:01:04.000Z" },
]

describe("turn snapshot selection", () => {
  it("drops events after the prior id and keeps reports and the opener", () => {
    expect(rewindEventIds(events, "open")).toEqual({ ok: true, ids: ["act", "dm", "roll"] })
  })

  it("refuses a missing prior id", () => {
    expect(rewindEventIds(events, "gone")).toEqual({ ok: false, code: "STALE" })
  })

  it("refuses a log with no player action", () => {
    expect(fallbackRewindEventIds([events[0]])).toEqual({ ok: false, code: "NO_TURN" })
  })

  it("fallback takes the last player action and later rows, not the opener", () => {
    expect(fallbackRewindEventIds(events)).toEqual({ ok: true, ids: ["act", "dm", "roll"] })
  })

  it("strips the snapshot before it can re-enter the prompt or nest", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    base.facts = ["visible fact"]
    const nested = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    nested.facts = ["PRIOR_SECRET_MARKER"]
    base.lastTurn = {
      capturedAt: "2026-01-01T00:00:00.000Z",
      priorEventId: "open",
      memory: nested,
      player: {
        hit_points: 8,
        max_hit_points: 10,
        experience_points: 0,
        level: 1,
        gold: 0,
        location: "Rivervale",
        spell_slots: {},
        spell_slots_max: {},
        conditions: ["__char_meta:{\"pronouns\":\"she/her\"}"],
        is_dying: false,
        death_save_successes: 0,
        death_save_failures: 0,
        inventoryIds: [],
      },
    }
    expect(compactMemoryForPrompt(base)).not.toContain("PRIOR_SECRET_MARKER")
    expect(compactMemoryForPrompt(base)).toContain("visible fact")
    const stripped = memoryWithoutTurnSnapshot(base)
    expect(stripped.lastTurn).toBeUndefined()
    const pushed = pushRecentOpener(base, "The door opens.")
    expect(pushed.lastTurn?.priorEventId).toBe("open")
    const parsed = parseStoryMemory({ ...base, lastTurn: { nope: true } })
    expect(parsed?.lastTurn).toBeUndefined()
    const kept = parseStoryMemory(base)
    expect(kept?.lastTurn?.priorEventId).toBe("open")
    expect(sanitizeTurnSnapshot({ capturedAt: 1 })).toBeUndefined()
  })
})
```

Add this case to `tests/game/story-memory-sections.test.ts` inside the existing describe, using the file's current imports plus `parseStoryMemory` if it is not already imported (it is):

```ts
it("parses a version-1 save that has no lastTurn", () => {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  const legacy = JSON.parse(JSON.stringify(memory)) as Record<string, unknown>
  delete legacy.lastTurn
  expect(parseStoryMemory(legacy)?.lastTurn).toBeUndefined()
  expect(parseStoryMemory(legacy)?.version).toBe(1)
})
```

- [ ] **Step 2: Run the new test and confirm it fails**

Run: `pnpm exec vitest run tests/game/turn-snapshot.test.ts`

Expected: FAIL, module missing.

- [ ] **Step 3: Implement the pure helpers and the parse hook**

`sanitizeTurnSnapshot` returns undefined unless `capturedAt` is a string, `priorEventId` is a string or null, `memory` is a non-null object, and `player` is a non-null object with numeric `hit_points`, `max_hit_points`, `level`, `gold`, boolean `is_dying`, array `conditions`, and array `inventoryIds`. Do not call `parseStoryMemory` from this file (that would cycle). Callers that restore memory call `parseStoryMemory(memoryWithoutTurnSnapshot(snapshot.memory))`.

`memoryWithoutTurnSnapshot` returns the same object when `lastTurn` is absent; otherwise a shallow copy without that key. Also delete `lastTurn` if it is present on the nested `snapshot.memory` before storing, so a snapshot never contains another snapshot. Do that in a helper `nestTurnSnapshot(current, snapshot)` used by the server action:

```ts
export function nestTurnSnapshot(current: StoryMemory, snapshot: Omit<TurnSnapshot, "memory"> & { memory: StoryMemory }): StoryMemory {
  return {
    ...memoryWithoutTurnSnapshot(current),
    lastTurn: {
      ...snapshot,
      memory: memoryWithoutTurnSnapshot(snapshot.memory),
    },
  }
}
```

`rewindEventIds`: events are already ordered oldest-first. If `priorEventId` is null, delete every non-report event only when the log contains a `player_action`; otherwise `NO_TURN`. If the id is absent, `STALE`. Otherwise delete non-report events strictly after that id, and return `NO_TURN` when that tail has no `player_action`.

`fallbackRewindEventIds`: index of the last `player_action`. Slice from there, drop `moderation_report`. No `player_action` means `NO_TURN`.

In `parseStoryMemory`, after the existing `partyGate` parse:

```ts
const lastTurn = sanitizeTurnSnapshot((o as { lastTurn?: unknown }).lastTurn)
```

The returned object already spreads `...o`, which would keep a corrupt `lastTurn`. Assign `lastTurn` explicitly after that spread so a bad value becomes `undefined`:

```ts
lastTurn,
```

A corrupt snapshot is dropped, not thrown. Import `sanitizeTurnSnapshot` as a value from `@/lib/game/turn-snapshot`. `turn-snapshot.ts` may import `StoryMemory` only as a type.

`pushRecentOpener` already returns `{ ...memory, recentOpeners }`, so `lastTurn` survives. Do not rewrite it.

- [ ] **Step 4: Re-run**

Run: `pnpm exec vitest run tests/game/turn-snapshot.test.ts tests/game/story-memory-sections.test.ts`

Expected: PASS. The existing story-memory tests must still pass without edits other than the one new case.

- [ ] **Step 5: Commit**

```bash
git add lib/game/turn-snapshot.ts lib/game/story-memory.ts tests/game/turn-snapshot.test.ts tests/game/story-memory-sections.test.ts
git commit -m "feat(rewind): select the last exchange without nesting snapshots"
```

### Task 4: Capture the snapshot and rewind on the server

**Files:**
- Create: `app/actions/rewind-actions.ts`
- Modify: `app/actions/game-engine-actions.ts` (capture only)
- Modify: `lib/ai/story-memory-updater.ts` (prompt omit only)
- Test: `tests/game/rewind-action-source.test.ts`

**Interfaces:**
- Consumes: `nestTurnSnapshot`, `rewindEventIds`, `fallbackRewindEventIds`, `memoryWithoutTurnSnapshot`, `parseStoryMemory`, `storyMemoryFromDb`, `getUserId`
- Produces: `export async function rewindLastTurn(sessionId: string): Promise<{ ok: true; removedEventIds: string[] } | { ok: false; code: "NOT_FOUND" | "NOT_OWNER" | "NOT_SOLO" | "NOT_PLAYING" | "NO_TURN" | "STALE" }>`

- [ ] **Step 1: Write the source test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("rewind does not refund", () => {
  it("never touches credits, audit rows, or the spend breaker", () => {
    const src = read("app/actions/rewind-actions.ts")
    expect(src).not.toMatch(/refundCredits|spendCredits|grantCredits|recordAiCall|evaluateSpendBreaker|aiAuditLog|gameEngineOutputs/)
    expect(src).toMatch(/rewindLastTurn/)
    expect(src).toMatch(/moderation_report/)
  })

  it("captures a snapshot only on a real player action and hides it from the model", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/nestTurnSnapshot/)
    expect(engine).toMatch(/lastTurn'->>'capturedAt'/)
    const updater = read("lib/ai/story-memory-updater.ts")
    expect(updater).toMatch(/memoryWithoutTurnSnapshot/)
    const opener = engine.slice(
      engine.indexOf("export async function prepareGameStoryOpening"),
      engine.indexOf("export async function streamGameStoryOpening"),
    )
    expect(opener).not.toMatch(/lastTurn/)
  })

  it("still runs the spend breaker after credit spend", () => {
    const engine = read("app/actions/game-engine-actions.ts")
    const turn = engine.slice(engine.indexOf("const quota = await checkAiQuota"), engine.indexOf("const auditKind"))
    expect(turn.indexOf("evaluateSpendBreaker")).toBeGreaterThan(turn.indexOf("spendCredits"))
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/game/rewind-action-source.test.ts`

Expected: FAIL, `rewind-actions.ts` missing.

- [ ] **Step 3: Capture, omit, and rewind**

In `lib/ai/story-memory-updater.ts`, replace the prompt destructure:

```ts
const { partyGate: _hiddenGate, ...memoryForPrompt } = memory
```

with:

```ts
const memoryForPrompt = memoryWithoutTurnSnapshot(memory)
const { partyGate: _hiddenGate, ...promptMemory } = memoryForPrompt
```

Stringify `promptMemory`, not `memoryForPrompt`, so both `partyGate` and `lastTurn` stay out of the prompt. `mergeMemory` keeps `lastTurn` because it spreads `base`.

In `processPlayerAction`, after the spend-breaker throw and before `recordAiCall`, when `isDiceResult` is false, await a new private `captureTurnSnapshot(session_id, player.id)`. Dice follow-ups skip it.

`captureTurnSnapshot`:

1. Load the session, the player row, inventory ids (`inventory.id` where `player_id` matches), and the newest `game_events.id` for the session (`orderBy desc(created_at), desc(id)`, limit 1).
2. `const base = storyMemoryFromDb(session.story_memory, createEmptyStoryMemory(...))` using the same seed style as `persistPlayerRescuesUsed` (pronouns `she/her`, love interest `anyone` when meta is missing). Prefer the host meta pronouns when `characterMetaFromConditions(player.conditions)` returns them, matching `persistStoryMemoryAfterTurn`.
3. Build `PlayerSheetSnapshot` from the live player columns. Copy `conditions` as-is so `__char_meta:` survives.
4. `priorEventId` is the newest event id or null.
5. `capturedAt` is `new Date().toISOString()`.
6. Write `story_memory` to `nestTurnSnapshot(memoryWithoutTurnSnapshot(base), { capturedAt, priorEventId, memory: memoryWithoutTurnSnapshot(base), player })`.

`prepareGameStoryOpening` already builds a fresh object and does not copy `lastTurn`. Leave it that way. `setCampaignDifficulty` and `setMatureCraft` spread `base`, so they keep `lastTurn`. Do not rewrite them.

`persistStoryMemoryAfterTurn` is fired with `void` and can finish after a rewind. Remember `const seen = base.lastTurn?.capturedAt ?? null` from the memory loaded at the start of that function. Change the final `story_memory` update so it writes only when that stamp is still current:

```ts
.where(and(
  eq(gameSessions.id, session_id),
  sql`coalesce(${gameSessions.story_memory}->'lastTurn'->>'capturedAt', '') = ${seen ?? ""}`,
))
```

A rewind clears `lastTurn`, the stamps differ, and the late write touches 0 rows. The merged post-turn memory is dropped. Do not delete the `ai_audit_log` rows that function already wrote for the memory model; those are not player-turn quota (`kind` is `"memory"`).

`app/actions/rewind-actions.ts`:

```ts
"use server"

export async function rewindLastTurn(sessionId: string) {
  const userId = await getUserId()
  return db.transaction(async (tx) => {
    const [session] = await tx.select().from(gameSessions).where(eq(gameSessions.id, sessionId)).for("update")
    if (!session) return { ok: false as const, code: "NOT_FOUND" as const }
    if (session.owner_user_id !== userId) return { ok: false as const, code: "NOT_OWNER" as const }
    if (session.status !== "playing") return { ok: false as const, code: "NOT_PLAYING" as const }
    if (session.max_players !== 1) return { ok: false as const, code: "NOT_SOLO" as const }

    const seats = await tx.select({ id: players.id, user_id: players.user_id }).from(players).where(eq(players.session_id, sessionId))
    if (seats.length !== 1 || seats[0].user_id !== userId) return { ok: false as const, code: "NOT_SOLO" as const }
    const playerId = seats[0].id

    const events = await tx.select({
      id: gameEvents.id,
      event_type: gameEvents.event_type,
      created_at: gameEvents.created_at,
    }).from(gameEvents).where(eq(gameEvents.session_id, sessionId)).orderBy(asc(gameEvents.created_at), asc(gameEvents.id))

    const rows = events.map((e) => ({ id: e.id, event_type: e.event_type, created_at: e.created_at.toISOString() }))
    const parsed = parseStoryMemory(session.story_memory)
    const snap = parsed?.lastTurn

    let selection: { ok: true; ids: string[] } | { ok: false; code: "NO_TURN" | "STALE" }
    if (snap) selection = rewindEventIds(rows, snap.priorEventId)
    else selection = fallbackRewindEventIds(rows)
    if (!selection.ok) return { ok: false as const, code: selection.code }

    if (snap && selection.ok) {
      const restored = parseStoryMemory(memoryWithoutTurnSnapshot(snap.memory))
      if (restored) {
        await tx.update(gameSessions).set({
          story_memory: memoryWithoutTurnSnapshot(restored) as unknown as Record<string, unknown>,
          updated_at: new Date(),
        }).where(eq(gameSessions.id, sessionId))
      }
      const sheet = snap.player
      await tx.update(players).set({
        hit_points: sheet.hit_points,
        max_hit_points: sheet.max_hit_points,
        experience_points: sheet.experience_points,
        level: sheet.level,
        gold: sheet.gold,
        location: sheet.location,
        spell_slots: sheet.spell_slots,
        spell_slots_max: sheet.spell_slots_max,
        conditions: sheet.conditions,
        is_dying: sheet.is_dying,
        death_save_successes: sheet.death_save_successes,
        death_save_failures: sheet.death_save_failures,
        updated_at: new Date(),
      }).where(eq(players.id, playerId))
      const keep = new Set(sheet.inventoryIds)
      const items = await tx.select({ id: inventory.id }).from(inventory).where(eq(inventory.player_id, playerId))
      const drop = items.map((row) => row.id).filter((id) => !keep.has(id))
      if (drop.length > 0) await tx.delete(inventory).where(inArray(inventory.id, drop))
    }

    if (selection.ids.length > 0) {
      await tx.delete(gameEvents).where(and(
        inArray(gameEvents.id, selection.ids),
        sql`event_type <> 'moderation_report'`,
      ))
    }

    return { ok: true as const, removedEventIds: selection.ids }
  })
}
```

Add `asc` and `inArray` to the drizzle import in this new file. Use `sql` from `drizzle-orm` for the report guard. The pure function already excludes reports; the SQL guard is the second lock.

Do not update `story_summary`. A summary that already mentioned the undone beat stays until a later fold. That is accepted.

`revalidatePath(`/game/${sessionId}`)` after the transaction when `ok`.

Import `inventory` from `@/lib/db/schema` in the rewind action. `game-engine-actions.ts` already imports it; the capture helper can live in that file and query inventory there.

- [ ] **Step 4: Re-run the source test and story-memory tests**

Run: `pnpm exec vitest run tests/game/rewind-action-source.test.ts tests/game/turn-snapshot.test.ts tests/game/story-memory-sections.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/actions/rewind-actions.ts app/actions/game-engine-actions.ts lib/ai/story-memory-updater.ts tests/game/rewind-action-source.test.ts
git commit -m "feat(rewind): roll back the last solo turn without refunding it"
```

### Task 5: Inline rewind button

**Files:**
- Create: `components/game/rewind-last-turn.tsx`
- Modify: `hooks/useGameData.ts` (return `reloadFromScratch`)
- Modify: `components/game-board.tsx` (mount the button, refresh state)
- Test: `tests/game/rewind-button-markup.test.ts`

**Interfaces:**
- Consumes: `rewindLastTurn`, `getSessionStoryMemory`, `parseStoryMemory`, `reloadFromScratch`
- Produces: `export function RewindLastTurnButton(props: { sessionId: string; visible: boolean; disabled: boolean; onRewound: (removedEventIds: string[]) => Promise<void> })`

- [ ] **Step 1: Write the markup test**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("rewind button", () => {
  it("confirms inline with 44px targets and says the turn is not returned", () => {
    const text = read("components/game/rewind-last-turn.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/Rewind last turn/)
    expect(text).toMatch(/does not give a turn back/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).not.toMatch(/window\.confirm|mature|nsfw|21\+|refund/i)
  })

  it("reloads the log from scratch so deleted events do not merge back", () => {
    const hook = read("hooks/useGameData.ts")
    expect(hook).toMatch(/reloadFromScratch/)
    expect(hook).toMatch(/eventCursorRef\.current = null/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/RewindLastTurnButton/)
    expect(board).toMatch(/reloadFromScratch/)
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/game/rewind-button-markup.test.ts`

Expected: FAIL.

- [ ] **Step 3: Implement the button and the reload**

In `useGameData`, add:

```ts
const reloadFromScratch = useCallback(async () => {
  eventCursorRef.current = null
  await loadGameData()
}, [loadGameData])
```

Return it next to `loadGameData`.

`RewindLastTurnButton` is a client component. When `visible` is false, return null. Root `className="min-w-0 max-w-full overflow-x-hidden"`.

Idle: one `type="button"` `className="min-h-11 w-full text-sm"` variant `outline`, label `Rewind last turn`, `disabled={disabled}`. Click sets local `confirming` to true. It does not call the server.

Confirming: a `text-xs break-words` line `Undo your last choice and the reply. This does not give a turn back.` Then a row `grid grid-cols-2 gap-2` with `Rewind` and `Cancel`, both `min-h-11`. Cancel sets `confirming` false. Rewind calls `rewindLastTurn(sessionId)`. On `{ ok: true }`, call `onRewound(removedEventIds)` and clear confirming. On `{ ok: false }`, show one line: `NO_TURN` → `There isn't a turn to rewind yet.` `NOT_SOLO` → `Rewind is only for a solo adventure.` anything else → `This turn can't be rewound.` Do not use `window.confirm` or `AlertDialog`.

In `GameBoard`, render the button immediately above the composer block that starts at the `game-composer` div (the `Your move` input). Visible when `initialSession.max_players === 1 && allPlayers.length === 1 && initialSession.owner_user_id === currentPlayer.user_id && events.some((e) => e.event_type === "player_action")`. Disabled when `isSending || isInitializing`. The server still enforces solo, owner, and `playing`.

`onRewound`:

```ts
setEvents((prev) => prev.filter((e) => !removed.includes(e.id)))
setPendingDiceRoll(null)
setIsWaitingForRoll(false)
await reloadFromScratch()
const raw = await getSessionStoryMemory(initialSession.id)
setStoryMemory(parseStoryMemory(raw) ?? null)
router.refresh()
```

`setEvents` is already returned by `useGameData`. Destructure it.

- [ ] **Step 4: Re-run**

Run: `pnpm exec vitest run tests/game/rewind-button-markup.test.ts tests/game/rewind-action-source.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/game/rewind-last-turn.tsx components/game-board.tsx hooks/useGameData.ts tests/game/rewind-button-markup.test.ts
git commit -m "feat(rewind): confirm the last solo turn in the story composer"
```

### Task 6: Continue Adventure card

**Files:**
- Create: `lib/game/continue-adventure.ts`
- Create: `components/game/continue-adventure-card.tsx`
- Modify: `app/actions/retention-actions.ts`
- Modify: `components/game-lobby.tsx`
- Modify: `tests/lib/copy-lint.test.ts` (add the card path to `PUBLIC_MARKETING_SURFACES`)
- Test: `tests/game/continue-adventure.test.ts`
- Test: `tests/game/continue-card-markup.test.ts`

**Interfaces:**
- Consumes: `characterMetaFromConditions`, `heroPortraitAssetKey`, `buildAdventureJournal`, `consecutiveUtcStreak` (already used in `loadLobbyRecap`)
- Produces:
  - `buildContinueAdventureView(input: ContinueAdventureInput): ContinueAdventureView | null`
  - `LobbyRecap.continueAdventure: ContinueAdventureView | null`
  - `export function ContinueAdventureCard({ view }: { view: ContinueAdventureView })`

`ContinueAdventureView`: `sessionId`, `sessionName`, `characterName`, `location`, `portraitUrl: string | null`, `portraitAssetKey: string | null`, `questTitle: string | null`, `turnCount: number`, `streak: number`.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from "vitest"
import { buildContinueAdventureView } from "@/lib/game/continue-adventure"

const base = {
  session: { id: "s1", name: "Solo Adventure", status: "playing" },
  characterName: "Mira",
  location: "Frosthold",
  portraitUrl: null,
  portraitAssetKey: "archetype.wanderer",
  questTitle: "Uncover the Hollow Crown",
  turnCount: 4,
  streak: 2,
}

describe("buildContinueAdventureView", () => {
  it("hides a finished game and a nameless hero", () => {
    expect(buildContinueAdventureView({ ...base, session: { ...base.session, status: "finished" } })).toBeNull()
    expect(buildContinueAdventureView({ ...base, characterName: "  " })).toBeNull()
  })

  it("uses the character name, location, quest, turns, and streak", () => {
    expect(buildContinueAdventureView(base)).toEqual({
      sessionId: "s1",
      sessionName: "Solo Adventure",
      characterName: "Mira",
      location: "Frosthold",
      portraitUrl: null,
      portraitAssetKey: "archetype.wanderer",
      questTitle: "Uncover the Hollow Crown",
      turnCount: 4,
      streak: 2,
    })
  })

  it("prefers a painted portrait url and falls back to Rivervale", () => {
    const view = buildContinueAdventureView({
      ...base,
      location: " ",
      portraitUrl: "https://cdn.example/hero.webp",
      portraitAssetKey: "archetype.knight",
      turnCount: -3,
      streak: 1.9,
    })
    expect(view?.location).toBe("Rivervale")
    expect(view?.portraitUrl).toBe("https://cdn.example/hero.webp")
    expect(view?.portraitAssetKey).toBeNull()
    expect(view?.turnCount).toBe(0)
    expect(view?.streak).toBe(1)
  })
})
```

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("continue card markup", () => {
  it("is a 48px tap with the hero's name as alt text", () => {
    const text = read("components/game/continue-adventure-card.tsx")
    expect(text).toMatch(/min-h-12/)
    expect(text).toMatch(/Continue adventure/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/alt=\{view\.characterName\}/)
    expect(text).not.toMatch(/formatGenderForPortrait|lookVibe|clearly 21\+|mature|nsfw/i)
  })
})
```

Add `"components/game/continue-adventure-card.tsx"` to `PUBLIC_MARKETING_SURFACES` in `tests/lib/copy-lint.test.ts`.

- [ ] **Step 2: Run the unit test and confirm it fails**

Run: `pnpm exec vitest run tests/game/continue-adventure.test.ts`

Expected: FAIL, module missing.

- [ ] **Step 3: Implement the view, the loader, and the card**

`buildContinueAdventureView` returns null when `status === "finished"` or the trimmed character name is empty. Trim the session name; empty becomes `Adventure`. Location trims to empty → `Rivervale`. `turnCount` and `streak` are finite floors at 0 (`Math.floor`, negative becomes 0). When `portraitUrl` trims to a non-empty string, `portraitAssetKey` on the view is null. Otherwise pass the asset key through.

Extend `LobbyRecap` with `continueAdventure: ContinueAdventureView | null`. Every return path sets it. The early `if (count === 0 && !quote) return null` must become: still return a recap when `continueAdventure` is non-null; return null only when streak is 0, quote is null, and the card is null.

Inside the existing `if (allowed)` block, after the character name query, also select `location` and `conditions` from that same player row (add the columns to the select; do not add a second player query). Select `story_memory` on the session row that already loads `name`. Count:

```ts
const [turnRow] = await db
  .select({ n: sql<number>`count(*)::int` })
  .from(gameEvents)
  .where(and(eq(gameEvents.session_id, sessionId), eq(gameEvents.event_type, "player_action")))
```

`const meta = characterMetaFromConditions(player.conditions)`. `portraitUrl = meta?.portraitUrl ?? null`. `portraitAssetKey = heroPortraitAssetKey(meta)`. Quest title is `buildAdventureJournal(parseStoryMemory(story_memory)).quests.find((q) => q.status === "active")?.title ?? null`. Location argument is `player.location`. Pass `streak: count` from the streak already computed.

`ContinueAdventureCard` is a client component. Root `className="min-w-0 max-w-full overflow-x-hidden rounded-xl border border-primary/25 p-4 space-y-3"`.

Portrait: a 48×48 `relative overflow-hidden rounded-full shrink-0`. If `portraitUrl`, `next/image` `fill` `alt={view.characterName}` `unoptimized` `className="object-cover object-top"`. Else if `portraitAssetKey`, `CachedArtImage` with that `assetKey`, `alt={view.characterName}`, `fill`, `framing="face"`. Else a circle with the first letter of the character name. Never pass prompt text.

Text block `min-w-0`: character name `truncate`, session name `truncate text-xs text-muted-foreground`, one line `truncate` of `{location}` and, when `questTitle` is set, ` · {questTitle}`. A `text-xs` line `{turnCount} turns`. When `streak > 0`, a `Badge` `Day {streak}`.

Primary control: `Button` `className="min-h-12 w-full text-base"` `Continue adventure`. `onClick` → `router.push(`/game/${view.sessionId}`)`. It is the only button on the card.

In `GameLobby`, when `recap?.continueAdventure` is set, render `<ContinueAdventureCard view={recap.continueAdventure} />` as the first child inside `<main>`, above `IosInstallPrompt` is wrong — put it after `IosInstallPrompt` and before the "Continue Your Tale" card. In the active-games map, when `game.id === recap?.continueAdventure?.sessionId`, do not render the small Continue button. Keep delete and copy-invite. Those icon buttons are already `size-10` / `size-11` except the delete trigger, which is `size-7`. Raise only that delete trigger to `size-11` so the row that remains meets 44px. Do not restyle the rest of the lobby.

`StreakRecapCard` stays where it is.

- [ ] **Step 4: Re-run**

Run: `pnpm exec vitest run tests/game/continue-adventure.test.ts tests/game/continue-card-markup.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/game/continue-adventure.ts components/game/continue-adventure-card.tsx app/actions/retention-actions.ts components/game-lobby.tsx tests/game/continue-adventure.test.ts tests/game/continue-card-markup.test.ts tests/lib/copy-lint.test.ts
git commit -m "feat(lobby): resume the latest adventure in one tap"
```

## Batch 3 — Capped player referral turns

### Task 7: Pure invite code and grant decision

**Files:**
- Create: `lib/growth/player-referral-math.ts`
- Test: `tests/growth/player-referral-math.test.ts`

**Interfaces:**
- Consumes: `normalizeEmail`, `isAffiliateCode`, `decideSpendBreaker`, `usdToMicrocents`
- Produces:
  - `PLAYER_REFERRAL_BONUS_TURNS = 5`
  - `PLAYER_REFERRAL_MONTHLY_CAP = 3`
  - `PLAYER_INVITE_COOKIE = "eld_play_invite"`
  - `PLAYER_INVITE_MAX_AGE_SECONDS = 14 * 24 * 60 * 60`
  - `pendingBillingEventId(referredUserId: string): string` → `player-invite-pending:${id}`
  - `rewardedBillingEventId(referredUserId: string): string` → `player-invite-rewarded:${id}`
  - `pendingBillingEventType(referrerUserId: string): string` → `player_invite_pending:${id}`
  - `rewardBillingEventType(referrerUserId: string): string` → `player_invite_reward:${id}`
  - `referrerIdFromType(type: string): string | null`
  - `signPlayerInviteCode(userId: string, pepper: string): string`
  - `verifyPlayerInviteCode(code: string, pepper: string): string | null`
  - `decidePlayerReferralGrant(input): { grantTurns: number; reason: "granted" | "self" | "duplicate" | "capped" }`
  - `INVITE_CARD_TITLE`, `INVITE_CARD_BODY`, `INVITE_SHARE_TEXT`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from "vitest"
import { isAffiliateCode } from "@/lib/affiliates/code"
import { decideSpendBreaker, usdToMicrocents } from "@/lib/billing/spend-breaker-math"
import {
  INVITE_CARD_BODY,
  INVITE_CARD_TITLE,
  INVITE_SHARE_TEXT,
  PLAYER_INVITE_COOKIE,
  decidePlayerReferralGrant,
  pendingBillingEventId,
  referrerIdFromType,
  rewardBillingEventType,
  rewardedBillingEventId,
  signPlayerInviteCode,
  verifyPlayerInviteCode,
} from "@/lib/growth/player-referral-math"

const pepper = "test-pepper"

describe("player invite codes", () => {
  it("round-trips a user id and is not an affiliate code", () => {
    const code = signPlayerInviteCode("user_123", pepper)
    expect(code.startsWith("pi_")).toBe(true)
    expect(code).toContain("~")
    expect(isAffiliateCode(code)).toBe(false)
    expect(verifyPlayerInviteCode(code, pepper)).toBe("user_123")
    expect(verifyPlayerInviteCode(code, "other")).toBeNull()
    expect(verifyPlayerInviteCode(code.slice(0, -1) + "x", pepper)).toBeNull()
  })

  it("rejects an empty id and a different user pasted into the body", () => {
    expect(() => signPlayerInviteCode("", pepper)).toThrow()
    expect(() => signPlayerInviteCode("x".repeat(129), pepper)).toThrow()
    const code = signPlayerInviteCode("user_123", pepper)
    const [body, sig] = code.slice(3).split("~")
    const swapped = `pi_${Buffer.from("user_999", "utf8").toString("base64url")}~${sig}`
    expect(body.length).toBeGreaterThan(0)
    expect(verifyPlayerInviteCode(swapped, pepper)).toBeNull()
  })
})

describe("decidePlayerReferralGrant", () => {
  const row = {
    referrerId: "ref",
    referredId: "new",
    referrerEmail: "a@gmail.com",
    referredEmail: "b@example.com",
    rewardedThisMonth: 0,
    alreadyRewarded: false,
  }

  it("grants 5 when the month is open", () => {
    expect(decidePlayerReferralGrant(row)).toEqual({ grantTurns: 5, reason: "granted" })
  })

  it("blocks self by id and by normalized email", () => {
    expect(decidePlayerReferralGrant({ ...row, referredId: "ref" }).reason).toBe("self")
    expect(decidePlayerReferralGrant({ ...row, referredEmail: "a+tag@gmail.com" }).reason).toBe("self")
  })

  it("is idempotent and hard-caps the month at 3", () => {
    expect(decidePlayerReferralGrant({ ...row, alreadyRewarded: true })).toEqual({ grantTurns: 0, reason: "duplicate" })
    expect(decidePlayerReferralGrant({ ...row, rewardedThisMonth: 3 })).toEqual({ grantTurns: 0, reason: "capped" })
    expect(decidePlayerReferralGrant({ ...row, rewardedThisMonth: 2 }).reason).toBe("granted")
  })

  it("checks self before the cap", () => {
    expect(decidePlayerReferralGrant({ ...row, referredId: "ref", rewardedThisMonth: 9, alreadyRewarded: true }).reason).toBe("self")
  })
})

describe("player referral copy and the free-pool breaker", () => {
  it("stays PG-13 and names no cash", () => {
    const blob = [INVITE_CARD_TITLE, INVITE_CARD_BODY, INVITE_SHARE_TEXT].join("\n")
    expect(blob).not.toMatch(/mature|nsfw|21\+|commission|payout|cash|\$\d/i)
    expect(INVITE_CARD_TITLE).toBe("Invite a friend (+5 turns)")
    expect(PLAYER_INVITE_COOKIE).toBe("eld_play_invite")
    expect(PLAYER_INVITE_COOKIE).not.toBe("eld_ref")
  })

  it("encodes the ledger ids the billing_events table can store", () => {
    expect(pendingBillingEventId("new")).toBe("player-invite-pending:new")
    expect(rewardedBillingEventId("new")).toBe("player-invite-rewarded:new")
    expect(referrerIdFromType(rewardBillingEventType("ref"))).toBe("ref")
    expect(referrerIdFromType("stripe.invoice.paid")).toBeNull()
  })

  it("does not let bonus turns skip the free-pool breaker", () => {
    const decision = decideSpendBreaker({
      globalMicrocents: 0,
      freeMicrocents: usdToMicrocents(5),
      globalCapMicrocents: usdToMicrocents(25),
      freeCapMicrocents: usdToMicrocents(5),
      exemptFromFreePool: false,
      inFlightFollowUp: false,
    })
    expect(decision.code).toBe("AI_SPEND_BREAKER_FREE")
    expect(decision.allowed).toBe(false)
  })
})
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/growth/player-referral-math.test.ts`

Expected: FAIL, module missing.

- [ ] **Step 3: Implement the math module**

`signPlayerInviteCode`: throw if `userId` is empty or longer than 128. Body is `Buffer.from(userId, "utf8").toString("base64url")`. Signature is HMAC-SHA256 of `player-invite.v1.${userId}` with the pepper, first 12 digest bytes, `base64url` (16 characters, no padding). Code is `pi_${body}~${sig}`.

`verifyPlayerInviteCode`: require the `pi_` prefix and exactly one `~`. Recompute the signature from the decoded user id. Compare with `timingSafeEqual` on equal-length buffers. Return the user id or null. Never throw on a bad code.

`decidePlayerReferralGrant` order: self (id equality OR `normalizeEmail` equality), then `alreadyRewarded` → `duplicate`, then `rewardedThisMonth >= 3` → `capped`, else `{ grantTurns: 5, reason: "granted" }`. Self and the other zero cases use `grantTurns: 0`.

`referrerIdFromType` accepts only the prefixes `player_invite_pending:` and `player_invite_reward:`, and returns the remainder when it is non-empty and at most 128 characters.

Copy:

```ts
export const INVITE_CARD_TITLE = "Invite a friend (+5 turns)"
export const INVITE_CARD_BODY =
  "When a friend signs up and finishes their first turn, you each get 5 bonus turns. Up to 3 friends each month."
export const INVITE_SHARE_TEXT =
  "Play Eldoria with me. We both get 5 bonus turns when you finish your first turn."
```

This file must not import `server-only`, `grantCredits`, or `lib/billing/quota.ts`.

- [ ] **Step 4: Re-run**

Run: `pnpm exec vitest run tests/growth/player-referral-math.test.ts tests/billing/spend-breaker.test.ts`

Expected: PASS. The existing spend-breaker tests stay green with no edits.

- [ ] **Step 5: Commit**

```bash
git add lib/growth/player-referral-math.ts tests/growth/player-referral-math.test.ts
git commit -m "feat(referral): cap non-cash invite grants at three a month"
```

### Task 8: Invite route, signup memory, first-turn grant

**Files:**
- Create: `lib/growth/player-referral.ts`
- Create: `app/invite/[code]/route.ts`
- Create: `app/actions/growth-actions.ts`
- Modify: `lib/auth-server.ts`
- Modify: `app/actions/game-engine-actions.ts` (one awaited call after a successful non-dice narration)
- Modify: `app/cookies/page.tsx`
- Modify: `lib/seo/public-routes.ts`
- Modify: `tests/seo/public-routes.test.ts`
- Test: `tests/growth/player-referral-source.test.ts`

**Interfaces:**
- Consumes: `signPlayerInviteCode`, `verifyPlayerInviteCode`, `decidePlayerReferralGrant`, `grantCredits`, `affiliatePepper`, `normalizeEmail`, `monthStartUtc`, `isAnonymousEmail`
- Produces:
  - `rememberPlayerInvite(input: { userId: string; email: string }): Promise<void>`
  - `maybeGrantPlayerReferralOnFirstTurn(actorUserId: string): Promise<void>`
  - `GET` on `/invite/[code]`
  - `getMyPlayerInvite(): Promise<{ code: string } | null>`

- [ ] **Step 1: Write the source and SEO tests**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("player invites do not create cash liability", () => {
  const files = [
    "lib/growth/player-referral.ts",
    "app/invite/[code]/route.ts",
    "app/actions/growth-actions.ts",
  ]

  it("never writes affiliate tables or the eld_ref cookie", () => {
    for (const rel of files) {
      const text = read(rel)
      expect(text, rel).not.toMatch(/affiliate_referrals|affiliateReferrals|affiliate_clicks|affiliateClicks|eld_ref|AFFILIATE_COOKIE_NAME/)
      expect(text, rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("grants through grantCredits and records billing_events", () => {
    const text = read("lib/growth/player-referral.ts")
    expect(text).toMatch(/grantCredits/)
    expect(text).toMatch(/player-invite-rewarded:/)
    expect(text).toMatch(/eldoria/)
    expect(text).not.toMatch(/exemptFromFreePool|evaluateSpendBreaker/)
  })

  it("hooks signup and the first real turn only", () => {
    expect(read("lib/auth-server.ts")).toMatch(/rememberPlayerInvite/)
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/maybeGrantPlayerReferralOnFirstTurn/)
  })
})
```

Update both `not.toMatch` expressions in `tests/seo/public-routes.test.ts` from:

```ts
/\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\//
```

to:

```ts
/\/login|\/signup|\/game|\/account|\/admin|\/api|\/r\/|\/invite/
```

Add `"/invite/"` to the expected `ROBOTS_DISALLOW` array, after `"/join/"`.

- [ ] **Step 2: Run the source test and confirm it fails**

Run: `pnpm exec vitest run tests/growth/player-referral-source.test.ts`

Expected: FAIL, files missing.

- [ ] **Step 3: Implement the route, the ledger, and the hook**

`app/invite/[code]/route.ts` copies the `GET(req, ctx: { params: Promise<{ code: string }> })` signature and `export const dynamic = "force-dynamic"`. Always `NextResponse.redirect(new URL("/", req.url), 302)` on every branch, including success.

1. `verifyPlayerInviteCode(code, affiliatePepper())`. Invalid → redirect, no cookie.
2. `checkRateLimit(`player-invite:${hash}`, { limit: 30, windowSeconds: 60 })` using `hashAffiliateSignal("ip", clientIp(req), pepper)`. Blocked → redirect, no cookie.
3. Load `user.id` and `user.email` where `user.id` equals the verified id. Missing → redirect, no cookie.
4. `auth.api.getSession({ headers: req.headers })`. If `session.user.id === referrerId`, redirect with no cookie.
5. Otherwise set `eld_play_invite` to the raw code, `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"`, `maxAge: PLAYER_INVITE_MAX_AGE_SECONDS`.

Do not insert a click row.

`rememberPlayerInvite`:

1. Read `eld_play_invite` via `cookies()`.
2. Verify. Clear the cookie (maxAge 0, same attributes) whether or not the code is valid.
3. If invalid, return.
4. If `referrerId === input.userId`, return.
5. Load the referrer email. If missing, return.
6. If `decidePlayerReferralGrant` with `rewardedThisMonth: 0` and `alreadyRewarded: false` returns `self`, return. (This catches the email case.)
7. Insert `billing_events` `{ id: pendingBillingEventId(input.userId), type: pendingBillingEventType(referrerId), processor: "eldoria" }` with `onConflictDoNothing()`.

`maybeGrantPlayerReferralOnFirstTurn(actorUserId)`:

1. Select the pending row by primary key. Missing → return.
2. `referrerIdFromType(row.type)`. If null, delete the pending row and return.
3. Load both users' emails. If either is missing, or `isAnonymousEmail` on the actor, delete pending and return.
4. In a transaction, `SELECT` the referrer `user` row `FOR UPDATE`.
5. Count `billing_events` whose `type` equals `rewardBillingEventType(referrerId)` and `processed_at >= monthStartUtc()`.
6. Select the rewarded id. `alreadyRewarded` is that row existing.
7. `decision = decidePlayerReferralGrant(...)`.
8. If reason is `self`, delete pending and return.
9. Insert the rewarded row `onConflictDoNothing()`. If the insert writes nothing, delete pending and return (the other request won).
10. If `decision.reason === "granted"`, `await grantCredits(referrerId, 5)` and `await grantCredits(actorUserId, 5)`.
11. If reason is `capped` or `duplicate`, insert still happened in step 9 for the first writer; do not grant.
12. Delete the pending row.

A capped fourth friend still consumes the pending row and writes the rewarded id so next month does not pay them. The referrer's monthly count includes that zero-grant row. That is the hard cap: three paid rewards, and further friends in that month are recorded and not paid.

Call `rememberPlayerInvite` from `lib/auth-server.ts` inside a new `try/catch` immediately after the affiliate `try/catch`, still inside `user.create.after`. Log `player_invite_remember_failed`. Do not move `attributeNewUser`.

In `processPlayerAction`, after the narration `addGameEvent` and `opts.onNarrationReady?.()`, when `!isDiceResult`:

```ts
try {
  await maybeGrantPlayerReferralOnFirstTurn(userId)
} catch (err) {
  logger.warn("player_referral_grant_failed", { err: String(err) })
}
```

`userId` is the actor from the top of `processPlayerAction`, not `billedUserId`.

`getMyPlayerInvite`:

```ts
"use server"
export async function getMyPlayerInvite(): Promise<{ code: string } | null> {
  const session = await getAuthSession()
  if (!session?.user?.id || !session.user.email) return null
  if (isAnonymousEmail(session.user.email)) return null
  return { code: signPlayerInviteCode(session.user.id, affiliatePepper()) }
}
```

Do not call `getUserId()` here. That helper creates an anonymous user.

Cookies page, inside the Essential paragraph, after the `eld_ref` sentence:

```tsx
<br />
<strong>eld_play_invite</strong> — first-party, HttpOnly, 14 days, remembers a friend's invite link so you can both receive bonus turns. Not an advertising cookie.
```

`ROBOTS_DISALLOW` becomes:

```ts
export const ROBOTS_DISALLOW = ["/api/", "/admin/", "/game/", "/account/", "/dev/", "/join/", "/invite/"] as const
```

Do not add `/invite` to `PUBLIC_SITEMAP_PATHS`.

- [ ] **Step 4: Re-run**

Run: `pnpm exec vitest run tests/growth/player-referral-source.test.ts tests/growth/player-referral-math.test.ts tests/seo/public-routes.test.ts tests/affiliates/cookie.test.ts`

Expected: PASS. Affiliate cookie tests stay green.

- [ ] **Step 5: Commit**

```bash
git add lib/growth/player-referral.ts app/invite/[code]/route.ts app/actions/growth-actions.ts lib/auth-server.ts app/actions/game-engine-actions.ts app/cookies/page.tsx lib/seo/public-routes.ts tests/growth/player-referral-source.test.ts tests/seo/public-routes.test.ts
git commit -m "feat(referral): grant banked turns when a friend finishes a first turn"
```

### Task 9: Invite card on the quota and account screens

**Files:**
- Create: `components/growth/invite-friend-card.tsx`
- Modify: `components/hud/quota-meter.tsx`
- Modify: `app/account/account-client.tsx`
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/growth/invite-card-markup.test.ts`

**Interfaces:**
- Consumes: `getMyPlayerInvite`, `INVITE_CARD_TITLE`, `INVITE_CARD_BODY`, `INVITE_SHARE_TEXT`
- Produces: `export function InviteFriendCard({ variant }: { variant: "account" | "compact" })`

- [ ] **Step 1: Write the markup test and extend copy-lint**

```ts
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("invite card", () => {
  it("shares and copies with 44px targets and 16px text", () => {
    const text = read("components/growth/invite-friend-card.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/text-base/)
    expect(text).toMatch(/navigator\.share/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/INVITE_CARD_TITLE/)
    expect(text).not.toMatch(/mature|nsfw|21\+|commission|payout|cash/i)
  })

  it("is mounted on the account quota block and the in-game meter", () => {
    expect(read("app/account/account-client.tsx")).toMatch(/InviteFriendCard/)
    expect(read("components/hud/quota-meter.tsx")).toMatch(/InviteFriendCard/)
    expect(read("components/game-lobby.tsx")).not.toMatch(/InviteFriendCard/)
    expect(read("app/page.tsx")).not.toMatch(/InviteFriendCard/)
    expect(read("app/pricing/pricing-client.tsx")).not.toMatch(/InviteFriendCard/)
  })
})
```

Add these paths to `PUBLIC_MARKETING_SURFACES` in `tests/lib/copy-lint.test.ts`:

- `components/growth/invite-friend-card.tsx`
- `app/invite/[code]/route.ts`
- `lib/growth/player-referral-math.ts`
- `app/cookies/page.tsx`

`app/cookies/page.tsx` is already in `USER_FACING_AGE_COPY`. Adding it to the public list also bans `mature` / `nsfw` / `21+` there. The current cookies page does not contain those strings. Do not add mature wording when you insert the `eld_play_invite` sentence.

- [ ] **Step 2: Run it and confirm it fails**

Run: `pnpm exec vitest run tests/growth/invite-card-markup.test.ts`

Expected: FAIL, component missing.

- [ ] **Step 3: Implement the card**

Client component. On mount, call `getMyPlayerInvite()`. `null` → render null. Build the URL in the browser as `` `${window.location.origin}/invite/${code}` ``. Do not hard-code a domain.

Root `className="min-w-0 max-w-full overflow-x-hidden rounded-xl border border-primary/20 p-3 space-y-2"`.

`compact`: first paint is one `min-h-11 w-full text-left text-sm` button whose label is `INVITE_CARD_TITLE`. Click reveals the same body as `account`. `account` shows the body immediately.

Body: `INVITE_CARD_TITLE` as a `text-sm font-medium`, `INVITE_CARD_BODY` as `text-xs text-muted-foreground break-words`. A read-only `input` `className="min-h-11 w-full min-w-0 text-base"` with the URL. A `grid grid-cols-2 gap-2` with `Copy link` and `Share`, both `min-h-11`.

Copy writes the URL with `navigator.clipboard.writeText` and sets the button label to `Copied` for 2 seconds.

Share calls `navigator.share({ title: "Eldoria", text: INVITE_SHARE_TEXT, url })` when `typeof navigator.share === "function"`. If share is missing or throws, copy the URL instead. Do not open a new marketing page.

Mount `<InviteFriendCard variant="account" />` once in `AccountClient`, after the subscription `</section>` (the block that contains both the paid quota meter and the free-tier paragraph) and before the Security section. Paid and free accounts then see one card. Do not put it inside the pricing teaser or only inside the `quota.credits > 0` branch.

Mount `<InviteFriendCard variant="compact" />` at the bottom of `QuotaMeter`'s root `space-y-1.5` div, after the upgrade link. The meter is in-game. The card fetches the viewer's own code, even when `quota.payer === "host"`.

- [ ] **Step 4: Re-run copy-lint and the markup test**

Run: `pnpm exec vitest run tests/growth/invite-card-markup.test.ts tests/lib/copy-lint.test.ts tests/seo/public-routes.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/growth/invite-friend-card.tsx components/hud/quota-meter.tsx app/account/account-client.tsx tests/lib/copy-lint.test.ts tests/growth/invite-card-markup.test.ts
git commit -m "feat(referral): add an invite card to the quota and account screens"
```

## Verification checklist

Run from the repo root after all three batches:

```bash
pnpm typecheck && pnpm test && pnpm build
```

Expected: all three exit 0.

Also run the wave-specific files if a full `pnpm test` is already green and you only need a spot check:

```bash
pnpm exec vitest run \
  tests/game/adventure-journal.test.ts \
  tests/game/journal-panel-markup.test.ts \
  tests/game/turn-snapshot.test.ts \
  tests/game/story-memory-sections.test.ts \
  tests/game/rewind-action-source.test.ts \
  tests/game/rewind-button-markup.test.ts \
  tests/game/continue-adventure.test.ts \
  tests/game/continue-card-markup.test.ts \
  tests/growth/player-referral-math.test.ts \
  tests/growth/player-referral-source.test.ts \
  tests/growth/invite-card-markup.test.ts \
  tests/lib/copy-lint.test.ts \
  tests/seo/public-routes.test.ts \
  tests/billing/spend-breaker.test.ts \
  tests/billing/quota.test.ts \
  tests/affiliates/cookie.test.ts
```

Manual iPhone-width checks (375 and 430) on a solo session, a signed-in lobby with one unfinished game, and `/account`:

- Journal tabs are tappable, quest text wraps, the page does not scroll sideways.
- Companions still show bonds. The journal does not show affection or secrets.
- Rewind asks inline, removes the last choice and reply, leaves the turn counter spent (`user.turnCredits` unchanged, the `ai_audit_log` row still there).
- A second rewind without a new turn returns the "isn't a turn" line. A co-op session does not show the button.
- The resume card's only primary control is 48px and opens `/game/{id}`. The portrait alt is the character name.
- Invite copy on the account page and in the meter matches the constants. The homepage and `/pricing` do not mention the invite bonus's mature mode (they do not mention mature mode at all).
- Opening `/invite/{own code}` while signed in does not set `eld_play_invite`. Opening `/r/{player code}` does not set `eld_ref`.

## Out of scope

- Rewind for co-op, paused, or finished sessions.
- Refunding a rewound turn or deleting `ai_audit_log`.
- More than one stored snapshot.
- Rewriting `story_summary` during rewind.
- A new table, column, or SQL file.
- Paying cash, Stripe commission, or affiliate statements for player invites.
- Mentioning Mature Mode on `/`, `/pricing`, `/r/*`, `/invite/*`, the sitemap, or the invite copy.
- Replacing `CompanionsPanel`, `StreakRecapCard`, or the rest of the lobby list.
- Painting new portraits. The card only shows a URL or cached archetype image that already exists.

## Spec self-review

- Journal, rewind, resume card, and capped referral turns each have a task and a test.
- `lastTurn` is omitted from the model prompt, kept across `mergeMemory`, and not copied onto the opening seed.
- Rewind cannot refund quota: the source test forbids `refundCredits` and `ai_audit_log` deletes, and the grant path is a different function.
- Player invites never write `affiliate_referrals` or `eld_ref`.
- Bonus turns do not set `exemptFromFreePool`. The free-pool breaker test is in Task 7.
- No `TBD`, no new SQL, no `21+` in the new copy, no art-prompt alt text.

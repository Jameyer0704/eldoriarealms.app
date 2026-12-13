# Wave 5 — Companions, Mobile Combat, and Margin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every companion a voice, a trust meter, and a one-shot relationship journal the DM actually sees; make a combat round readable on an iPhone in one thumb-reach; and show admins which plan, content mode, and acquisition source is losing money — without a new paid service or a new table.

**Architecture:** Three batches, one implementation pass. Batch 1 stores the journal inside the existing `game_sessions.story_memory` jsonb and feeds at most two unconsumed cues into `buildDmSystemPrompt`. Batch 2 stores difficulty on that same jsonb, scales damage and enemy AC in the engine that already applies `[DAMAGE]`, and keeps defeat on the story page. Batch 3 is a pure cohort allocator over rows that `billing_revenue_ledger` and `ai_audit_log` already store, plus a stricter cleanup cron. No migration. No new npm dependency.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Drizzle (`lib/db/schema.ts`), Vitest node environment (`tests/**/*.test.ts` only), existing `isAdmin()` gate, existing `computeUserMonthlyNetProfitCents`.

This document is the implementation spec. Landing it does not add SQL, product code, or tests. The implementation PR does that.

`docs/plans/roadmap-25-phase.md` is not on `main` at `ea8218f`. Phases 19, 21, and 24 are defined by this spec. Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/`. The new admin page copies `app/admin/affiliates/page.tsx`. It does not invent a new route convention.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Tap targets `min-h-11 min-w-11` (44px). Text inputs `text-base` (16px) so Safari does not zoom. Page and sheet roots stay `min-h-[100dvh]` or `min-h-dvh`, or the existing `h-[var(--app-height,100dvh)]` shell in `components/game-board.tsx`. Respect `env(safe-area-inset-*)` (the `safe-area-body`, `safe-area-top`, and `safe-area-inset-x` classes in `app/globals.css` already exist). No `maximumScale`. No `userScalable: false`. No new `position: fixed` bar that sits on the visual viewport and jumps when the keyboard opens. The level-up card, loot row, boss banner, and combat action bar stay in normal flow inside the story column.
- Mature Mode is 18+ in user-facing copy. The string `21+` stays out of user-facing copy. `formatGenderForPortrait` in `lib/game/character-meta.ts` may keep the unrendered portrait anchor `clearly 21+`; `tests/lib/copy-lint.test.ts` asserts that on purpose. Do not change that helper.
- Mature Mode is never mentioned on `/`, `/pricing`, `/sitemap.xml`, the Open Graph image, layout metadata, or any public marketing, billing, or affiliate surface. That includes `components/game-lobby.tsx`, `components/home-page-client.tsx`, `components/onboarding.tsx`, `components/game/difficulty-picker.tsx`, and `lib/game/coach-marks.ts`. In-game settings (`components/hud/settings-panel.tsx`) and the DM system prompt may keep the words. `/admin` and `/admin/margins` may label a cohort `mature` because that is the stored `content_mode`. Do not write `21+` there either.
- Never render art-prompt text on top of, under, or as the `alt` of an image. Journal memories, loot lines, and boss banners are short prose. They are not image prompts.
- Zero new paid services. Zero new SQL files. Do not add `scripts/023_*.sql`. Do not add columns. Companion journal entries, traits, trust, tension, difficulty, and `rescuesUsed` live in `game_sessions.story_memory` (`jsonb`, already on `lib/db/schema.ts`). Dice breakdown fields live on the existing `game_events.dice_data` json blob.
- Vitest environment is `node`. Do not add a new jsdom, Testing Library, or Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. Server actions and the admin query stay thin and call those pure functions.
- Do not invent player counts, star ratings, or testimonials.
- Journal memories, difficulty labels, combat buttons, defeat copy, and the boss banner are PG-13. A confession is a vow the player can refuse. It is not a sex scene.

## Locked decisions

1. **No migration.** `parseStoryMemory` already merges unknown saves onto `createEmptyStoryMemory`. New optional fields are read in that merge. Old rows without them behave as difficulty `standard`, `rescuesUsed` 0, and an empty journal.
2. **The opening seed must not wipe difficulty.** `prepareGameStoryOpening` in `app/actions/game-engine-actions.ts` replaces `story_memory` with `withHook` when the first narration is missing. Copy `player.difficulty`, `player.rescuesUsed`, and `journal` off the previous row onto the new seed before that update.
3. **Journal cues are one-shot.** `buildDmSystemPrompt` includes at most two unconsumed cues. `persistStoryMemoryAfterTurn` marks those pre-turn ids consumed after the model returns, and only then appends entries the new scores just unlocked. A cue created on turn N is spoken on turn N+1, then consumed. Standing `milestoneCueLines` stay as they are. `tests/game/affection.test.ts` must keep passing without edits.
4. **The model may nudge bonds, not rewrite them.** `mergeMemory` accepts an optional `companions` patch. Affection may rise by at most 2 and fall by at most 1 per turn. Trust and tension use the same clamps. Name, role, voice, traits, `romanceable`, and `primary` are not model-writable.
5. **Difficulty is a campaign fact, not a browser-only flag.** The lobby picker writes `difficulty` into the existing `eldoria_settings` localStorage object and passes it to `createGameWithEmptyPlayer`. The settings sheet writes it with `setCampaignDifficulty`. The engine reads `story_memory.player.difficulty` only. A missing value is `standard`.
6. **No mode deletes the save or sends the player to `/`.** Three failed death saves call `recoverFromDefeat` and write a system event. `applyDeathSave` returns `died: false`. `components/game-board.tsx` no longer assigns `window.location.href = "/"` for `CHARACTER_DEATH`. If that error still arrives, the board shows an in-story line and stays on `/game/[sessionId]`.
7. **Story rescue, standard second wind, hard fall.** Story always stands the hero back up at `max(1, floor(maxHp / 4))` HP. Standard's first defeat is a second wind at `max(1, floor(maxHp / 10))` HP. Later standard defeats and every hard defeat stand them up at 1 HP. The hard line says the victory is gone. None of the three throw `CHARACTER_DEATH`.
8. **Incoming damage and enemy AC scale. Player attack bonuses do not.** Story deals `max(1, floor(damage / 2))` when damage is at least 1, and subtracts 2 from enemy AC (floor 8). Standard is unchanged. Hard uses `max(1, floor(damage * 5 / 4))` and adds 2 AC. XP uses the same 1, 1, and 5/4 numerators. A zero damage or XP input stays zero.
9. **Dice stay server-rolled.** `resolvePendingRoll` in `app/actions/game-engine-actions.ts` is the authority. Advantage and disadvantage come from the DM line, parsed by `parseRollRequest`, not from a client toggle. When both are set, the roll is straight, matching `roll` in `lib/game/dice.ts`. The kept face is the die with `dropped !== true`, not `dice[0]`.
10. **Loot and level-up stay in the story log.** Item gains are inserted as `event_type` `loot`. Level-ups are inserted as `event_type` `level_up`. `addGameEvent` today only allows `narration | combat | player_action | system | dice_roll`. Widen that union. Do not also insert a duplicate `system` row for the same beat. The level-up card is in-flow and uses the HP number in the message, not `Math.random`.
11. **Combat buttons send the existing quick-action sentences.** They do not call `performCombatAction` from the story HUD. `performCombatAction` still scales AC when something else calls it. The visible round is `CombatPanel` plus `CombatActionBar` plus the composer that already exists.
12. **Boss intro is a banner, not a 3.2s blackout.** `BossIntro` drops `fixed inset-0`. It auto-dismisses in 1200ms. A `min-h-11` Continue button dismisses sooner. Reduced motion shows the banner until Continue.
13. **Margin math has one folder.** Move the `switch (row.eventType)` loop out of `getUserMonthlyRevenueSummary` into `foldRevenueRows` in `lib/billing/revenue-ledger-math.ts`. The summary function and the admin query both call it. Do not change the summary's exported signature or the meaning of `disputeCents` (opened minus won, may be negative). Do not re-estimate a Stripe fee.
14. **Revenue has no content mode.** A user's month of gross, fees, refunds, and disputes is split across `standard`, `mature`, and `unattributed` by that month's `ai_audit_log.estimated_cost_microcents`, using largest-remainder integer allocation. If every mode's microcents are 0, the whole month sits in `unattributed`. AI cents per mode also use largest remainder so the parts sum to `microcentsToCents` of the total.
15. **Tier and source are joins, not new columns.** Tier is `resolveTier` on that user's `subscription` rows (`active` or `trialing`). If that returns `free` and the folded gross is greater than 0, the cohort tier is `pack`. Source is `affiliate` when any `affiliate_referrals.referred_user_id` row exists, otherwise `organic`. Status on the referral does not matter. `referred_user_id` is unique.
16. **Negative margin is `netProfitCents < 0`.** Gross margin basis points are `round(net * 10000 / gross)` when gross is not 0, otherwise `null`. A free cohort with AI spend and no revenue is negative and belongs on the banner. Do not hide it.
17. **Cleanup never deletes paying, legal, or affiliate rows.** It may delete stale anonymous `game_sessions` (cascade removes their events, players, and keepsakes) and old `ai_audit_log` rows whose user email ends in `@anonymous.eldoria` and who have no ledger row and no referral. It must not `DELETE` from `billing_revenue_ledger`, `billing_events`, `subscription`, `"user"`, `affiliates`, `affiliate_referrals`, `affiliate_clicks`, `affiliate_monthly_statements`, `affiliate_statement_lines`, `affiliate_payouts`, `affiliate_known_devices`, `affiliate_audit_log`, or `generated_art`. The existing finished-session event delete, invite delete, and rate-limit delete stay.
18. **The cleanup route fails closed.** If `CRON_SECRET` is unset or the bearer token does not match, return 401. Today the route skips the check when the secret is unset. That changes.
19. **`app/actions/world-generation-actions.ts` stays a stub.** The journal is not a world-generation feature. Do not call `generateGameWorld`.
20. **`lib/ai/provider.ts` stays as it is.** The dashboard reads `estimated_cost_microcents` already written by `estimateAiCallCostMicrocents`. It does not call a model.

## Verified contracts (do not rename)

These symbols exist on `main` at `ea8218f`. Call them. Do not invent parallel helpers with different names.

```ts
// lib/game/story-memory.ts
export interface StoryMemoryCompanion {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  romanceable: boolean
  trust?: number
  tension?: number
  boundaries?: string
  primary?: boolean
}
export interface StoryMemory {
  version: 1
  companions: StoryMemoryCompanion[]
  npcs: StoryMemoryNpc[]
  player: { pronouns: string; loveInterest: LoveInterestPreference; craft?: MatureCraft }
  // journal and player.difficulty are added by this wave
}
export function createEmptyStoryMemory(input: {
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
}): StoryMemory
export function parseStoryMemory(raw: unknown): StoryMemory | null
export function compactMemoryForPrompt(memory: StoryMemory, budgetChars?: number): string
export function milestoneForScore(score: number): BondMilestone
export function milestoneCueLines(memory: StoryMemory): string[]
export function diffBonds(prev: StoryMemory, next: StoryMemory): AffectionDelta[]

// lib/world/npc-cast.ts
export interface CastNpcDefinition {
  id: string
  name: string
  role: string
  voice: string
  want: string
  secret: string
  gender: "woman" | "man" | "enby"
  romanceable: boolean
  region: string
  faction?: string
}
export const ELDORIA_NPC_CAST: CastNpcDefinition[]
export function initialNpcStates(): StoryMemoryNpc[]
export function npcDefinitionById(id: string): CastNpcDefinition | undefined

// lib/ai/dm-context.ts
export function buildDmSystemPrompt(input: DmContextInput): string

// lib/ai/story-memory-updater.ts
export async function updateStoryMemoryFromTurn(input: {
  memory: StoryMemory
  playerAction: string
  dmNarration: string
  mature: boolean
}): Promise<StoryMemoryUpdateResult>
export function storyMemoryFromDb(raw: unknown, fallback: StoryMemory): StoryMemory

// lib/game/dice.ts
export function roll(request: RollRequest): DiceRollResult
export function formatRollResult(result: DiceRollResult): string

// lib/game/dice-summary.ts
export function formatPlainDiceSummary(roll: DiceRoll): string

// lib/game/roll-request.ts
export function parseRollRequest(text: string): RollRequest | null

// lib/types.ts
export interface DiceRoll {
  dice: string
  results: number[]
  modifier?: number
  total: number
  purpose?: string
  success?: boolean
  dc?: number
}
export interface Enemy {
  name: string
  current_hp: number
  max_hp: number
  armor_class: number
}

// lib/game/combat.ts  — Enemy here is a different type (camelCase hp). Do not pass it to CombatPanel.
export function rollAttack(d20: number, modifier: number, targetAC: number): AttackRoll

// lib/game/monsters.ts
export function lookupMonster(name: string): MonsterStats | null
export function defaultMonsterStats(name: string, partyLevel: number): MonsterStats

// lib/game/progression.ts
export function proficiencyBonus(level: number): number
export function shouldLevelUp(level: number, experiencePoints: number): boolean
export function rollHitPointIncrease(constitution: number, hitDie?: number, random?: () => number): number

// lib/game/spell-slots.ts
export function slotsForLevel(charClass: string, level: number): SlotMap

// lib/billing/net-profit.ts
export function computeUserMonthlyNetProfitCents(input: MonthlyNetProfitInput): number

// lib/billing/revenue-ledger.ts
export async function getUserMonthlyRevenueSummary(userId: string, yearMonth: string): Promise<UserMonthlyRevenueSummary>

// lib/billing/ai-cost-rates.ts
export function microcentsToCents(microcents: number): number

// lib/billing/ai-cost-query.ts
export function utcMonthRange(yearMonth: string): { start: Date; end: Date }

// lib/billing/plans.ts
export function resolveTier(rows: Array<{ plan: string; status: string }>): Tier
export function monthStartUtc(now?: Date): Date

// lib/billing/plan-ids.ts
export function tierIdFromSubscriptionPlan(plan: string): TierId | null

// lib/affiliates/format.ts
export function formatUsdFromCents(cents: number): string

// lib/admin.ts
export async function isAdmin(): Promise<boolean>

// lib/auth.ts
export async function getAuthSession(): Promise<...>
// anonymous users are inserted as `${userId}@anonymous.eldoria`

// components
export function CompanionsPanel({ memory, deltas }: { memory: StoryMemory | null; deltas?: AffectionDelta[] })
export function CombatPanel({ enemies, isInCombat, className }: CombatPanelProps)
export function QuickActions({ onAction, isLoading, inCombat, className }: QuickActionsProps)
export function LootReveal({ message, createdAt }: { message: string; createdAt: string })
export function parseLootRarity(message: string): ItemRarity | null
export function BossIntro({ title, subtitle, active, onDone }: BossIntroProps)
export function LevelUpModal({ reward, characterName, characterClass, onClose }: LevelUpModalProps)
export function GameSettingsPanel({ onMatureChange, craft, onCraftChange, onFadeToBlack, onUpgrade }: GameSettingsPanelProps)
```

`CompanionsPanel` is rendered from `components/game/game-sidebar.tsx` and from the Hero tab of `components/game/mobile-drawer-content.tsx`. Do not add a sixth drawer tab. The journal is a tab inside the panel, which is already inside the drawer.

`Onboarding` in `components/onboarding.tsx` only renders `<CoachMark markId="lobby" />`. The difficulty control that players see before the first session is the lobby form in `components/game-lobby.tsx`, next to Play free. Do not put the picker inside the coach-mark body.

`tests/lib/copy-lint.test.ts` already fails a file that contains `/mature|nsfw|21\+/i` when that file is in `PUBLIC_MARKETING_SURFACES`. Add `components/game/difficulty-picker.tsx` to that array.

## File map

### Create

| File | Responsibility |
|---|---|
| `lib/game/relationship-arcs.ts` | Journal entries, clamps, one-shot cues |
| `lib/game/difficulty.ts` | Mode parse, damage, AC, XP, defeat recovery |
| `lib/game/combat-balance.ts` | Deterministic DPR and seeded encounters |
| `lib/billing/margin-cohorts.ts` | Integer allocation and cohort rollup |
| `lib/billing/margin-query.ts` | Admin read of ledger, audit log, subscription, referrals. `server-only` |
| `lib/db/retention.ts` | Pure prune predicate and the SQL text the cron runs |
| `components/game/difficulty-picker.tsx` | Three 44px choices. No mature copy |
| `components/hud/combat-action-bar.tsx` | In-combat action cards |
| `components/admin/margin-dashboard.tsx` | Server-rendered cards and the negative banner |
| `app/admin/margins/page.tsx` | `isAdmin` gate and month query |
| `tests/game/relationship-arcs.test.ts` | Journal, clamps, cue consumption |
| `tests/game/difficulty.test.ts` | Scale and rescue math |
| `tests/game/combat-balance.test.ts` | DPR golden value and win-rate bands |
| `tests/billing/margin-cohorts.test.ts` | Allocation, negative banner rows, fee fold |
| `tests/db/retention.test.ts` | Predicate and SQL denylist |

### Modify

| File | Change |
|---|---|
| `lib/game/story-memory.ts` | Optional `voice`, `traits`, `journal`, `player.difficulty`, `player.rescuesUsed`. Preserve them in `parseStoryMemory`. Mention voice and traits in `compactMemoryForPrompt` |
| `lib/world/npc-cast.ts` | `traits: string[]` on `CastNpcDefinition`. Copy onto `initialNpcStates` |
| `lib/game/appearance.ts` | `COMPANION_ARCHETYPE_VOICES` next to `COMPANION_ARCHETYPE_LABELS` |
| `lib/ai/story-memory-updater.ts` | Optional companion patch and the clamps |
| `lib/ai/dm-context.ts` | `## RELATIONSHIP ARCS` and one difficulty line |
| `app/actions/game-engine-actions.ts` | Preserve difficulty on the opening seed. Consume cues. Scale damage and XP. Recover instead of `CHARACTER_DEATH`. Widen `addGameEvent`. Write `loot` and `level_up`. Fix kept-die selection |
| `app/actions/game-actions.ts` | Optional difficulty on create. `setCampaignDifficulty` |
| `app/actions/combat-actions.ts` | Scale enemy AC inside `performCombatAction` |
| `lib/game/roll-request.ts` | Optional `advantage` and `disadvantage` |
| `lib/game/dice-summary.ts` | `formatDiceBreakdown`. Append it only when advantage, disadvantage, or `dropped` is set |
| `lib/types.ts` | Optional `advantage`, `disadvantage`, `dropped` on `DiceRoll` |
| `lib/billing/revenue-ledger.ts` | Call `foldRevenueRows`. Signature unchanged |
| `lib/billing/revenue-ledger-math.ts` | `foldRevenueRows` |
| `components/hud/companions-panel.tsx` | Bonds and Journal tabs |
| `components/hud/combat-panel.tsx` | 44px rows, HP, AC, status pills |
| `components/hud/quick-actions.tsx` | Combat buttons `min-h-11` |
| `components/hud/settings-panel.tsx` | Difficulty row and `onDifficultyChange` |
| `components/game-lobby.tsx` | Picker, pass mode into `createGameWithEmptyPlayer` |
| `components/game-board.tsx` | In-flow level-up, in-flow boss banner, combat action bar, no lobby redirect |
| `components/game/animated-pending-roll.tsx` | Show `formatDiceBreakdown` |
| `components/dice-roller.tsx` | `min-h-11` targets and the breakdown line |
| `components/motion/boss-intro.tsx` | In-flow banner, 1200ms, Continue |
| `components/motion/loot-reveal.tsx` | Unchanged props. It already renders when `event_type === "loot"` |
| `components/level-up-modal.tsx` | In-flow card. No `fixed inset-0` |
| `contexts/game-settings.tsx` | Persist `difficulty` inside `eldoria_settings` |
| `app/admin/page.tsx` | Link to `/admin/margins` |
| `app/api/cron/cleanup/route.ts` | Fail closed. Run `retentionStatements()` |
| `tests/lib/copy-lint.test.ts` | Add the difficulty picker to the public list |
| `tests/game/dice-summary.test.ts` | Keep the existing exact string. Add a breakdown case |
| `tests/game/roll-request.test.ts` | Advantage suffix |
| `tests/game/story-memory-sections.test.ts` | Round-trip journal and difficulty |

### Do not modify

`lib/ai/provider.ts`, `lib/billing/net-profit.ts` (call it, do not edit it), `lib/billing/ai-cost-rates.ts`, `lib/billing/catalog.json`, `app/pricing/**`, `components/billing/**`, `components/marketing/**`, `app/actions/world-generation-actions.ts`, `scripts/*.sql`, `vercel.json` cron paths, `vitest.config.ts` thresholds.

---

## Batch 1 — Deeper companions and the relationship journal

### Task 1: Traits, voices, and the journal type

**Files:**
- Modify: `lib/world/npc-cast.ts`
- Modify: `lib/game/appearance.ts` (the `COMPANION_ARCHETYPE_LABELS` object)
- Modify: `lib/game/story-memory.ts`
- Create: `lib/game/relationship-arcs.ts`
- Test: `tests/game/relationship-arcs.test.ts`
- Test: `tests/game/story-memory-sections.test.ts`

**Interfaces:**
- Consumes: `StoryMemory`, `StoryMemoryCompanion`, `StoryMemoryNpc`, `CastNpcDefinition`, `createEmptyStoryMemory`, `parseStoryMemory`, `COMPANION_ARCHETYPE_LABELS`
- Produces:
  - `CastNpcDefinition.traits: string[]`
  - `StoryMemoryCompanion.voice?: string` and `traits?: string[]`
  - `StoryMemoryNpc.traits?: string[]`
  - `StoryMemory.journal?: RelationshipJournalEntry[]`
  - `StoryMemory.player.difficulty?: DifficultyMode` is added in Batch 2. This task only adds `journal` on the player object’s sibling, the memory root.
  - `export type RelationshipMilestoneKind = "loyalty" | "jealousy" | "rivalry" | "confession"`
  - `export interface RelationshipJournalEntry { id: string; subjectId: string; subjectName: string; kind: RelationshipMilestoneKind; title: string; memory: string; cue: string; consumed: boolean }`
  - `export function syncRelationshipJournal(memory: StoryMemory): StoryMemory`
  - `export function unconsumedRelationshipCues(memory: StoryMemory, limit?: number): string[]`
  - `export function consumePresentedCues(before: StoryMemory, after: StoryMemory): StoryMemory`
  - `export function clampBond(previous: number, proposed: number, maxRise: number, maxFall: number, cap: number): number`

`traits` values, in `ELDORIA_NPC_CAST` order:

| id | traits |
|---|---|
| `kael_rivervale` | `smuggler`, `in-debt`, `watchful` |
| `sera_llerivalen` | `court-trained`, `patient`, `cataloguer` |
| `theron_frosthold` | `exile`, `honour-bound`, `slow-trust` |
| `lyra_silvergale` | `archivist`, `fierce`, `old-soul` |
| `daren_ember` | `smith`, `teasing`, `restless-hands` |
| `isyra_veil` | `agent`, `precise`, `velvet-threat` |
| `marrow_silkwood` | `guide`, `uncanny`, `story-price` |
| `commander_ash` | `captain`, `pragmatic`, `scarred-laugh` |
| `prior_aldrin` | `healer`, `stubborn`, `tired` |
| `gran_innkeep` | `innkeep`, `bossy`, `hears-everything` |

`initialNpcStates` copies `traits: n.traits` onto each `StoryMemoryNpc`. Do not copy `secret` into the journal.

`COMPANION_ARCHETYPE_VOICES` sits directly under `COMPANION_ARCHETYPE_LABELS`:

```ts
export const COMPANION_ARCHETYPE_VOICES: Record<CompanionArchetypeId, string> = {
  "court-rival": "polished, amused, never first to yield",
  "gentle-knight": "quiet, formal, warm under the armor",
  "wild-ranger": "spare, outdoor, a joke at the wrong moment",
  "veiled-spy": "soft, exact, answers with a question",
  "starlit-mage": "dreamy, precise about names",
  "warm-smith": "rough warmth, teasing, hands always busy",
}
```

In `createEmptyStoryMemory`, Ashfang gets `voice: "low growl, loyal, few words"`, `traits: ["pack-loyal", "scent-first", "hates fire"]`, `trust: 0`, `tension: 0`. Miri Vale gets `voice: "bright, earnest, rushes the last word"`, `traits: ["brave", "hero-worship", "keeps a dented tin whistle"]`, `trust: 1`, `tension: 0`. A custom companion gets `voice` from `COMPANION_ARCHETYPE_VOICES[archetype]` or `"steady, close, a voice only you know"`, and `traits` of the archetype label plus the vibe id when `vibe` is set.

`parseStoryMemory` keeps `journal` when it is an array. Each entry must have a string `id`, `subjectId`, `subjectName`, `title`, `memory`, `cue`, a `kind` in the four-kind union, and a boolean `consumed`. Drop invalid entries. Slice to 24. Preserve `voice` and `traits` by passing companions through as the raw array already does (`companions: Array.isArray(o.companions) ? o.companions : empty.companions`). Sanitize each companion’s `traits` to at most 4 strings of at most 40 characters, and `voice` to at most 80 characters. Do the same for NPCs.

`bondLine` in `compactMemoryForPrompt` appends `, voice "${voice}"` when voice is non-empty and `, traits ${traits.join(", ")}` when traits is non-empty. Secrets stay out of this function. They are already absent.

- [ ] **Step 1: Write the failing journal test**

```ts
import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import {
  clampBond,
  consumePresentedCues,
  syncRelationshipJournal,
  unconsumedRelationshipCues,
} from "@/lib/game/relationship-arcs"

describe("relationship journal", () => {
  it("unlocks loyalty once and keeps the player-facing line free of secrets", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const miri = memory.companions.find((c) => c.id === "companion_squire")!
    miri.recruited = true
    miri.trust = 6
    const next = syncRelationshipJournal(memory)
    const entry = next.journal?.find((e) => e.id === "companion_squire:loyalty")
    expect(entry?.title).toBe("Loyalty")
    expect(entry?.memory).toBe("Miri Vale steps between you and the danger without being asked.")
    expect(entry?.memory.toLowerCase()).not.toMatch(/secret|mature|21\+/)
    expect(entry?.consumed).toBe(false)
    expect(syncRelationshipJournal(next).journal?.filter((e) => e.id === entry!.id)).toHaveLength(1)
  })

  it("writes jealousy only when another romanceable bond is already warm", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) => {
      if (n.id === "sera_llerivalen") return { ...n, affection: 4, tension: 3, trust: 2 }
      if (n.id === "kael_rivervale") return { ...n, affection: 4 }
      return n
    })
    const next = syncRelationshipJournal(memory)
    const jealousy = next.journal?.find((e) => e.id === "sera_llerivalen:jealousy")
    expect(jealousy?.memory).toContain("goes quiet when")
    expect(jealousy?.memory).toContain("Kael Thornmantle")
  })

  it("offers a confession as a vow, not a forced scene", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.npcs = memory.npcs.map((n) =>
      n.id === "lyra_silvergale" ? { ...n, affection: 8, trust: 5, tension: 0 } : n,
    )
    const next = syncRelationshipJournal(memory)
    const entry = next.journal?.find((e) => e.id === "lyra_silvergale:confession")
    expect(entry?.memory).toBe("They say your name like a vow, and wait for you to answer.")
    expect(entry?.cue).toMatch(/Do not force it/)
    expect(entry?.cue).not.toMatch(/21\+/)
  })

  it("consumes the cues that were already on the page and leaves a new unlock for the next turn", () => {
    const before = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const seeded = syncRelationshipJournal({
      ...before,
      companions: before.companions.map((c) =>
        c.id === "companion_squire" ? { ...c, recruited: true, trust: 6 } : c,
      ),
    })
    expect(unconsumedRelationshipCues(seeded, 2)[0]).toContain("LOYALTY Miri Vale")
    const after = structuredClone(seeded)
    const miri = after.companions.find((c) => c.id === "companion_squire")!
    miri.affection = 8
    miri.trust = 6
    miri.romanceable = true
    miri.tension = 0
    const consumed = consumePresentedCues(seeded, after)
    expect(consumed.journal?.find((e) => e.id === "companion_squire:loyalty")?.consumed).toBe(true)
    expect(consumed.journal?.find((e) => e.id === "companion_squire:confession")?.consumed).toBe(false)
    expect(unconsumedRelationshipCues(consumed, 2).join("\n")).toMatch(/CONFESSION/)
    expect(unconsumedRelationshipCues(consumed, 2).join("\n")).not.toMatch(/LOYALTY/)
  })

  it("clamps a bond so one turn cannot leap to intimacy", () => {
    expect(clampBond(1, 10, 2, 1, 10)).toBe(3)
    expect(clampBond(5, 0, 2, 1, 10)).toBe(4)
    expect(clampBond(0, -3, 2, 1, 10)).toBe(0)
  })

  it("round-trips a journal through parseStoryMemory", () => {
    const memory = syncRelationshipJournal(
      (() => {
        const m = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
        m.companions = m.companions.map((c) =>
          c.id === "companion_wolf" ? { ...c, recruited: true, trust: 6 } : c,
        )
        return m
      })(),
    )
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.journal?.[0]?.id).toBe("companion_wolf:loyalty")
    expect(parsed?.companions.find((c) => c.id === "companion_wolf")?.voice).toMatch(/growl/)
  })
})
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `pnpm exec vitest run tests/game/relationship-arcs.test.ts`

Expected: FAIL because `lib/game/relationship-arcs.ts` does not exist.

- [ ] **Step 3: Implement the pure module**

Thresholds, all integer, all inclusive:

- Loyalty: `trust >= 6`, and the subject is a recruited companion or an NPC. Id `${id}:loyalty`. Title `Loyalty`. Memory `${name} steps between you and the danger without being asked.` Cue `LOYALTY ${name}: trust ${trust}. They put the hero first once this scene. Do not force it.`
- Jealousy: `romanceable && tension >= 3` and some other romanceable subject has `affection >= 4`. The other name is the one with the highest affection, then the lowest id. Id `${id}:jealousy`. Title `Jealousy`. Memory `${name} goes quiet when ${other} takes your arm.` Cue `JEALOUSY ${name}: tension ${tension} toward ${other}. One sharp beat, then let the player choose. Do not force it.`
- Rivalry: `tension >= 4` and the jealousy rule did not fire. Id `${id}:rivalry`. Title `Rivalry`. Memory `${name} will not yield the next step to you.` Cue `RIVALRY ${name}: tension ${tension}. A contest, not a betrayal monologue. Do not force it.`
- Confession: `romanceable && affection >= 8 && trust >= 5 && tension < 3`. Id `${id}:confession`. Title `Confession`. Memory `They say your name like a vow, and wait for you to answer.` Cue `CONFESSION ${name}: affection ${affection}, trust ${trust}. Offer one romantic beat they can accept or refuse. Do not force it. If the campaign is mature, follow the existing craft settings. If it is not, stay clothed and stop at the vow.`

Subjects are recruited companions plus every NPC. Treat missing `trust` and `tension` as 0. Skip a kind the subject does not qualify for. Never delete an existing entry. New entries append with `consumed: false`. If the list would pass 24, drop consumed entries from the front until it fits. If it still does not fit, drop the oldest entries. `unconsumedRelationshipCues` returns `entry.cue` for unconsumed entries, in order, sliced to `limit` (default 2).

`consumePresentedCues` reads up to 2 unconsumed ids from `before.journal`, runs `syncRelationshipJournal(after)`, then sets `consumed: true` on those ids only.

`clampBond` returns `Math.max(0, Math.min(cap, Math.max(previous - maxFall, Math.min(previous + maxRise, proposed))))`. Non-integers use `Math.trunc` first. Non-finite proposed returns `previous`.

- [ ] **Step 4: Run the tests**

Run: `pnpm exec vitest run tests/game/relationship-arcs.test.ts tests/game/story-memory-sections.test.ts tests/game/affection.test.ts`

Expected: PASS. The affection file is unchanged.

### Task 2: Feed the journal into the DM and the drawer

**Files:**
- Modify: `lib/ai/story-memory-updater.ts`
- Modify: `lib/ai/dm-context.ts`
- Modify: `app/actions/game-engine-actions.ts` (`persistStoryMemoryAfterTurn` only in this task)
- Modify: `components/hud/companions-panel.tsx`
- Test: `tests/ai/dm-context.test.ts` (add one case, do not weaken the existing ones)

**Interfaces:**
- Consumes: `syncRelationshipJournal`, `consumePresentedCues`, `unconsumedRelationshipCues`, `clampBond`
- Produces: `buildDmSystemPrompt` appends a relationship block only when `unconsumedRelationshipCues(memory, 2)` is non-empty. `persistStoryMemoryAfterTurn` assigns `updated = consumePresentedCues(base, updated)` after the avoid-phrase merge and before the `story_memory` update.

`memoryUpdateSchema` gains an optional `companions` array, max 6, each `{ id, affection: number 0..10, trust?: number 0..10, tension?: number 0..5, recruited?: boolean }`. `mergeMemory` looks up the companion by id. Unknown ids are ignored. `affection`, `trust`, and `tension` go through `clampBond(previous, proposed, 2, 1, cap)` with caps 10, 10, and 5. `recruited: true` may flip a false to true. It may not flip true to false.

In `buildDmSystemPrompt`, after the existing `milestoneBlock` lines:

```ts
const arcLines = unconsumedRelationshipCues(memory, 2)
const arcBlock = arcLines.length
  ? `## RELATIONSHIP ARCS\n${arcLines.join("\n")}\nThese beats are new. Play at most one of them this scene, then move on.\n`
  : ""
```

Insert `${arcBlock}` immediately after the milestone block. An empty journal adds zero characters, so the existing dm-context tests stay green.

`CompanionsPanel` keeps its props. Inside `CardContent`, render `Tabs` from `components/ui/tabs.tsx` with values `bonds` and `journal`. Both triggers are `min-h-11` and `text-xs`. Default value is `bonds`.

The bonds tab is the current companion and NPC list, with these additions:

- Always show a Trust row. Missing trust renders as 0. The progress value is `Math.min(100, trust * 10)`.
- Under the role, one line `text-xs text-muted-foreground` with the voice, truncated with CSS `line-clamp-2`. If voice is missing, omit the line.
- Traits are non-interactive `Badge`s, `text-xs`, not buttons.
- The row container stays `min-h-11`.

The journal tab lists `memory.journal`. Each row is a `min-h-11` block: the title badge, the subject name, and `entry.memory`. Do not render `entry.cue`, `secret`, `want`, or any string named prompt. Empty state copy, exact: `Memories you unlock with your companions appear here.`

Status glance on each journal row: `Affection ${affection} · Trust ${trust}` using the live subject, not a stale copy. If the subject is gone, omit the glance.

- [ ] **Step 1: Add a dm-context test that a confession cue is present and a secret is not**

Use `createEmptyStoryMemory`, set Lyra to affection 8, trust 5, tension 0, run `syncRelationshipJournal`, pass that memory into `buildDmSystemPrompt` with the same mechanics object the existing test uses, `mature: false`. Expect the prompt to contain `CONFESSION Lyra Moonwhisper` and `Do not force it`. Expect it not to contain `erased records` (that string is Lyra’s `secret` in `ELDORIA_NPC_CAST`).

- [ ] **Step 2: Implement the merge, the prompt block, the persist call, and the panel**

`persistStoryMemoryAfterTurn` already holds `base` before `updateStoryMemoryFromTurn` and `updated` after. The call is `updated = consumePresentedCues(base, updated)`.

- [ ] **Step 3: Run**

Run: `pnpm exec vitest run tests/ai/dm-context.test.ts tests/game/relationship-arcs.test.ts tests/game/affection.test.ts`

Expected: PASS.

---

## Batch 2 — Mobile combat, dice breakdown, difficulty, loot, and level-up

### Task 3: Difficulty math and defeat recovery

**Files:**
- Create: `lib/game/difficulty.ts`
- Modify: `lib/game/story-memory.ts` (`player.difficulty`, `player.rescuesUsed`)
- Test: `tests/game/difficulty.test.ts`

**Interfaces:**
- Consumes: `StoryMemory`
- Produces:

```ts
export type DifficultyMode = "story" | "standard" | "hard"

export function parseDifficultyMode(raw: unknown): DifficultyMode

export function scaleIncomingDamage(mode: DifficultyMode, damage: number): number

export function scaleEnemyAc(mode: DifficultyMode, ac: number): number

export function scaleXpGain(mode: DifficultyMode, xp: number): number

export interface DefeatRecovery {
  hitPoints: number
  rescuesUsed: number
  kind: "rescue" | "second-wind" | "hard-fall"
  message: string
}

export function recoverFromDefeat(input: {
  mode: DifficultyMode
  characterName: string
  maxHitPoints: number
  rescuesUsed: number
}): DefeatRecovery
```

`parseDifficultyMode` returns `story` or `hard` only for those exact strings. Everything else, including `undefined`, is `standard`.

`parseStoryMemory` writes `player.difficulty` through `parseDifficultyMode` when the raw player object has a `difficulty` key. When the key is absent, leave `difficulty` undefined on the typed object (callers treat that as standard via `parseDifficultyMode`). `rescuesUsed` is a non-negative integer, capped at 99, default 0 when the key is present but invalid. When absent, leave it undefined.

```ts
export function scaleIncomingDamage(mode: DifficultyMode, damage: number): number {
  if (!Number.isInteger(damage) || damage <= 0) return 0
  if (mode === "story") return Math.max(1, Math.floor(damage / 2))
  if (mode === "hard") return Math.max(1, Math.floor((damage * 5) / 4))
  return damage
}

export function scaleEnemyAc(mode: DifficultyMode, ac: number): number {
  const base = Number.isInteger(ac) ? ac : 12
  const delta = mode === "story" ? -2 : mode === "hard" ? 2 : 0
  return Math.max(8, base + delta)
}

export function scaleXpGain(mode: DifficultyMode, xp: number): number {
  if (!Number.isInteger(xp) || xp <= 0) return 0
  if (mode === "hard") return Math.max(1, Math.floor((xp * 5) / 4))
  return xp
}
```

`recoverFromDefeat` uses `const maxHp = Math.max(1, Math.trunc(input.maxHitPoints) || 1)` and `const name = input.characterName.trim() || "The hero"`.

- Story: `hitPoints = max(1, floor(maxHp / 4))`, `kind: "rescue"`, `rescuesUsed: input.rescuesUsed + 1`, message `` `**${name} is pulled from the brink.** A companion drags them clear. They rise with ${hitPoints} HP. The fight is over; the story is not.` ``
- Standard and `rescuesUsed <= 0`: `hitPoints = max(1, floor(maxHp / 10))`, `kind: "second-wind"`, message `` `**${name} finds a second wind.** They stagger up with ${hitPoints} HP. This mercy comes once.` ``
- Standard and `rescuesUsed > 0`: `hitPoints = 1`, `kind: "rescue"`, message `` `**${name} is dragged clear.** They wake with 1 HP. The foe still stands, but the save continues.` ``
- Hard: `hitPoints = 1`, `kind: "hard-fall"`, message `` `**${name} falls.** The chapter does not end. They wake with 1 HP, and the victory is gone.` ``

None of the messages contain `mature` or `21+`.

- [ ] **Step 1: Write `tests/game/difficulty.test.ts` with these exact expectations**

- `parseDifficultyMode("story")` is `story`. `parseDifficultyMode("Story")` is `standard`. `parseDifficultyMode(undefined)` is `standard`.
- `scaleIncomingDamage("story", 1)` is 1. `scaleIncomingDamage("story", 5)` is 2. `scaleIncomingDamage("hard", 4)` is 5. `scaleIncomingDamage("standard", 4)` is 4. `scaleIncomingDamage("story", 0)` is 0.
- `scaleEnemyAc("story", 15)` is 13. `scaleEnemyAc("story", 8)` is 8. `scaleEnemyAc("hard", 15)` is 17.
- `scaleXpGain("hard", 4)` is 5. `scaleXpGain("story", 4)` is 4.
- Story recovery of max HP 13 is 3 HP and kind `rescue`.
- Standard recovery with `rescuesUsed: 0` and max HP 13 is 1 HP and kind `second-wind`. The same call with `rescuesUsed: 1` is kind `rescue` and message includes `1 HP`.
- Hard recovery message includes `victory is gone` and sets 1 HP.
- A memory saved with `player.difficulty = "hard"` and `player.rescuesUsed = 2` parses back to those values.

- [ ] **Step 2: Implement until that file passes**

Run: `pnpm exec vitest run tests/game/difficulty.test.ts tests/game/story-memory-sections.test.ts`

### Task 4: Wire difficulty through create, settings, damage, and death

**Files:**
- Modify: `app/actions/game-actions.ts`
- Modify: `app/actions/game-engine-actions.ts`
- Modify: `app/actions/combat-actions.ts`
- Modify: `lib/ai/dm-context.ts`
- Modify: `contexts/game-settings.tsx`
- Create: `components/game/difficulty-picker.tsx`
- Modify: `components/hud/settings-panel.tsx`
- Modify: `components/game-lobby.tsx`
- Modify: `components/game-board.tsx` (the `CHARACTER_DEATH` branch only in this task)
- Modify: `tests/lib/copy-lint.test.ts`

**Interfaces:**
- Consumes: `parseDifficultyMode`, `scaleIncomingDamage`, `scaleEnemyAc`, `scaleXpGain`, `recoverFromDefeat`
- Produces:
  - `export async function setCampaignDifficulty(sessionId: string, mode: DifficultyMode): Promise<{ ok: true } | { ok: false; code: string }>`
  - `createGameWithEmptyPlayer(sessionName, isSinglePlayer, matureMode, difficulty?)` writes a full `createEmptyStoryMemory(...).player.difficulty` onto the inserted `story_memory`
  - `GameSettings.difficulty: DifficultyMode` inside the existing `eldoria_settings` JSON
  - `DifficultyPicker` props: `{ value: DifficultyMode; onChange: (mode: DifficultyMode) => void; name?: string }`

`setCampaignDifficulty` copies `setMatureCraft`: same owner check, same `storyMemoryFromDb` fallback, then sets `player.difficulty` and leaves `craft` untouched. Invalid mode returns `{ ok: false, code: "INVALID_DIFFICULTY" }`. Do not call `assertMatureAllowed`.

`createGameWithEmptyPlayer` adds `difficulty: z.enum(["story", "standard", "hard"]).optional()` to `createGameWithEmptyPlayerSchema`. On insert, set `story_memory` to `createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })` with `player.difficulty` set to the parsed mode or `standard`. `prepareGameStoryOpening` later overwrites this object. Inside that function, select `story_memory` for the session before building `withHook`:

```ts
const [existing] = await db
  .select({ story_memory: gameSessions.story_memory })
  .from(gameSessions)
  .where(eq(gameSessions.id, session_id))
  .limit(1)
const previous = storyMemoryFromDb(existing?.story_memory, seedMemory)
const withHook: StoryMemory = {
  ...seedMemory,
  journal: previous.journal,
  player: {
    ...seedMemory.player,
    difficulty: previous.player.difficulty ?? seedMemory.player.difficulty,
    rescuesUsed: previous.player.rescuesUsed ?? seedMemory.player.rescuesUsed,
  },
  hook: { /* existing hook text, unchanged */ },
}
```

In the damage block, the local variable is `scaledDamage = scaleIncomingDamage(parseDifficultyMode(storyMemory.player.difficulty), parsed.damageTaken)`. Use `scaledDamage` everywhere that block uses `parsed.damageTaken`. The `storyMemory` value is the one already loaded for the prompt in that turn. If a later refactor moves the damage block out of that closure, load `player.difficulty` from `game_sessions.story_memory` with `parseStoryMemory`. Do not trust a client field.

XP uses `scaleXpGain` on `parsed.xpGained` before it is added to `experience_points`.

`applyDeathSave`, when `newFailures >= 3`, does not set `hit_points: 0` and does not return `died: true`. It needs the mode and `rescuesUsed`. Change the signature to `applyDeathSave(playerId, result, count, recovery: { mode: DifficultyMode; rescuesUsed: number })`. On three failures, call `recoverFromDefeat` with `characterName: dp.character_name ?? "The hero"` and `maxHitPoints: dp.max_hit_points`, then update the player to `is_dying: false`, `hit_points: recovery.hitPoints`, and both death-save counters 0. Return `{ message: recovery.message, died: false, rescuesUsed: recovery.rescuesUsed }`. The caller writes `player.rescuesUsed` onto `story_memory` with a shallow merge that does not drop `journal` or `craft`. Delete the `throw new Error("CHARACTER_DEATH")` at both call sites (the tag path and the `resolvePendingRoll` death-save path).

`performCombatAction` loads the session’s `story_memory`, parses difficulty, and passes `scaleEnemyAc(mode, enemyStats.ac)` into `rollAttack`. The log line shows the scaled AC.

`buildDmSystemPrompt` adds one line under `## CURRENT GAME STATE`:

```ts
const mode = parseDifficultyMode(memory.player.difficulty)
const difficultyLine =
  mode === "story"
    ? "Difficulty: story. If the hero would die, a companion pulls them clear. Do not narrate a permanent death."
    : mode === "hard"
      ? "Difficulty: hard. Hits land harder. If the hero falls, they wake with 1 HP and the victory is lost. Do not end the campaign."
      : "Difficulty: standard. The first fall is a second wind. Do not end the campaign."
```

`DifficultyPicker` is three `<button type="button">` elements in a `grid grid-cols-3 gap-2`. Each button is `min-h-11 text-sm`. Labels and help, exact:

| mode | label | help |
|---|---|---|
| `story` | Story | Fights bend so the tale continues. |
| `standard` | Standard | A fair fight, and a rescue if you fall. |
| `hard` | Hard | Hits land harder. Falling still keeps your save. |

The selected button uses `aria-pressed={true}` and `border-primary`. No other copy. No link to pricing. No mention of content mode.

`GameSettings` gains `difficulty: DifficultyMode`, default `standard`. `setDifficulty` updates it. Loading from `eldoria_settings` uses `parseDifficultyMode`. The existing load path must keep ignoring stored `matureMode`, as the comment in `contexts/game-settings.tsx` explains.

`GameSettingsPanel` gains `onDifficultyChange?: (mode: DifficultyMode) => void`. Render `DifficultyPicker` in a new section under Content Settings titled `Challenge`, with the help line `You can change this between scenes.` The picker `onChange` calls `onDifficultyChange` when provided, and also `settings.setDifficulty`.

`components/game-board.tsx` passes `onDifficultyChange={(mode) => { void setCampaignDifficulty(initialSession.id, mode) }}`. On `CHARACTER_DEATH`, set the error to `You fell. Your save is still here.` and return. Do not start a timeout. Do not navigate.

`components/game-lobby.tsx` keeps the picker in component state, initialized from `useGameSettings().difficulty` when the provider wraps the lobby. If the lobby is outside the provider, read `localStorage` key `eldoria_settings` once on mount. `handleSinglePlayer` and the multiplayer create call pass the mode as the fourth argument. The picker sits above the Play free button, full width of the form, `max-w-full`.

Add `"components/game/difficulty-picker.tsx"` to `PUBLIC_MARKETING_SURFACES` in `tests/lib/copy-lint.test.ts`.

- [ ] **Step 1: Implement the wiring**

- [ ] **Step 2: Run**

Run: `pnpm exec vitest run tests/game/difficulty.test.ts tests/lib/copy-lint.test.ts tests/ai/dm-context.test.ts`

Expected: PASS. The new difficulty line is allowed to appear in the prompt. Existing assertions use `toMatch` and `toContain`, not full-string equality.

### Task 5: Dice breakdown

**Files:**
- Modify: `lib/types.ts`
- Modify: `lib/game/roll-request.ts`
- Modify: `lib/game/dice-summary.ts`
- Modify: `app/actions/game-engine-actions.ts` (`resolvePendingRoll`)
- Modify: `components/game/animated-pending-roll.tsx`
- Modify: `components/dice-roller.tsx`
- Modify: `components/game-board.tsx` (the Roll dice button class only)
- Test: `tests/game/dice-summary.test.ts`
- Test: `tests/game/roll-request.test.ts`

**Interfaces:**
- Consumes: `DiceRoll`, `parseRollRequest`, `roll`
- Produces:

```ts
export function formatDiceBreakdown(roll: DiceRoll): string
```

`DiceRoll` gains optional `advantage?: boolean`, `disadvantage?: boolean`, `dropped?: number[]`.

`parseRollRequest` gains optional `advantage?: boolean` and `disadvantage?: boolean`. After the DC is stripped from the purpose, strip a trailing `with advantage`, `with disadvantage`, `(advantage)`, or `(disadvantage)`, case-insensitive. Set the matching flag. If both words appear, set both flags and leave them both true. Do not change the purpose of a line that has neither. Existing tests in `tests/game/roll-request.test.ts` must pass unchanged.

Add this test:

```ts
it("strips a trailing advantage marker", () => {
  const result = parseRollRequest("🎲 ROLL: d20+5 for Attack Roll with advantage (DC 12)")
  expect(result?.purpose).toBe("Attack Roll")
  expect(result?.dc).toBe(12)
  expect(result?.advantage).toBe(true)
  expect(result?.disadvantage).toBeUndefined()
})
```

`formatDiceBreakdown`:

- Let `kept` be `roll.results[0]` when `results` is non-empty, else `roll.total`.
- Let `mod` be `roll.modifier ?? 0`.
- Let `mode` be `advantage` when `advantage && !disadvantage`, `disadvantage` when `disadvantage && !advantage`, otherwise `straight`.
- Let `dropped` be `roll.dropped?.length ? `, dropped ${roll.dropped.join(", ")}` : ""`.
- For a d20 (`roll.dice` matches `/^d20$/i` or is `1d20`): return `` `d20 ${kept} ${mod >= 0 ? "+" : "-"} ${Math.abs(mod)} = ${roll.total} (${mode}${dropped})` ``.
- Otherwise return `` `${roll.dice} [${(roll.results ?? []).join(", ")}] ${mod >= 0 ? "+" : "-"} ${Math.abs(mod)} = ${roll.total}` ``.

`formatPlainDiceSummary` stays byte-for-byte the same when `advantage`, `disadvantage`, and `dropped` are all unset. The existing test expects `You rolled 14 + 2 charm = success!`. When any of those fields is set, append ` · ` plus `formatDiceBreakdown(roll)`.

Add:

```ts
it("appends a server breakdown only when advantage was rolled", () => {
  const line = formatPlainDiceSummary({
    dice: "d20",
    results: [18],
    modifier: 5,
    total: 23,
    purpose: "Attack Roll",
    advantage: true,
    dropped: [7],
  })
  expect(line).toBe("You rolled 18 + 5 attack! · d20 18 + 5 = 23 (advantage, dropped 7)")
})
```

Wait. `formatPlainDiceSummary` with no `success` and no `dc` ends in `!`. With a skill it is `You rolled 18 + 5 attack!`. Confirm against the function: purpose `Attack Roll` becomes skill `roll` because `friendlySkill` takes the last word after stripping a trailing `roll`. The word `attack` is not what the function produces.

Read the function again. `friendlySkill("Attack Roll")` strips trailing `roll`, leaving `Attack`, last word `attack`. So the line is `You rolled 18 + 5 attack!`. The test above matches that. Good.

`resolvePendingRoll` today does:

```ts
const rollResult = rollDiceRoll({ expression: request.dice, rollType: "generic" })
const rawDie = rollResult.dice[0]?.value ?? rollResult.total
const total = rollResult.total + request.modifier
```

Replace it with:

```ts
const advantage = request.advantage === true && request.disadvantage !== true
const disadvantage = request.disadvantage === true && request.advantage !== true
const rollResult = rollDiceRoll({
  expression: request.dice,
  rollType: "generic",
  advantage,
  disadvantage,
})
const keptDie = rollResult.dice.find((d) => !d.dropped) ?? rollResult.dice[0]
const rawDie = keptDie?.value ?? rollResult.total
const total = rawDie + request.modifier
const dropped = rollResult.dice.filter((d) => d.dropped).map((d) => d.value)
```

`DiceRoll.results` is `[rawDie]` for a d20 (the kept face only) plus the other kept dice for a non-d20. `dropped` is the dropped faces. `advantage` and `disadvantage` are the flags above, omitted when false. `total` is `rawDie + request.modifier` for a single kept die. For a multi-die damage roll, `total` stays `rollResult.total + request.modifier` and `results` is every non-dropped face. `request.modifier` is already separate from the expression, so do not add it twice.

`components/game/animated-pending-roll.tsx` under the revealed total renders `<p className="text-sm text-center">{formatDiceBreakdown(result)}</p>`. The Roll button in that file is already `size="lg"`. Add `min-h-11` if the class list does not already include it.

`components/dice-roller.tsx` die buttons get `min-h-11 min-w-11`. The last-roll card shows `formatDiceBreakdown(lastRoll)` under the total, `text-sm text-white`.

The story-column Roll dice button in `components/game-board.tsx` changes from `min-h-10 h-10` to `min-h-11 h-11`.

- [ ] **Step 1: Add the tests, watch them fail, then implement**

Run: `pnpm exec vitest run tests/game/dice-summary.test.ts tests/game/roll-request.test.ts tests/game/dice.test.ts`

Expected: PASS.

### Task 6: Combat cards, boss banner, loot, and level-up in the story column

**Files:**
- Create: `components/hud/combat-action-bar.tsx`
- Modify: `components/hud/combat-panel.tsx`
- Modify: `components/hud/quick-actions.tsx`
- Modify: `components/motion/boss-intro.tsx`
- Modify: `components/level-up-modal.tsx`
- Modify: `components/game-board.tsx`
- Modify: `app/actions/game-engine-actions.ts` (`addGameEvent`, the level-up insert, the item insert)
- Create: `lib/game/combat-balance.ts`
- Test: `tests/game/combat-balance.test.ts`

**Interfaces:**
- Consumes: `Enemy` from `lib/types.ts`, `QuickActions` combat sentences, `lookupMonster`, `proficiencyBonus`, `CANONICAL_CLASSES`, `parseDifficultyMode`, `scaleEnemyAc`, `scaleIncomingDamage`
- Produces:
  - `export function CombatActionBar({ onAction, disabled }: { onAction: (action: string) => void; disabled?: boolean })`
  - `export function expectedDamageMilli(attackBonus: number, armorClass: number, die: number, diceCount: number, modifier: number): number`
  - `export function classCombatProfile(classId: string, level: number): { attackBonus: number; die: number; diceCount: number; damageMod: number; ac: number; hp: number; attacks: number }`
  - `export function simulateEncounter(input: { mode: DifficultyMode; classId: string; level: number; monsterName: string; seed: number; maxRounds?: number }): { rounds: number; playerHpLeft: number; monsterHpLeft: number; playerWon: boolean }`

`CombatActionBar` is a `grid grid-cols-2 gap-2`. Four buttons, each `min-h-11 text-sm`, labels `Attack`, `Defend`, `Dodge`, `Flee`. The `onAction` strings are exactly the `action` fields already in `COMBAT_ACTIONS` inside `components/hud/quick-actions.tsx`:

- Attack: `I attack the nearest enemy with my weapon!`
- Defend: `I take a defensive stance to reduce incoming damage`
- Dodge: `I use my action to dodge, making attack rolls against me have disadvantage`
- Flee: `I disengage and attempt to flee from combat!`

Do not import the private array. Duplicate these four strings into the new file. They are the player-facing contract.

`CombatPanel` keeps props `{ enemies, isInCombat, className }` and `Enemy` from `lib/types.ts`. Each enemy is a `min-h-11` row. The name is `text-sm`. AC is a pill `text-xs` reading `AC ${enemy.armor_class}`. HP text is `text-xs tabular-nums` reading `${current}/${max}`. The bar stays `h-2`. Status pills, `text-xs`, not `text-[9px]`:

- `current_hp <= 0`: `Down`
- else if `current_hp * 4 <= max_hp`: `Bloodied`
- else if `current_hp * 2 <= max_hp`: `Wounded`
- else: `Standing`

`QuickActions` combat and exploration buttons change `h-9` to `min-h-11 h-11`.

`BossIntro` loses `fixed inset-0` and the 3200ms timer. It renders a `role="status"` banner: `rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3`. Title is `text-lg font-display`. A Continue button is `min-h-11`. When `active` becomes true and reduced motion is off, start a 1200ms timer that calls `onDone`. Reduced motion does not auto-dismiss. The component returns null when `active` is false.

`components/game-board.tsx` moves `<BossIntro>` from the top-level overlay into the story column, directly above `CombatPanel`, still fed by `parseBossIntroFromMessage`. It is not wrapped in a new route.

When `inCombat && enemies.length > 0`, render `CombatActionBar` immediately under `CombatPanel`, not inside the `Suggested actions` disclosure. `onAction` is `handleSendAction`. `disabled` is `isSending || isInitializing || isWaitingForRoll`.

Level-up insert replaces the current `system` event. `addGameEvent`’s union gains `"loot" | "level_up"`. The message is exactly:

```ts
`**${livePlayer.character_name} has reached Level ${newLevel}!** (+${hpIncrease} HP)`
```

with `event_type` `"level_up"`. `LevelUpModal` is no longer `fixed inset-0`. It is a `w-full` card with `border-primary/40`, a `min-h-11` Close button, and no emoji in the title. Title text: `Level ${reward.level}`. The HP line uses `reward.hp_gain` from the message, not a random roll.

In `components/game-board.tsx`, replace `generateLevelUpReward`’s random HP. Parse the latest `level_up` event (also accept a `system` event whose message includes `reached Level`, so old rows still open the card):

```ts
const level = Number(message.match(/Level (\d+)/)?.[1] ?? 0)
const hpGain = Number(message.match(/\(\+(\d+) HP\)/)?.[1] ?? 0)
```

If `level < 1`, do not open the card. Pass `hp_gain: hpGain` into the existing reward object. Keep the class feature strings `generateLevelUpReward` already builds for Fighter, Wizard, Rogue, and Cleric. Render the card inside the story column above the log, not over the page. `onClose` still clears `levelUpReward`. Track the event id so the same event does not reopen the card after close. A new event id may open it again.

Item gain: after `db.insert(inventory)`, compute the highest rarity among `itemRows` using the order `common < uncommon < rare < very_rare < legendary`. The loot message is `` `${rarity.replace("_", " ")} ${itemNames}` ``. Insert it with `event_type` `"loot"`. `LootReveal` already mounts when `event_type === "loot"` in `components/hud/narration-panel.tsx`. Do not put the item description, which can be long, into that message. Names and rarity only. `parseLootRarity` treats `very rare` as `rare` because the message includes the substring `rare`. That is acceptable. Do not add an `epic` word the database does not store.

`lib/game/combat-balance.ts` is pure. It does not import `lib/game/combat.ts` `rollInitiative` (that helper calls `crypto` and is not seeded).

```ts
export function expectedDamageMilli(
  attackBonus: number,
  armorClass: number,
  die: number,
  diceCount: number,
  modifier: number,
): number {
  const normal = diceCount * (die + 1) * 500 + modifier * 1000
  const crit = diceCount * (die + 1) * 1000 + modifier * 1000
  let sum = 0
  for (let face = 1; face <= 20; face++) {
    if (face === 1) continue
    if (face === 20) sum += crit
    else if (face + attackBonus >= armorClass) sum += normal
  }
  return Math.round(sum / 20)
}
```

`expectedDamageMilli(5, 15, 8, 1, 3)` is exactly 4350. That is the golden test.

Class envelope, level `L` from 1 to 20. `attacks` is 2 when `level >= 5` and the class id is `fighter`, `barbarian`, `monk`, `paladin`, or `ranger`. Everyone else attacks once. `attackBonus` is `proficiencyBonus(level) + primaryMod`. `hp` is `hitDie + 2 + (level - 1) * (Math.floor((hitDie + 1) / 2) + 2)` using `CANONICAL_CLASSES[classId].hitDie`. Unknown class ids throw.

| class id | primaryMod | die | diceCount | damageMod | ac |
|---|---|---|---|---|---|
| fighter | 3 | 8 | 1 | 3 | 16 |
| wizard | 3 | 10 | 1 | 0 | 12 |
| rogue | 3 | 8 | 1 | 7 | 14 |
| cleric | 2 | 8 | 1 | 2 | 18 |
| ranger | 3 | 8 | 1 | 3 | 15 |
| barbarian | 3 | 12 | 1 | 3 | 14 |
| bard | 3 | 8 | 1 | 3 | 14 |
| druid | 3 | 8 | 1 | 0 | 14 |
| monk | 3 | 8 | 1 | 3 | 15 |
| paladin | 3 | 8 | 1 | 3 | 18 |
| sorcerer | 3 | 10 | 1 | 0 | 12 |
| warlock | 3 | 10 | 1 | 3 | 14 |

Monster AC and HP come from `lookupMonster(name)`.

| monster | attackBonus | die | diceCount | modifier |
|---|---|---|---|---|
| goblin | 4 | 6 | 1 | 2 |
| ogre | 6 | 8 | 2 | 4 |
| young dragon | 7 | 10 | 2 | 4 |

These three offense rows live only in `combat-balance.ts`. Do not write them into `lib/game/monsters.ts`.

`simulateEncounter` uses mulberry32 seeded by `input.seed`:

```ts
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
```

Each attack rolls `face = 1 + Math.floor(rng() * 20)`. A 1 misses. A 20 is a crit: damage is `diceCount * (1 + Math.floor(rng() * die)) * 2 + modifier`, rolled per die. A normal hit is one roll per die plus modifier. The player’s target AC is `scaleEnemyAc(mode, monster.ac)`. The monster’s damage against the player is `scaleIncomingDamage(mode, raw)`. Player attacks happen first, `attacks` times. If the monster is at 0 or below, the player wins and the monster does not swing. Otherwise the monster swings once. Stop at `maxRounds` (default 12) or when either side is at 0. `playerWon` is monster HP <= 0 and player HP > 0. Same seed and same input return the same result, including HP left.

`tests/game/combat-balance.test.ts`:

- `expectedDamageMilli(5, 15, 8, 1, 3)` equals 4350.
- Two `simulateEncounter` calls with `{ mode: "standard", classId: "fighter", level: 1, monsterName: "goblin", seed: 19 }` are deeply equal.
- For wizard vs ogre, `maxRounds: 30`, seeds 1 through 100: story wins >= standard wins >= hard wins, and story wins > hard wins.
- For every id in the table above, level 1 vs goblin, mode standard, seeds 1 through 40: wins >= 16.
- Fighter level 1 vs `young dragon`, mode hard, seeds 1 through 40, `maxRounds: 12`: wins <= 10.
- Every class at level 11 vs goblin, mode story, seeds 1 through 20: wins >= 18.
- At level 1, the maximum `expectedDamageMilli` against AC 15 across the twelve classes is less than or equal to 3 times the minimum.

- [ ] **Step 1: Write `tests/game/combat-balance.test.ts` first and confirm it fails**

- [ ] **Step 2: Implement the sim, the HUD, and the event types**

- [ ] **Step 3: Run**

Run: `pnpm exec vitest run tests/game/combat-balance.test.ts tests/game/dice-summary.test.ts tests/game/difficulty.test.ts`

Expected: PASS.

---

## Batch 3 — Margin dashboard and retention

### Task 7: Fold the ledger once, then allocate cohorts

**Files:**
- Modify: `lib/billing/revenue-ledger-math.ts`
- Modify: `lib/billing/revenue-ledger.ts`
- Create: `lib/billing/margin-cohorts.ts`
- Test: `tests/billing/margin-cohorts.test.ts`

**Interfaces:**
- Consumes: `computeUserMonthlyNetProfitCents`, `microcentsToCents`, `UserMonthlyRevenueSummary` field meanings
- Produces:

```ts
export interface RevenueLedgerRow {
  eventType: string
  grossCents: number
  taxCents: number
  stripeFeeCents: number
}

export interface FoldedRevenue {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
}

export function foldRevenueRows(rows: RevenueLedgerRow[]): FoldedRevenue

export type MarginTier = "free" | "pack" | "basic" | "medium" | "advanced" | "max"
export type MarginContentMode = "standard" | "mature" | "unattributed"
export type MarginSource = "affiliate" | "organic"

export interface MarginUserMonthInput {
  userId: string
  tier: MarginTier
  source: MarginSource
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiMicrocentsByMode: Partial<Record<MarginContentMode, number>>
}

export interface MarginCohort {
  tier: MarginTier
  contentMode: MarginContentMode
  source: MarginSource
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  grossMarginBps: number | null
  negative: boolean
}

export function allocateSigned(total: number, weights: number[]): number[]
export function allocateUserMonth(input: MarginUserMonthInput): MarginCohort[]
export function rollupCohorts(rows: MarginCohort[]): MarginCohort[]
```

`foldRevenueRows` is the loop currently in `getUserMonthlyRevenueSummary`:

- `charge`: add `grossCents - taxCents` to gross, add `stripeFeeCents` to fees
- `refund`: add `grossCents` to refunds
- `dispute_opened`: add `grossCents` to a local `disputeOpened`, add `stripeFeeCents` to dispute fees
- `dispute_won`: add `grossCents` to a local `disputeWon`
- `dispute_lost`: add `stripeFeeCents` to dispute fees
- anything else: ignore

`disputeCents` on the result is `disputeOpened - disputeWon`. `getUserMonthlyRevenueSummary` maps its selected rows into `RevenueLedgerRow` and returns `{ ...foldRevenueRows(rows), yearMonth, currency: "usd" }`. Do not change that function’s parameters or return type.

`allocateSigned(total, weights)` :

- If `weights` is empty, return `[]`.
- If `total` is negative, return `allocateSigned(-total, weights).map((n) => -n)`.
- If every weight is 0, return `[total, ...zeros]` so index 0 receives the total.
- Otherwise give each index `Math.floor(total * weight / sum)` and hand out the leftover one cent at a time to the indexes with the largest remainder `total * weight % sum`. Ties go to the lower index.

So `allocateSigned(5, [1, 1, 1])` is `[2, 2, 1]` and `allocateSigned(-5, [1, 1, 1])` is `[-2, -2, -1]` and `allocateSigned(100, [1, 1, 2])` is `[25, 25, 50]`.

`allocateUserMonth` builds the mode list `["standard", "mature", "unattributed"]`. Weights are the microcents for each, missing treated as 0. If the weight sum is 0, weights become `[0, 0, 1]` so the whole month is `unattributed`.

AI cents: `const totalAi = microcentsToCents(sum of the three microcent values)`. Split `totalAi` by the same weights with `allocateSigned`. Do not call `microcentsToCents` per mode and then hope they sum.

Split `grossExTaxCents`, `stripeFeeCents`, `refundCents`, `disputeFeeCents`, and `disputeCents` with `allocateSigned`. Drop a mode whose every allocated field is 0, including AI. For each remaining mode call `computeUserMonthlyNetProfitCents`. `grossMarginBps` is `null` when gross is 0, otherwise `Math.round(netProfitCents * 10000 / grossExTaxCents)`. `negative` is `netProfitCents < 0`.

`rollupCohorts` sums rows that share `tier + contentMode + source`, then recomputes net, basis points, and `negative` from the sums. It does not average basis points.

`tests/billing/margin-cohorts.test.ts` covers:

- The three `allocateSigned` examples above.
- `foldRevenueRows` of one charge `{ eventType: "charge", grossCents: 4500, taxCents: 0, stripeFeeCents: 161 }` plus a won dispute `{ eventType: "dispute_won", grossCents: 4500, taxCents: 0, stripeFeeCents: 0 }` yields `disputeCents: -4500` and gross 4500. `computeUserMonthlyNetProfitCents` still accepts that negative dispute. This locks the Wave 2 sign.
- A user with gross 4500, fee 161, AI microcents `{ standard: 3_000_000, mature: 1_000_000 }` produces two cohorts whose gross cents sum to 4500, whose AI cents sum to `microcentsToCents(4_000_000)` which is 4, and whose standard gross is 3375 (three quarters, largest remainder on a 4500 * 3 / 4 = 3375 exactly).
- A user with gross 0 and 2_000_000 unattributed microcents produces one `unattributed` cohort with `negative: true`, `aiCostCents: 2`, and `grossMarginBps: null`.
- `rollupCohorts` of two identical keys sums the cents.

- [ ] **Step 1: Write the test file and implement the two pure modules**

- [ ] **Step 2: Point `getUserMonthlyRevenueSummary` at `foldRevenueRows`**

- [ ] **Step 3: Run**

Run: `pnpm exec vitest run tests/billing/margin-cohorts.test.ts tests/billing/net-profit.test.ts tests/affiliates/commission-engine.test.ts`

Expected: PASS. Affiliate tests must not change.

### Task 8: The admin page

**Files:**
- Create: `lib/billing/margin-query.ts`
- Create: `components/admin/margin-dashboard.tsx`
- Create: `app/admin/margins/page.tsx`
- Modify: `app/admin/page.tsx`

**Interfaces:**
- Consumes: `foldRevenueRows`, `allocateUserMonth`, `rollupCohorts`, `resolveTier`, `utcMonthRange`, `formatUsdFromCents`, `isAdmin`, `getAuthSession`
- Produces:

```ts
export interface MarginDashboard {
  yearMonth: string
  cohorts: MarginCohort[]
  totals: MarginCohort | null
}

export async function loadMarginDashboard(yearMonth: string): Promise<MarginDashboard>
```

`loadMarginDashboard` is `server-only`. It selects `billing_revenue_ledger` rows in the `utcMonthRange` with `currency = 'usd'`, grouped in memory by `userId` (skip rows whose `userId` is null). It selects `ai_audit_log` rows in the same range and sums `estimated_cost_microcents` by `user_id` and `content_mode`. A null or unknown `content_mode` counts as `unattributed`. `mature` and `standard` pass through. It selects `subscription` rows for those user ids and calls `resolveTier`. It selects `affiliate_referrals.referredUserId` for those user ids into a set.

Tier mapping: `resolveTier` result unless it is `free` and that user’s folded `grossExTaxCents > 0`, in which case the tier is `pack`. Source is `affiliate` if the set has the user id, else `organic`.

`allocateUserMonth` per user, then `rollupCohorts`. Sort cohorts by `netProfitCents` ascending so the worst row is first. `totals` is a single synthetic cohort: sum every field across cohorts, `tier: "free"` is wrong for a total. Use a separate totals object, not a fake tier. The `MarginDashboard.totals` type in the implementation may be:

```ts
export interface MarginTotals {
  grossExTaxCents: number
  stripeFeeCents: number
  refundCents: number
  disputeCents: number
  disputeFeeCents: number
  aiCostCents: number
  netProfitCents: number
  grossMarginBps: number | null
  negative: boolean
}
```

Recompute basis points from the summed cents. Do not average the cohort percentages.

`app/admin/margins/page.tsx` copies the auth block from `app/admin/affiliates/page.tsx`: no session redirects to `/login`, non-admin redirects to `/`. `export const dynamic = "force-dynamic"`. Metadata title `Margins — Admin`. Read `searchParams.month`. If it does not match `/^\d{4}-(0[1-9]|1[0-2])$/`, use the UTC month of `new Date()` formatted `YYYY-MM`. Pass the dashboard into `MarginDashboardView`.

The page shell is `min-h-dvh bg-arcane grain` with `px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]` and `max-w-3xl mx-auto`. A back link to `/admin` is `min-h-11`. Previous and next month are `Link` buttons `min-h-11`, computed by shifting the month in UTC. They do not submit a form.

`MarginDashboardView` is a server component. It does not fetch. At the top, if any cohort has `negative`, a banner `role="status"` with the exact heading `Negative margin` and one line per negative cohort: `` `${tier} · ${contentMode} · ${source}: ${formatUsdFromCents(netProfitCents)}` ``. Then six summary tiles for the totals: Gross, Stripe fees, Refunds, Disputes, AI spend, Net. Under the net tile, the margin text is `—` when `grossMarginBps` is null, otherwise `` `${(grossMarginBps / 100).toFixed(1)}%` ``. Disputes tile shows `formatUsdFromCents(disputeCents)` and a second line `fees ${formatUsdFromCents(disputeFeeCents)}`.

Each cohort is a card, not a wide table. The card is `min-w-0`. The page root has `overflow-x-hidden`. Cohort title is `${tier} · ${contentMode} · ${source}`. The same six numbers appear as a definition list, `text-sm`. Empty cohorts render one line: `No revenue or AI spend in this month.`

`app/admin/page.tsx` adds a link beside the existing Affiliates button:

```tsx
<Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
  <Link href="/admin/margins">Margins</Link>
</Button>
```

Do not put this link on `/`, `/pricing`, or the affiliate portal.

- [ ] **Step 1: Implement the query and the page**

The query file may import `db`. The test file does not import the query file. Cohort math is already tested in Task 7.

- [ ] **Step 2: Run the billing tests again**

Run: `pnpm exec vitest run tests/billing/margin-cohorts.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The new page is not in `PUBLIC_MARKETING_SURFACES`. Do not add it. The word `mature` on that page is the cohort label.

### Task 9: Retention that leaves the books alone

**Files:**
- Create: `lib/db/retention.ts`
- Modify: `app/api/cron/cleanup/route.ts`
- Test: `tests/db/retention.test.ts`

**Interfaces:**
- Produces:

```ts
export function anonymousSessionIsPrunable(input: {
  email: string
  status: "waiting" | "playing" | "paused" | "finished"
  updatedAt: Date
  now: Date
  hasRevenueLedger: boolean
  hasActiveSubscription: boolean
}): boolean

export function anonymousAuditIsPrunable(input: {
  email: string
  createdAt: Date
  now: Date
  hasRevenueLedger: boolean
  hasAffiliateReferral: boolean
}): boolean

export function retentionStatements(): { name: string; sql: string }[]
```

`anonymousSessionIsPrunable` is true only when all of these hold:

- `email` ends with `@anonymous.eldoria`
- `status` is `waiting` or `finished`
- `updatedAt.getTime() <= now.getTime() - 14 * 24 * 60 * 60 * 1000`
- `hasRevenueLedger` is false
- `hasActiveSubscription` is false

`anonymousAuditIsPrunable` is true only when the email suffix matches, `createdAt` is at least 30 days before `now`, `hasRevenueLedger` is false, and `hasAffiliateReferral` is false.

`retentionStatements()` returns five named statements. The SQL is constant. The route executes each with `db.execute(sql.raw(statement.sql))`.

1. `finished_events` — the existing delete:

```sql
DELETE FROM game_events USING game_sessions s
WHERE game_events.session_id = s.id
  AND s.status = 'finished'
  AND game_events.created_at < now() - interval '30 days'
```

2. `expired_invites` — `DELETE FROM session_invites WHERE expires_at < now() - interval '7 days'`

3. `rate_windows` — `DELETE FROM rate_limits WHERE window_start < now() - interval '1 hour'`

4. `stale_anonymous_sessions`:

```sql
DELETE FROM game_sessions
WHERE id IN (
  SELECT s.id
  FROM game_sessions s
  JOIN "user" u ON u.id = s.owner_user_id
  WHERE u.email LIKE '%@anonymous.eldoria'
    AND s.status IN ('waiting', 'finished')
    AND s.updated_at < now() - interval '14 days'
    AND NOT EXISTS (
      SELECT 1 FROM billing_revenue_ledger l WHERE l.user_id = u.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM subscription sub
      WHERE sub."referenceId" = u.id
        AND sub.status IN ('active', 'trialing')
    )
)
```

5. `stale_anonymous_audit`:

```sql
DELETE FROM ai_audit_log
WHERE created_at < now() - interval '30 days'
  AND user_id IN (
    SELECT u.id FROM "user" u
    WHERE u.email LIKE '%@anonymous.eldoria'
      AND NOT EXISTS (
        SELECT 1 FROM billing_revenue_ledger l WHERE l.user_id = u.id
      )
      AND NOT EXISTS (
        SELECT 1 FROM affiliate_referrals r WHERE r.referred_user_id = u.id
      )
  )
```

The route’s auth becomes:

```ts
const secret = process.env.CRON_SECRET
if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
  return Response.json({ error: "Unauthorized" }, { status: 401 })
}
```

The JSON summary includes a count per statement name. A thrown statement returns 500 and logs `retention_cleanup_failed`, as today. Do not wrap a failure as success.

`tests/db/retention.test.ts`:

- A playing anonymous session is not prunable. A waiting anonymous session updated 15 days ago, with no ledger and no subscription, is prunable. The same row with `hasRevenueLedger: true` is not. A `finished` session 13 days old is not. An email `ada@example.com` is not.
- Audit: anonymous, 31 days old, no ledger, no referral, is prunable. The same row with `hasAffiliateReferral: true` is not.
- Every `retentionStatements()` string matches `/^\s*DELETE\s+FROM\s+(game_events|session_invites|rate_limits|game_sessions|ai_audit_log)\b/i`.
- Joined, none of the statements match `/DELETE\s+FROM\s+(billing_revenue_ledger|billing_events|subscription|"user"|affiliates|affiliate_referrals|affiliate_clicks|affiliate_monthly_statements|affiliate_statement_lines|affiliate_payouts|affiliate_known_devices|affiliate_audit_log|generated_art)\b/i`.
- The anonymous session statement contains `waiting` and `finished` and does not contain `'playing'`.
- `app/api/cron/cleanup/route.ts` source, read with `fs`, contains `if (!secret` and does not contain the old pattern that skips auth when the secret is missing. Assert the file includes `retentionStatements`.

- [ ] **Step 1: Write the test, then the module, then switch the route**

- [ ] **Step 2: Run**

Run: `pnpm exec vitest run tests/db/retention.test.ts`

Expected: PASS.

---

## Verification

Run these from the repo root after all three batches. Do not skip a red test to land the branch.

```bash
pnpm typecheck
pnpm test
pnpm build
```

Expected: `tsc --noEmit` exits 0. Vitest exits 0, including `tests/lib/copy-lint.test.ts`, `tests/game/affection.test.ts`, `tests/game/dice-summary.test.ts`, `tests/affiliates/commission-engine.test.ts`, and the five new files. `next build` exits 0.

Manual checks the commands cannot see, on a 390px viewport against `pnpm dev` if a database is configured. If the database is not configured, say so and do not claim the clicks were verified:

- Open a story, open the mobile drawer, Hero tab, Companions card. Bonds and Journal are both tappable. The journal empty line is visible. Nothing horizontal scrolls the page.
- Settings, Challenge, tap Hard. Reload the story. The sheet still shows Hard.
- A combat narration that includes `AC` and `HP` in the existing `Name (AC n, HP n/n)` shape shows the combat card and four action buttons at 44px. Continue on a boss banner returns to the story without a full-screen blackout.
- A loot event renders inside the log. A level-up event renders the in-flow card. Closing it leaves the log where it was. The URL is still `/game/...`.
- Signed-out `/admin/margins` redirects to `/login`. A non-admin redirects to `/`. An admin sees the month and, when the ledger is empty, the empty line.
- `/` and `/pricing` still do not contain the word mature. The difficulty picker does not contain it.

## Spec coverage

| Requirement | Task |
|---|---|
| Persistent traits and voice cues | Task 1 |
| Affection and trust meters in the drawer | Task 2 |
| Loyalty, jealousy, rivalry, confession cues in `buildDmSystemPrompt` | Tasks 1 and 2 |
| Relationship journal inside the companions drawer | Task 2 |
| Mobile combat cards, HP, AC, status, 44px, boss banner under 15 seconds | Task 6 |
| Server dice breakdown with advantage | Task 5 |
| Difficulty story, standard, hard in settings and on the lobby | Task 4 |
| Defeat does not brick the save | Tasks 3 and 4 |
| Level-up and loot in the story column | Task 6 |
| `tests/game/combat-balance.test.ts` | Task 6 |
| `/admin/margins` from the ledger and the audit log | Tasks 7 and 8 |
| Breakdown by tier, content mode, and affiliate vs organic | Tasks 7 and 8 |
| Negative-margin banner | Task 8 |
| Cleanup of stale anonymous sessions and old anonymous audit rows | Task 9 |
| No new paid service, no migration, copy-lint stays green | Global constraints, Tasks 4 and 8 |

## Implementer note

Do all three batches in one pass. Commit once per batch. Do not add a migration in a follow-up commit because a field did not fit. The jsonb merge in `parseStoryMemory` is the storage format.

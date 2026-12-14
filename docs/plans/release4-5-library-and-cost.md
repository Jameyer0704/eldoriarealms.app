# Release 4 and 5 — Library and Cost Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the DM a typed library of at least 500 items, 40 new NPCs, 24 quest lines, and 36 powers, and inject at most eight of those rows per turn. Then cut a PG-13 turn toward about **$0.012** by caching a stable narration prefix and moving the existing memory update onto Llama 3.1 8B, without a second model call and without a thinner narration.

**Architecture:** Release 4 adds `lib/content/items.ts`, `lib/content/npcs.ts`, `lib/content/quests.ts`, and `lib/content/powers.ts`. Held ids live in the existing `story_memory` JSON (`heldItemIds`, `knownPowerIds`, `activeQuestId`). `selectLibraryRows` picks at most eight catalog rows from those ids plus the people already in the scene. The narration prompt gets one short block. Grants come back as ids inside the memory updater's existing JSON. Unknown ids are dropped. The bag still writes a row through the existing `inventory` table. No new column. Release 5 splits `buildDmSystemPrompt` into a byte-stable prefix and a volatile tail, points `updateStoryMemoryFromTurn` at `DEFAULT_SUMMARY_FALLBACK_MODEL`, and logs cache reads. Narration stays on Grok 4.20 for the public path.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Quiet Court tokens in `app/globals.css` (`--dur-court`, already `0ms` under `prefers-reduced-motion`), Vitest node environment (`tests/**/*.test.ts` only). Verified against `origin/main` at `3e90c29` (`Release 2 hero creation and Release 3 places (#88)`).

This document is the implementation spec. Landing it does not add product code. The implementation PR does that.

Before editing `app/actions/game-engine-actions.ts` or `lib/ai/story-memory-updater.ts`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. Do not add `"use client"` to a server action file.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Visual QA viewports are **390×844** and **1280×800**. Every new control is at least 44×44 (`min-h-11`, and `min-w-11` when icon-only). Inputs stay at least 16px. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove it. Do not add `maximumScale`, `userScalable: false`, `whitespace-nowrap` on a wrapping label, or `min-w-[640px]`.
- Sheets you touch keep `overflow-x-hidden`. Do not add a second `position: fixed` composer. The play shell already uses `h-[var(--app-height,100dvh)]`.
- One filled action per sheet. On the bag, the codex, the quest sheet, and the powers sheet, that action is **Close** if the sheet was opened from the drawer. Equip, mark, and use stay outline buttons.
- Audience is women 18–25. That is a design constraint, not a headline. Do not write an age range or "for women" on any surface.
- Mature Mode is the existing opt-in for a signed-in player who has confirmed they are 18 or older. Never name it, and never use the contiguous substrings `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, in `lib/content/items.ts`, `lib/content/npcs.ts`, `lib/content/quests.ts`, `lib/content/powers.ts`, `lib/game/library-retrieve.ts`, `components/hud/inventory-panel.tsx`, `components/game/library-codex.tsx`, `components/game/quest-sheet.tsx`, or `components/game/power-sheet.tsx`. Item, quest, and power copy stays PG-13 even when the scene around it is not. Sexual content is not stored as catalog copy. A name from the catalog may appear on a shared card.
- No new paid service. No new npm dependency. No new SQL file. No new column. No new `generateText` / `streamText` call. The memory update is the call that already runs after narration. Do not add a retrieval model, an embedding call, or a reranker.
- No pay-to-win. No loot box, no paid chest, no random drop that costs money, no item that grants turns, credits, or a stat the free player cannot also earn in play. Powers spend a story cost (a rest, a promise, a held item id), never a purchase. Nothing romantic or explicit sits behind a payment.
- Do not put prompt text, a sensory line, a mechanical line, `lookVibe`, or `formatAppearance` on an image or in an `alt`. `alt` stays the entry's name.
- Fiction limits in `lib/ai/fiction-limits.ts` stay the gate for names the player types. Catalog names are authored. No minors. No real people.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts`. The verification command is `pnpm typecheck && pnpm test && pnpm build`.
- Writing bar: every name is specific. Each entry has one sensory detail and one consequence. No shared first sentence. No "A mystical sword of power." No lorem and no unfinished notes. The catalog is typed TS, not rows inserted at runtime.
- Motion is three moments only: an item name arriving in the bag, the bond word changing, a quest objective marking done. Duration is `var(--dur-court)`. Under reduced motion that variable is already `0ms`. Do not add an animation library. Do not loop the motion.

## Token budget (merge blocker)

Counts are characters in the system prompt, divided by 4 for a planning estimate. They are not a production trace. A PG-13 turn is still 1.7 narration calls on Grok 4.20 plus the one memory call. Do not add a third call.

| Block | Cap | About | Versus Release 3 |
| --- | --- | --- | --- |
| Narration input, Release 3 | 8,350 tokens / call | one place packet | baseline |
| Library block `formatLibraryForPrompt` | **≤ 1,600 characters**, ≤ 8 rows | **≤ 400 tokens** | the only new narration text |
| **Release 4 narration input** | **≤ 8,670 tokens / call** | about **$0.024** / PG-13 turn | about +320 tokens |
| Stable prefix after Release 5 | about 4,000 tokens, byte-stable per mode | cached at **$0.20 / 1M** | rules, style, choice contract, tag contract |
| Volatile tail after Release 5 | about 4,670 tokens | fresh at **$1.25 / 1M** | memory, place, party, library, last stake |
| Memory call | ≤ 700 output tokens, same as today | Llama 3.1 8B at **$0.05 / $0.08 per 1M** | the same call, cheaper model |
| **Release 5 PG-13 turn** | **≤ $0.014** calculated | planning target **$0.012** | about half of today's $0.023 |

Stuffing all 500 items into the prompt is about +$0.043 per turn and fails the gate even if the prose is good. If the library block exceeds 1,600 characters, shorten sensory and mechanical lines. Do not raise the cap. Do not move public narration onto the opt-in model.

Cached input price used by the cost test is **$0.20 per 1M**, the roadmap figure for a Grok cache hit. Fresh Grok input stays `$1.25 / 1M` from `XAI_INPUT_USD_PER_MILLION`. Output stays `$2.50 / 1M`. Do not invent a second cache product.

## What this plan does not do

- No new image per item. No call to `/api/generate-scene` or `/api/generate-portrait` from the bag, the codex, the quest sheet, or the powers sheet.
- No prompt-cache work inside Release 4 tasks. Release 5 starts only after the library block's text is frozen.
- No cheaper narration model for the public path. Opt-in narration stays on its current model. Release 5 still moves **both** paths' memory update to Llama when the JSON fixture parses.
- No guest play. Spend routes already require a signed-in session. Do not open a library route that calls a model.
- No second meter beside affection. The codex shows one bond word: Strangers, Warm, Close, Devoted. The numbers stay in memory and in the prompt.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/content/library.ts` | Create | Shared `LibraryKind`, `LibraryRow`, `formatLibraryRow`, banned-substring helper used by tests. |
| `lib/content/items.ts` | Create | ≥ 500 items. The existing 58 canonical ids are adapted, not rewritten. |
| `lib/content/npcs.ts` | Create | 40 NPCs beyond `ELDORIA_NPC_CAST`. |
| `lib/content/quests.ts` | Create | 24 quest lines, 3 objectives each. |
| `lib/content/powers.ts` | Create | 36 powers, each with a cost and a consequence. |
| `lib/game/library-retrieve.ts` | Create | `selectLibraryRows`, `formatLibraryForPrompt`. |
| `lib/game/story-memory.ts` | Modify | Optional `heldItemIds`, `knownPowerIds`, `activeQuestId`. Parse, cap, drop unknown ids. |
| `lib/ai/dm-context.ts` | Modify | Append the library block inside the volatile tail. Release 5 splits prefix and tail. |
| `lib/ai/story-memory-updater.ts` | Modify | Accept grant ids and quest marks. Release 5 routes the call to Llama. |
| `lib/ai/provider.ts` | Modify | `resolveMemoryRoute()` returns the Llama OpenRouter model, else the current utility route. |
| `lib/game/content/items.ts` | Do not rewrite prose | Still the mechanical source for the original 58. `lib/content/items.ts` reads it. |
| `app/actions/inventory-actions.ts` | Modify | `grantLibraryItem` inserts one existing-shaped inventory row. |
| `app/actions/game-engine-actions.ts` | Modify | After memory merge, apply grants. Log `cachedTokens` on the narration call. |
| `components/hud/inventory-panel.tsx` | Modify | 44px rows, sensory line, arrive motion. |
| `components/game/library-codex.tsx` | Create | NPC list, bond word, no second meter. |
| `components/game/quest-sheet.tsx` | Create | Active quest, three objectives, done motion. |
| `components/game/power-sheet.tsx` | Create | Known powers, cost, consequence. |
| `components/game/mobile-drawer-content.tsx` | Modify | Drawer tabs reach bag, codex, quests, powers. No new route. |
| `app/globals.css` | Modify | Three motion classes. They inherit `--dur-court`. |
| `lib/billing/turn-cost.ts` | Create | `pg13TurnUsd` for the Release 5 gate. |
| `tests/game/library-catalog.test.ts` | Create | Counts, unique names, unique ledes, banned substrings, PG-13 item copy. |
| `tests/game/library-retrieve.test.ts` | Create | Eight-row cap, cited ids only, 1,600 character cap. |
| `tests/game/library-grants.test.ts` | Create | Unknown ids dropped. Known id round-trips. |
| `tests/game/library-markup.test.ts` | Create | 44px, no banned substrings, reduced-motion classes. |
| `tests/ai/prompt-cache.test.ts` | Create | Two turns share one prefix hash. Tail changes. Cost ≤ $0.014. |
| `tests/ai/memory-route.test.ts` | Create | Memory route is Llama. Fixture JSON still parses. |
| `tests/lib/copy-lint.test.ts` | Modify | The four content files and the four UI files stay on the banned list. |

Do not edit `scripts/`, `vitest.config.ts`, `lib/billing/plans.ts`, `lib/game/hero-card.ts`, or `app/game/[sessionId]/page.tsx`. Do not add a `/library` marketing route.

## Locked types

```ts
export type LibraryKind = "item" | "npc" | "quest" | "power"

export interface LibraryRow {
  kind: LibraryKind
  id: string
  name: string
  /** One sensory sentence. Unique across the whole catalog. ≤ 90 characters. */
  sensory: string
  /** One mechanical sentence. ≤ 80 characters. Not a price. */
  mechanical: string
}

export interface LibraryItem extends LibraryRow {
  kind: "item"
  /** Region id from lib/content/places.ts, or "canonical" for the original 58. */
  regionId: string
  itemType: "weapon" | "armor" | "gear" | "supply" | "keepsake" | "relic"
}

export interface LibraryNpc extends LibraryRow {
  kind: "npc"
  regionId: string
  /** Same id the bond map uses. Equals `id`. */
  bondId: string
  voice: string
  want: string
  gender: "woman" | "man" | "enby"
}

export interface LibraryQuestObjective {
  id: string
  text: string
}

export interface LibraryQuest extends LibraryRow {
  kind: "quest"
  regionId: string
  objectives: [LibraryQuestObjective, LibraryQuestObjective, LibraryQuestObjective]
}

export interface LibraryPower extends LibraryRow {
  kind: "power"
  regionId: string
  /** A rest, a promise, or a held item id. Never a coin price. */
  cost: string
  /** What the scene loses or gains. */
  consequence: string
}
```

`formatLibraryRow` prints one line:

`{kind}:{id} | {name} | {sensory} | {mechanical}`

No newlines inside a row. The block header is exactly `### Library` and one instruction line: `Use only these rows. Do not invent a second item with a listed id.`

## Retrieval

`selectLibraryRows` in `lib/game/library-retrieve.ts` takes:

```ts
selectLibraryRows(input: {
  heldItemIds: readonly string[]
  knownPowerIds: readonly string[]
  activeQuestId: string | null
  presentNpcIds: readonly string[]
}): LibraryRow[]
```

Order, then stop at 8. Do not pad with unrelated catalog rows.

1. Held items, last id first, at most 3. Skip ids that are not in `ITEMS`.
2. Present NPCs that exist in `NPCS` or in `ELDORIA_NPC_CAST`, at most 2. A cast NPC becomes a row from `libraryNpcFromCast`. Do not invent a sensory line at call time. The adapter uses the cast `want` as mechanical and a fixed sensory field stored beside the cast id in `lib/content/npcs.ts` (`CAST_SENSORY`).
3. The active quest, one row. `mechanical` is the first objective whose id is not in `doneObjectiveIds`. If every objective is done, skip the quest.
4. Known powers, at most 2.

If steps 1–4 yield fewer than 8, stop. Empty memory yields an empty block, not a sample of the catalog.

`formatLibraryForPrompt` joins the rows with newlines. If the string would pass 1,600 characters, drop rows from the end until it fits. Never drop in a way that leaves a partial line.

A test fixture whose memory cites `lantern_bullseye`, `potion_of_healing`, `not_a_real_id`, and `kael_rivervale` returns the two canonical items and Kael, and drops `not_a_real_id`. It returns no other row.

## Memory and grants

Add to `StoryMemory`, all optional so old saves still parse:

```ts
heldItemIds?: string[]
knownPowerIds?: string[]
activeQuestId?: string
doneObjectiveIds?: string[]
```

Caps on parse: 24 held items, 12 powers, 24 done objectives, one active quest id. Drop ids that fail `/^[a-z0-9_]+$/` or that are not in the matching catalog. `activeQuestId` becomes absent when the id is unknown.

Extend `memoryUpdateSchema` with optional fields, not a new call:

```ts
grants: z.array(z.object({
  kind: z.enum(["item", "power"]),
  id: z.string(),
})).max(2).optional()
questMarks: z.array(z.object({
  questId: z.string(),
  objectiveId: z.string(),
  done: z.boolean(),
})).max(3).optional()
```

`mergeMemory` appends a grant only when `libraryRow(kind, id)` exists. It sets `activeQuestId` only when `questId` is in `QUESTS`. It appends `doneObjectiveIds` only when that objective belongs to that quest. Bond deltas stay the existing `npcs` and `companions` arrays. Do not add a second affection field.

After a successful merge, `applyLibraryGrants` in `app/actions/game-engine-actions.ts` calls the existing inventory insert once per new item id that is not already in `heldItemIds` before the merge. The row uses `item_name` = catalog name, `item_type` = item type, `description` = sensory, `quantity` = 1, `is_equipped` = false. Do not put the mechanical line in a column that the UI renders on top of an image. Powers are not inventory rows. They live only in `knownPowerIds`.

The narration tag `[ITEM_GAINED]` still parses for the old combat path. If its name matches a catalog name, map it to that id and run the same grant. If it matches nothing, drop it. Do not create a free-typed item the library does not know.

## Catalog contract

The implementation writes every row. This plan does not paste 500 paragraphs. A row that is a placeholder, a repeated lede, or shorter than the caps below fails `tests/game/library-catalog.test.ts`.

**Items, 500 minimum, counting the original 58.**

- Adapt all 58 records in `lib/game/content/items.ts` through `libraryItemFromCanonical`. `id` stays the canonical id. `regionId` is `"canonical"`. `sensory` is the first sentence of the existing description, trimmed to 90 characters without cutting a word in the middle if it already fits. If the first sentence is over 90, write a new sensory sentence in the adapter map `CANONICAL_SENSORY` rather than slicing mid-thought. `mechanical` is the damage or armor line when one exists, otherwise `weight {n} lb`.
- Add **442** new items in `lib/content/items.ts`, split by region so a reader can tell where a thing belongs:

| Region id | New items |
| --- | --- |
| rivervale | 63 |
| llerivalen | 63 |
| silvergale | 63 |
| frosthold | 63 |
| emberforge | 63 |
| silkwood | 63 |
| ashbound_marches | 64 |

- Ids look like `rivervale_cider_token`. Names are unique across all 500. Sensory first sentences are unique across items, NPCs, quests, and powers. No two entries share a first six words.
- Kinds inside each region: about 9 weapons or armor, 18 gear, 18 supply, 12 keepsakes, the rest relics. Relics are story objects (a slate, a mask, a cooled hook). They do not raise a stat the player paid for.
- Kit ids from Release 2 (`lantern_bullseye`, `healers_kit`, and the other canonical ids `kitItems` already returns) still resolve. Do not rename them.

**NPCs, 40 new, plus the existing 10.**

`lib/content/npcs.ts` exports `NPCS` length 40 and `CAST_SENSORY` with one sensory sentence per id in `ELDORIA_NPC_CAST`. Each new NPC has `voice` (≤ 12 words), `want` (one sentence), `bondId` equal to `id`, and a region. Counts by region id, in this order: rivervale 6, llerivalen 6, silvergale 6, frosthold 6, emberforge 6, silkwood 5, ashbound_marches 5 (40). Do not duplicate `kael_rivervale` or any cast id. Secrets from `npc-cast.ts` stay out of `sensory` and `mechanical`. The public codex shows name, voice, and the bond word. It does not show `secret`.

**Quests, 24 lines, 3 objectives each.**

Three quests in each of the seven regions is 21. Add three that start in rivervale and name a second region in the third objective only (`hollow_names`, `tide_letter`, `march_horn`). `main_hollow_crown` in the empty memory stays. New quest ids do not reuse it. Objective text is a concrete action ("Read the slate the wind has not scoured"), not "Continue the quest". The prompt row's `mechanical` is only the current undone objective, so three objectives do not cost three rows.

**Powers, 36.**

Five in each region is 35. The thirty-sixth id is `hollow_crown_listen` with region `llerivalen`, cost "one open promise", consequence "the next name you hear is the one the crown tried to drink". Every power's `cost` is one of: `a short rest`, `a long rest`, `an open promise`, or `spend {itemId}` where `{itemId}` is a real catalog id. `mechanical` repeats the cost. `consequence` is the story result, ≤ 80 characters. No power grants gold, XP, or a combat bonus the class table does not already have. Class features in `mechanics.classFeatures` stay the 5e block. Powers are scene permissions, not a second character sheet.

## UI at 390px

The mobile drawer in `components/game/mobile-drawer-content.tsx` already has character, inventory, party, and tools. Do not add a fifth top-level route.

- Inventory tab renders `InventoryPanel`. Each row is `min-h-11`, name in `text-base`, sensory in `text-sm text-muted-foreground` under the name, `break-words`, no `overflow-x-auto`. A newly granted id gets `className="library-arrive"` for one paint. The class removes itself after `animationend`.
- Party tab renders the existing party list plus `LibraryCodex` for NPCs whose ids are in memory. Bond word from affection: below 2 Strangers, 2–4 Warm, 5–7 Close, 8+ Devoted. The word sits in a `span` that gets `bond-swap` when the word changes. Do not render the affection number beside it.
- Tools tab stacks `QuestSheet` then `PowerSheet`. Quest objectives are `min-h-11` rows. The done row gets `quest-done` once. Powers show name, cost, and consequence as text. Use is an outline button that sends the existing composer text `I use {name}` only when the cost's item is held or the cost is a rest. It does not call the model by itself.

Desktop keeps the same panels inside the existing right-hand inventory and tools slots in `components/game-board.tsx`. No new page.

```css
.library-arrive { animation: library-arrive var(--dur-court) var(--ease-court); }
.bond-swap { animation: bond-swap var(--dur-court) var(--ease-court); }
.quest-done { animation: quest-done var(--dur-court) var(--ease-court); }
@keyframes library-arrive { from { opacity: 0; } to { opacity: 1; } }
@keyframes bond-swap { from { opacity: 0.4; } to { opacity: 1; } }
@keyframes quest-done { from { opacity: 0.4; } to { opacity: 1; } }
```

`prefers-reduced-motion: reduce` already sets `--dur-court: 0ms` on `:root`. Do not add a second override that re-enables these animations. Do not use `transition` on the story column.

## Release 5 — prefix and memory model

`buildDmSystemPrompt` becomes:

```ts
export function buildDmStablePrefix(mature: boolean): string
export function buildDmVolatileTail(input: DmContextInput): string
export function buildDmSystemPrompt(input: DmContextInput): string {
  return `${buildDmStablePrefix(input.mature)}\n\n${buildDmVolatileTail(input)}`
}
```

**Stable prefix, identical for two turns of the same `mature` flag.** Include, in this order: the opening "You are the Dungeon Master" sentence, `buildContentGuidelines(mature)`, `buildNarrationStyleGuide` for that flag with the default craft only, the choice-chip contract, and the combat-tag contract. Do not include location, memory, party, library, session name, identity, difficulty, pacing, pinned facts, last stake, romance-eligible names, or the clock. Do not interpolate `Date`, `Math.random`, or `memoryBudget`.

**Volatile tail.** Everything else that `buildDmSystemPrompt` returns today, plus `formatLibraryForPrompt`. The library block sits after the place bible and before companions.

A test builds two `DmContextInput` values that differ in `location`, `heldItemIds`, and `lastChoice`, with the same `mature: false`. `buildDmStablePrefix(false)` is one string. SHA-256 of that string matches. The two tails differ. The same test with `mature: true` hashes a second prefix and asserts it is not equal to the false prefix.

**Memory route.** Add `resolveMemoryRoute()` in `lib/ai/provider.ts`. When `hasOpenRouter()` is true, return `openRouterRoute(DEFAULT_SUMMARY_FALLBACK_MODEL)` (`meta-llama/llama-3.1-8b-instruct`). When it is false, return today's `resolveUtilityRoute()`. `updateStoryMemoryFromTurn` calls `resolveMemoryRoute` instead of `resolveUtilityRoute`. Keep `maxOutputTokens: 700`.

Ship the swap only if a fixture in `tests/ai/memory-route.test.ts` parses. The fixture is a canned Llama-shaped JSON string passed through `mergeMemory`, not a live HTTP call. It must preserve thread ids, promise ids, affection numbers, and item grant ids from a paired Grok-shaped fixture. If you add a live call and it fails to parse twice, revert `updateStoryMemoryFromTurn` to `resolveUtilityRoute` and leave a comment in the test naming the failure. Do not ship a swap that drops item ids.

**Cache log.** On the narration `generateText` / `streamText` result, read `usage`. If the SDK exposes `cachedInputTokens` or `inputTokenDetails.cacheReadTokens`, write that number on the existing attempt record as `cachedTokens`. If the field is absent, store `0` and do not throw. The release is done when a unit test of the usage mapper returns a non-zero `cachedTokens` for a fixture usage object `{ inputTokens: 8670, cachedInputTokens: 4000 }`, and a second test documents that a missing field maps to `0`. Do not block CI on a live cache hit. The prefix hash is the stability proof. The mapper is the logging proof.

**Cost.** `pg13TurnUsd` in `lib/billing/turn-cost.ts`:

```ts
export function pg13TurnUsd(input: {
  cachedInputTokens: number
  freshInputTokens: number
  outputTokens: number
  calls: number
  memoryInputTokens: number
  memoryOutputTokens: number
}): number
```

Narration: `(cached/1e6)*0.20 + (fresh/1e6)*1.25 + (output/1e6)*2.50`, times `calls`. Memory: `(memoryInput/1e6)*0.05 + (memoryOutput/1e6)*0.08`. The acceptance fixture uses cached 4000, fresh 4670, output 200, calls 1.7, memory input 3000, memory output 400. Expect the result to be **≤ 0.014** and **≥ 0.010** so a zeroed formula cannot pass. Planning target is 0.012. Do not change `lib/billing/plans.ts` prices in this release.

Output caps stay the engine's 320 / 360. Do not raise them.

## Copy and safety checks

`tests/lib/copy-lint.test.ts` gains the eight paths in the file map's content and UI rows. Public pages, SEO, share cards, billing, and email stay on their existing lists. The catalog is not a public page. Even so, the banned substrings apply, because a sensory line can be copied onto a keepsake card.

Grep the new UI for `lookVibe`, `formatAppearance`, and `sensory` rendered inside an `alt` or an `<img`. Sensory is body text under the name only.

## Acceptance

Release 4 merges only when all of these are true:

- `ITEMS.length >= 500`, `NPCS.length === 40`, `QUESTS.length === 24`, `POWERS.length === 36`.
- Every quest has three objectives. Every power has a non-empty `cost` and `consequence`.
- The uniqueness test fails on a duplicate name, a duplicate sensory string, an empty field, a banned substring, or a sensory line over 90 characters.
- The retrieval test for two known item ids and one known NPC id returns those three rows and no fourth.
- `formatLibraryForPrompt` of eight long rows is still ≤ 1,600 characters, and a ninth cited id never appears.
- A grant of a known item id is in `heldItemIds` after merge and produces one inventory row. A grant of `not_a_real_id` does not.
- Reload uses the same `story_memory`. The next prompt does not invent a different name for that id.
- At 390px the bag, codex, quest, and power rows are `min-h-11`, inputs stay 16px, and the drawer does not scroll sideways.
- The three motions use `--dur-court` and are not loops.
- Narration input on the gate fixture is ≤ 8,670 tokens by `Math.ceil(prompt.length / 4)`.

Release 5 merges only when all of these are also true:

- Two turns with the same `mature` flag share one prefix hash, and the tails differ.
- The memory route fixture keeps thread ids, promise ids, affection, and item ids.
- `pg13TurnUsd` on the fixture above is ≤ 0.014.
- A read of the prefix shows the choice lanes (`risk:`, `heart:`, `wit:`) and the consequence instruction still live in the prompt the model sees (prefix plus tail). If the split drops them, the prefix is wrong and the release does not merge.
- No new `generateText` was added. `tests/game/hero-persist-source.test.ts` style source checks cover `library-retrieve.ts` and the new sheets.

## Tasks

### Task 1: Catalog types and the original 58

**Files:** `lib/content/library.ts`, `lib/content/items.ts` (adapter only), `tests/game/library-catalog.test.ts`

- [ ] Write the failing count test for `libraryItemFromCanonical` covering all 58 canonical ids, unique ids, and sensory ≤ 90.
- [ ] Implement the types and the adapter. Do not add the 442 new items in this task.
- [ ] Run `pnpm exec vitest run tests/game/library-catalog.test.ts`.
- [ ] Commit `feat: type the library and adapt the canonical items`.

### Task 2: Write the 442 items, 40 NPCs, 24 quests, and 36 powers

**Files:** `lib/content/items.ts`, `lib/content/npcs.ts`, `lib/content/quests.ts`, `lib/content/powers.ts`, `tests/game/library-catalog.test.ts`

- [ ] Extend the test to the minimum counts, unique sensory first-six-words, banned substrings, quest arity, and power costs.
- [ ] Write every row to the contract above. No shared opening. No placeholder.
- [ ] Run the catalog test and `pnpm exec eslint --quiet lib/content`.
- [ ] Commit `feat: add the library catalog`.

### Task 3: Retrieval and the prompt block

**Files:** `lib/game/library-retrieve.ts`, `lib/game/story-memory.ts`, `lib/ai/dm-context.ts`, `tests/game/library-retrieve.test.ts`, `tests/game/release2-3-gate.test.ts` (add the 8,670 assertion beside the existing 8,350 one, on a prompt that includes an eight-row block)

- [ ] Failing test: two items and one NPC, unknown id dropped, block ≤ 1,600 characters, eight-row maximum.
- [ ] Implement `selectLibraryRows` and `formatLibraryForPrompt`. Parse the new memory fields.
- [ ] Append the block in the tail position described above. Do not put it in the stable prefix. The prefix split can land in Task 6. Until then, appending inside `buildDmSystemPrompt` is enough.
- [ ] Run the retrieve test and the gate test.
- [ ] Commit `feat: inject at most eight library rows`.

### Task 4: Grants through the existing memory call

**Files:** `lib/ai/story-memory-updater.ts`, `app/actions/inventory-actions.ts`, `app/actions/game-engine-actions.ts`, `tests/game/library-grants.test.ts`

- [ ] Failing test: known item id lands in `heldItemIds`. `not_a_real_id` does not. A quest mark completes only a real objective id.
- [ ] Extend the schema and `mergeMemory`. Insert inventory rows for new item ids only.
- [ ] Assert `story-memory-updater.ts` still contains a single `generateText`.
- [ ] Run the grants test.
- [ ] Commit `feat: record library grants on the memory update`.

### Task 5: Bag, codex, quests, and powers at 390px

**Files:** `components/hud/inventory-panel.tsx`, `components/game/library-codex.tsx`, `components/game/quest-sheet.tsx`, `components/game/power-sheet.tsx`, `components/game/mobile-drawer-content.tsx`, `components/game-board.tsx`, `app/globals.css`, `tests/game/library-markup.test.ts`, `tests/lib/copy-lint.test.ts`

- [ ] Failing markup test: `min-h-11`, `library-arrive`, `bond-swap`, `quest-done`, no banned substring, sensory not used as `alt`.
- [ ] Build the panels. Wire them into the drawer that already exists.
- [ ] Add the three keyframes. Do not set a duration other than `var(--dur-court)`.
- [ ] Run the markup test and copy-lint.
- [ ] Commit `feat: show the library in the play drawer`.

### Task 6: Stable prefix

**Files:** `lib/ai/dm-context.ts`, `tests/ai/prompt-cache.test.ts`

- [ ] Failing hash test for two tails and one prefix per mode.
- [ ] Split the prompt. Move the library block into the tail.
- [ ] Assert the joined prompt still contains `risk:`, `heart:`, and `wit:`.
- [ ] Run the cache test and `tests/ai/dm-context.test.ts`.
- [ ] Commit `feat: split the narration prompt into a stable prefix`.

### Task 7: Llama memory route and the cost gate

**Files:** `lib/ai/provider.ts`, `lib/ai/story-memory-updater.ts`, `lib/billing/turn-cost.ts`, `app/actions/game-engine-actions.ts`, `tests/ai/memory-route.test.ts`, `tests/ai/prompt-cache.test.ts`

- [ ] Failing tests for the route id, the fixture merge, the usage mapper, and `pg13TurnUsd` ≤ 0.014.
- [ ] Implement `resolveMemoryRoute`, `cachedTokens` mapping, and `pg13TurnUsd`.
- [ ] If the fixture cannot preserve item ids, keep Grok and say so in the test name. Do not weaken the assertion to empty arrays.
- [ ] Run `pnpm typecheck && pnpm test && pnpm build`.
- [ ] Commit `feat: price the memory update on Llama and log cache reads`.

### Task 8: Acceptance pass

- [ ] Re-read the acceptance lists. Fix any miss before the push.
- [ ] Confirm no file under `lib/content/` contains a banned substring.
- [ ] Confirm `selectLibraryRows` is not called with the full `ITEMS` array as the candidate list.
- [ ] One commit if anything changed: `test: lock the library and cost gates`.

## Playtest

On a signed-in campaign, at 390×844:

- The DM grants one catalog item. The bag shows that name, then the sensory line. Reload still shows it.
- The next turn's prompt, logged in the existing debug path or asserted by the unit test, contains that id once and does not list the other 499.
- The bond word changes once and does not animate again until the word changes.
- Marking an objective done runs once.
- With Reduce Motion on, those three changes still update the text and do not animate.
- A signed-out request still never reaches `generateText`.

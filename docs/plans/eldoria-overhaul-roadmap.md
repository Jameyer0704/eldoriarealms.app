# Eldoria overhaul — roadmap

Parent research: `docs/plans/eldoria-overhaul-research.md`. Release 1's build spec is `docs/plans/wave25-platform-redesign-auth-gate.md`.

Five large releases. One batch each, because production deploys are capped. Quality is the gate, not the calendar. A release that would need a shallow version of a second system ships the smaller set instead.

Public surfaces stay an elegant fantasy RPG. Heat past PG-13 stays inside the existing opt-in mode for a signed-in player who has confirmed they are 18 or older, and that mode is never named on public, SEO, share, billing, or email copy. No minors in sexual content. No real people. No deceptive patterns: no fake scarcity, no confirmshaming, no streak-loss threats. No new paid service. No new per-turn model call. No SQL unless a release proves `story_memory` cannot hold the state. Static content lives in `lib/content/` (the road to it starts from today's `lib/game/content/`).

## Quality bar (every release)

A system is done when a stranger can play it without an explanation, the writing could be read aloud, and the tests plus the checklists below pass. Prefer one finished system to three sketched ones.

- **Writing.** Names, items, places, and quests are specific. Each has a sensory detail and a consequence. No shared opening sentence. No "A mystical sword of power." No placeholder, lorem, or "TODO."
- **Consistency.** One accent, one type pairing, one primary action per screen, one name for a mechanic. A bond is a word (Strangers, Warm, Close, Devoted), not a second meter beside affection.
- **Motion.** One press state and the existing sheet ease (`--dur-court`, 200ms). `prefers-reduced-motion` sets the duration to 0. No extra animation library.
- **Access.** Targets at least 44×44 pt. Inputs at least 16 px. Visible focus. Buttons have accessible names. Text contrast meets WCAG 2.2 AA on the ink background. The story column is readable at 390 px without horizontal scroll.
- **Safety.** Public files pass `tests/lib/copy-lint.test.ts`. Return-card text passes `quoteShareState`. Prompt text never sits on an image.
- **Cost.** The release's token cap below is a merge blocker. A feature that needs a new `generateText` per turn is out of that release.

## Cost and tokens

Figures are planning estimates from `lib/billing/cost.ts` and the research note, not production traces. "PG-13 turn" means 1.7 narration calls on Grok 4.20 plus one memory call. Images are extra and unchanged (~$0.03).

| Release | Narration input tokens / call | Memory call | PG-13 $ / turn | Versus today ($0.023) |
| --- | --- | --- | --- | --- |
| Today | 8,000 fresh | Grok, ~3,000 in / ~400 out, ~$0.0048 | **$0.023** | — |
| R1 Court, gate, thread | 8,150 fresh | same | **$0.023** | + about $0.0003 |
| R2 Hero | 8,150 fresh (hero card replaces the longer look line) | same | **$0.023** | flat |
| R3 Places | 8,350 fresh (one sub-area, never the whole atlas) | same | **$0.024** | + about $0.0004 |
| R4 Library | 8,670 fresh (at most 8 retrieved rows) | same | **$0.024** | + about $0.0007 more |
| R5 Thrift | 4,000 cached at $0.20/1M + ~4,670 fresh | Llama 3.1 8B, ~$0.0002 | **$0.012** | about half |

The forbidden alternative, stuffing all 500 items into the prompt, is about **+$0.043 per turn** and fails R4's cap. Opt-in narration stays on its current cheaper model (~$0.0078 per turn today, mostly because the memory call is still Grok). R5 brings that memory call down for both paths. We do not move the public narration onto the opt-in model to save money.

A free month of 360 turns (12 × 30) is about **$8.30** of text today and about **$4.30** after R5. A Hero month of 200 turns is about **$4.60** today and about **$2.40** after R5, before images.

## Release 1 — Court, gate, and the thread

**Spec:** `docs/plans/wave25-platform-redesign-auth-gate.md`.

**Systems (three):**

1. Quiet Court. Fraunces and Outfit, the rose-and-ink tokens, four primitives, one primary action on every listed surface.
2. Account gate. No new guest. Spend routes return 401 before the model. Play entry redirects to `/signup?next=`.
3. The thread. Each choice shows a lane (Risk, Heart, Wit) before the tap. The next scene's first sentence shows the consequence. The return card shows one open promise, or nothing if that line is not safe for a public page. One bond word for the person closest to the hero.

**Not in this release:** a bigger character creator, new regions, the 500-item library, prompt-cache splitting, a new model, streak-shame copy.

**Acceptance.** The wave 25 tasks are implemented. `pnpm typecheck && pnpm test && pnpm build` passes. Copy-lint passes. A signed-out call does not reach a model. The visual QA table and the playtest checklist in the wave 25 plan both pass at 390×844 and 1280×800. If any row fails, the release does not merge.

## Release 2 — The hero

**One system:** the character creator, done at a depth a reader would respect. Today's look axes stay. The new pass adds a voice, two personality traits, a fear, a desire, and a starting kit chosen from the **existing** 58 items. Romance pace uses the existing "Slow-burn tension" preset. It does not add a public control for explicit scenes.

The creator is a short sequence of steps inside one sheet, not a page of fifty dropdowns. Each option is a written line, not "Type A." The DM receives a hero card of at most 400 characters, and the old longer look paragraph is removed from that same prompt so the input token count does not rise.

**Not in this release:** new items, new regions, cache work.

**Acceptance.**

- A new hero can be made on a phone without a horizontal scroll, with 16 px inputs and 44 px choices, and the only filled button on each step is Next or Begin.
- The hero card round-trips through `story_memory` or the existing character-meta blob. No new column.
- A unit test locks the card at ≤ 400 characters and locks that `buildDmSystemPrompt` no longer also includes the retired full look block.
- Fiction-limit tests still reject a minor or a real person in a name or a description.
- Playtest: two different kits produce two different opening sentences. The unused options are not in the prompt.

**Playtest and visual QA.** 390×844 and 1280×800. Step indicator, back, and the primary action. Reduced motion. VoiceOver can read the selected trait. No banned substring on the creator if it is reachable before sign-in. After Release 1, the creator is behind the account gate, so it is an in-game surface. Even so, do not put the opt-in mode's name on step one.

**Cost.** Flat versus Release 1. Cap: narration input ≤ 8,150 tokens per call on a fresh hero.

## Release 3 — Places

**One system:** the seven regions, each with three sub-areas. Twenty-one places. Each place has 80–120 words of lore, one hook, one encounter, and the people who belong there in a sentence each. Hand-written. Varied. No two rooms open with the same image.

`formatWorldBibleForPrompt` always receives one place id. The full atlas is never the prompt. An unknown location falls back to Rivervale's first sub-area, not to the all-regions dump.

**Not in this release:** the 500 items, a new NPC relationship simulator, cache splitting.

**Acceptance.**

- 21 entries, each inside the word band, each with a unique first sentence. A test fails if any two ledes match or if any entry is under 80 words.
- A test fails if the prompt builder can emit more than one sub-area.
- Playing in Frosthold does not mention a Silkwood sub-area unless the hero traveled there (it is not in this turn's packet).
- Public world pages can name a place and its mood. They do not gain a second primary button.

**Cost.** Narration input ≤ 8,350 tokens per call. About **$0.024** per PG-13 turn.

## Release 4 — The library

**One system:** a typed static library the DM can grant and track. Target counts, all hand-edited by the build agent as data, not generated into the database:

| Kind | Minimum | File |
| --- | --- | --- |
| Items | 500, counting today's 58 | `lib/content/items.ts` |
| NPCs beyond today's 10 | 40, with a want, a voice, and a bond id | `lib/content/npcs.ts` |
| Quest lines | 24, each with 3 objectives | `lib/content/quests.ts` |
| Powers | 36, each with a cost and a consequence | `lib/content/powers.ts` |

Every entry has an id, a name, a sensory line, and a mechanical line. Items stay PG-13 even when the scene around them is not, so a name can appear on a shared card. Sexual content is not stored as item copy.

The turn injects at most **8** entries, chosen by compact ids already in `story_memory` (inventory, active quest, present NPCs, known powers). The model returns grants and bond deltas as ids in the existing structured tail. The memory updater's existing JSON call records them. No new call. Unknown ids are dropped.

Motion, and only these three: an item name fading into the bag, the bond word changing, a quest objective marking done. They use `--dur-court` and they do not run under reduced motion.

**Not in this release:** cache splitting, a new image per item, SQL rows for the catalog.

**Acceptance.**

- Counts meet the minimums. A uniqueness test fails on duplicate names, duplicate ledes, empty descriptions, or a banned substring in `lib/content/`.
- A retrieval test: a turn whose memory cites two item ids and one NPC id injects those three and no others.
- A prompt-size test: the injected block is ≤ 400 tokens.
- Playtest: the DM grants an item, the bag shows that name, a reload still shows it, and the next turn does not invent a different item with the same id.
- The three motions are visible once each, then they get out of the way. They are not a loop.

**Cost.** Narration input ≤ 8,670 tokens per call. About **$0.024** per PG-13 turn. A build that injects the full 500 fails this gate even if the prose is good.

## Release 5 — Thrift

**One system:** the same prose, at about half the text cost.

1. Split `buildDmSystemPrompt` into a stable prefix (rules, style, the choice contract) and a volatile tail (memory, party, place, action). The prefix is byte-stable across turns of the same mode so Grok's automatic cache can hit. Do not change the prefix when the hero walks into a new room.
2. Point the memory updater at `DEFAULT_SUMMARY_FALLBACK_MODEL` (Llama 3.1 8B). Keep the 700-token cap. If the JSON fails to parse twice in the test fixture, stay on Grok and do not ship the swap.
3. Log `cached_tokens` on the narration call. The release is not done until a second turn in a fixture shows a non-zero cache read, or the report explains why the provider returned zero and the prefix is still stable.
4. Leave narration output caps where they are (the engine's 320 / 360). Do not buy quality by doubling output tokens.

**Not in this release:** new content, a cheaper narration model for the public path, image changes.

**Acceptance.**

- A fixture of two turns shares an identical prefix string. A test hashes it.
- Parsed memory from the Llama fixture matches the Grok fixture on threads, promises, affection, and item ids.
- A blind read of ten narration pairs (prefix-split versus today's prompt, same tail) finds no pair where the split version drops the consequence sentence or the choice lanes. If it does, the prefix is wrong and the release does not merge.
- Measured or, if the key is absent in CI, calculated-from-logged-usage cost per PG-13 turn is ≤ **$0.014**. The planning target is **$0.012**.

**Cost.** About **$0.012** per PG-13 turn once the cache hits and the memory call is on Llama. About 4,000 cached input tokens plus 4,670 fresh input tokens per narration call, output tokens unchanged, memory tokens unchanged but at the Llama rate.

## Order

Release 1 merges first. Releases 2, 3, and 4 can be written as data-heavy plans only after Release 1's checklist is green, because they sit on Quiet Court and on the account gate. Release 5 is last: caching a prefix that Release 4 is still editing wastes the work. Do not combine two releases to "save a deploy." A combined release that fails the writing bar is a failed deploy either way.

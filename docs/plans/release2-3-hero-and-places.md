# Release 2 and 3 — Hero and Places Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the hero a reader would respect, then finish the twenty-one places, and fix two Release 1 layout bugs on the play screen. One hero card of at most 400 characters replaces the repeated look paragraph. One place packet replaces the all-region bible dump.

**Architecture:** Release 2 stores a typed `HeroSelection` on the existing `__char_meta:` JSON inside `players.conditions`. The same card is copied into `story_memory.lookVibe` (still a JSON field, cap raised from 320 to 400 characters). Release 3 adds `lib/content/places.ts`. `formatWorldBibleForPrompt` always receives the player's location string and emits exactly one place. Unknown locations fall back to Rivervale's first place, The Lantern Bridge. No new column, no new table, no new model call.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, existing Quiet Court tokens in `app/globals.css`, existing `PrimaryAction` and `DisclosureSheet`, Vitest node environment (`tests/**/*.test.ts` only). Verified against `origin/main` at `9b71fd6` (`Release 1: Quiet Court, account gate, and The Thread (#87)`).

This document is the implementation spec. Landing it does not add product code. The implementation PR does that.

Before editing `app/actions/character-actions.ts` or `app/actions/game-engine-actions.ts`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. Heed deprecation notices. Do not add `"use client"` to a server action file.

## Global Constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Visual QA viewports are **390×844** and **1280×800**. Every new control is at least 44×44 (`min-h-11`, and `min-w-11` when icon-only). Inputs stay at least 16px. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove it. Do not add `maximumScale`, `userScalable: false`, `whitespace-nowrap` on a label, or `min-w-[640px]`.
- Page shells that you touch keep `min-h-[100dvh]` and `overflow-x-hidden`. The play shell already uses `h-[var(--app-height,100dvh)]` and `.game-composer` already translates by `--ios-keyboard-offset`. Do not remove either. Do not add a second `position: fixed` composer.
- One filled action on each creator step. Its label is **Next** or, on the last step, **Begin**. Back, Randomize, and Shuffle are quiet text buttons, not `PrimaryAction`.
- Audience is women 18–25. That is a design constraint, not a headline. Do not write an age range or "for women" on any surface.
- Mature Mode is the existing opt-in for a signed-in player who has confirmed they are 18 or older. Never name it, and never use the contiguous substrings `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+`, in `lib/content/hero.ts`, `lib/content/places.ts`, `lib/game/prompt-hero-card.ts`, `components/character/hero-steps.tsx`, `components/marketing/lore-article.tsx`, or `components/game/approach-pills.tsx`. Do not add a heat slider, an explicit-scene toggle, or a public control for that mode. Romance on the creator is who the hero is drawn to, a PG-13 dynamic, and one of the existing pacing presets.
- No new paid service. No new npm dependency. No new SQL file. No new column. No new `generateText` / `streamText` call. Do not import a font that is not already loaded.
- Do not edit `lib/game/hero-card.ts`. That file is the PG-13 share image. The prompt card is a different function, `formatPromptHeroCard`, in `lib/game/prompt-hero-card.ts`.
- Do not put prompt text, `lookVibe`, `formatAppearance`, or `formatGender` on an image, card, or alt.
- Fiction limits in `lib/ai/fiction-limits.ts` stay the gate for a typed name. No minors in sexual content. No real people.
- No pay-to-win. The kit is starting gear from the existing item catalog. It does not grant turns, stats, or story beats for money. Nothing romantic or explicit sits behind a payment.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. Do not lower the thresholds in `vitest.config.ts`. The verification command is `pnpm typecheck && pnpm test && pnpm build`.
- Writing bar: every place name, kit line, fear, and backstory is specific. No shared first sentence. No "A mystical sword of power." No lorem and no unfinished notes. Items, places, and quests are not invented in the database. They are typed TS.

## Token budget (merge blocker)

Counts are characters in the system prompt, divided by 4 for a planning estimate. They are not a production trace. A PG-13 turn is still 1.7 narration calls on Grok 4.20 plus the existing memory call. Do not add a third call.

| Block | Cap | About | Versus Release 1 |
| --- | --- | --- | --- |
| Narration input, Release 1 | 8,150 tokens / call | today's fresh prompt | baseline |
| Prompt hero card | **≤ 400 characters**, once | ≤ 100 tokens | replaces three copies of the look |
| Removed `## HOW THE HERO LOOKS` | gone | was ~80 tokens | |
| Removed appearance clause inside `formatCharacterIdentityForPrompt` | gone | was ~50 tokens | the identity line keeps name, pronouns, and archetype title |
| Removed `Story look:` inside the party block | gone | was ~50 tokens | |
| **Release 2 narration input** | **≤ 8,150 tokens / call** | flat | the card is smaller than the three copies it replaces |
| Place packet `formatPlaceForPrompt` | **≤ 500 characters**, one place | ≤ 125 tokens | replaces the one-line region mood (~80 characters) |
| Full `formatWorldBibleForPrompt` | **≤ 900 characters** | ≤ 225 tokens | the mystery sentence stays; the all-region dump is deleted |
| **Release 3 narration input** | **≤ 8,350 tokens / call** | about **$0.024** / PG-13 turn | about +50 to +120 tokens versus Release 1, inside the roadmap's +200 |

The 80–120 word lore stays in `lib/content/places.ts` for the writing test and is **not** pasted into the prompt. The prompt gets mood, hook, anchor sentences, and one encounter spark.

If a change would push a fresh hero's system prompt over 8,150 tokens before places, or over 8,350 after places, cut the card or the place packet. Do not raise the cap. Do not "save" tokens by moving narration onto the opt-in model.

## What this plan does not do

- No 500-item library, no new NPC relationship simulator, no prompt-cache split, no model swap. Those are Releases 4 and 5.
- No new guest play. The creator stays behind the account gate from Release 1.
- No second primary button on `/world` or `/world/[slug]`.
- No new image prompt and no new call to `/api/generate-portrait` beyond the preview component that already exists. Begin does not wait on a portrait.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `components/game/game-header.tsx` | Modify | Tale name on its own row. Hit-point meter stays on the control row. |
| `components/game/approach-pills.tsx` | Modify | Five approach chips wrap. No horizontal scroll. |
| `lib/content/hero.ts` | Create | Voices, traits, fears, desires, backstories, kits, dynamics, paces, presets, parsers, `kitItems`. |
| `lib/game/prompt-hero-card.ts` | Create | `formatPromptHeroCard`, `heroMemoryFields`. Not the share card. |
| `lib/game/appearance.ts` | Modify | Export the missing look labels. Add `randomAppearance`. |
| `lib/game/character-meta.ts` | Modify | Optional `hero` on `CharacterMeta`. Parse it. Identity line drops the look sentence. |
| `lib/game/story-memory.ts` | Modify | `createEmptyStoryMemory` accepts `pacingNote`. `lookVibe` parses at 400 characters. |
| `lib/game/pacing-note.ts` | Modify | `paceLabelForId` is not added here. Pace labels stay the existing `PACING_PRESETS` strings, mapped in `lib/content/hero.ts`. |
| `app/actions/character-actions.ts` | Modify | Reject a blocked name. Append kit rows that are not already in the class loadout. |
| `app/actions/game-engine-actions.ts` | Modify | Seed `lookVibe` and `pacingNote` from `heroMemoryFields`. Delete `Story look:`. Stop passing `appearanceSummary`. |
| `lib/ai/dm-context.ts` | Modify | Delete the look block. Pass the raw location into the bible. |
| `components/character/hero-steps.tsx` | Create | Six-step creator. |
| `components/character-creator.tsx` | Modify | Guided mode renders `HeroSteps`. Advanced submit still attaches a preset `hero`. |
| `lib/content/places.ts` | Create | 7×3 places, aliases, `resolvePlace`, `formatPlaceForPrompt`. |
| `lib/world/eldoria-bible.ts` | Modify | `formatWorldBibleForPrompt` emits one place. Never the atlas. |
| `lib/world/lore-pages.ts` | Modify | Region pages gain `places: { name, mood }[]`. |
| `components/marketing/lore-article.tsx` | Modify | Renders that list. No button. |
| `components/world-map.tsx` | Modify | List view can travel to a place. Region chips wrap. |
| `tests/game/play-chrome-markup.test.ts` | Create | Header and approach layout. |
| `tests/game/prompt-hero-card.test.ts` | Create | 400-character card, one copy, unused options absent. |
| `tests/game/hero-selection.test.ts` | Create | Parse, fiction-limit the name, kit ids resolve, randomize is stable. |
| `tests/world/places.test.ts` | Create | 21 places, word band, unique ledes, one place in the prompt. |
| `tests/ai/dm-context.test.ts` | Modify | Frosthold assertion matches the place packet. |
| `tests/world/lore-pages.test.ts` | Modify | Unknown location is The Lantern Bridge, not the atlas. |
| `tests/pwa/mobile-a11y-source.test.ts` | Modify | Portrait `sizes="56px"` may live in `hero-steps.tsx`. |
| `tests/lib/copy-lint.test.ts` | Modify | New content files stay free of banned substrings. |

Do not edit `scripts/`, `vitest.config.ts`, `lib/billing/plans.ts`, `lib/game/hero-card.ts`, or `app/game/[sessionId]/page.tsx`. The play page already redirects signed-out players. The header and the chips live in components the page already renders.

## Locked data

`HeroSelection` is ids only. The sentences live in the catalog. The prompt sees the short `card` field, never the long `line`, and never a free-typed essay.

```ts
export type VoiceId = "unhurried" | "bright" | "dry" | "warm" | "clipped" | "lilting"
export type TraitId = "watchful" | "loyal" | "restless" | "proud" | "gentle" | "sharp" | "private" | "daring"
export type FearId = "forgotten" | "beholden" | "abandoned" | "exposed" | "helpless" | "caged"
export type DesireId = "name" | "home" | "truth" | "pardon" | "belonging" | "freedom"
export type BackstoryId = "inn" | "court" | "grove" | "forge" | "march" | "archive" | "road" | "chapel"
export type KitId =
  | "lantern-watch"
  | "court-rapier"
  | "road-pack"
  | "quiet-tools"
  | "ink-and-light"
  | "vow-blade"
  | "river-rope"
  | "hearth-salve"
export type DynamicId = "slow-burn" | "rivals" | "friends" | "proximity" | "company"
export type PaceId = "slow-burn" | "dialogue" | "cozy"

export interface HeroSelection {
  voiceId: VoiceId
  traitIds: [TraitId, TraitId]
  fearId: FearId
  desireId: DesireId
  backstoryId: BackstoryId
  kitId: KitId
  dynamicId: DynamicId
  paceId: PaceId
}
```

`CharacterMeta` gains optional `hero?: HeroSelection`. `characterMetaFromConditions` copies `hero` only when `parseHeroSelection` accepts every id. A half-valid object is dropped. Two identical trait ids are dropped. Do not add `hero: undefined` onto metas that never had one (`toEqual` in `tests/game/character-meta.test.ts` must keep passing).

Pace ids map onto the existing preset labels in `lib/game/pacing-note.ts`. Do not invent a fifth pacing string.

| `PaceId` | Exact `pacingNote` string |
| --- | --- |
| `slow-burn` | `Slow-burn tension` |
| `dialogue` | `More dialogue` |
| `cozy` | `Cozy & descriptive` |

`Snappier combat` stays in the settings sheet. The creator does not offer it.

Love-interest stays the existing `LoveInterestPreference`. The creator offers `anyone`, `women`, and `men` only. Do not add `story-first` to the step. If an old meta has `story-first`, the card says `Drawn to the story first.`

## Catalog copy (copy these strings)

Each row is `{ id, line, card }`. `line` is the button. `card` is what may enter the 400-character prompt card.

**Voices**

| id | line | card |
| --- | --- | --- |
| unhurried | Low and unhurried, as if the room can wait. | low and unhurried |
| bright | Bright, and a half-step too quick. | bright and quick |
| dry | Dry, precise, and never the first to laugh. | dry and precise |
| warm | Warm, with a laugh they try to swallow. | warm, laugh swallowed |
| clipped | Clipped and formal, softer at the end of a sentence. | clipped, then soft |
| lilting | Lilting, like a story told at a table. | lilting |

**Traits** — the player keeps exactly two, distinct.

| id | line | card |
| --- | --- | --- |
| watchful | Notices who left the room. | watchful |
| loyal | Keeps a promise past the point of comfort. | loyal |
| restless | Stays kind and cannot stay still. | restless |
| proud | Will not be talked down to. | proud |
| gentle | Speaks to the frightened person first. | gentle |
| sharp | Names the thing everyone else avoids. | sharp |
| private | Gives a true answer only once. | private |
| daring | Steps in before the plan is finished. | daring |

**Fears** — pick one.

| id | line | card |
| --- | --- | --- |
| forgotten | Being erased, the way the crown erases names. | being forgotten |
| beholden | Owing a debt that coin cannot pay. | a debt coin cannot pay |
| abandoned | Watching the company walk on without them. | being left behind |
| exposed | A secret from home said aloud in a hall. | a secret said in a hall |
| helpless | Standing still while someone they love is hurt. | being unable to help |
| caged | A locked door and no window. | a locked door |

**Desires** — pick one.

| id | line | card |
| --- | --- | --- |
| name | A name the realm cannot take back. | their name kept |
| home | A door that opens because it is theirs. | a door of their own |
| truth | The true account of one erased night. | one true account |
| pardon | To be believed about the thing they refused. | to be believed |
| belonging | A place at the table that is not borrowed. | a place at the table |
| freedom | A road that does not report to a crown. | a road with no report |

**Backstories** — pick one. This is the backstory. There is no free-text essay.

| id | line | card |
| --- | --- | --- |
| inn | Raised in a riverside inn that still owes the crown. | Raised in a riverside inn |
| court | Left a masked court before their own name could be rewritten. | Left a masked court |
| grove | Swore a vow in a silver grove and broke it to save a friend. | Broke a grove vow to save a friend |
| forge | Worked a forge until the night the blade was stolen. | Left a forge the night the blade vanished |
| march | Walked out of a burning village and did not look back. | Walked out of a burning village |
| archive | Copied records that later claimed they had never been born. | Copied records that erased them |
| road | Traveled with a company that scattered at the first snow. | Lost a company at the first snow |
| chapel | Kept a chapel lamp lit for people the town would not house. | Kept a chapel lamp for the unhoused |

**Kits** — two existing item ids each. `lookupCanonicalItem(id)` in `lib/game/content/items.ts` must resolve both. Do not add items. `card` is the prompt phrase. `is_equipped` on kit rows is false so the class loadout still owns armor class.

| id | line | card | item ids |
| --- | --- | --- | --- |
| lantern-watch | A bullseye lantern and a healer's kit, for a road that stays dark. | lantern and healer's kit | `lantern_bullseye`, `healers_kit` |
| court-rapier | A rapier and a lute, for rooms where steel and a song both open doors. | rapier and lute | `rapier`, `lute` |
| road-pack | A bedroll and a day's rations, for someone who sleeps where the road ends. | bedroll and rations | `bedroll`, `rations` |
| quiet-tools | Thieves' tools and a dagger, for locks and for last resorts. | thieves' tools and a dagger | `thieves_tools`, `dagger` |
| ink-and-light | A component pouch and a torch, for work that needs light and a word. | a component pouch and a torch | `component_pouch`, `torch` |
| vow-blade | A longsword and a holy symbol, for a promise that has to be kept in public. | a longsword and a holy symbol | `longsword`, `holy_symbol` |
| river-rope | A coil of rope and a healing potion, for a river town. | rope and a healing potion | `rope_hempen`, `potion_of_healing` |
| hearth-salve | A healer's kit and antitoxin, for fevers and bad cups. | a healer's kit and antitoxin | `healers_kit`, `antitoxin` |

**Dynamics** — PG-13. They do not unlock explicit scenes. They do not change `nsfwMode`.

| id | line | card |
| --- | --- | --- |
| slow-burn | Let trust take its time. A kiss has to be earned. | Trust before a kiss. |
| rivals | They begin on opposite sides of the room. | They begin as rivals. |
| friends | They start as allies. Care can surprise them. | Friends before anything else. |
| proximity | Keep them in the same place until the truth is said. | Close quarters until the truth. |
| company | The bond is the people who stay. | The bond is the company. |

**Presets** — keys match `STORY_ARCHETYPES` ids in `components/character-creator.tsx` (`enchantress`, `scholar`, `shadow`, `knight`, `wanderer`, `devoted`). Selecting a preset fills `HeroSelection` and calls the existing `presetAppearance(id)` and `presetLegacyLook(id)`.

| preset id | voice | traits | fear | desire | backstory | kit | dynamic | pace |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| enchantress | lilting | proud, gentle | exposed | name | court | court-rapier | slow-burn | slow-burn |
| scholar | dry | watchful, private | forgotten | truth | archive | ink-and-light | friends | dialogue |
| shadow | clipped | sharp, private | caged | freedom | inn | quiet-tools | rivals | slow-burn |
| knight | warm | loyal, daring | helpless | pardon | chapel | vow-blade | slow-burn | slow-burn |
| wanderer | unhurried | restless, watchful | abandoned | freedom | road | road-pack | company | cozy |
| devoted | warm | gentle, loyal | beholden | home | chapel | hearth-salve | friends | cozy |

`presetIdForArchetype` also maps the quick-build ids in `lib/game/hero-archetypes.ts`: `lantern-knight` → `knight`, `star-archivist` → `scholar`, `tide-sorceress` → `enchantress`, `briar-ranger` → `wanderer`, `hearth-cleric` → `devoted`, `quiet-knife` → `shadow`. Any other id returns `enchantress`.

## UI flow

The guided creator replaces the current archetype grid (the one with both **Play** and **Customize** filled). Default export stays `CharacterCreator`. Guided mode renders `HeroSteps` and nothing else. The advanced builder remains behind a quiet control on step 1 and still calls `createCharacter`.

The shell is one column, `max-w-xl`, `min-h-[100dvh]`, `overflow-x-hidden`, padding `px-4`, top safe area `pt-[max(1.5rem,env(safe-area-inset-top))]`, bottom safe area on the action row. The step body scrolls (`min-h-0 flex-1 overflow-y-auto overflow-x-hidden`). The action row sits under it and does not use a second fixed composer.

| Step | Title | What the player does | Filled button |
| --- | --- | --- | --- |
| 1 of 6 | A way to begin | Six preset cards, `aria-pressed`. A quiet **Randomize** fills preset, look, inner life, kit, dynamic, and pace. A `<details>` label **Advanced builder** calls `onAdvanced`. | Next |
| 2 of 6 | Your name | One text input, `text-base`, autoComplete `nickname`. Three gender buttons (Woman, Man, Nonbinary). Pronouns follow gender until the player edits them (she/her, he/him, they/them). | Next, disabled while the trimmed name is empty or `heroNameDecision` is blocked |
| 3 of 6 | How you look | Existing axes, wrapping buttons, not dropdowns: lineage, presentation, build, height, hair color, hair length, hair style, eye color, eye shape, skin, palette, up to two features, attire, vibe. Quiet **Shuffle look**. | Next |
| 4 of 6 | What you carry inside | Voice (one), traits (exactly two; a third tap replaces the older one), fear (one), desire (one), backstory (one). Each option is a full-width `min-h-11` button whose accessible name is the `line`. Quiet **Shuffle this step**. | Next |
| 5 of 6 | Heart and kit | Kit (one), drawn-to (anyone / women / men), dynamic (one), pace (one, default Slow-burn tension). Quiet **Shuffle this step**. | Next |
| 6 of 6 | Your hero | The prompt card in Fraunces (`font-display`), the existing `CharacterPortraitPreview` if the parent passes it, and a one-line error if the name is blocked: `That name can't be used.` | Begin |

Back is a `type="button"` with `min-h-11 text-base text-muted-foreground`, shown from step 2 on. It is not filled. Randomize never submits.

Feature rule while shuffling or when lineage changes: `fae-wings` only if lineage is `fae`; `horns` only if lineage is `tiefling`; `pointed-ears` only if lineage is `high-elf`, `fae`, or `half-vampire`. Drop an illegal feature instead of keeping it. Other features stay legal.

Portrait preview on step 6 is optional. Begin does not wait for it. Do not put the prompt card into the portrait alt.

**Advanced builder.** On submit, set `meta.hero` to `selectionForPreset(presetIdForArchetype(appliedHeroId ?? "enchantress"))` when `meta.hero` is absent. The server then stores a complete card even if the player never opened the six steps.

**In play, after create.** No new screen. The opening narration is the existing one call. Two different kits must be able to change the first sentence because the kit phrase is inside the only hero block the model sees. That check is a manual playtest, not a new model call in CI.

**Places, in play.** The world map list (already inside the existing map sheet) gains a **Places** group under the current location list. Each row is a `min-h-11` button: place name, then mood. The existing travel control calls `onLocationSelect(place.name)`, which already sends `I travel to ${name}`. Do not add a second travel button on the public site. Region chips in that sheet (`ELDORIA_REGIONS.map`) change from `overflow-x-auto` to `flex flex-wrap` so seven names do not scroll sideways at 390px.

**Places, in public.** On a region lore page only, `LoreArticle` renders an `h2` **Places** and one paragraph per place: the name in `text-base text-foreground`, the mood under it. No `Link`, no `PrimaryAction`. Realm articles keep their one **Play this tale**. Do not add `/world` routes for the 21 places. Do not add them to the sitemap.

## AI prompt changes

`buildDmSystemPrompt` keeps one hero description and one place.

1. Delete the `lookBlock` that prints `## HOW THE HERO LOOKS` (`lib/ai/dm-context.ts` around the `appearanceSummary` branch). Stop reading `appearanceSummary` for the prompt. You may leave the field on `DmContextInput` as optional and unused so call sites compile, but `callDungeonMasterAI` must not pass it.
2. `formatCharacterIdentityForPrompt` returns `Name (pronouns, woman|man|nonbinary person)` plus the archetype title when present. It must not call `formatAppearanceForPrompt`.
3. In `callDungeonMasterAI`, delete the `Story look:` suffix on each party member (the `storyLook` variable near the party map).
4. The only hero prose in the system prompt is `story_memory.lookVibe`, already printed by `compactMemoryForPrompt` under `### Character look`. Keep that heading so `tests/game/story-memory-sections.test.ts` still matches. When `meta.hero` is present, `lookVibe` is `formatPromptHeroCard`. When it is absent, `lookVibe` stays a single `formatAppearanceSummary(...).slice(0, 400)` for old heroes. Do not also append the summary.
5. `formatPromptHeroCard(name, meta)` joins these bits with `. ` in this order, then pops from the end until the string is ≤ 400 characters. Pop order is the reverse of this list, so a very long name drops the dynamic first, then the backstory. Kit and pace stay unless the string is still over 400, in which case slice to 397 characters and add `…`.

```ts
export function formatPromptHeroCard(name: string, meta: CharacterMeta): string {
  const who = (name || "Hero").trim()
  const bits = [`${who} (${meta.pronouns})`]
  const look = shortLook(meta)
  if (look) bits.push(look)
  const hero = meta.hero
  if (hero) {
    bits.push(`Voice: ${voiceById(hero.voiceId).card}`)
    bits.push(`Traits: ${hero.traitIds.map((id) => traitById(id).card).join(", ")}`)
    bits.push(`Fears ${fearById(hero.fearId).card}`)
    bits.push(`Wants ${desireById(hero.desireId).card}`)
    bits.push(`Kit: ${kitById(hero.kitId).card}`)
    const drawn =
      meta.loveInterest === "men"
        ? "men"
        : meta.loveInterest === "women"
          ? "women"
          : meta.loveInterest === "story-first"
            ? "the story first"
            : "anyone"
    bits.push(`Drawn to ${drawn}. Pace: ${paceNoteForId(hero.paceId)}`)
    bits.push(backstoryById(hero.backstoryId).card)
    bits.push(dynamicById(hero.dynamicId).card)
  }
  const next = bits.slice()
  let text = next.join(". ")
  while (text.length > 400 && next.length > 4) {
    next.pop()
    text = next.join(". ")
  }
  if (text.length > 400) text = text.slice(0, 397).trimEnd() + "…"
  return text
}
```

`shortLook` uses at most one feature (`features[0]`), the height, the lineage label, `${hair} ${hairStyle with spaces} hair`, the eye color, and the attire label, lowercased. Example shape: `tall high elf, auburn loose waves hair, green eyes, pointed ears, royal court gown`. It does not use the words `dressed in` or `outfit vibe`. Those phrases belong to `formatAppearanceSummary`, which must not appear in `buildDmSystemPrompt` output for a new hero.

6. `heroMemoryFields(name, meta)` returns `{ lookVibe, pacingNote? }`. `pacingNote` is the exact preset label from the table above when `meta.hero` is set. `prepareGameStoryOpening` and the null-memory branch in `callDungeonMasterAI` pass that into `createEmptyStoryMemory`. If the stored memory already has `pacingNote` or `lookVibe`, do not overwrite it on later turns (`persistStoryMemoryAfterTurn` only fills a missing field).
7. Opening instruction, one sentence, appended inside the existing opening guidance only when `meta.hero` is set (still the same narration call): `The hero card under STORY MEMORY is the only description of this hero. Let the kit and the fear change the first sentence. Do not recite the card.`
8. Place. Change the bible call from `formatWorldBibleForPrompt(regionIdForLocation(location))` to `formatWorldBibleForPrompt(location)`.

```ts
export function formatWorldBibleForPrompt(location?: string): string {
  const place = resolvePlace(location)
  return `## ELDORIA (focused)
Tone: romantasy novel — sensory prose, dangerous beauty, consequences that linger.
Central mystery — ${ELDORIA_CENTRAL_MYSTERY.title}: ${ELDORIA_CENTRAL_MYSTERY.hook}
${formatPlaceForPrompt(place)}`
}
```

Delete the branch that lists every region and every faction. `formatWorldBibleForPrompt()` with no argument returns The Lantern Bridge, not `## ELDORIA (setting bible)`.

```ts
export function formatPlaceForPrompt(place: Place): string {
  const here = place.anchors.map((a) => a.line).join(" ")
  return `## PLACE
${place.name}. ${place.mood}
Hook: ${place.hook}
Here: ${here}
Spark, only if the scene is idle: ${place.encounter}
Stay in this place. On a move, emit [LOCATION: their place name].`
}
```

`resolvePlace` order, first hit wins:

1. Alias needle contained in the lowercased location, longest needle first.
2. Exact place id.
3. Exact place name.
4. Place name contained in the location, longest name first.
5. Region id or region name contained in the location, then that region's `places[0]`.
6. Otherwise `rivervale.lantern-bridge`.

Aliases (needles, not a second prompt):

| needle | place id |
| --- | --- |
| sunken court | `llerivalen.tide-ledger` |
| ironspire | `emberforge.third-hook` |
| blackmere | `frosthold.scar-hall` |
| starfall | `silvergale.archive-stair` |
| briarwood | `rivervale.mill-stairs` |

So `Llerivalen — the Sunken Court` resolves to The Tide Ledger, not the whole capital. `Frosthold` with no alias resolves to The Iron Gate, the first Frosthold place. `The Wolf Yard` resolves to itself and the packet must not contain `The Iron Gate` or any Silkwood place name. `somewhere new` and `""` resolve to The Lantern Bridge.

The player's action text is the only place a destination name needs to appear on a travel turn. The model echoes it with `[LOCATION: …]`, which already updates `players.location` in `applyMechanicsFromNarration`. The next turn's system prompt resolves that string. Do not inject the other twenty places to help the model spell them.

`regionIdForLocation` stays for art and scene helpers. Do not use it as the bible argument.

## Screen contract (creator)

| Surface | Primary | Leaves the step |
| --- | --- | --- |
| Hero steps 1–5 | Next | Every option that is not the current choice is a quiet button |
| Hero step 6 | Begin | Portrait, Back, the card |
| Advanced builder | the existing final create button, relabel it **Begin** if it is a filled button beside another filled button | Keep one filled button on that last step |
| Play header | unchanged (the composer remains the play action) | The tale name is not competing with the hit-point meter |
| World lore region | none added | Place names and moods only |
| World map sheet | the existing travel button for the selected row | Place rows are the selection, not a second filled style |

---

### Task 1: Play screen at 390px

**Files:**
- Modify: `components/game/game-header.tsx`
- Modify: `components/game/approach-pills.tsx`
- Test: `tests/game/play-chrome-markup.test.ts`

**Interfaces:**
- Consumes: `GameHeader` props unchanged. `ApproachPills` props unchanged (`value`, `onChange`, `disabled`).
- Produces: no new exports. Later tasks do not import these files.

The bug: at 390px the header is one row. Menu (44), portrait (44), a truncated `h1` (`truncate`), a hit-point meter capped at `max-w-[9rem]`, then guide, settings, and exit. The tale name collapses to `T..`. The approach row is `flex` + `overflow-x-auto` + `shrink-0`, so Bold, Charming, Cautious, Tender, and Witty scroll sideways.

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/play-chrome-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play chrome at phone width", () => {
  it("stacks the tale name under the controls", () => {
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/flex flex-col/)
    expect(header).toMatch(/aria-label="Hit points"/)
    expect(header).not.toMatch(/<h1[^>]*truncate/)
    expect(header).not.toMatch(/whitespace-nowrap/)
    const h1 = header.slice(header.indexOf("<h1"), header.indexOf("</h1>"))
    expect(h1).toMatch(/break-words/)
    expect(h1).not.toMatch(/truncate/)
    const beforeH1 = header.slice(0, header.indexOf("<h1"))
    expect(beforeH1).toMatch(/aria-label="Hit points"/)
  })

  it("wraps the five approach chips", () => {
    const pills = read("components/game/approach-pills.tsx")
    expect(pills).toMatch(/flex flex-wrap/)
    expect(pills).toMatch(/min-h-11/)
    expect(pills).toMatch(/text-base/)
    expect(pills).not.toMatch(/overflow-x-auto/)
    expect(pills).not.toMatch(/shrink-0/)
    expect(pills).not.toMatch(/whitespace-nowrap/)
    for (const label of ["Bold", "Charming", "Cautious", "Tender", "Witty"]) {
      expect(pills).toContain(label)
    }
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/play-chrome-markup.test.ts`

Expected: FAIL because the header `h1` still has `truncate` and the pills still have `overflow-x-auto`.

- [ ] **Step 3: Stack the header**

In `components/game/game-header.tsx`, replace the outer `<header>` so the controls are one row and the tale name is a second row. Keep every button, the hit-point meter (`role="meter"`, `aria-label="Hit points"`, `aria-valuenow`), settings, and exit. Remove `truncate` and `tracking-wider` from the `h1`. Remove `max-w-[9rem]` from the meter wrapper so the meter uses the free space on the control row (`flex-1 min-w-0`). Do not put the `h1` inside that control row.

```tsx
<header className="flex flex-col gap-1 px-3 py-2 border-b border-border/80 bg-card/60 backdrop-blur-sm shrink-0 min-w-0 overflow-x-hidden safe-area-inset-x safe-area-top">
  <div className="flex items-center gap-1 min-w-0">
    {/* existing menu, portrait, meter (flex-1 min-w-0), guide, settings, exit — no h1 in this row */}
  </div>
  <h1 className="font-display text-base font-semibold text-primary break-words min-w-0">
    {sessionName || "Eldoria"}
  </h1>
</header>
```

The meter wrapper becomes `className="flex items-center gap-2 flex-1 min-w-0"`.

- [ ] **Step 4: Wrap the approach chips**

Replace the body of `components/game/approach-pills.tsx` with a wrapping group. Keep the ids and labels from `APPROACHES`. Each chip stays a `<button type="button" aria-pressed={...}>`.

```tsx
export function ApproachPills({
  value,
  onChange,
  disabled,
}: {
  value: ApproachId | null
  onChange: (next: ApproachId | null) => void
  disabled?: boolean
}) {
  return (
    <div className="mx-auto mb-2 w-full min-w-0 max-w-3xl" role="group" aria-label="Approach">
      <div className="flex flex-wrap gap-2">
        {APPROACHES.map((row) => (
          <button
            key={row.id}
            type="button"
            aria-pressed={value === row.id}
            disabled={disabled}
            className={cn(
              "min-h-11 rounded-full border px-3 text-base",
              value === row.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-foreground",
            )}
            onClick={() => onChange(value === row.id ? null : row.id)}
          >
            {row.label}
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Run the test**

Run: `pnpm exec vitest run tests/game/play-chrome-markup.test.ts tests/pwa/mobile-a11y-source.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. `mobile-a11y-source` still finds `role="meter"` and `aria-label="Hit points"`.

- [ ] **Step 6: Commit**

```bash
git add components/game/game-header.tsx components/game/approach-pills.tsx tests/game/play-chrome-markup.test.ts
git commit -m "fix: stack the tale name and wrap approach chips"
```

---

### Task 2: Hero catalog and the 400-character card

**Files:**
- Create: `lib/content/hero.ts`
- Create: `lib/game/prompt-hero-card.ts`
- Modify: `lib/game/appearance.ts`
- Modify: `lib/game/character-meta.ts`
- Test: `tests/game/hero-selection.test.ts`
- Test: `tests/game/prompt-hero-card.test.ts`

**Interfaces:**
- Consumes: `CharacterMeta`, `LoveInterestPreference`, `presetAppearance`, `LINEAGE_LABELS`, `ATTIRE_LABELS`, `FEATURE_LABELS`, `HAIR_SWATCHES`, `fictionLimitViolation`, `sanitizeField`, `lookupCanonicalItem` from `lib/game/content/items.ts` (import the items module directly, not `lib/game/content/index.ts`).
- Produces:
  - `parseHeroSelection(raw: unknown): HeroSelection | undefined`
  - `selectionForPreset(id: string): HeroSelection`
  - `presetIdForArchetype(id: string): string`
  - `heroNameDecision(raw: unknown): { name?: string; blocked: boolean }`
  - `kitItems(kitId: KitId): CanonicalItem[]`
  - `paceNoteForId(id: PaceId): string`
  - `randomHeroSelection(random?: () => number): { presetId: string; selection: HeroSelection }`
  - `randomAppearance(random?: () => number): CharacterAppearance`
  - `formatPromptHeroCard(name: string, meta: CharacterMeta): string`
  - `heroMemoryFields(name: string, meta: CharacterMeta | null): { lookVibe?: string; pacingNote?: string }`
  - `PRESENTATION_LABELS`, `BUILD_LABELS`, `HEIGHT_LABELS`, `EYE_SHAPE_LABELS`, `HAIR_LENGTH_LABELS`, `HAIR_STYLE_LABELS` exported from `lib/game/appearance.ts`

- [ ] **Step 1: Write the failing tests**

`tests/game/hero-selection.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import {
  heroNameDecision,
  kitItems,
  parseHeroSelection,
  presetIdForArchetype,
  randomHeroSelection,
  selectionForPreset,
} from "@/lib/content/hero"
import { randomAppearance } from "@/lib/game/appearance"
import { encodeCharacterMeta, characterMetaFromConditions } from "@/lib/game/character-meta"

describe("hero selection", () => {
  it("round-trips a preset through character meta and drops a broken one", () => {
    const selection = selectionForPreset("knight")
    expect(selection.traitIds).toEqual(["loyal", "daring"])
    expect(selection.kitId).toBe("vow-blade")
    const meta = {
      gender: "woman" as const,
      pronouns: "she/her",
      hair: "Chestnut",
      eyes: "Warm brown",
      style: "Battle regalia",
      archetypeTitle: "The Knight",
      hero: selection,
    }
    const parsed = characterMetaFromConditions(encodeCharacterMeta([], meta))
    expect(parsed?.hero).toEqual(selection)
    expect(parseHeroSelection({ ...selection, traitIds: ["loyal", "loyal"] })).toBeUndefined()
    expect(parseHeroSelection({ ...selection, kitId: "nope" })).toBeUndefined()
  })

  it("rejects a minor or a real person in the name", () => {
    expect(heroNameDecision("Maris Vellum")).toEqual({ name: "Maris Vellum", blocked: false })
    expect(heroNameDecision("a 16 year old nude").blocked).toBe(true)
    expect(heroNameDecision("draw a real celebrity").blocked).toBe(true)
    expect(heroNameDecision("   ").blocked).toBe(true)
  })

  it("resolves every kit against the existing item catalog", () => {
    const kits = [
      "lantern-watch",
      "court-rapier",
      "road-pack",
      "quiet-tools",
      "ink-and-light",
      "vow-blade",
      "river-rope",
      "hearth-salve",
    ] as const
    for (const id of kits) {
      const items = kitItems(id)
      expect(items).toHaveLength(2)
      expect(items.every((item) => item.name.length > 0)).toBe(true)
    }
    expect(kitItems("quiet-tools").map((item) => item.id)).toEqual(["thieves_tools", "dagger"])
  })

  it("maps quick-build ids and randomizes stably", () => {
    expect(presetIdForArchetype("quiet-knife")).toBe("shadow")
    expect(presetIdForArchetype("enchantress")).toBe("enchantress")
    expect(randomHeroSelection(() => 0).presetId).toBe("enchantress")
    const appearance = randomAppearance(() => 0)
    expect(appearance.lineage).toBe("human")
    expect(appearance.features).not.toContain("fae-wings")
    expect(appearance.features).not.toContain("horns")
  })
})
```

`tests/game/prompt-hero-card.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { selectionForPreset } from "@/lib/content/hero"
import { presetAppearance, presetLegacyLook } from "@/lib/game/appearance"
import type { CharacterMeta } from "@/lib/game/character-meta"
import { formatPromptHeroCard, heroMemoryFields } from "@/lib/game/prompt-hero-card"

function metaFor(presetId: string, love: CharacterMeta["loveInterest"] = "anyone"): CharacterMeta {
  const look = presetLegacyLook(presetId)
  return {
    gender: "woman",
    pronouns: "she/her",
    hair: look.hair,
    eyes: look.eyes,
    skinTone: look.skinTone,
    palette: look.palette,
    style: look.style,
    archetypeTitle: presetId,
    loveInterest: love,
    appearance: presetAppearance(presetId),
    hero: selectionForPreset(presetId),
  }
}

describe("prompt hero card", () => {
  it("keeps a full enchantress card within 400 characters and omits unused options", () => {
    const card = formatPromptHeroCard("Maris", metaFor("enchantress"))
    expect(card.length).toBeLessThanOrEqual(400)
    expect(card.endsWith("…")).toBe(false)
    expect(card).toContain("Voice: lilting")
    expect(card).toContain("Traits: proud, gentle")
    expect(card).toContain("Fears a secret said in a hall")
    expect(card).toContain("Wants their name kept")
    expect(card).toContain("Left a masked court")
    expect(card).toContain("Kit: rapier and lute")
    expect(card).toContain("Drawn to anyone")
    expect(card).toContain("Pace: Slow-burn tension")
    expect(card).toContain("Trust before a kiss.")
    expect(card).not.toContain("watchful")
    expect(card).not.toContain("lantern and healer's kit")
    expect(card).not.toContain("dressed in")
    expect(card).not.toContain("outfit vibe")
  })

  it("gives two kits two different cards", () => {
    const knight = formatPromptHeroCard("Rowan", metaFor("knight"))
    const shadow = formatPromptHeroCard("Sable", metaFor("shadow"))
    expect(knight).toContain("Kit: a longsword and a holy symbol")
    expect(shadow).toContain("Kit: thieves' tools and a dagger")
    expect(knight).not.toContain("thieves' tools and a dagger")
    expect(shadow).not.toContain("a longsword and a holy symbol")
  })

  it("seeds memory with the card and the existing slow-burn label", () => {
    const fields = heroMemoryFields("Maris", metaFor("enchantress", "women"))
    expect(fields.lookVibe?.length).toBeLessThanOrEqual(400)
    expect(fields.pacingNote).toBe("Slow-burn tension")
    expect(fields.lookVibe).toContain("Drawn to women")
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm exec vitest run tests/game/hero-selection.test.ts tests/game/prompt-hero-card.test.ts`

Expected: FAIL with module-not-found for `@/lib/content/hero`.

- [ ] **Step 3: Write the catalog**

Create `lib/content/hero.ts` with the types and every row in **Catalog copy**. Export `VOICES`, `TRAITS`, `FEARS`, `DESIRES`, `BACKSTORIES`, `KITS`, `DYNAMICS`, `HERO_PRESETS`, and the functions in **Interfaces**.

`parseHeroSelection` returns undefined unless both traits are members, distinct, and every other id is a member. `selectionForPreset` uses `HERO_PRESETS[presetIdForArchetype(id)]`.

`heroNameDecision` uses `sanitizeField(raw, 60)`. Empty after sanitize is `{ blocked: true }`. `fictionLimitViolation(cleaned)` is `{ blocked: true }` with no `name`. Otherwise `{ name: cleaned, blocked: false }`.

`kitItems` maps the two ids through `lookupCanonicalItem`. If either returns undefined, throw `Error` with the kit id. The test expects both to resolve, so a throw fails the test loudly.

`randomHeroSelection` picks from the preset ids in this order: `enchantress`, `scholar`, `shadow`, `knight`, `wanderer`, `devoted`. Index is `Math.min(5, Math.floor(clamp01(random()) * 6))`. `() => 0` returns enchantress.

`paceNoteForId` returns the exact strings in the pace table.

`KITS` entries include `itemIds: [string, string]` as in the table.

- [ ] **Step 4: Export look labels and randomAppearance**

Move the label records that today are private in `components/character/appearance-studio.tsx` (`PRESENTATION_LABELS`, `BUILD_LABELS`, `HEIGHT_LABELS`, `EYE_SHAPE_LABELS`, `HAIR_LENGTH_LABELS`, `HAIR_STYLE_LABELS`) into `lib/game/appearance.ts` and export them. Update `appearance-studio.tsx` to import them. Do not change the words.

Add `randomAppearance(random: () => number = Math.random): CharacterAppearance`:

```ts
function clamp01(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  if (n >= 1) return 0.999999
  return n
}

function pick<T>(rows: readonly T[], random: () => number): T {
  const index = Math.min(rows.length - 1, Math.floor(clamp01(random()) * rows.length))
  return rows[index]!
}

export function randomAppearance(random: () => number = Math.random): CharacterAppearance {
  const lineage = pick(LINEAGES, random)
  const featurePool = FEATURES.filter((feature) => {
    if (feature === "fae-wings") return lineage === "fae"
    if (feature === "horns") return lineage === "tiefling"
    if (feature === "pointed-ears") return lineage === "high-elf" || lineage === "fae" || lineage === "half-vampire"
    return true
  })
  const first = pick(featurePool, random)
  const rest = featurePool.filter((feature) => feature !== first)
  const features = rest.length > 0 && random() >= 0.5 ? [first, pick(rest, random)] : [first]
  return {
    lineage,
    presentation: pick(PRESENTATIONS, random),
    build: pick(BUILDS, random),
    height: pick(HEIGHTS, random),
    eyeShape: pick(EYE_SHAPES, random),
    hairLength: pick(HAIR_LENGTHS, random),
    hairStyle: pick(HAIR_STYLES, random),
    features,
    attire: pick(ATTIRES, random),
    vibe: pick(VIBES, random),
  }
}
```

`PRESENTATIONS`, `BUILDS`, `HEIGHTS`, `EYE_SHAPES` are the private arrays already in this file. Export them only if `randomAppearance` needs them in-module; they can stay unexported. `() => 0` always picks index 0: lineage `human` (first of `LINEAGES`), and the feature pool's first legal feature is `freckles` (pointed ears, horns, and fae wings are filtered out). The test forbids wings and horns. It does not require the feature id `freckles` if you filter in a different order, but index 0 of the filtered `FEATURES` array is `freckles`. Assert that.

- [ ] **Step 5: Parse hero on the meta**

In `lib/game/character-meta.ts`, import `parseHeroSelection` and `HeroSelection`. Add `hero?: HeroSelection` to `CharacterMeta`. Inside `characterMetaFromConditions`, after appearance:

```ts
const hero = parseHeroSelection(parsed.hero)
if (hero) meta.hero = hero
```

Change `formatCharacterIdentityForPrompt` so it does not append `formatAppearanceForPrompt`:

```ts
export function formatCharacterIdentityForPrompt(
  name: string,
  meta: CharacterMeta | null,
  archetypeLine?: string,
): string {
  const parts = [name]
  if (meta) parts.push(`(${meta.pronouns}, ${genderDisplayLabel(meta.gender)})`)
  if (archetypeLine) parts.push(archetypeLine)
  return parts.join(" ")
}
```

Keep `formatAppearanceForPrompt` exported. The sheet and the tests still use it. The DM prompt must not.

- [ ] **Step 6: Write the card**

Create `lib/game/prompt-hero-card.ts` with `formatPromptHeroCard` and `heroMemoryFields` exactly as specified in **AI prompt changes**. `shortLook` returns `""` when `meta.appearance` is missing and there is no hair. When appearance exists, use one feature. `heroMemoryFields` when `meta.hero` is set returns the card and `paceNoteForId`. When `meta` exists without `hero`, return `{ lookVibe: formatAppearanceSummary(meta).slice(0, 400) }` and no pacing note. When `meta` is null, return `{}`.

- [ ] **Step 7: Run the tests**

Run: `pnpm exec vitest run tests/game/hero-selection.test.ts tests/game/prompt-hero-card.test.ts tests/game/character-meta.test.ts tests/game/appearance.test.ts`

Expected: PASS. If the enchantress card ends with `…` or drops `Left a masked court`, the `card` fragments are too long. Shorten a `card` string. Do not raise 400.

- [ ] **Step 8: Commit**

```bash
git add lib/content/hero.ts lib/game/prompt-hero-card.ts lib/game/appearance.ts lib/game/character-meta.ts components/character/appearance-studio.tsx tests/game/hero-selection.test.ts tests/game/prompt-hero-card.test.ts
git commit -m "feat: add the hero catalog and the 400-character card"
```

---

### Task 3: Persist the card, the pace, and the kit

**Files:**
- Modify: `lib/game/story-memory.ts` (the `createEmptyStoryMemory` input near line 143, and the `lookVibe` parse near line 416)
- Modify: `app/actions/character-actions.ts` (inside `createCharacter`, after the loadout rows are built, around line 116)
- Modify: `app/actions/game-engine-actions.ts` (`memorySeedFromMeta` call sites in `callDungeonMasterAI`, `prepareGameStoryOpening`, and `persistStoryMemoryAfterTurn` near line 1731)
- Test: `tests/game/hero-persist-source.test.ts`

**Interfaces:**
- Consumes: `heroNameDecision`, `kitItems`, `heroMemoryFields`, `createEmptyStoryMemory`.
- Produces: `createEmptyStoryMemory` input gains optional `pacingNote?: string`. Stored `lookVibe` survives `parseStoryMemory` up to 400 characters. `createCharacter` throws `Error("That name can't be used.")` when the name is blocked, before any insert.

- [ ] **Step 1: Write the failing source and parse test**

Create `tests/game/hero-persist-source.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("hero persistence", () => {
  it("keeps a 400-character look and an initial pace", () => {
    const card = "c".repeat(400)
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: card,
      pacingNote: "Slow-burn tension",
    })
    expect(memory.lookVibe).toHaveLength(400)
    expect(memory.pacingNote).toBe("Slow-burn tension")
    const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(parsed?.lookVibe).toHaveLength(400)
    expect(parsed?.pacingNote).toBe("Slow-burn tension")
  })

  it("checks the name and appends kit items without a new model call", () => {
    const action = read("app/actions/character-actions.ts")
    expect(action).toMatch(/heroNameDecision/)
    expect(action).toMatch(/kitItems/)
    expect(action).not.toMatch(/generateText|streamText/)
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/heroMemoryFields/)
    expect(engine).not.toMatch(/Story look:/)
    expect(engine).not.toMatch(/appearanceSummary:/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/hero-persist-source.test.ts`

Expected: FAIL because `createEmptyStoryMemory` does not accept `pacingNote` yet, or the source match fails.

- [ ] **Step 3: Widen the memory seed**

Add `pacingNote?: string` to the `createEmptyStoryMemory` argument. When it is a non-empty string, set `memory.pacingNote` to it. In `parseStoryMemory`, change the look slice from `slice(0, 320)` to `slice(0, 400)`. Leave `parsePacingNote` as the pacing parser.

- [ ] **Step 4: Guard the name and append the kit**

At the start of `createCharacter`, after `requireSignedInAccount()`:

```ts
const nameDecision = heroNameDecision(data.character_name)
if (nameDecision.blocked || !nameDecision.name) {
  throw new Error("That name can't be used.")
}
data = { ...data, character_name: nameDecision.name }
```

Do not reassign the parameter if the codebase treats it as const. Assign `const characterName = nameDecision.name` and use `characterName` in the `players` update.

After `inventoryRows` is built from `getStartingLoadout`, if `data.character_meta?.hero` parses:

```ts
const hero = parseHeroSelection(data.character_meta?.hero)
if (hero) {
  const have = new Set(inventoryRows.map((row) => row.item_name.toLowerCase()))
  for (const item of kitItems(hero.kitId)) {
    if (have.has(item.name.toLowerCase())) continue
    have.add(item.name.toLowerCase())
    inventoryRows.push({
      player_id: existingPlayer.id,
      item_name: item.name,
      item_type: item.item_type,
      description: item.description,
      quantity: 1,
      damage: item.item_type === "weapon" ? item.damage : null,
      armor_bonus: item.item_type === "armor" ? item.armorBonus : 0,
      is_equipped: false,
      value_gp: Math.round(item.valueGP),
      weight_lb: Math.round(item.weight),
      slot: null,
      rarity: item.rarity,
      damage_type: item.item_type === "weapon" ? item.damageType : null,
      properties: undefined,
    })
  }
}
```

Match the existing insert object. Kit rows are never equipped. A duplicate name (the class already granted a longsword) is skipped, not doubled. Do not delete class equipment.

- [ ] **Step 5: Seed the card on the opening and on a missing memory**

Wherever `callDungeonMasterAI` and `prepareGameStoryOpening` call `memorySeedFromMeta`, pass the result through `heroMemoryFields(player.character_name ?? "Hero", meta)` and prefer those `lookVibe` and `pacingNote` values on the object passed to `createEmptyStoryMemory`.

In `prepareGameStoryOpening`, the `base` object spreads `seedMemory` and then applies `previous.pacingNote` only when `parsePacingNote(previous.pacingNote)` returns a string. A new hero's pace on the seed survives when the stored memory has none. Do not overwrite a pace the player already saved.

Replace the block near line 1731:

```ts
if (!base.lookVibe && meta) {
  base = { ...base, lookVibe: formatAppearanceSummary(meta).slice(0, 320) }
}
```

with:

```ts
const heroFields = heroMemoryFields(actor?.character_name ?? "Hero", meta)
if (!base.lookVibe && heroFields.lookVibe) {
  base = { ...base, lookVibe: heroFields.lookVibe }
}
if (!base.pacingNote && heroFields.pacingNote) {
  base = { ...base, pacingNote: heroFields.pacingNote }
}
```

Remove the `formatAppearanceSummary` import from `game-engine-actions.ts` if nothing else in the file uses it. Remove the `appearanceSummary:` argument on `buildDmSystemPrompt`. Remove `const storyLook = ...` and the `${storyLook}` interpolation.

- [ ] **Step 6: Run the tests**

Run: `pnpm exec vitest run tests/game/hero-persist-source.test.ts tests/game/story-memory-sections.test.ts tests/game/pacing-note.test.ts tests/ai/dm-context.test.ts`

Expected: the new test PASSes. `dm-context.test.ts` may still expect `HOW THE HERO LOOKS` until Task 4. If that one test fails here, leave it for Task 4. Do not weaken it in this commit.

- [ ] **Step 7: Commit**

```bash
git add lib/game/story-memory.ts app/actions/character-actions.ts app/actions/game-engine-actions.ts tests/game/hero-persist-source.test.ts
git commit -m "feat: store the hero card, pace, and starting kit"
```

---

### Task 4: One hero block in the system prompt

**Files:**
- Modify: `lib/ai/dm-context.ts` (delete `lookBlock`, about lines 77–83)
- Modify: `tests/ai/dm-context.test.ts` (the test named `tells the DM the hero's look without dumping JSON`, about lines 48–75)
- Modify: `app/actions/game-engine-actions.ts` only if Task 3 left an opening sentence to add

**Interfaces:**
- Consumes: `lookVibe` already inside `compactMemoryForPrompt`.
- Produces: `buildDmSystemPrompt` output contains `### Character look` at most once and never contains `## HOW THE HERO LOOKS` or `Story look:`.

- [ ] **Step 1: Rewrite the failing prompt test**

Replace the body of `tells the DM the hero's look without dumping JSON` so the card arrives as `memory.lookVibe` and `appearanceSummary` is not passed:

```ts
it("puts the hero card in memory once and does not repeat the look", () => {
  const memory = createEmptyStoryMemory({
    pronouns: "she/her",
    loveInterest: "women",
    lookVibe: "Maris (she/her). Tall high elf. Voice: lilting. Kit: rapier and lute.",
    pacingNote: "Slow-burn tension",
  })
  const prompt = buildDmSystemPrompt({
    mature: false,
    loveInterest: "women",
    memory,
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location: "Rivervale",
    identityLine: "Maris (she/her, woman)",
    companionCue: "Kael Thornmantle, smuggler, vibe guarded",
    mechanics: {
      skillBlock: "  Stealth: +2",
      classFeatures: "  - Sneak Attack",
      profBonus: 2,
      strMod: 0,
      dexMod: 2,
      playerDying: false,
    },
  })
  expect(prompt).not.toContain("HOW THE HERO LOOKS")
  expect(prompt).not.toContain("Story look:")
  expect(prompt).not.toContain("dressed in")
  const hits = prompt.split("Kit: rapier and lute").length - 1
  expect(hits).toBe(1)
  expect(prompt).toContain("Slow-burn tension")
  expect(prompt).toContain("Kael Thornmantle")
  expect(prompt).not.toContain('"lineage"')
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/ai/dm-context.test.ts`

Expected: FAIL on `HOW THE HERO LOOKS` if the block is still there, or FAIL on the kit count if the card is missing. After Task 3 removed `appearanceSummary`, the failure is the missing kit line until `lookVibe` is still rendered (it already is). If the test passes before the deletion, still delete the dead `lookBlock` so a future caller cannot pass `appearanceSummary` and double the look.

- [ ] **Step 3: Delete the look block**

Remove `lookBlock` and its interpolation. Do not remove `companionCue`. Add the opening sentence only inside the existing `isOpeningBeat` string in `game-engine-actions.ts`, and only when `activeMetaForPrompt?.hero` is set:

```ts
const heroOpening = activeMetaForPrompt?.hero
  ? "The hero card under STORY MEMORY is the only description of this hero. Let the kit and the fear change the first sentence. Do not recite the card.\n"
  : ""
```

Append `heroOpening` to the opening guidance that is already passed as `extraGuidance`. Do not add a `generateText` call.

- [ ] **Step 4: Run the prompt tests**

Run: `pnpm exec vitest run tests/ai/dm-context.test.ts tests/game/prompt-hero-card.test.ts tests/game/hero-persist-source.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/ai/dm-context.ts app/actions/game-engine-actions.ts tests/ai/dm-context.test.ts
git commit -m "feat: send the hero card once in the DM prompt"
```

---

### Task 5: Six-step hero creator

**Files:**
- Create: `components/character/hero-steps.tsx`
- Modify: `components/character-creator.tsx` (the guided branch that starts near line 707)
- Modify: `tests/pwa/mobile-a11y-source.test.ts` (the `sizes="56px"` expectation on `character-creator.tsx`)
- Test: `tests/game/hero-steps-markup.test.ts`

**Interfaces:**
- Consumes: `selectionForPreset`, `presetIdForArchetype`, `randomHeroSelection`, `randomAppearance`, `heroNameDecision`, `VOICES`, `TRAITS`, `FEARS`, `DESIRES`, `BACKSTORIES`, `KITS`, `DYNAMICS`, `paceNoteForId`, `presetAppearance`, `presetLegacyLook`, `legacyStyleForAttire`, the swatch arrays and label records from `lib/game/appearance.ts`, `PrimaryAction` from `components/ui/primary-action.tsx`, `ARCHETYPE_DEFAULT_BACKGROUND` from `lib/game/story-picks.ts`.
- Produces:

```ts
export function HeroSteps<T extends { id: string; title: string; tagline: string }>(props: {
  archetypes: readonly T[]
  submitting: boolean
  onAdvanced: () => void
  onBegin: (archetype: T, name: string, meta: CharacterMeta) => void
  portraitSlot?: React.ReactNode
}): JSX.Element
```

- [ ] **Step 1: Write the failing markup test**

Create `tests/game/hero-steps-markup.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("hero steps", () => {
  it("uses one filled action and keeps the phone shell", () => {
    const steps = read("components/character/hero-steps.tsx")
    expect(steps).toMatch(/min-h-\[100dvh\]/)
    expect(steps).toMatch(/overflow-x-hidden/)
    expect(steps).toMatch(/PrimaryAction/)
    expect(steps).toMatch(/Next/)
    expect(steps).toMatch(/Begin/)
    expect(steps).toMatch(/Randomize/)
    expect(steps).toMatch(/safe-area-inset-top/)
    expect(steps).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/)
    expect(steps).not.toMatch(/overflow-x-auto|whitespace-nowrap|md:text-sm/)
    const creator = read("components/character-creator.tsx")
    expect(creator).toMatch(/<HeroSteps/)
    expect(creator).toMatch(/hero: selectionForPreset/)
  })
})
```

In `tests/pwa/mobile-a11y-source.test.ts`, change the creator assertion to:

```ts
expect(read("components/character/hero-steps.tsx")).toMatch(/sizes="56px"/)
```

Remove the old `components/character-creator.tsx` / `sizes="56px"` assertion if the image moves.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/game/hero-steps-markup.test.ts`

Expected: FAIL because `hero-steps.tsx` does not exist.

- [ ] **Step 3: Build the steps**

Create `components/character/hero-steps.tsx` as a client component. State:

```ts
const [step, setStep] = useState(1)
const [archetypeId, setArchetypeId] = useState(archetypes[0]?.id ?? "enchantress")
const [selection, setSelection] = useState<HeroSelection>(() => selectionForPreset(archetypes[0]?.id ?? "enchantress"))
const [appearance, setAppearance] = useState<CharacterAppearance>(() => presetAppearance(archetypes[0]?.id ?? "enchantress"))
const [gender, setGender] = useState<CharacterGender>("woman")
const [pronouns, setPronouns] = useState("she/her")
const [pronounsTouched, setPronounsTouched] = useState(false)
const [name, setName] = useState("")
const [hair, setHair] = useState(presetLegacyLook(archetypes[0]?.id ?? "enchantress").hair)
const [eyes, setEyes] = useState(presetLegacyLook(archetypes[0]?.id ?? "enchantress").eyes)
const [skinTone, setSkinTone] = useState(presetLegacyLook(archetypes[0]?.id ?? "enchantress").skinTone)
const [palette, setPalette] = useState(presetLegacyLook(archetypes[0]?.id ?? "enchantress").palette)
const [love, setLove] = useState<LoveInterestPreference>("anyone")
```

`applyPreset(id)` sets archetype id, `selectionForPreset(id)`, `presetAppearance(id)`, and `presetLegacyLook(id)` hair, eyes, skin, palette.

`randomizeAll` calls `randomHeroSelection`, then `applyPreset(result.presetId)`, then `setAppearance(randomAppearance())`. The inner selection from `randomHeroSelection` wins over the preset's inner life after `applyPreset` (call `setSelection(result.selection)` last).

Shuffle look replaces appearance only. Shuffle step 4 re-picks voice, two distinct traits, fear, desire, and backstory from the catalogs using `Math.random` via small local helpers that call the same `pick` shape as `randomAppearance`. Shuffle step 5 re-picks kit, dynamic, pace, and love (`anyone` | `women` | `men`). Do not export those helpers unless a test needs them. The stable random tests live on `randomHeroSelection` and `randomAppearance`, not on the click handler.

Trait taps: if the id is selected, remove it. If two are selected and the id is new, drop index 0 and append. The button `aria-pressed` is true when selected.

Name input: `className` includes `text-base`, `autoComplete="nickname"`, `enterKeyHint="next"`. Changing gender sets pronouns via `defaultPronounsForGender` unless `pronounsTouched`.

Step 6 shows `formatPromptHeroCard(name || "Hero", draftMeta())` in a `<p className="font-display text-lg break-words">`. `draftMeta()` returns the `CharacterMeta` Begin will submit, including `hero: selection`, `appearance`, `loveInterest: love`, `storyBackground: ARCHETYPE_DEFAULT_BACKGROUND[archetypeId] ?? "everyfolk"`, `storyHeart: "balanced"`, `style: legacyStyleForAttire(appearance.attire)`, and the swatches.

Begin calls `heroNameDecision(name)` first. On `blocked`, set a local error `That name can't be used.` and stay on step 6. On success, `onBegin(archetype, decision.name, draftMeta())`.

Layout classes on the root: `min-h-[100dvh] overflow-x-hidden bg-background`. Inner: `mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]`. Choice buttons: `min-h-11 w-full rounded-2xl border px-3 py-2 text-left text-base`. Chips that are a single word (lineage, pace) use `min-h-11 rounded-full border px-3 text-base` inside `flex flex-wrap gap-2`, never `overflow-x-auto`.

Step 1 preset buttons include a 56px image:

```tsx
<CachedArtImage
  assetKey={`archetype.${archetype.id}`}
  alt={archetype.title}
  fill
  sizes="56px"
  className="object-cover"
/>
```

Use the same `archetype.${id}` keys the old grid used (`enchantress`, `scholar`, `shadow`, `knight`, `wanderer`, `devoted`).

The filled control is one `PrimaryAction`:

```tsx
<PrimaryAction
  disabled={submitting || (step === 2 && heroNameDecision(name).blocked) || (step === 6 && submitting)}
  onClick={() => {
    if (step < 6) setStep(step + 1)
    else begin()
  }}
>
  {step === 6 ? "Begin" : "Next"}
</PrimaryAction>
```

Step 2's Next stays disabled when the name is empty or blocked. Show the error under the input on step 2 as well as step 6.

A step label `<p className="text-base text-muted-foreground">Step {step} of 6</p>` and an `h1` in `font-display` with the titles from the UI flow table.

`onAdvanced` is the summary of `<details>` whose summary text is `Advanced builder`. The summary is a button-sized control (`min-h-11`). It is not `PrimaryAction`.

- [ ] **Step 4: Wire the creator**

In `components/character-creator.tsx`, when `mode === "guided"`, return only:

```tsx
<HeroSteps
  archetypes={STORY_ARCHETYPES}
  submitting={isCreating}
  onAdvanced={() => setMode("manual")}
  onBegin={(archetype, heroName, meta) => {
    void submitArchetype(archetype, heroName, meta)
  }}
  portraitSlot={<CharacterPortraitPreview look={portraitLook} onPortraitUrl={setPortraitUrl} />}
/>
```

Delete the old guided grid and the `guidedStep === "studio"` branch. Keep `submitArchetype`, `handleSubmit`, and the manual steps. `portraitLook` still reads `studioMeta`; after this change nothing sets `studioMeta` in guided mode. Point `portraitLook` at a meta built the same way `draftMeta` does, or pass the preview only from inside `HeroSteps` by moving `CharacterPortraitPreview` into step 6 of `HeroSteps` and deleting `portraitSlot`. Prefer moving it inside `HeroSteps` so the creator file does not need `studioMeta` for the guided path. Then the `portraitSlot` prop is omitted. Keep `sizes="56px"` on the preset image.

In `handleSubmit`, add `hero: selectionForPreset(presetIdForArchetype(appliedHeroId ?? "enchantress"))` onto both `character_meta` objects.

Do not leave a second filled **Play** button.

- [ ] **Step 5: Run the tests**

Run: `pnpm exec vitest run tests/game/hero-steps-markup.test.ts tests/pwa/mobile-a11y-source.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add components/character/hero-steps.tsx components/character-creator.tsx tests/game/hero-steps-markup.test.ts tests/pwa/mobile-a11y-source.test.ts
git commit -m "feat: step through hero creation on a phone"
```

---

### Task 6: Twenty-one places, one of them in the prompt

**Files:**
- Create: `lib/content/places.ts`
- Modify: `lib/world/eldoria-bible.ts` (`formatWorldBibleForPrompt`, lines 97–121)
- Modify: `lib/ai/dm-context.ts` (the bible call on line 98)
- Modify: `tests/ai/dm-context.test.ts` (the Frosthold test, about lines 77–103)
- Modify: `tests/world/lore-pages.test.ts` (the focused-bible test, about lines 28–36)
- Test: `tests/world/places.test.ts`

**Interfaces:**
- Consumes: `ELDORIA_CENTRAL_MYSTERY`, `ELDORIA_REGIONS`.
- Produces:

```ts
export interface PlaceAnchor {
  npcId: string
  line: string
}
export interface Place {
  id: string
  regionId: "rivervale" | "llerivalen" | "silvergale" | "frosthold" | "emberforge" | "silkwood" | "ashbound_marches"
  name: string
  mood: string
  lede: string
  lore: string
  hook: string
  encounter: string
  anchors: PlaceAnchor[]
}
export const PLACES: readonly Place[]
export function resolvePlace(location?: string | null): Place
export function formatPlaceForPrompt(place: Place): string
export function placesInRegion(regionId: Place["regionId"]): Place[]
```

`placesInRegion` returns the three places in file order. Index 0 is the region's fallback.

- [ ] **Step 1: Write the failing place test**

Create `tests/world/places.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { formatPlaceForPrompt, PLACES, resolvePlace } from "@/lib/content/places"
import { formatWorldBibleForPrompt } from "@/lib/world/eldoria-bible"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

const mechanics = {
  skillBlock: "  Stealth: +2",
  classFeatures: "  - Sneak Attack",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

function promptAt(location: string): string {
  return buildDmSystemPrompt({
    mature: false,
    loveInterest: "anyone",
    memory: createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
    storySummary: "",
    partyInfo: "- Hero",
    sessionName: "Test",
    location,
    identityLine: "Maris",
    mechanics,
  })
}

describe("places", () => {
  it("has 21 places, a unique lede, and lore in the word band", () => {
    expect(PLACES).toHaveLength(21)
    const ledes = PLACES.map((place) => place.lore.split(". ")[0])
    expect(new Set(ledes).size).toBe(21)
    for (const place of PLACES) {
      expect(place.lore.startsWith(place.lede)).toBe(true)
      const count = words(place.lore)
      expect(count, place.id).toBeGreaterThanOrEqual(80)
      expect(count, place.id).toBeLessThanOrEqual(120)
      expect(formatPlaceForPrompt(place).length, place.id).toBeLessThanOrEqual(500)
    }
    const regions = new Set(PLACES.map((place) => place.regionId))
    expect(regions.size).toBe(7)
    for (const regionId of regions) {
      expect(PLACES.filter((place) => place.regionId === regionId)).toHaveLength(3)
    }
  })

  it("resolves one place and never the atlas", () => {
    expect(resolvePlace("The Wolf Yard").name).toBe("The Wolf Yard")
    expect(resolvePlace("Frosthold").name).toBe("The Iron Gate")
    expect(resolvePlace("Frosthold — Blackmere Castle").name).toBe("Scar Hall")
    expect(resolvePlace("Llerivalen — the Sunken Court").name).toBe("The Tide Ledger")
    expect(resolvePlace("somewhere new").name).toBe("The Lantern Bridge")
    expect(resolvePlace("").name).toBe("The Lantern Bridge")
    const bible = formatWorldBibleForPrompt("The Wolf Yard")
    expect(bible.length).toBeLessThanOrEqual(900)
    expect(bible).toContain("The Wolf Yard")
    expect(bible).not.toContain("The Iron Gate")
    expect(bible).not.toContain("The Shifting Path")
    expect(bible).not.toContain("## ELDORIA (setting bible)")
    expect(bible).not.toContain("Factions:")
    const dumped = formatWorldBibleForPrompt("somewhere new")
    expect(dumped).toContain("The Lantern Bridge")
    expect(dumped).not.toContain("Silkwood")
  })

  it("puts a single sub-area in the DM prompt", () => {
    const frost = promptAt("Frosthold")
    expect(frost).toContain("The Iron Gate")
    expect(frost).not.toContain("The Wolf Yard")
    expect(frost).not.toContain("The Shifting Path")
    expect(frost).not.toContain("The Beautiful Clearing")
    expect(frost).not.toContain("The Story Toll")
    const yard = promptAt("The Wolf Yard")
    expect(yard).toContain("The Wolf Yard")
    expect(yard).not.toContain("The Iron Gate")
    const unknown = promptAt("somewhere new")
    expect(unknown).toContain("The Lantern Bridge")
    expect(unknown).not.toContain("## ELDORIA (setting bible)")
  })
})
```

Update `tests/world/lore-pages.test.ts` so the Frosthold example expects `The Iron Gate` and `not.toMatch(/Silkwood|Factions:/)`, and `formatWorldBibleForPrompt("somewhere new")` contains `The Lantern Bridge`.

Update the Frosthold test in `tests/ai/dm-context.test.ts`: replace `Current region focus` with `The Iron Gate`. Keep `not.toContain("## ELDORIA (setting bible)")` and `not.toMatch(/Silkwood/)`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/world/places.test.ts`

Expected: FAIL because `lib/content/places.ts` does not exist.

- [ ] **Step 3: Write the 21 places**

Create `lib/content/places.ts`. Copy the moods, hooks, encounters, and anchor lines from the prompt-size table below, and copy each `lore` verbatim. `lede` is the lore's first sentence, including its closing period. `lore` begins with `lede`.

Region order and first place (the fallback for that region):

| regionId | places, in order |
| --- | --- |
| rivervale | The Lantern Bridge, The Cider Cellar, The Mill Stairs |
| llerivalen | The Masked Gallery, The Tide Ledger, The Queen's Stair |
| silvergale | The Moonwell, The Vow Grove, The Archive Stair |
| frosthold | The Iron Gate, The Wolf Yard, Scar Hall |
| emberforge | The Cooling Floor, The Third Hook, The Night Shift |
| silkwood | The Shifting Path, The Beautiful Clearing, The Story Toll |
| ashbound_marches | The Burnt Mile, The Company Fire, The Treaty Tent |

Ids: `rivervale.lantern-bridge`, `rivervale.cider-cellar`, `rivervale.mill-stairs`, `llerivalen.masked-gallery`, `llerivalen.tide-ledger`, `llerivalen.queens-stair`, `silvergale.moonwell`, `silvergale.vow-grove`, `silvergale.archive-stair`, `frosthold.iron-gate`, `frosthold.wolf-yard`, `frosthold.scar-hall`, `emberforge.cooling-floor`, `emberforge.third-hook`, `emberforge.night-shift`, `silkwood.shifting-path`, `silkwood.beautiful-clearing`, `silkwood.story-toll`, `ashbound.burnt-mile`, `ashbound.company-fire`, `ashbound.treaty-tent`.

Prompt fields (these are `mood`, `hook`, `anchors`, `encounter`):

```ts
const PROMPT_FIELDS = [
  ["The Lantern Bridge", "Lanterns stay lit for people not ready to be seen.", "A letter changes hands inside a handshake.", ["kael_rivervale", "Kael Thornmantle counts who pays the toll."], ["gran_innkeep", "Gran Hesk hears the gossip from her stair."], "A toll coin comes up blank where a name was."],
  ["The Cider Cellar", "Apple, damp stone, and a barrel a day past ready.", "A loose brick hides paper, not coin.", ["gran_innkeep", "Gran Hesk listens at the stair."], ["isyra_veil", "Isyra Vale pays for a drink they do not finish."], "Prior Aldrin sleeps between the racks, and the paper is gone by morning."],
  ["The Mill Stairs", "Every step knocks a different note of wet wood.", "From the top step you can see which bridge lantern just died.", ["kael_rivervale", "Kael Thornmantle uses the spray to cover a short talk."], "A faded ribbon on the rail points at a lamp that is out."],
  ["The Masked Gallery", "Mirrors politely fail to remember faces.", "A mask left on a chair is already a message.", ["sera_llerivalen", "Seraphine DuMont walks the room and is never first to stop."], "Someone laughs two beats late, and the room allows it."],
  ["The Tide Ledger", "The river has the lowest shelf, and the lamps moved up.", "A line in the ledger has a sum and no name.", ["sera_llerivalen", "Seraphine DuMont reads who was paid to forget."], "The river-bell rings, and a fresh name blurs before the seal."],
  ["The Queen's Stair", "Marble, then a carpet that swallows sound, then marble.", "People climb to be seen and come down hoping not to be.", ["sera_llerivalen", "Seraphine DuMont knows which step creaks and who will pretend."], "A glove on the landing is addressed to one guest."],
  ["The Moonwell", "The pool holds the sky more faithfully than faces.", "A bracelet on the rim names someone who answers to another name.", ["lyra_silvergale", "Lyra Moonwhisper guards the quiet like a door."], "The next story a drinker tells comes out too clean."],
  ["The Vow Grove", "The bark is cut, healed, and cut again with promises.", "A fresh cut tries to close over a name.", ["lyra_silvergale", "Lyra Moonwhisper will not read a vow that hides its cost."], "Sap weeps from a name someone tried to seal shut."],
  ["The Archive Stair", "Shelves lean in until two people must choose who yields.", "A locked drawer is indexed as empty.", ["lyra_silvergale", "Lyra Moonwhisper climbs toward a gap in the catalog."], "The index and the drawer disagree, and the drawer is heavier."],
  ["The Iron Gate", "The cold starts on the tongue before it reaches the hands.", "The gate opens slower for an oath already broken.", ["theron_frosthold", "Theron Ashvein waits where exiles are made to stand."], "A slate of names is pale again by morning."],
  ["The Wolf Yard", "The wolves watch the stair, not the meat.", "A horn from the marches is not Frosthold's horn.", ["theron_frosthold", "Theron Ashvein will not draw steel in the yard."], "A cloth-wrapped chain is laid toward the hall, not the gate."],
  ["Scar Hall", "Honour is a list read aloud beside a stingy fire.", "The reader skips a name still cut under a bench.", ["theron_frosthold", "Theron Ashvein keeps the seat nearest the door."], "The polished shield is blank where a name was ground off."],
  ["The Cooling Floor", "Stone over a heat that never quite dies.", "An empty hook is a shape everyone has agreed not to see.", ["daren_ember", "Daren Coalhand is already on the next piece of work."], "A warm brand would open a door the next shift has not locked."],
  ["The Third Hook", "The hook that should hold the blade is bare.", "Four quiet minutes sit between the bell and the next boots.", ["daren_ember", "Daren Coalhand measures the empty air and does not joke."], "A smaller glove under the rail bears a pact-mark."],
  ["The Night Shift", "The forges are banked. The grudges are not.", "Someone counts hooks, reaches two, and stops.", ["daren_ember", "Daren Coalhand stays because a blade that leaves in the dark changes."], "A barred door is only leaned shut."],
  ["The Shifting Path", "The track agrees with you until you look back.", "A dry ribbon marks a thorn the path has not moved since morning.", ["marrow_silkwood", "Marrow Wick sings, and the path behaves."], "Step off for a flower, and the flower is behind you."],
  ["The Beautiful Clearing", "A clean column of sun in a room with hidden doors.", "Blink, and the way you entered is a wall of trunks.", ["marrow_silkwood", "Marrow Wick will not sit in the sun. They sit in the shade."], "A pack left in the light is lighter when you lift it."],
  ["The Story Toll", "A fallen tree over the one honest stream.", "A true story buys the path that still exists.", ["marrow_silkwood", "Marrow Wick already knows an ending you have not told."], "Lantern-bugs leave when the story is only a brag."],
  ["The Burnt Mile", "Black grass, and a fire that ended without agreeing to.", "Watch for a fire that is the wrong color.", ["commander_ash", "Commander Venn counts the living before she spends a laugh."], "Cart tracks stop, then return wider."],
  ["The Company Fire", "The only soft light the Marches allow after dark.", "A second, smaller fire answers from outside the ring.", ["commander_ash", "Commander Venn is the contract, and the contract is still breathing."], "The list of names is shorter than the bedrolls."],
  ["The Treaty Tent", "Canvas the color of old bone, lit so arguments cast shadows.", "A seal in a dish of ash would defend a village already gone.", ["commander_ash", "Commander Venn stands. A seated captain has already agreed."], "One cup is drunk. The other waits on a gouged border."],
] as const
```

Row shape: `name`, `mood`, `hook`, then one or two anchor pairs, then `encounter`. An anchor pair is `[npcId, line]`. The last element is always a string, the encounter. Only The Lantern Bridge and The Cider Cellar have two anchor pairs. Do not treat the encounter string as an anchor.

Anchor npc ids are the existing cast: `kael_rivervale`, `gran_innkeep`, `isyra_veil`, `sera_llerivalen`, `lyra_silvergale`, `theron_frosthold`, `daren_ember`, `marrow_silkwood`, `commander_ash`. Do not add NPCs to `story_memory`. Do not copy NPC secrets into `line`. Prior Aldrin is named in The Cider Cellar's encounter only. He does not need a second anchor object.

Lore, verbatim:

```ts
export const PLACE_LORE: Record<string, string> = {
  "The Lantern Bridge":
    "The lanterns on Rivervale's bridge are lit before the sun is gone, and they stay lit for people who are not ready to be seen. Cider-sweet air rises off the pilings, mixed with wet rope and horse. Merchants finish a bargain in the middle of the span, because a lie is harder where both banks can watch. Lovers meet at the third lamp and pretend they came for the mill wheel. Kael Thornmantle leans beside the toll bowl, amused, counting who pays and who only nods. A letter can change hands inside a handshake. When a name starts fading from a ledger, someone on this bridge has already watched the ink go thin.",
  "The Cider Cellar":
    "Under the Tarnished Flagon, the cider cellar keeps its own weather: apple, damp stone, and the sweet rot of a barrel that should have been tapped yesterday. Gran Hesk sends people down for a crate and listens at the stair, because the cellar tells her who is lying before the taproom does. Isyra Vale stands where the lantern does not quite reach, precise, and pays for a drink they do not finish. Prior Aldrin sometimes sleeps between the racks when the road has taken his voice. A loose brick behind the third cask hides paper, not coin. The river sound is louder here than in the street, as if the water wanted a vote.",
  "The Mill Stairs":
    "The mill stairs climb the wet side of Rivervale's wheel, and every step answers with a different knock of wood. Flour dusts the rail. The wheel throws cold spray on anyone who stops to talk, so conversations here are short and hard to overhear. At dusk the miller locks the upper door and leaves the lower flight open for people who are not ready to cross the bridge. A faded ribbon is tied to the rail and has been there so long the color is gone. From the top step you can see which lantern on the bridge has just gone out, and whose hands were under it.",
  "The Masked Gallery":
    "The masked gallery in Llerivalen is a long room of mirrors that have been politely asked not to remember faces. Perfume sits on the marble heavier than the music. Guests speak behind fans, and a favour given at the left door is already a debt by the right. Seraphine DuMont walks the length of it as the queen's handmaiden, polished, dry, never the first to stop. A mask left on a chair is a message. The floor is still dry here, which is how you know you are not yet in the part of the palace the river has claimed. Someone laughs two beats late, and the room pretends not to notice.",
  "The Tide Ledger":
    "The tide ledger is a clerk's room where the river has taken the lowest shelf and the clerks have moved the lamps up one step. Ink thins where the damp reaches it, and a name written too close to the water can blur before the seal is dry. Seraphine DuMont comes here when the gallery is too full of witnesses, patient, reading who was paid to forget. The door sticks at high tide. A bell on the river wall rings when the water touches it, and the clerks stop talking until it stops. The ledger's newest page has a line with no name, only a sum, and the sum is the cost of a person.",
  "The Queen's Stair":
    "The queen's stair is the one the palace uses when it wants a conversation to have an audience and no record. Boots strike marble, then a carpet that swallows the sound, then marble again. Lamps are set low so jewels read before faces do. Seraphine DuMont knows which step creaks and which guest will pretend it did not. A dropped glove is rarely an accident. From the landing you can see the masked gallery's doors and the first glint of tidewater in the court below. People climb this stair to be seen arriving. They come down it hoping not to be.",
  "The Moonwell":
    "The moonwell in Silvergale is a round pool that holds the sky more faithfully than it holds reflections of people. Silver leaves float and do not sink. The air smells of cold stone and crushed mint. Lyra Moonwhisper stands at the rim with her sleeves pinned, fierce about a quiet that other people treat as scenery. Drink from the well and the story you tell next comes out cleaner than you meant. Couples leave bracelets on the rim and come back to see if the well kept them. Tonight one bracelet is there and the name inside it is not the name the owner answers to.",
  "The Vow Grove":
    "The vow grove is a circle of silver trees whose bark has been cut, healed, and cut again with promises. The cuts are old enough to have faces if you stand too long. Lyra Moonwhisper will not read a vow aloud unless the speaker can say what it costs. Wind moves one tree at a time, never the whole grove, so a whisper on the east side does not reach the west. Moss takes the color of whatever cloth last knelt here. A fresh cut weeps a thin bright sap. It is not blood, and it is not nothing. Someone has carved a name and then tried to close the bark over it with both hands.",
  "The Archive Stair":
    "The archive stair in Silvergale is narrow, and the shelves lean in until two people cannot pass without choosing who turns sideways. Dust tastes like dry paper and rain. Lyra Moonwhisper climbs it with a shard-shaped gap in the catalog she will not explain to a stranger. Labels are written twice, once in a hand that is still here and once in a hand the shelf has started to forget. A ladder is missing its third rung. At the top, a window shows the moonwell as a coin. One drawer is locked from the inside. The index says the drawer is empty. The drawer is not empty.",
  "The Iron Gate":
    "Frosthold's iron gate is tall enough to make a rider feel briefly small, and the cold starts on the tongue before it reaches the hands. Wolf-fur collars, iron, and pine smoke. The guards ask for a name and write it on a slate that the wind scours pale by morning. Theron Ashvein stands where exiles are made to wait, clipped, honour-bound, not yet allowed to cross. A brazier burns without warming the air. Beyond the bars the yard is a square of packed snow and one dark stain the snow will not cover. The gate opens for oaths. It opens slower for people who have already broken one.",
  "The Wolf Yard":
    "The wolf yard is the square inside Frosthold's gate where the company's wolves are fed before the people are. Breath hangs. Straw is frozen into the corners. The wolves watch the stair, not the meat, which tells you who they were trained to notice. Theron Ashvein will not enter the yard with a weapon drawn, and the handlers respect him for that more than for his name. A chain has been wrapped in cloth so it will not sing. Someone has swept a path from the gate to the hall and left the rest of the snow dishonest. At night the wolves answer a horn from the marches, and the horn is not Frosthold's.",
  "Scar Hall":
    "Scar Hall is a long room of benches and repaired shields, and the fire is built for light more than heat. Honour here is a list read aloud, not a feeling. Theron Ashvein sits at the end nearest the door, because a man waiting on a false charge does not take the center. The stew smells of onion and smoke. A shield on the wall has been polished where a name was ground off. People eat fast and talk about the weather, which is how they talk about the gate. When the list is read, one name is skipped. Nobody asks. The skipped name is still cut into the underside of the bench, where a hand can find it.",
  "The Cooling Floor":
    "The cooling floor in Emberforge is a wide plate of stone over a heat that never quite dies. Glass threads tick as they shrink. The air tastes of hot metal and orange peel from a tea the smiths drink so their mouths remember something that is not ash. Daren Coalhand works with his hands already on the next thing, teasing, restless. A brand still warm can open a door the next shift has not locked. People court each other here because the noise covers a true sentence. One hook on the wall is empty, and everyone has agreed not to look at the shape of the absence.",
  "The Third Hook":
    "The third hook above the cooling floor holds whatever the shift is not supposed to lose. Tonight the hook is bare, and the leather collar that should cradle a blade has been warmed by a hand and then left. Daren Coalhand measures the empty air with two fingers and does not joke. The shift bell is a patient threat. Four quiet minutes live between the bell and the next boots on the gantry. Molten light comes up through the grate and paints the ceiling the color of a held breath. A glove lies under the rail, one size smaller than Daren's, and the cuff is embroidered with a pact-mark he was not meant to see on a friend.",
  "The Night Shift":
    "The night shift in Emberforge is the hours when the forges are banked and the grudges are not. Lamps are hooded. The walkways tick as they cool. Daren Coalhand stays because a blade that leaves in the dark does not come back as the same blade. Voices carry along the pipes, so people stand close and speak into a collar. Tea goes bitter. A door that should be barred is only leaned shut. From the gantry the cooling floor looks like a map of red countries. Someone is counting hooks. They reach two, and they stop, and the silence after the number is the loudest thing in the mill.",
  "The Shifting Path":
    "The shifting path in Silkwood is a track that agrees with you until you look back. Ferns brush the wrist. The light is green even at noon, and it smells of sap and something sweet that might be fruit or a mouth. Marrow Wick walks ahead without a lantern, cheerful, and the path behaves while they are singing. Step off to pick a flower and the flower is on the other side of you when you straighten. Birds go quiet in a circle, not a line. A ribbon on a thorn is the last mark a traveler left, and the ribbon is dry, which means the path has not moved that thorn since morning. It will.",
  "The Beautiful Clearing":
    "The beautiful clearing is a round of grass that looks like rest and is a room with the doors hidden. Sun falls in one clean column. The air is warm. Flowers turn toward whoever is speaking. Marrow Wick will not sit in the column. They sit in the shade and grin with too many teeth, and they tell you the clearing likes a compliment. A pack left in the sun is lighter when you pick it up. The path you entered by is still there if you do not blink. Blink, and it is a wall of pale trunks.",
  "The Story Toll":
    "The story toll is a fallen tree across a stream, and the stream is the only honest line in this part of Silkwood. Marrow Wick sits on the trunk and asks for a story the way other guides ask for coin. A small story buys a small crossing. A true one buys the path that still exists on the far bank. Water sounds like paper being turned. Lantern-bugs gather when a sentence is finished and leave when it is a brag. Marrow already knows the ending of one story you have not told. They do not say the ending. They tap the bark twice, which is their price for keeping it.",
  "The Burnt Mile":
    "The burnt mile is the first stretch of the Ashbound Marches where the grass is black and the wind still smells like a fire that ended yesterday and did not agree to end. Ash lifts and sticks to the teeth. Cart tracks stop, then start again wider, which means people ran and then came back for the wheels. Commander Venn walks it without comment, pragmatic, her laugh saved for when the count of the living is done. A single shoe is nailed to a post as a marker, not a relic. In the distance a company fire burns the right color for cooking, not for a roof. The wrong color is what you watch for.",
  "The Company Fire":
    "The company fire is a ring of stones and a cookpot, and it is the only soft light the Marches allow after dark. Fat smokes. Leather, horse, and onion. Commander Venn's people sit with their backs to the dark and their eyes on her, because she is the contract and the contract is still breathing. A map is weighted with a dagger and a tin cup. Someone is writing names, and the list is shorter than the bedrolls. Laughter happens and stops clean, the way a scarred laugh does when it remembers itself. Out past the firelight a second fire answers, smaller, and nobody in the ring pretends they did not see it.",
  "The Treaty Tent":
    "The treaty tent is canvas the color of old bone, lit from inside so every argument throws a shadow on the wall. It smells of ink, wet wool, and the iron of a brazier that has burned a document before. Commander Venn stands, she does not sit, because a seated captain is a captain who has already agreed. Two cups are poured. One is drunk. The table has a gouge where a knife explained a border. Outside, the company fire pops, and the sound arrives late, as if the night were reluctant to witness. A seal waits in a dish of ash. Press it, and a village that is already gone becomes a line someone can be paid to defend.",
}
```

Implement `resolvePlace` and `formatPlaceForPrompt` as specified in **AI prompt changes**. `formatWorldBibleForPrompt` in `lib/world/eldoria-bible.ts` imports them and drops the all-region return. Keep `ELDORIA_REGIONS` and `ELDORIA_FACTIONS` exported. Public pages and the old map still read the region list.

In `lib/ai/dm-context.ts` line 98, pass `location`, not `regionIdForLocation(location)`. You can leave the `regionIdForLocation` import if another symbol in the file uses it. If nothing uses it, remove the import.

- [ ] **Step 4: Run the place tests**

Run: `pnpm exec vitest run tests/world/places.test.ts tests/world/lore-pages.test.ts tests/ai/dm-context.test.ts`

Expected: PASS. If a lore word count is 79 or 121, fix that string until `words(lore)` is 80–120. Do not change the first sentence of two places to match. If a prompt packet is over 500 characters, shorten that place's `mood`, `hook`, `encounter`, or anchor `line`. Do not put `lore` into `formatPlaceForPrompt`.

- [ ] **Step 5: Commit**

```bash
git add lib/content/places.ts lib/world/eldoria-bible.ts lib/ai/dm-context.ts tests/world/places.test.ts tests/world/lore-pages.test.ts tests/ai/dm-context.test.ts
git commit -m "feat: add twenty-one places and one place in the prompt"
```

---

### Task 7: Show the place on the realm page and the map

**Files:**
- Modify: `lib/world/lore-pages.ts` (`LorePage` and `buildRegionPage`, about lines 16–68)
- Modify: `components/marketing/lore-article.tsx`
- Modify: `components/world-map.tsx` (region chip row about lines 146–160, list view about lines 209–241)
- Test: `tests/world/places-surface.test.ts`

**Interfaces:**
- Consumes: `placesInRegion`, `Place`.
- Produces: `LorePage.places?: { name: string; mood: string }[]`, set only on `kind === "region"`.

- [ ] **Step 1: Write the failing surface test**

Create `tests/world/places-surface.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { lorePageBySlug } from "@/lib/world/lore-pages"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("place surfaces", () => {
  it("names three moods on a region page and does not add a button", () => {
    const page = lorePageBySlug("frosthold")
    expect(page?.places).toHaveLength(3)
    expect(page?.places?.map((place) => place.name)).toEqual([
      "The Iron Gate",
      "The Wolf Yard",
      "Scar Hall",
    ])
    const article = read("components/marketing/lore-article.tsx")
    expect(article).toMatch(/Places/)
    expect(article).not.toMatch(/PrimaryAction|<button/)
    const silk = lorePageBySlug("silkwood")
    expect(silk?.related.some((link) => link.href.startsWith("/world/") && link.href !== "/world")).toBe(false)
  })

  it("wraps region chips and lists places in the map", () => {
    const map = read("components/world-map.tsx")
    expect(map).toMatch(/flex flex-wrap/)
    expect(map).toMatch(/placesInRegion|PLACES/)
    expect(map).not.toMatch(/overflow-x-auto/)
  })
})
```

The existing Silkwood test in `lore-pages.test.ts` must still pass. Do not add related links for sub-areas.

- [ ] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run tests/world/places-surface.test.ts`

Expected: FAIL because `page.places` is undefined.

- [ ] **Step 3: Render names and moods**

On `LorePage`, add optional `places?: { name: string; mood: string }[]`. In `buildRegionPage`:

```ts
places: placesInRegion(region.id).map((place) => ({ name: place.name, mood: place.mood })),
```

`region.id` is already the `Place["regionId"]` union. Do not put `lore`, `hook`, or `encounter` on the public page.

In `LoreArticle`, after the body paragraphs:

```tsx
{page.places && page.places.length > 0 ? (
  <section className="min-w-0 space-y-3">
    <h2 className="font-display text-base text-foreground">Places</h2>
    <ul className="space-y-3">
      {page.places.map((place) => (
        <li key={place.name} className="min-w-0">
          <p className="text-base text-foreground break-words">{place.name}</p>
          <p className="break-words">{place.mood}</p>
        </li>
      ))}
    </ul>
  </section>
) : null}
```

No link. No button.

- [ ] **Step 4: Map list**

In `components/world-map.tsx`, change the region chip container from `flex gap-1.5 overflow-x-auto` to `flex flex-wrap gap-1.5`. Remove `shrink-0` from those chips. Keep `min-h-11`.

In the list view, after the existing `WORLD_LOCATIONS` buttons, add a heading `Places` and a button per `PLACES` entry. `aria-pressed` when that place name is the selected row. On click, set a local selected place. The travel control you already render for a selected `WORLD_LOCATIONS` row must also work for a place: call `onLocationSelect(place.name)` when the parent passed it, with `min-h-11`, `text-base`, and `w-full`. Do not invent a second callback. If `onLocationSelect` is absent, the row still shows the name and mood and does not travel.

Do not add map pins. There is no new art. Do not restyle the stone-and-amber map into a second theme.

Selecting a place must not require horizontal scroll. The list is already inside `ScrollArea`.

- [ ] **Step 5: Run the tests**

Run: `pnpm exec vitest run tests/world/places-surface.test.ts tests/world/lore-pages.test.ts tests/pwa/mobile-a11y-source.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS. The map test in `mobile-a11y-source` still requires `min-h-11` and `aria-pressed={mapView === "map"}`.

- [ ] **Step 6: Commit**

```bash
git add lib/world/lore-pages.ts components/marketing/lore-article.tsx components/world-map.tsx tests/world/places-surface.test.ts
git commit -m "feat: show place names on the realm page and the map"
```

---

### Task 8: Acceptance gate

**Files:**
- Modify: `tests/lib/copy-lint.test.ts`
- Test: `tests/game/release2-3-gate.test.ts`

**Interfaces:**
- Consumes: `formatPromptHeroCard`, `formatWorldBibleForPrompt`, `formatPlaceForPrompt`, `PLACES`, `buildDmSystemPrompt`.
- Produces: one test file a reviewer can run to see the caps.

- [ ] **Step 1: Write the gate test**

Create `tests/game/release2-3-gate.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { formatPlaceForPrompt, PLACES, resolvePlace } from "@/lib/content/places"
import { formatWorldBibleForPrompt } from "@/lib/world/eldoria-bible"
import { selectionForPreset } from "@/lib/content/hero"
import { presetAppearance, presetLegacyLook } from "@/lib/game/appearance"
import { formatPromptHeroCard } from "@/lib/game/prompt-hero-card"
import { buildDmSystemPrompt } from "@/lib/ai/dm-context"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

describe("release 2 and 3 caps", () => {
  it("locks the hero card and the place packet", () => {
    const look = presetLegacyLook("enchantress")
    const card = formatPromptHeroCard("Maris", {
      gender: "woman",
      pronouns: "she/her",
      hair: look.hair,
      eyes: look.eyes,
      style: look.style,
      archetypeTitle: "The Enchantress",
      loveInterest: "anyone",
      appearance: presetAppearance("enchantress"),
      hero: selectionForPreset("enchantress"),
    })
    expect(card.length).toBeLessThanOrEqual(400)
    const memory = createEmptyStoryMemory({
      pronouns: "she/her",
      loveInterest: "anyone",
      lookVibe: card,
      pacingNote: "Slow-burn tension",
    })
    const prompt = buildDmSystemPrompt({
      mature: false,
      loveInterest: "anyone",
      memory,
      storySummary: "",
      partyInfo: "- Maris",
      sessionName: "The Sunken Court",
      location: "The Wolf Yard",
      identityLine: "Maris (she/her, woman) The Enchantress",
      mechanics: {
        skillBlock: "  Persuasion: +4",
        classFeatures: "  - Spellcasting",
        profBonus: 2,
        strMod: 0,
        dexMod: 2,
        playerDying: false,
      },
    })
    expect(prompt).not.toContain("HOW THE HERO LOOKS")
    expect(prompt).not.toContain("Story look:")
    expect(prompt.split(card).length - 1).toBe(1)
    expect(prompt).toContain("The Wolf Yard")
    expect(prompt).not.toContain("The Shifting Path")
    expect(formatWorldBibleForPrompt("The Wolf Yard").length).toBeLessThanOrEqual(900)
    for (const place of PLACES) {
      expect(formatPlaceForPrompt(place).length).toBeLessThanOrEqual(500)
    }
    expect(resolvePlace(undefined).id).toBe("rivervale.lantern-bridge")
  })
})
```

In `tests/lib/copy-lint.test.ts`, add one `it` that reads these files and expects them not to match `/mature|adult|nsfw|erotica|18\+|21+/`:

- `lib/content/hero.ts`
- `lib/content/places.ts`
- `lib/game/prompt-hero-card.ts`
- `components/character/hero-steps.tsx`
- `components/marketing/lore-article.tsx`
- `components/game/approach-pills.tsx`

Do not add `components/game/game-header.tsx` to that list. It already passes `matureCraft` into the in-game settings sheet. Renaming that prop is out of scope. The new files above must stay clean.

- [ ] **Step 2: Run the gate, then the full check**

Run: `pnpm exec vitest run tests/game/release2-3-gate.test.ts tests/lib/copy-lint.test.ts`

Expected: PASS.

Then run: `pnpm typecheck && pnpm test && pnpm build`

Expected: exit 0. Do not lower coverage thresholds to get there.

- [ ] **Step 3: Commit**

```bash
git add tests/game/release2-3-gate.test.ts tests/lib/copy-lint.test.ts
git commit -m "test: lock the hero card and place prompt caps"
```

## Acceptance checks

Run these after Task 8. A failing row means the implementation is not done.

### Automated

| Check | Command or assertion |
| --- | --- |
| Types, tests, build | `pnpm typecheck && pnpm test && pnpm build` |
| Card length | `formatPromptHeroCard` ≤ 400, and the enchantress fixture does not end in `…` |
| One hero block | System prompt contains the card once, and does not contain `HOW THE HERO LOOKS` or `Story look:` |
| Unused options | Knight card contains `loyal` and `daring` and not `watchful`. Shadow card contains the thieves' tools kit and not the longsword kit |
| Name gate | `heroNameDecision("a 16 year old nude").blocked` and `heroNameDecision("draw a real celebrity").blocked` |
| Kits | Every kit id resolves to two canonical items. Duplicate names are not inserted twice |
| Places | 21 entries, 7 regions × 3, each lore 80–120 words, 21 distinct first sentences |
| One place in the prompt | `formatPlaceForPrompt` ≤ 500 characters. `formatWorldBibleForPrompt` ≤ 900 characters and never contains `## ELDORIA (setting bible)` |
| Frosthold does not leak Silkwood | Prompt at `Frosthold` contains `The Iron Gate` and not `The Shifting Path` |
| Unknown location | `somewhere new` and `""` resolve to `rivervale.lantern-bridge` |
| Copy | The files in Task 8 do not contain `mature`, `adult`, `nsfw`, `erotica`, `18+`, or `21+` |
| No new model call | `lib/content/hero.ts`, `lib/content/places.ts`, and `app/actions/character-actions.ts` do not call `generateText` or `streamText` |
| No SQL | The implementation diff has no file under `scripts/` |

### Phone, at 390×844 and again at 1280×800

Do this in a browser, signed in, on a new tale. `prefers-reduced-motion: reduce` once. VoiceOver or the accessibility tree once on step 4: the selected trait's accessible name is its sentence, and `aria-pressed` is true.

| Check | Pass |
| --- | --- |
| Header | The tale name `The Sunken Court` is fully visible on its own row. It is not the single letter `T`. The hit-point meter is still a meter with an accessible name. Nothing on the header scrolls sideways |
| Approach | All five labels are on screen without a horizontal scrollbar. They wrap. Each chip is at least 44px tall. Text is 16px |
| Creator | No horizontal scroll at 375, 390, or 430. Inputs do not zoom the page (16px). The only filled button on each step is Next or Begin. Back and Randomize are not filled |
| Randomize | Produces a complete card: voice, two traits, fear, desire, backstory, kit, pace. Begin still works |
| Two kits | Create two heroes, or compare the two cards in the unit test, and confirm the kit phrases differ. On a real opening, the first sentence may mention the kit. Do not add a model call in CI to prove the sentence |
| Preset | Choosing The Scholar then Next fills the scholar selection, not a blank hero |
| Advanced | The advanced builder still creates a character, and the stored meta includes `hero` |
| Region page | `/world/frosthold` shows The Iron Gate, The Wolf Yard, and Scar Hall with moods. It does not add a second filled button. It does not show the encounter spark |
| Map | The place list can send `I travel to The Wolf Yard`. Region chips wrap |
| Reduced motion | Sheet and button motion follow `--dur-court` at 0. No new animation library |
| Public copy | View source or the copy-lint test. The creator is behind sign-in. The opt-in mode's name is not on step 1 |

### Cost

A fresh hero's narration system prompt stays within 8,150 input tokens per call before the place packet, and within 8,350 after it. The practical locks are the 400-character card once and the 500-character place packet once. The memory updater is unchanged and still one call. Images are unchanged.

## Self-review

- Release 2 in the roadmap (voice, two traits, fear, desire, kit from the existing catalog, slow-burn pace, no public explicit control) is Tasks 2–5. Appearance axes stay on step 3. Backstory is one of eight written lines. Romance is the existing drawn-to control plus a PG-13 dynamic. Presets and Randomize are step 1.
- Release 3 (21 places, 80–120 words, unique ledes, one hook, one encounter, people in a sentence, one place in the prompt, Rivervale fallback) is Tasks 6–7.
- The two 390px bugs are Task 1.
- Token caps are in the budget table and Task 8.
- No task adds SQL, a paid API, or a per-turn model call.

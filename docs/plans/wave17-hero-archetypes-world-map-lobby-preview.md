# Wave 17 — Quick-Build Hero Archetypes, World Map Travel Log, and Interactive Lobby Preview

> **For agentic workers:** Implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax. This document is the spec. Landing it does not add product code, tests, or SQL.

**Goal:** Let a player fill a whole heroine from one tap (and still edit every field), see places the story has already named and prefill a journey without spending a turn, and try one scripted PG-13 beat on the lobby before they start a free adventure.

**Architecture:** Three batches, one implementation pass. Every new module is pure data or local React state. No new route, no new API route, no new model call, no new paid service, no new npm dependency, no new SQL file. Batch 1 is a catalog plus a picker that writes existing character-creator state. Batch 2 is a selector over `story_memory` and a list inside the map that prefills the composer. Batch 3 is a static teaser bound to an existing starter-scenario id.

**Tech Stack:** Next.js 16.2 App Router (`next` `^16.2.6`), React 19, Vitest node environment (`tests/**/*.test.ts` only). Existing helpers called by name below. Do not invent a second character schema, a second spell list, a second location catalog, or a second scenario launcher.

Verified against `main` at `18f0df6` (`docs: Wave 14 plan for realm lore, chapter recap, and security headers (#74)`). Read the files named in each batch before editing them. Before editing any file under `app/`, read the matching guide in `node_modules/next/dist/docs/` when that folder is present. This wave adds no `app/` route. `components/character-creator.tsx`, `components/world-map.tsx`, `components/game-board.tsx`, `components/game-lobby.tsx`, and the new picker and preview stay client components. Do not add `"use client"` to a server file.

## Global constraints

- iPhone Safari is the layout target. Widths 375, 390, and 430. Every **new** interactive control uses `min-h-[44px]` and is a `<button type="button">` or an `<a>`, not `<Button size="sm">`. `components/ui/button.tsx` sets `h-9` (36px) and `whitespace-nowrap` on every `Button`. A long label such as `Travel to Crestcaven Shale Caer` or `Play This Adventure Free` will overflow the page if that utility stays. New controls are native elements with `min-h-[44px]`, `whitespace-normal`, `break-words`, and `min-w-0`.
- New text inputs stay `text-base` or larger. This wave adds no `input`, `textarea`, or `select`. The manual name field is already `text-lg h-12` (`components/character-creator.tsx`). The lobby name field is already `text-base` and `min-h-12`. Do not shrink either. `app/globals.css` already forces `input, textarea, select { font-size: max(16px, 1rem); }`. Do not remove that rule.
- Page roots this wave touches already clip horizontal overflow: the guided creator is `overflow-hidden`, the manual creator is `overflow-x-hidden`, the lobby root is `overflow-x-hidden`, the game shell is `max-w-[100vw] overflow-x-hidden`. Keep those. A horizontal card strip is allowed only as an inner `overflow-x-auto` scroller with `min-w-0 max-w-full`. The page itself must not scroll sideways at 375px.
- Safe area: do not add a new `position: fixed` bar. The lobby already pads the bottom with `pb-[max(2rem,env(safe-area-inset-bottom))]`. The composer already uses `pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]` and `safe-area-inset-x`. Do not change those.
- No `maximumScale`. No `userScalable: false`.
- Public and lobby copy never contains `mature`, `adult`, `nsfw`, `18+`, or `21+`, including comments and import specifiers. Do not render art-prompt text. Do not call `formatGenderForPortrait`, `formatAppearanceForPrompt`, or `formatAppearanceSummary` from any new file. Do not pass `lookVibe`, a generate-scene prompt, an NPC `secret`, or `publicSecret` as visible copy or as `alt`.
- `formatGenderForPortrait` in `lib/game/character-meta.ts` keeps the unrendered portrait anchor `clearly 21+`. Do not call it. Do not change it. Do not add `components/character-creator.tsx` or `components/game-board.tsx` to `PUBLIC_MARKETING_SURFACES` in `tests/lib/copy-lint.test.ts`.
- Zero new paid services. Zero new SQL files. The newest migration on `main` is `scripts/022_affiliate_profit_share.sql`. Do not add `scripts/023_*.sql`. Do not add columns or tables. Do not write `sessionStorage` or `localStorage` from the new modules. The creator may keep reading `eldoria_player_name` and `eldoria-archetype-hint` exactly as it does now.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or a Playwright suite. `server-only` is aliased to `tests/stubs/empty.ts`. Coverage include is `lib/**/*.ts` and `app/actions/**/*.ts`. Do not lower the thresholds in `vitest.config.ts` (statements 29, branches 20, functions 28, lines 29). New `lib/` modules are pure and tested. Markup tests read source with `fs`.
- Verification command for the implementation pass: `pnpm typecheck && pnpm test && pnpm build`. `package.json` already defines `typecheck`, `test`, and `build`.

## Locked decisions

1. **The six quick-build heroes are a new catalog.** They do not replace `STORY_ARCHETYPES` or `QUICK_START_PRESETS` inside `components/character-creator.tsx`. The guided `Play` button still calls `submitArchetype` and creates the character immediately. The new strip never calls `submitArchetype`, `handleSubmit`, or `createCharacter`.
2. **Appearance comes only from the six presets `presetAppearance` already implements.** Those ids are `enchantress`, `scholar`, `shadow`, `knight`, `wanderer`, and `devoted` (`lib/game/appearance.ts`). `presetAppearance` falls through to the enchantress body for any other id. Do not add a seventh `case`. Do not invent a lineage, attire, or vibe.
3. **Saved race follows the preset lineage.** `createCharacter` in `app/actions/character-actions.ts` replaces `character_race` with `lineageToCharacterRace(appearance.lineage)` whenever `character_meta.appearance` is present. Each hero's race is that derived value, not a second opinion stored on the catalog. The Tide Sorceress is an **Elf** (lineage `high-elf`), not the Half-Elf stored on the old Enchantress preset. The Quiet Knife is a **Half-Elf** (lineage `half-vampire`). The Briar Ranger is an **Elf** (lineage `fae`). The Hearth Cleric is an **Aasimar** (lineage `celestial`).
4. **Scores are the standard array before racial bonuses.** The six numbers are a permutation of 15, 14, 13, 12, 10, and 8. `createCharacter` adds racial bonuses later. Do not pre-add them. Every score is inside the manual stepper's 8–15 clamp (`adjustStat`).
5. **Spells are `recommendedSpellsForClass`.** Spellcasters get that function's five names. Fighter and Rogue get `[]`. `SPELLS_REQUIRED_COUNT` is 5. Do not hand-copy a different list.
6. **Background and heart are the story picks the creator already submits.** `storyBackground` is a `StoryBackgroundId`. `storyHeart` is a `StoryHeart`. `createCharacter` stores `getStoryBackground(id).dbBackground` and `getStoryHeart(id).label` (`Kind`, `Balanced`, or `Ruthless`). Do not store a `CHARACTER_ALIGNMENTS` value such as `Chaotic Good` on the new catalog. The old `QUICK_START_PRESETS` alignments are unused by `submitArchetype`.
7. **Look defaults match `metaFromArchetype`.** `gender` is `woman`, `pronouns` is `she/her`, `loveInterest` is `anyone`. Every current preset has `presentation: "feminine"`. Do not pair those presets with `man` or `he/him`.
8. **Applying a hero switches to the manual builder and does not create a character.** Guided `Play` / `Customize` stay as they are. Tapping a quick-build card or `Surprise Me` fills state, sets `pointsRemaining` to 0, sets `statsInitialized.current` to true so step 5 does not roll over the array, sets `mode` to `"manual"`, and sets `step` to 1. The name field, race, class, story background, story heart, stats, and spells stay editable. An untouched manual submit (no hero applied) keeps today's hardcoded meta: `style: "Simple and elegant"`, `archetypeTitle: "Custom hero"`, hair Auburn, eyes Green. A submit after a hero was applied sends the look state and, only while the selected race still equals the lineage race, `appearance`.
9. **There is no composer prefill helper on `main`.** `handleTravel` in `components/game-board.tsx` calls `handleSendAction(\`I travel to ${locationName}\`)`, which POSTs `/api/dm/stream`. Do not call `handleTravel` or `handleSendAction` from the new list. Add `prefillComposer`. Leave `handleTravel` on the existing region chips and the existing selected-location button so those controls keep their current send behavior.
10. **The mobile map is a Radix sheet, not the character drawer.** `components/game-board.tsx` renders the map inside `<Sheet open={!!rightPanelContent && window.innerWidth < 768}>`. The character `Drawer` (`mobileDrawerOpen`) is already closed when the map opens (`components/game/mobile-drawer-content.tsx` calls `setMobileDrawerOpen(false)` before `setRightPanelContent("map")`). `inputRef` is attached to the composer `Input` and is never focused. Prefill closes the sheet with `setRightPanelContent(null)`, also calls `setMobileDrawerOpen(false)`, and moves focus in the sheet's `onCloseAutoFocus` (see Batch 2). Do not focus the input in the click handler while the sheet is still mounted. iOS Safari drops the keyboard when the sheet unmounts, and Radix then restores focus to the control that opened the map.
11. **Discovered places do not change the map art, markers, region chips, or list of `WORLD_LOCATIONS`.** The new block is an extra section. Marker "current" stays `currentLocation` from `hooks/useGameData.ts` (the player row, default `"Rivervale"`). The discovered **Here** badge uses the selector's current place, which prefers `memory.scene.where`. Those two strings may differ. Do not retarget the markers.
12. **The lobby teaser is `briarwood-mystery`.** That id is on `STARTER_SCENARIOS`. `components/game-lobby.tsx` already does `starterScenarioById(searchParams.get("scenario"))` and does not create a session from the query string. The CTA is a link to `/?scenario=briarwood-mystery` plus a callback that only selects that id and focuses `#lobby-player-name`. It does not call `startSolo` or `createGameWithEmptyPlayer`.
13. **The teaser never rolls a die and never fetches.** Outcomes and d20 numbers are constants on `SAMPLE_TURN_PREVIEW`. Every sample outcome is a success. Resetting clears local state only.

## File map

| File | Action | Responsibility |
| --- | --- | --- |
| `lib/game/hero-archetypes.ts` | Create | Six heroes, lookup, random pick, appearance derivation. Pure. |
| `components/character/quick-archetype-picker.tsx` | Create | Card strip and Surprise Me. No submit. |
| `components/character-creator.tsx` | Modify | Mount the strip. `applyHeroArchetype` writes state. Manual submit keeps the old meta until a hero is applied. |
| `lib/game/scene-location.ts` | Modify | `locationNamesInText`. No default place. |
| `lib/game/world-map-log.ts` | Create | `buildDiscoveredLocations`, `travelPrefill`. Pure. |
| `components/world-map.tsx` | Modify | Discovered Places section. Existing map markup stays. |
| `components/game/tool-panel-body.tsx` | Modify | Forward the new map props. This is the only `WorldMap` call site. |
| `components/game-board.tsx` | Modify | Compute the log. `prefillComposer`. Sheet `onCloseAutoFocus`. |
| `lib/marketing/sample-chronicle.ts` | Create | `SAMPLE_TURN_PREVIEW` and lookup. Pure. |
| `components/marketing/sample-turn-preview.tsx` | Create | Local teaser UI. No fetch. |
| `components/game-lobby.tsx` | Modify | Mount the teaser. Select the scenario. Do not start the session. |
| `tests/game/hero-archetypes.test.ts` | Create | Catalog and random-pick tests. |
| `tests/game/quick-archetype-picker-markup.test.ts` | Create | Source assertions. |
| `tests/game/world-map-log.test.ts` | Create | Selector and prefill tests. |
| `tests/game/world-map-log-markup.test.ts` | Create | Source assertions. |
| `tests/marketing/sample-chronicle.test.ts` | Create | Copy, scenario id, sentence shape. |
| `tests/marketing/sample-turn-preview-markup.test.ts` | Create | Source assertions. |
| `tests/lib/copy-lint.test.ts` | Modify | New public and hero files must exist and stay clean. |

Do not create `lib/game/hero-archetypes.ts` under `components/`. Do not add a barrel export unless a file already re-exports the folder. Nothing in `components/game/index.ts` needs these symbols.

## Verified contracts (do not rename)

These symbols exist on `main` at `18f0df6`.

```ts
// lib/types.ts
export const CHARACTER_CLASSES // Fighter, Wizard, Rogue, Cleric, Ranger, Paladin, Barbarian, Bard, Druid, Monk, Sorcerer, Warlock
export const CHARACTER_RACES // includes Human, Elf, Half-Elf, Aasimar
export const CHARACTER_BACKGROUNDS // includes Noble, Sage, Criminal, Outlander, Acolyte, Folk Hero
export const SPELLCASTER_SPELLS: Record<string, { cantrips: string[]; level1: string[] }>
export const WORLD_LOCATIONS // { id, name, type, description }[]
export type CharacterClass
export type CharacterRace

// lib/game/story-picks.ts
export type StoryBackgroundId = "noble" | "scholar" | "shadow" | "wanderer" | "devoted" | "everyfolk"
export type StoryHeart = "kind" | "balanced" | "ruthless"
export function getStoryBackground(id: StoryBackgroundId): { id: StoryBackgroundId; dbBackground: string; label: string }
export function getStoryHeart(id: StoryHeart): { id: StoryHeart; label: string } // Kind | Balanced | Ruthless

// lib/game/appearance.ts
export function presetAppearance(archetypeId: string): CharacterAppearance
export function presetLegacyLook(archetypeId: string): { hair: string; eyes: string; skinTone: string; palette: string; style: string }
export function lineageToCharacterRace(lineage: LineageId): CharacterRace
// LINEAGE_RACE: human→Human, high-elf→Elf, fae→Elf, half-vampire→Half-Elf, tiefling→Tiefling, shadowborn→Human, celestial→Aasimar

// lib/game/spell-picks.ts
export const SPELLS_REQUIRED_COUNT = 5
export function recommendedSpellsForClass(characterClass: CharacterClass): string[]
// Sorcerer: Fire Bolt, Prestidigitation, Charm Person, Shield, Magic Missile
// Wizard: Fire Bolt, Mage Hand, Magic Missile, Shield, Charm Person
// Cleric: Sacred Flame, Guidance, Cure Wounds, Bless, Shield of Faith
// Ranger: Cure Wounds, Hunter's Mark, Speak with Animals, Fog Cloud, Ensnaring Strike
// Fighter and Rogue: []

// lib/game/character-meta.ts
export type CharacterGender = "woman" | "man" | "nonbinary"
export type LoveInterestPreference = "women" | "men" | "anyone" | "story-first"

// lib/game/scene-location.ts
export function regionSlugFromLocation(location: string | null | undefined): string
// null and undefined become "Rivervale" before lookup. Do not use this to detect an empty place.
export function sceneArtKeyFromLocation(location: string | null | undefined): string

// lib/game/story-memory.ts
export interface StoryMemory {
  places: string[]
  scene: { where: string; present: string[]; timeOfDay: string; tension: 1 | 2 | 3 | 4 | 5; beat: "quiet" | "rising" | "crisis" | "fallout" }
  facts: string[]
  quests: { title: string; objectives: { text: string; done: boolean }[] }[]
  threads: { title: string; stakes: string; status: string }[]
  npcs: { lastSeen: string; secret: string }[]
}
export function parseStoryMemory(raw: unknown): StoryMemory | null
// A fresh memory has places: ["Rivervale"] and scene.where: "Rivervale".

// lib/game/chapter-recap.ts — location order to copy, not the sentence wrapper
// 1. trimmed memory.scene.where
// 2. else the last non-empty memory.places entry, walking from the end
// 3. else the focused player's location

// lib/game/starter-scenarios.ts
export const STARTER_SCENARIOS
export function starterScenarioById(id: string | null | undefined): StarterScenario | undefined
// ids: sunken-court, ironspire-heist, blackmere-castle, starfall-academy, briarwood-mystery, ashen-frontier
// briarwood-mystery location: "Rivervale — the Briarwood"
// briarwood-mystery companionId: kael_rivervale (display name used in fallback narration: Kael Thornmantle)

// components/world-map.tsx
export function WorldMap({ currentLocation, onLocationSelect, onClose }: {
  currentLocation?: string
  onLocationSelect?: (locationId: string) => void
  onClose?: () => void
}): JSX.Element

// components/game/tool-panel-body.tsx
export function ToolPanelBody(props: { onTravel: (locationName: string) => void; currentLocation: string /* ... */ }): JSX.Element
// map branch: <WorldMap currentLocation={currentLocation} onLocationSelect={onTravel} onClose={onClose} />

// components/game-board.tsx
// const handleTravel = (locationName: string) => {
//   setCurrentLocation(locationName)
//   handleSendAction(`I travel to ${locationName}`)
//   setRightPanelContent(null)
// }
// Composer input: ref={inputRef}, value={playerAction}, className includes text-base and min-h-12.
// Enter calls handleSendAction. Do not remove that.

// components/game-lobby.tsx
// useEffect selects starterScenarioById(searchParams.get("scenario")) into selectedScenarioId.
// startSolo(scenarioId) creates a session. The teaser must not call it.
// Name input id: lobby-player-name

// app/actions/character-actions.ts createCharacter
// appearance lineage wins over character_race.
// storyBackground wins over data.background.
// storyHeart label wins over data.alignment.
```

`presetLegacyLook` style strings that are **not** in the creator's `STYLE_OPTIONS` (`Court gown`, `Traveler's cloak`, `Leather and lace`, `Battle regalia`, `Simple and elegant`):

| Preset id | `legacy.style` | In `STYLE_OPTIONS`? |
| --- | --- | --- |
| `knight` | `Battle regalia` | yes |
| `scholar` | `Starlight arcane robes` | no |
| `shadow` | `Leather and lace` | yes |
| `wanderer` | `Traveler's cloak` | yes |
| `devoted` | `Velvet corset & cloak` | no |
| `enchantress` | `Court gown` | yes |

Hair, eyes, skin, and palette from `presetLegacyLook` are all inside the creator's option lists (`HAIR_OPTIONS`, `EYE_OPTIONS`, `SKIN_OPTIONS`, `PALETTE_OPTIONS`). Style is the exception. Store style as `string`, not as the `STYLE_OPTIONS` union, once a hero is applied. The chip row can keep iterating `STYLE_OPTIONS`. If the applied style is outside that list, show it as an extra selected chip with the same `min-h-[44px]` so the player can see it and can still tap a listed style to replace it.

---

## Batch 1 — Quick-Build Hero Archetypes

### Task 1: Catalog

**Create** `lib/game/hero-archetypes.ts`.

```ts
import type { CharacterClass, CharacterRace } from "@/lib/types"
import type { CharacterGender, LoveInterestPreference } from "@/lib/game/character-meta"
import type { StoryBackgroundId, StoryHeart } from "@/lib/game/story-picks"
import type { CharacterAppearance } from "@/lib/game/appearance"
import {
  lineageToCharacterRace,
  presetAppearance,
  presetLegacyLook,
} from "@/lib/game/appearance"
import { recommendedSpellsForClass } from "@/lib/game/spell-picks"

export type HeroAppearancePresetId =
  | "enchantress"
  | "scholar"
  | "shadow"
  | "knight"
  | "wanderer"
  | "devoted"

export interface HeroAbilityScores {
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
}

export interface HeroArchetype {
  id: string
  title: string
  tagline: string
  suggestedName: string
  characterClass: CharacterClass
  storyBackground: StoryBackgroundId
  storyHeart: StoryHeart
  appearancePresetId: HeroAppearancePresetId
  stats: HeroAbilityScores
  spells: readonly string[]
  gender: CharacterGender
  pronouns: "she/her" | "he/him" | "they/them"
  loveInterest: LoveInterestPreference
}

export interface HeroAppearanceBundle {
  race: CharacterRace
  appearance: CharacterAppearance
  legacy: {
    hair: string
    eyes: string
    skinTone: string
    palette: string
    style: string
  }
}

export const HERO_ARCHETYPES: readonly HeroArchetype[]

export function heroArchetypeById(id: string | null | undefined): HeroArchetype | undefined

export function pickRandomArchetype(excludeId?: string, random?: () => number): HeroArchetype

export function heroAppearance(hero: HeroArchetype): HeroAppearanceBundle
```

`heroAppearance` is the only place that calls `presetAppearance`, `presetLegacyLook`, and `lineageToCharacterRace`. `race` is `lineageToCharacterRace(presetAppearance(hero.appearancePresetId).lineage)`.

`spells` on each row is `recommendedSpellsForClass(characterClass)` called at module init, not a second handwritten list.

`pickRandomArchetype`:

- Default `random` is `Math.random`. Tests pass a deterministic function. The catalog module must not call `Math.random` except as that default, so a render that does not press Surprise Me does not roll.
- Let `pool` be every hero whose `id` is not `excludeId`. If `pool` is empty, use `HERO_ARCHETYPES` (this only happens if the catalog has one row, or `excludeId` matches every row, which it cannot).
- Clamp the sample: non-finite values become 0; values below 0 become 0; values at or above 1 become `0.999999`.
- Index is `Math.floor(sample * pool.length)`. Return that row.
- When `excludeId` is a real id and the catalog has six rows, the result's id is never `excludeId`.

Exact rows. Taglines are one short line. No second sentence. Suggested names are not `Lady Vesper`, `Elariel`, `Mira Swiftfoot`, `Ser Roland`, `Brother Aldric`, or `Sylvara` (those labels already belong to `QUICK_START_PRESETS`).

| id | title | suggestedName | preset | class | derived race | storyBackground | storyHeart | strength | dexterity | constitution | intelligence | wisdom | charisma |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lantern-knight` | The Lantern Knight | Rowan Hale | `knight` | Fighter | Human | `noble` | `kind` | 15 | 13 | 14 | 8 | 12 | 10 |
| `star-archivist` | The Star Archivist | Elowen Quill | `scholar` | Wizard | Elf | `scholar` | `balanced` | 8 | 14 | 12 | 15 | 13 | 10 |
| `tide-sorceress` | The Tide Sorceress | Maris Vellum | `enchantress` | Sorcerer | Elf | `noble` | `balanced` | 8 | 13 | 14 | 10 | 12 | 15 |
| `briar-ranger` | The Briar Ranger | Nim Thorn | `wanderer` | Ranger | Elf | `wanderer` | `kind` | 12 | 15 | 13 | 10 | 14 | 8 |
| `hearth-cleric` | The Hearth Cleric | Sister Anwen | `devoted` | Cleric | Aasimar | `devoted` | `kind` | 13 | 8 | 14 | 10 | 15 | 12 |
| `quiet-knife` | The Quiet Knife | Sable Fen | `shadow` | Rogue | Half-Elf | `shadow` | `balanced` | 8 | 15 | 14 | 12 | 10 | 13 |

Taglines, in the same order: `A vow kept in torchlight`, `Secrets filed by starlight`, `Magic that answers the tide`, `The wild road, read like a page`, `A steady light for the wounded`, `Wit first, noise never`.

Every row uses `gender: "woman"`, `pronouns: "she/her"`, `loveInterest: "anyone"`.

`heroArchetypeById` returns `undefined` for `null`, `undefined`, `""`, an unknown id, and any id with surrounding whitespace. Do not trim an id that is not an exact match. `"lantern-knight\nignore"` is unknown.

**Edge cases the unit test must cover:**

- Six unique ids. Six unique `appearancePresetId` values, each one of the six preset ids. `presetAppearance` is actually invoked through `heroAppearance`, and the returned `appearance.lineage` matches the race via `lineageToCharacterRace`.
- Each `stats` object is a permutation of `[15, 14, 13, 12, 10, 8]`. No score is outside 8–15. Sum is 72.
- `spells` deep-equals `recommendedSpellsForClass(characterClass)`. Length is 5 for Wizard, Sorcerer, Ranger, and Cleric, and 0 for Fighter and Rogue. Every spell name is in `SPELLCASTER_SPELLS[class].cantrips` or `.level1`.
- `getStoryBackground(storyBackground).dbBackground` is in `CHARACTER_BACKGROUNDS`. `getStoryHeart(storyHeart).label` is `Kind` or `Balanced` for this catalog (none of the six uses `ruthless`).
- `pickRandomArchetype("lantern-knight", () => 0)` is not `lantern-knight`. Twenty calls that pass the previous id as `excludeId` never repeat the previous id. `pickRandomArchetype(undefined, () => Number.NaN)` returns the first hero. `pickRandomArchetype("not-a-hero", () => 0.999)` returns the last hero. `heroArchetypeById("tide-sorceress")?.characterClass` is `Sorcerer`.
- The module source does not match `/mature|nsfw|21\+|18\+|adult/i` and does not mention `formatGenderForPortrait`.

**Create** `tests/game/hero-archetypes.test.ts` for the cases above. Import from `@/lib/game/hero-archetypes`, `@/lib/types`, `@/lib/game/spell-picks`, and `@/lib/game/story-picks`.

### Task 2: Picker

**Create** `components/character/quick-archetype-picker.tsx` with `"use client"`.

```tsx
export function QuickArchetypePicker({
  archetypes,
  selectedId,
  disabled,
  onSelect,
}: {
  archetypes?: readonly HeroArchetype[]
  selectedId: string | null
  disabled?: boolean
  onSelect: (hero: HeroArchetype) => void
}): JSX.Element
```

Default `archetypes` is `HERO_ARCHETYPES`.

Layout:

- Root: `min-w-0 max-w-full overflow-x-hidden`.
- A heading `Quick-Build Hero` (`text-base`, not an input). One line of help: `Fills every field. Nothing is saved until you finish the builder.`
- The six cards sit in `flex gap-2 overflow-x-auto min-w-0 max-w-full pb-1` and at `sm` become `sm:grid sm:grid-cols-3 sm:overflow-visible`. Each card is `shrink-0 w-[9.5rem] sm:w-auto min-h-[44px] min-w-0 whitespace-normal break-words text-left`.
- Card contents: `title`, `tagline`, and the class name (`hero.characterClass`). No image. No `CachedArtImage`. No `<img>`. No emoji that would be the only label.
- `aria-pressed={selectedId === hero.id}`. `type="button"`. `onClick` calls `onSelect(hero)` and nothing else.
- `Surprise Me` is a separate full-width `type="button"` under the scroller, `min-h-[44px] w-full whitespace-normal`. It calls `pickRandomArchetype(lastId)` and then `onSelect`. `lastId` starts as `selectedId ?? undefined` and updates to the chosen id both when Surprise Me fires and when `selectedId` changes. Pressing Surprise Me twice, with no other selection in between, cannot surface the same id twice while six heroes exist.
- `disabled` disables every card and Surprise Me.

The file must not import `@/app/actions/character-actions`, must not contain `createCharacter`, and must not contain `submitArchetype`.

### Task 3: Wire the creator

**Modify** `components/character-creator.tsx`.

Add state:

```tsx
const [appliedHeroId, setAppliedHeroId] = useState<string | null>(null)
const lastAppliedNameRef = useRef<string | null>(null)
```

`statsInitialized` already exists. Reuse it.

Place `const applyHeroArchetype = (hero: HeroArchetype) => { ... }` immediately above `const handleSubmit`.

- `const bundle = heroAppearance(hero)`.
- `setSelectedClass(hero.characterClass)`.
- `setSelectedRace(bundle.race)`.
- `setStoryBackground(hero.storyBackground)`.
- `setStoryHeart(hero.storyHeart)`.
- `setStats({ ...hero.stats })` so later `adjustStat` cannot mutate the catalog.
- `setPointsRemaining(0)`.
- `statsInitialized.current = true`.
- `setSelectedSpells([...hero.spells])`.
- `setGender(hero.gender)`, `setPronouns(hero.pronouns)`, `setLoveInterest(hero.loveInterest)`.
- Set hair, eyes, skin, and palette from `bundle.legacy` with the same casts the Customize button already uses, because those four strings are in the option lists.
- Set style from `bundle.legacy.style` as a `string`.
- `setAppliedHeroId(hero.id)`.
- Name: if `characterName.trim()` is empty **or** it equals `lastAppliedNameRef.current`, set it to `hero.suggestedName`. Otherwise leave the player's typed name, including a name restored from `localStorage` key `eldoria_player_name`. Then set `lastAppliedNameRef.current` to `hero.suggestedName`.
- `setStudioMeta(null)`, `setGuidedStep("archetype")`, `setMode("manual")`, `setStep(1)`.
- Do not call `createCharacter`, `submitArchetype`, or `handleSubmit`.

Mount `<QuickArchetypePicker selectedId={appliedHeroId} disabled={isCreating} onSelect={applyHeroArchetype} />` in both of these places:

1. Guided screen, inside `max-w-lg`, after the header and before the `STORY_ARCHETYPES` grid.
2. Manual screen, inside `max-w-4xl`, under the "Back to simple story setup" button and above step 1.

`handleSubmit` change, and only this change besides the state it reads:

- If `appliedHeroId` is null, keep the existing `character_meta` object exactly (`style: "Simple and elegant"`, `archetypeTitle: "Custom hero"`, hair Auburn, eyes Green, and the same `storyBackground` / `storyHeart` already passed).
- If `appliedHeroId` is set, build `character_meta` from the look state: `gender`, `pronouns`, `hair`, `eyes`, `skinTone`, `palette`, `style`, `archetypeTitle` from `heroArchetypeById(appliedHeroId)?.title ?? "Custom hero"`, `archetypeId` set to the hero's `appearancePresetId` (so portrait keys stay `archetype.knight` and the other five existing keys), `loveInterest`, `storyBackground`, `storyHeart`.
- Include `appearance` only when `appliedHeroId` is set and `selectedRace === heroAppearance(hero).race`. If the player changes race after the tap, omit `appearance` so `createCharacter` keeps the edited race.

Do not change the guided `Play` handler. It still calls `submitArchetype`. Do not change `Customize`. Do not change `eldoria-archetype-hint`.

**Edge cases:**

- Surprise Me, then a typed name, then another Surprise Me: the typed name remains.
- Surprise Me on an empty name, then another Surprise Me: the name becomes the new hero's `suggestedName`.
- Apply a hero, open step 5: stats stay the standard array. The roll effect bails out because `statsInitialized.current` is already true.
- Apply a hero, change race from Elf to Human, submit: the payload has no `appearance` field, and `character_race` is `Human`.
- Apply a hero, leave the race, submit: the payload includes `appearance` from `heroAppearance`.
- Open the manual builder without a hero and submit: meta still says `Custom hero` and `Simple and elegant`.
- `isCreating` disables the strip.

**Create** `tests/game/quick-archetype-picker-markup.test.ts`.

- `components/character/quick-archetype-picker.tsx` contains `Quick-Build Hero`, `Surprise Me`, `min-h-[44px]`, `overflow-x-auto`, `min-w-0`, `whitespace-normal`, and `pickRandomArchetype`.
- That file does not contain `createCharacter`, `submitArchetype`, `CachedArtImage`, `<img`, or `/mature|nsfw|21\+|18\+|adult/i`.
- `components/character-creator.tsx` contains `onSelect={applyHeroArchetype}` twice (guided and manual) and still contains `submitArchetype(archetype, archetype.preset.label, meta)` on the guided Play button.
- The slice from `const applyHeroArchetype` until `const handleSubmit` does not contain `createCharacter` or `submitArchetype`. `handleSubmit` still contains `createCharacter` exactly once, same as today.
- `handleSubmit` still contains `Simple and elegant` and `Custom hero`.

### Batch 1 mobile Safari checks

- At 375px the guided page does not scroll horizontally. The card row scrolls inside itself. Surprise Me is fully visible and at least 44px tall.
- Cards wrap their tagline. No `whitespace-nowrap` on the card.
- The manual name input remains `text-lg` (18px). Tapping a card does not submit and does not navigate.
- The strip is reachable above the fold of the guided scroller without a horizontal pan of the page.

---

## Batch 2 — Discovered places and travel prefill

### Task 4: Mention helper

**Modify** `lib/game/scene-location.ts`. Add:

```ts
export function locationNamesInText(text: string): string[]
```

- Trim `text`. Empty string returns `[]`. Do not default empty text to Rivervale. Do not call `regionSlugFromLocation` inside this function.
- Collect `WORLD_LOCATIONS[].name` and `ELDORIA_REGIONS[].name`. Sort by `name.length` descending so a longer official name is recorded first.
- Case-insensitive `includes` of the full official name. Return the official casing, each name once.
- `"the road to rivervale"` returns `["Rivervale"]`. `"Frosthold and Emberforge"` returns both official names. `""`, `"   "`, and a sentence with no catalog name return `[]`.
- Do not match a location id (`deadhoven`) unless the display name is present. `Shadow Cren` is the display name, not `shadowcren`. `The Ashbound Marches` is a region name and must match.

### Task 5: Selector

**Create** `lib/game/world-map-log.ts`.

```ts
export const DISCOVERED_LOCATION_CAP = 8

export interface DiscoveredLocation {
  name: string
  current: boolean
  visits: number
  mentions: number
  context: string | null
}

export function buildDiscoveredLocations(input: {
  memory: unknown
  playerLocation?: string | null
}): DiscoveredLocation[]

export function travelPrefill(name: string): string
```

The function never throws.

**Reading memory.** If `memory` is `null`, `undefined`, an array, or not a plain object, treat it as empty. Ignore a missing or non-array `places`. Ignore entries that are not strings. Trim each place, drop empties, and drop a name whose trimmed length is greater than 80 (do not clip a novel into a place name). Ignore `scene` unless it is a non-null object. Ignore `scene.where` unless it is a string. Same string rules for `facts`, `quests`, `threads`, and `npcs`: skip non-objects and non-strings. A thrown shape is not an error. It is an empty field.

**Current place,** same order as `locationLine` in `lib/game/chapter-recap.ts`:

1. Trimmed `scene.where` when it is a non-empty string of length ≤ 80.
2. Else the last qualifying `places` entry.
3. Else trimmed `playerLocation` when it is a non-empty string of length ≤ 80.
4. Else there is no current row.

**Visits.** Count qualifying `places` entries by lowercased name. If the current name is not already in that count and it came from `scene.where` or `playerLocation`, its visit count is 1. Do not add an extra visit when `scene.where` duplicates a `places` entry.

**Mentions.** For each string in this order only:

- `facts[]`
- each quest's `title`, then each objective's `text`
- each thread's `title`, then `stakes`
- each npc's `lastSeen`

call `locationNamesInText`. Also treat a scanned string as mentioning a free-form place already collected from `places` or `scene.where` when the lowercased string includes that lowercased name. Do not scan `secret`, `secrets`, `hook`, `want`, `lookVibe`, `journal`, `voice`, `promises`, or `publicSecret`.

**Context.** The first scanned string that mentions the place, collapsed to one line (`replace(/\s+/g, " ").trim()`), clipped to 80 characters with a trailing `…` when clipped (same idea as `collapseWS` in `lib/game/adventure-journal.ts`). If that string equals the place name, `context` is `null`.

**Display name.** If the lowercased key equals an official name from `locationNamesInText(key)` — call it with the raw name — use the official casing. Otherwise use the first-seen casing, and let `scene.where` win over an earlier `places` entry when both match.

**One current flag.** Only the resolved current key has `current: true`.

**Cap and order.** Sort with current first, then `visits + mentions` descending, then `name` ascending. `slice(0, DISCOVERED_LOCATION_CAP)`. Because current is first, it is kept when there are more than eight places.

`travelPrefill`:

- Strip `\r`, `\n`, and `\t`, collapse whitespace, trim, remove trailing periods, slice to 80.
- Empty result returns `I set out for the road ahead.`
- Otherwise return ``I set out for ${clean}.`` including the final period.
- The UI calls this only with a `DiscoveredLocation.name` that already passed the selector. The fallback sentence exists so a direct call with `""` is still a safe composer string and still does not submit.

**Create** `tests/game/world-map-log.test.ts`.

- `null`, `undefined`, `"Rivervale"`, `[]`, `{ places: "Rivervale" }`, `{ scene: null }`, `{ scene: { where: 4 } }`, and `{ places: [1, null, "  ", "Rivervale"] }` do not throw.
- `{ places: [1, null, "  ", "Rivervale"] }` yields one row, `Rivervale`, `current: true`, `visits: 1`.
- A memory whose `scene.where` is `Frosthold` and whose `places` are `["Rivervale", "Frosthold", "rivervale"]` yields Frosthold as the only current row. Rivervale's `visits` is 2. The two Rivervale spellings are one row.
- `playerLocation: "Emberforge"` with empty memory yields one current row named `Emberforge`.
- `scene.where: "Silvergale"` wins over `playerLocation: "Emberforge"`.
- A fact `The lanterns of Silvergale still burn` on a Rivervale memory adds Silvergale with `mentions >= 1`, `visits: 0`, and a context that contains `Silvergale`. It does not add a row for a name that never appears.
- `npc.secret` text that names `Dragonspire` does not add Dragonspire. `npc.lastSeen: "Dragonspire"` does.
- Nine distinct places plus a current place return 8 rows, and the current row is included.
- A 200-character `places` entry is dropped. A name of length 80 is kept.
- `travelPrefill("Frosthold")` is `I set out for Frosthold.` `travelPrefill("  The Ashbound Marches. ")` is `I set out for The Ashbound Marches.` `travelPrefill("\n")` is `I set out for the road ahead.`
- `buildDiscoveredLocations` source does not call `generateText`, `fetch`, or `/api/dm`.

### Task 6: Map list and composer prefill

**Modify** `components/world-map.tsx`. Extend props:

```tsx
discovered?: DiscoveredLocation[]
onPrefillTravel?: (placeName: string) => void
travelDisabled?: boolean
```

Keep `currentLocation`, `onLocationSelect`, and `onClose` with the same behavior. Do not edit the marker loop, the region chip row, the static `WORLD_LOCATIONS` list, the legend, or the existing `Travel to {selectedLocation.name}` button that calls `onLocationSelect`.

Render one **Discovered Places** block after the map/list branch and before the legend, in both `map` and `list` views.

- Heading: `Discovered Places`.
- If `discovered` is missing or empty, one line: `Places you visit will gather here.` No button.
- Each row: the name (`min-w-0 break-words`), a `Here` badge when `current` is true (same word the static list already uses), and a meta line. Meta line: `Visited {n}` when `visits > 0`, `Mentioned {n}` when `mentions > 0`, joined with ` · ` when both are set. If `context` is non-null, show it under the meta line in `break-words`.
- When `current` is false and `onPrefillTravel` is set, a `type="button"` labeled `Travel to {name}` with `min-h-[44px] w-full min-w-0 whitespace-normal break-words text-base`. `disabled={travelDisabled}`. `onClick` calls `onPrefillTravel(name)` only.
- The current row has no travel button.
- The block root is `min-w-0 max-w-full overflow-x-hidden`.

**Modify** `components/game/tool-panel-body.tsx`. Add optional `discoveredLocations`, `onPrefillTravel`, and `travelDisabled` to `ToolPanelBodyProps` and pass them into `WorldMap` as `discovered`, `onPrefillTravel`, and `travelDisabled`. Do not change the dice, spellbook, or inventory branches.

**Modify** `components/game-board.tsx`.

```tsx
const discoveredLocations = useMemo(
  () => buildDiscoveredLocations({ memory: storyMemory, playerLocation: currentLocation }),
  [storyMemory, currentLocation],
)
```

`storyMemory` is already `StoryMemory | null`. Passing it as `unknown` is correct.

```tsx
const focusComposerAfterPanelClose = useRef(false)

const prefillComposer = (placeName: string) => {
  if (isSending || isWaitingForRoll || muted) return
  setPlayerAction(travelPrefill(placeName))
  setMobileDrawerOpen(false)
  const sheetOpen = rightPanelContent != null && window.innerWidth < 768
  setRightPanelContent(null)
  if (sheetOpen) {
    focusComposerAfterPanelClose.current = true
    return
  }
  inputRef.current?.focus()
}
```

On the mobile map `<SheetContent>` add:

```tsx
onCloseAutoFocus={(event) => {
  if (!focusComposerAfterPanelClose.current) return
  focusComposerAfterPanelClose.current = false
  event.preventDefault()
  inputRef.current?.focus()
}}
```

`event.preventDefault()` stops Radix from returning focus to the map button. The composer `Input` is outside the sheet, so this focus lands on a control that is still mounted. Do not call `handleSendAction` here. Do not clear `playerAction` except by replacing it with the prefill sentence. Enter in the composer still sends, which is the player choosing to spend a turn.

Pass `discoveredLocations`, `onPrefillTravel={prefillComposer}`, and `travelDisabled={isSending || isInitializing || isWaitingForRoll || muted}` into both `<ToolPanelBody>` usages (desktop aside and mobile sheet).

Leave `onTravel={handleTravel}` in place.

**Edge cases:**

- Fresh Hollow Crown memory (`places: ["Rivervale"]`, `scene.where: "Rivervale"`) shows one Here row and no travel button.
- A non-current place replaces the composer text even if the player had typed something, then focuses the composer, and does not POST.
- While `isSending` or `isWaitingForRoll` or `muted`, the button is disabled and `prefillComposer` returns before `setPlayerAction`.
- Desktop (`window.innerWidth >= 768`) focuses `inputRef` immediately because the aside is not a dialog. Mobile waits for `onCloseAutoFocus`.
- `setMobileDrawerOpen(false)` is safe when the drawer is already closed.
- A place name with an em dash (`Llerivalen — the Sunken Court`) is the button label and the prefill sentence, wrapped, with no page-level overflow.

**Create** `tests/game/world-map-log-markup.test.ts`.

- `components/world-map.tsx` contains `Discovered Places`, `Travel to `, `min-h-[44px]`, `whitespace-normal`, `break-words`, and `onPrefillTravel`.
- It still contains `onLocationSelect(selectedLocation.name)` (the old button).
- It does not contain `handleSendAction` or `/api/dm`.
- `components/game-board.tsx` contains `prefillComposer`, `onCloseAutoFocus`, `focusComposerAfterPanelClose`, `buildDiscoveredLocations`, and `travelPrefill`.
- `handleTravel` still contains `handleSendAction` and ``I travel to ${locationName}``.
- Place `prefillComposer` immediately after `handleTravel`. The 20 lines that follow `const prefillComposer` contain `travelPrefill` and `setPlayerAction`, and do not contain `handleSendAction` or `handleTravel`. `refreshStoryMemory` sits earlier in the file, above `handleTravel`, so do not use it as the end of this slice.
- `components/game/tool-panel-body.tsx` passes `onPrefillTravel` into `WorldMap` and still passes `onLocationSelect={onTravel}`.

### Batch 2 mobile Safari checks

- At 375px inside the map sheet, the map image is still visible and the Discovered Places rows wrap. No sideways page scroll. Travel buttons are at least 44px tall.
- Tapping Travel to a non-current place closes the sheet, focuses the composer, and leaves the sentence in the field. The send button stays disabled until the sentence is non-empty, which it is, but the code must not click it.
- The composer remains `text-base`. Focusing it must not zoom the page.
- The character drawer is not left open over the composer.

---

## Batch 3 — Lobby sample turn

### Task 7: Static chronicle

**Create** `lib/marketing/sample-chronicle.ts`.

```ts
export const SAMPLE_SCENARIO_ID = "briarwood-mystery" as const

export interface SampleRoll {
  natural: number
  modifier: number
  total: number
  outcome: "success"
}

export interface SampleChoice {
  id: "bold" | "clever" | "diplomatic"
  label: "Bold" | "Clever" | "Diplomatic"
  roll: SampleRoll
  outcome: string
}

export interface SampleTurnPreview {
  scenarioId: typeof SAMPLE_SCENARIO_ID
  kicker: string
  scene: string
  choices: readonly [SampleChoice, SampleChoice, SampleChoice]
}

export const SAMPLE_TURN_PREVIEW: SampleTurnPreview

export function sampleChoiceById(id: string | null | undefined): SampleChoice | undefined
```

`sampleChoiceById` returns `undefined` for `null`, `undefined`, `""`, and any id that is not one of the three.

Copy, exactly, so the sentence test and the lobby stay stable:

- `kicker`: `Preview a turn in Eldoria`
- `scene`: `Lanterns gutter over the Briarwood's empty corner stool, where a cider still throws a little steam. Kael Thornmantle keeps the rag in his hand and will not look at the door.`
- Bold outcome: `You step into the yard and the lantern finds a boot print still filling with rain. Kael is beside you before the next knock reaches the front door.`
- Clever outcome: `You stay by the cider and watch the wet glass. A hooded traveler reaches the door, sees the full mug, and turns back into the lane.`
- Diplomatic outcome: `You ask, quietly, whose mug is cooling on the empty stool. Kael finally meets your eye and asks you to walk the yard with him.`

Rolls, all `outcome: "success"`:

| id | label | natural | modifier | total |
| --- | --- | --- | --- | --- |
| `bold` | Bold | 18 | 3 | 21 |
| `clever` | Clever | 16 | 2 | 18 |
| `diplomatic` | Diplomatic | 19 | 1 | 20 |

`total` must equal `natural + modifier`. Do not import `STARTER_SCENARIOS` from this module. The test imports both and checks the id. Do not paste `openingGuidance`, `fallbackNarration`, or `publicSecret` into this file. The scene names Kael Thornmantle and the Briarwood because those names are already on the public scenario card. It does not retell the three `[CHOICES]` lines from `fallbackNarration`.

**Create** `tests/marketing/sample-chronicle.test.ts`.

- `starterScenarioById(SAMPLE_TURN_PREVIEW.scenarioId)?.id` is `briarwood-mystery`.
- `scene` and each `outcome` split into exactly two sentences on `/(?<=[.!?])\s+/`. Each piece ends with `.`. No `…`. No `Mr.`.
- The three ids are unique. The three labels are `Bold`, `Clever`, and `Diplomatic`.
- Every roll is `success` and `total === natural + modifier`. Naturals are between 1 and 20.
- `sampleChoiceById("bold")?.roll.natural` is 18. `sampleChoiceById("nope")` and `sampleChoiceById(null)` are `undefined`.
- The file source and `JSON.stringify(SAMPLE_TURN_PREVIEW)` do not match `/mature|nsfw|21\+|18\+|adult/i`.
- `JSON.stringify(SAMPLE_TURN_PREVIEW)` does not contain the `publicSecret`, `openingGuidance`, or `fallbackNarration` of `starterScenarioById("briarwood-mystery")`.
- The module source does not contain `generateText`, `fetch(`, or `Math.random`.

### Task 8: Widget

**Create** `components/marketing/sample-turn-preview.tsx` with `"use client"`.

```tsx
export function SampleTurnPreview({
  onSelectScenario,
}: {
  onSelectScenario?: (scenarioId: string) => void
}): JSX.Element
```

- Local `useState<string | null>(null)` for the chosen id. No props for the copy. Read `SAMPLE_TURN_PREVIEW`.
- Root: `min-w-0 max-w-full overflow-x-hidden`.
- Show `kicker` and `scene` always (`break-words`).
- Before a choice: three `type="button"` controls, `min-h-[44px] w-full whitespace-normal text-base`, labels `Bold`, `Clever`, `Diplomatic`. `onClick` sets the id. It does not fetch.
- After a choice: hide the three buttons. Show a pill whose text includes `d20` and the natural number (`d20 · 18`). Show the word `Success`. Show the two-sentence outcome. Show `Try another choice` as a `type="button"` with `min-h-[44px] w-full` that sets the id back to `null`.
- The outcome region is `aria-live="polite"`.
- The CTA is always visible, including before a choice. It is a `next/link` `Link` (the lobby is a client component; `Link` is already the app's pattern) with `href={\`/?scenario=${SAMPLE_TURN_PREVIEW.scenarioId}\`}`, visible text `Play This Adventure Free`, `min-h-[44px]`, `inline-flex items-center`, `whitespace-normal`, `break-words`. `onClick` calls `onSelectScenario?.(SAMPLE_TURN_PREVIEW.scenarioId)` and does not `preventDefault`, so the href still updates the query string.
- No image. No input. No `fetch`. No `createGameWithEmptyPlayer`.

### Task 9: Lobby mount

**Modify** `components/game-lobby.tsx`.

Insert the widget after the name field block and before `<DailyChronicleCard>`.

```tsx
const selectPreviewScenario = (id: string) => {
  const scenario = starterScenarioById(id)
  if (!scenario) return
  setSelectedScenarioId(scenario.id)
  document.getElementById("lobby-player-name")?.focus()
}
```

```tsx
<SampleTurnPreview onSelectScenario={selectPreviewScenario} />
```

`selectPreviewScenario` must not call `startSolo`, `startChronicle`, `startCustomWorld`, `createGameWithEmptyPlayer`, or `router.push`. Focusing the name field when it is empty matches the existing `startSolo` guard, without creating a session. When the name is already filled, focus is still correct: the player can edit it, then press the existing `Play free` button, which already calls `startSolo(selectedScenarioId)`.

Do not add a second scenario parser. `starterScenarioById` is already imported.

**Create** `tests/marketing/sample-turn-preview-markup.test.ts`.

- The widget file contains `Preview a turn in Eldoria`, `Try another choice`, `Play This Adventure Free`, `min-h-[44px]`, `overflow-x-hidden`, `d20`, `/?scenario=`, and `aria-live="polite"`.
- It does not contain `fetch(`, `generateText`, `createGameWithEmptyPlayer`, `startSolo`, `<img`, `CachedArtImage`, or `/mature|nsfw|21\+|18\+|adult/i`.
- `components/game-lobby.tsx` contains `<SampleTurnPreview` and `selectPreviewScenario`.
- The slice from `const selectPreviewScenario` until the next `const start` (or `const handleSinglePlayer` if you place the helper beside the name handlers) does not contain `startSolo` or `createGameWithEmptyPlayer`.
- `game-lobby.tsx` still contains `starterScenarioById(searchParams.get("scenario"))`.

### Task 10: Copy lint

**Modify** `tests/lib/copy-lint.test.ts`. Add one test:

```ts
it("keeps the wave 17 public teaser and quick-build copy free of mature wording", () => {
  const files = [
    "lib/marketing/sample-chronicle.ts",
    "components/marketing/sample-turn-preview.tsx",
    "lib/game/hero-archetypes.ts",
    "components/character/quick-archetype-picker.tsx",
    "lib/game/world-map-log.ts",
  ]
  for (const rel of files) {
    expect(fs.existsSync(path.join(root, rel)), rel).toBe(true)
    expect(read(rel), rel).not.toMatch(/mature|nsfw|21\+|18\+|adult/i)
  }
})
```

`components/marketing/sample-turn-preview.tsx` is also covered by the existing `PRICING_SURFACES` walk (`walk("components/marketing")`), which already rejects `mature` and `nsfw`. `components/game-lobby.tsx` is already in `PUBLIC_MARKETING_SURFACES`. Do not add `components/game-board.tsx`, `components/world-map.tsx`, or `components/character-creator.tsx` to that list. `world-map.tsx` is an in-game surface. The new log module is still in the stricter test above because its strings are shown beside the map and must stay clean.

The new files must not contain the substring `adult`. `adventurer` does not contain that substring; still skip it in the five new files and say `hero` or `traveler`. The existing creator may keep `adventurer`.

### Batch 3 mobile Safari checks

- At 375px the lobby does not scroll sideways. The three choice buttons stack full width and are at least 44px tall. The CTA wraps instead of overflowing.
- Tapping Bold shows the d20 pill and the two-sentence outcome without a network request. Try another choice restores the three buttons. The CTA is visible in both states.
- Tapping the CTA focuses `#lobby-player-name` and sets the selected scenario to `briarwood-mystery`. It does not create a session and does not navigate to `/game/`.
- The name input stays `text-base`. The widget adds no input, so iOS zoom does not gain a new trigger.

---

## Copy-lint checklist

Run against the five new files in Task 10, plus a manual read of any string added to `components/game-lobby.tsx`:

- [ ] No `mature`, `Mature`, `NSFW`, `nsfw`, `18+`, `21+`, or `adult` (substring).
- [ ] No art-prompt helper and no portrait prompt (`formatGenderForPortrait`, `clearly 21+`, `generate a`, `oil painting`).
- [ ] No NPC `secret`, `publicSecret`, or `openingGuidance`.
- [ ] No claim of player counts, star ratings, or scarcity.
- [ ] Scenario id in the teaser is `briarwood-mystery` and `starterScenarioById` resolves it.
- [ ] `components/game-lobby.tsx` still passes the existing public-surface test (`/mature|nsfw|21\+/i`).

## Implementation order

- [ ] Task 1 catalog and unit test
- [ ] Task 2 picker
- [ ] Task 3 creator wire and markup test
- [ ] Task 4 `locationNamesInText`
- [ ] Task 5 discovered-place selector and unit test
- [ ] Task 6 map, tool panel, composer prefill, markup test
- [ ] Task 7 sample chronicle and unit test
- [ ] Task 8 widget
- [ ] Task 9 lobby wire and markup test
- [ ] Task 10 copy lint
- [ ] `pnpm typecheck && pnpm test && pnpm build`

## Out of scope

- Do not change guided `Play` so that it stops creating a character.
- Do not change `handleTravel` into a prefill. The old map button still sends `I travel to {name}`.
- Do not add fast travel as a rules mechanic, a new `players.location` write, or a scene-art swap. Prefill only fills the composer.
- Do not add a die roller, an LLM call, or a session insert to the lobby teaser.
- Do not add SQL, Stripe, or a new environment variable.

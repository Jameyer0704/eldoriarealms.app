# Wave 1 — Best Game (Character Studio, Memory, Mature Controls) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a phone-first character studio with a cached portrait, trait-aware narration, structured story memory with companion bonds, and 18+ Mature Mode controls — without a database migration and without touching pricing.

**Architecture:** Appearance and romance vibe stay inside the existing `players.conditions` `__char_meta:` JSON blob. Companion bond numbers, promises, and mature craft settings stay inside the existing `game_sessions.story_memory` jsonb (`version` stays `1`). Mature on/off stays on `game_sessions.content_mode`. Portraits reuse `generated_art` via a deterministic cache key and the existing monthly portrait quota. The iPhone studio shows an instant SVG card; the image model runs only when the player taps Paint.

**Tech Stack:** Next.js App Router, TypeScript, Drizzle (`players.conditions` jsonb string array, `game_sessions.story_memory` jsonb), Vitest (node environment, `tests/**/*.test.ts` only), existing OpenRouter image path in `lib/art/cache.ts`.

## Global Constraints

- 90% of players are on iPhone Safari. Viewports to design for: 375×667 and 430×932. Desktop must not break. Every new tappable control is at least 44×44px (`min-h-11 min-w-11`). Every text field is at least 16px (`text-base`) so Safari does not zoom. Roots that are full screen use `h-[var(--app-height,100dvh)]`. Respect `env(safe-area-inset-*)`. Do not set `maximumScale` or `userScalable: false` in `app/layout.tsx` (already left open on purpose).
- Single-player first. Do not build party, invite, or multiplayer UI in this wave.
- Mature Mode user-facing copy is **18+**. Never write "21+" or "21 years" in any component, comment you touch, or new copy constant. Art-prompt anchors already inside `formatGenderForPortrait` may keep the words "clearly 21+" because they are not rendered. Do not add new "21+" strings anywhere else.
- Mature Mode is never mentioned on pricing, checkout, billing, Stripe, `lib/billing/catalog.json`, or `app/pricing/**`. Do not edit those files. `tests/billing/plans.test.ts` must stay green, including "does not advertise mature mode as something you pay for".
- Mature fiction is player-led steamy fantasy romance. Sex and violence, including dark romance and CNC between fictional adults, are allowed when the player steers there and the active craft settings allow them. Two hard limits always win: no minors in sexual or romantic content, and no real people. `FICTION_ABSOLUTE_LIMITS` in `lib/ai/content-mode.ts` stays in every mode.
- Never render an art prompt, cache key, or model name over an image or inside an API JSON body the client reads. Image `alt` text is the character name or location name only.
- Portrait generation is cost-conscious: swatch taps do not call the network; identical looks share one `generated_art` row; a failed paint does not block "Begin adventure".
- No new SQL migration. Latest migration is `scripts/020_part_b_gameplay.sql`. Do not add `scripts/021_*.sql`. Do not add columns.
- Vitest environment is `node`. Do not add jsdom, Testing Library, or Playwright tests in this wave.
- Do not add Web Push, a second image model, companion portrait generation, new `CANONICAL_RACES` rows, or new `storyMemoryChars` values.

## Locked decisions

1. **No migration.** `CharacterMeta` is already JSON inside `players.conditions` (`CHARACTER_META_PREFIX` = `"__char_meta:"` in `lib/game/character-meta.ts`). `game_sessions.story_memory` is already jsonb. `content_mode` is already `'standard' | 'mature'`.
2. **Lineage is narrative, not a new race.** `players.character_race` stays one of `CHARACTER_RACES` in `lib/types.ts`. `lineageToCharacterRace` maps the studio lineage onto that union so racial bonuses in `createCharacter` keep working. Do not edit `lib/game/content/races.ts`.
3. **`StoryMemory.version` stays `1`.** `parseStoryMemory` rejects any other version and would wipe live campaigns. New fields are optional. Missing fields get defaults inside `parseStoryMemory` / `compactMemoryForPrompt`, not by bumping the version.
4. **One portrait per look, not per tap.** `portraitCacheKey` hashes traits and excludes the character name, so a rename does not spend a portrait. Cache hits skip `mediaAllowance`, the hourly rate limit, and `recordAiCall`.
5. **Quick Start stays one tap.** Today `components/character-creator.tsx` sends every archetype card into a personalize step. Wave 1 adds a Play control that calls the existing `submitArchetype` immediately with the preset's name and look. Customize opens the studio. Manual mode (`CreatorMode = "manual"`) stays.
6. **Craft settings are session memory, not localStorage.** `contexts/game-settings.tsx` must not persist heat, violence, tone, or fade-to-black. Those live on `story_memory.player.craft` so the server prompt sees them. PG-13 vs mature stays `setSessionContentMode` in `app/actions/game-actions.ts`, which only updates `content_mode` and must keep `story_memory` and events.
7. **Do not regenerate a turn to fix a cliché.** Flag the phrase, store it on `avoidPhrases`, and tell the next prompt. A second model call is out of scope.
8. **No companion image.** The love-interest customizer is text in memory and the DM prompt only.

---

## File map

### Create

| File | Responsibility |
|---|---|
| `lib/game/appearance.ts` | Lineage, body, features, attire, vibe, companion types; catalogs; preset looks; race map; summary string |
| `lib/art/portrait-prompt.ts` | Cache key + portrait prompt builder. No `server-only`, no DB |
| `components/character/appearance-card.tsx` | Instant layered SVG card from swatches. No network |
| `components/character/appearance-studio.tsx` | Tabbed studio used by create and by later Restyle |
| `lib/ai/fiction-limits.ts` | Server-side minor-sexual and real-person detector |
| `lib/ai/mature-controls-copy.ts` | The only user-facing strings for the new mature controls |
| `lib/client/ios-keyboard.ts` | Pure keyboard-offset math used by the existing viewport hook |
| `app/manifest.ts` | Web app manifest |
| `tests/game/appearance.test.ts` | Schema, compat, summary, lineage map |
| `tests/art/portrait-prompt.test.ts` | Cache key stability and prompt safety |
| `tests/game/story-memory-sections.test.ts` | Structured memory + char budget |
| `tests/game/affection.test.ts` | Bond deltas and milestones |
| `tests/ai/fiction-limits.test.ts` | Hard-limit detector |
| `tests/ai/mature-controls-copy.test.ts` | 18+ copy, no 21+ |
| `tests/client/ios-keyboard.test.ts` | Keyboard offset math |

### Modify

| File | Change |
|---|---|
| `lib/game/character-meta.ts` | Optional `appearance` on `CharacterMeta`. Decode it. Extend `formatAppearanceForPrompt` only by delegating extra clauses to `formatAppearanceSummary`. Keep the existing required fields (`pronouns`, `hair`, `eyes`, `style`). |
| `components/character-creator.tsx` | Quick Start Play vs Customize. Studio instead of the current personalize chip wall. Pass `appearance` through `submitArchetype` / `finishPersonalize`. Do not rewrite manual mode. |
| `components/character-portrait-preview.tsx` | Accept the wider look. Still paints only on button press. Never shows the prompt. |
| `app/api/generate-portrait/route.ts` | Cache peek, quota only on miss, JSON without `prompt`. |
| `lib/art/cache.ts` | Add `peekGeneratedArt`. |
| `components/game/hero-portrait.tsx` | Unchanged selection order: `portraitUrl`, else archetype key, else silhouette. |
| `components/game/game-header.tsx` | Show the hero portrait on iPhone as a 44px button. |
| `components/hud/character-panel.tsx` | Look summary + Restyle when not `compact`. |
| `components/hud/narration-panel.tsx` | Pass the active player into the scene header. |
| `components/game/scene-header-art.tsx` | Small portrait + one-line look, no prompt text. |
| `components/game/mobile-drawer-content.tsx` | Host the Restyle drawer state if the panel needs a callback; prefer keeping the drawer inside `CharacterPanel`. |
| `app/actions/character-actions.ts` | `updateCharacterAppearance`. `createCharacter` already encodes `character_meta`; keep that path and set `character_race` from lineage when `appearance` is present. |
| `app/actions/game-engine-actions.ts` | Seed memory from meta, pass `memoryBudget`, `appearanceSummary`, `companionCue`, and `craft` into the DM prompt. Run fiction-limit checks. Record `avoidPhrases`. Three `createEmptyStoryMemory` call sites (about lines 391, 1200, 1327) all use `memorySeedFromPlayer`. |
| `lib/ai/dm-context.ts` | New optional fields. 3–4 choice lanes. Look block. Milestone cues. |
| `lib/ai/narration-style.ts` | Optional `craft`. Ban list from `BANNED_CLICHES`. Safeword and heat override the "never fade to black" sentence. |
| `lib/ai/content-mode.ts` | `MatureCraft` types, parser, fade-to-black line. Default call `buildContentGuidelines(true)` must still satisfy `tests/ai/content-mode.test.ts`. |
| `lib/game/story-memory.ts` | Optional sections. `version` stays `1`. Budgeted `compactMemoryForPrompt`. |
| `lib/ai/story-memory-updater.ts` | Patch trust, tension, boundaries, promises, secrets. Failed parse returns previous memory (already the case). |
| `lib/game/repetition.ts` | `BANNED_CLICHES`, `bannedClicheHits`. |
| `lib/game/dm-choices.ts` | `ensureDistinctChoices`. |
| `lib/game/response-parser.ts` | No choice parsing (that stays in `dm-choices.ts`). Add nothing unless a test shows `[CHOICES]` surviving inside `narration`. If `splitChoicesFromDmText` is already applied before `parseDMResponse`, do not duplicate it. |
| `components/hud/companions-panel.tsx` | Trust row, milestone label, 44px rows, pulse only when the bond just moved. |
| `components/motion/affection-pulse.tsx` | `delta` prop. `active` remains supported. |
| `lib/world/npc-cast.ts` | `primaryCompanionCue(canonId)` helper. Do not rewrite cast bios. |
| `components/hud/settings-panel.tsx` | Mature craft controls, visible only when mature is on. |
| `components/game-board.tsx` | Wire craft + fade + PG-13. Fix the comment near `confirmAgeVerification` that says "21+". |
| `app/actions/game-actions.ts` | `setMatureCraft`. |
| `lib/client/use-ios-visual-viewport.ts` | Call `iosKeyboardOffsetPx`. |
| `app/layout.tsx` | No viewport lockdown. Manifest is picked up from `app/manifest.ts` by the App Router; do not duplicate icons unless one is missing. |
| Existing tests listed in each batch | Extend, do not weaken assertions. |

### Do not modify

`app/pricing/**`, `lib/billing/catalog.json`, `components/billing/**`, `components/marketing/**`, `scripts/*.sql`, `lib/game/content/races.ts`, `lib/billing/tier-limits.ts` (read `storyMemoryChars`; do not change numbers), Stripe scripts, legal pages.

---

## Shared types (every batch uses these names)

Put catalogs and these types in `lib/game/appearance.ts`. Re-export `CharacterAppearance` from `lib/game/character-meta.ts` only as a type alias if a component already imports from character-meta; the source of truth is `appearance.ts`.

```ts
export type LineageId =
  | "human"
  | "high-elf"
  | "fae"
  | "half-vampire"
  | "tiefling"
  | "shadowborn"
  | "celestial"

export type PresentationId = "feminine" | "masculine" | "androgynous"
export type BuildId = "willowy" | "soft" | "athletic" | "statuesque" | "compact"
export type HeightPresence = "petite" | "average" | "tall" | "commanding"
export type EyeShapeId = "almond" | "round" | "upturned" | "glowing"
export type HairLengthId = "cropped" | "shoulder" | "long" | "waist"
export type HairStyleId = "loose-waves" | "braided-crown" | "slicked" | "wild-curls" | "half-up"
export type DistinguishingFeatureId =
  | "pointed-ears"
  | "horns"
  | "fae-wings"
  | "freckles"
  | "battle-scars"
  | "arcane-tattoos"
  | "moonlit-markings"
export type AttireId =
  | "court-gown"
  | "shadow-leather"
  | "starlight-robes"
  | "silver-armor"
  | "velvet-corset"
  | "travel-cloak"
export type RomanceVibeId = "sharp-tongued" | "guarded" | "tender" | "ruthless" | "playful"
export type CompanionArchetypeId =
  | "court-rival"
  | "gentle-knight"
  | "wild-ranger"
  | "veiled-spy"
  | "starlit-mage"
  | "warm-smith"

export interface CustomCompanion {
  source: "canon" | "custom"
  /** Romanceable id from ELDORIA_NPC_CAST when source is "canon". */
  canonId?: string
  /** Required when source is "custom". Max 40 chars after sanitizeField. */
  name?: string
  archetype?: CompanionArchetypeId
  vibe?: RomanceVibeId
  /** Optional flavor, max 80 chars, never sent to the image API. */
  look?: string
}

export interface CharacterAppearance {
  lineage: LineageId
  presentation: PresentationId
  build: BuildId
  height: HeightPresence
  eyeShape: EyeShapeId
  hairLength: HairLengthId
  hairStyle: HairStyleId
  /** At most 3 ids. Drop extras and unknown ids. */
  features: DistinguishingFeatureId[]
  attire: AttireId
  vibe: RomanceVibeId
  companion?: CustomCompanion
}
```

`CharacterMeta` in `lib/game/character-meta.ts` gains one optional field:

```ts
appearance?: CharacterAppearance
```

Existing fields stay required on write: `gender`, `pronouns`, `hair`, `eyes`, `style`, `archetypeTitle`. `hair`, `eyes`, `skinTone`, `style`, and `palette` stay the short strings the current portrait route and `formatAppearanceForPrompt` already use. The studio writes both the structured `appearance` and those legacy strings (hair color name into `hair`, eye color name into `eyes`, attire label into `style`, palette label into `palette`).

`StoryMemory` in `lib/game/story-memory.ts` gains optional fields only:

```ts
export interface StoryPromise {
  id: string
  who: string
  text: string
  status: "open" | "kept" | "broken"
}

export interface StoryMemory {
  version: 1
  // ...existing fields...
  promises?: StoryPromise[]
  secrets?: string[]
  /** Compact look line, max 320 chars. */
  lookVibe?: string
  avoidPhrases?: string[]
  player: {
    pronouns: string
    loveInterest: LoveInterestPreference
    craft?: MatureCraft
  }
}
```

`StoryMemoryCompanion` and `StoryMemoryNpc` gain optional `trust?: number` (0–10), `tension?: number` (0–5), `boundaries?: string` (max 80), `primary?: boolean`. Existing `affection` stays the source of the heart meter.

`MatureCraft` lives in `lib/ai/content-mode.ts`:

```ts
export type HeatLevel = "slow-burn" | "steamy" | "explicit"
export type ViolenceLevel = "low" | "visceral" | "dark"
export type TonePreset = "romantasy" | "dark-romance" | "epic-adventure"

export interface MatureCraft {
  heat: HeatLevel
  violence: ViolenceLevel
  tone: TonePreset
  fadeToBlack: boolean
}

export const DEFAULT_MATURE_CRAFT: MatureCraft = {
  heat: "steamy",
  violence: "visceral",
  tone: "romantasy",
  fadeToBlack: false,
}

export function parseMatureCraft(raw: unknown): MatureCraft | null
```

`parseMatureCraft` returns null unless all four fields are the exact unions above. Unknown keys are ignored. Do not coerce free text.

---

## Batch 1 — Character studio and portraits

### Task 1: Appearance schema and backward-compatible meta

**Files:**
- Create: `lib/game/appearance.ts`
- Modify: `lib/game/character-meta.ts`
- Test: `tests/game/appearance.test.ts`, `tests/game/character-meta.test.ts`

**Interfaces produced:**

```ts
export const LINEAGE_RACE: Record<LineageId, CharacterRace> = {
  human: "Human",
  "high-elf": "Elf",
  fae: "Elf",
  "half-vampire": "Half-Elf",
  tiefling: "Tiefling",
  shadowborn: "Human",
  celestial: "Aasimar",
}

export function lineageToCharacterRace(id: LineageId): CharacterRace

export function parseAppearance(raw: unknown): CharacterAppearance | undefined

export function formatAppearanceSummary(meta: CharacterMeta): string

export function presetAppearance(archetypeId: string): CharacterAppearance

export function memorySeedFromMeta(meta: CharacterMeta | null, fallback: {
  pronouns: string
  loveInterest: LoveInterestPreference
}): {
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
}
```

`parseAppearance` rules:
- Require every enum field to be a known id. If any required id is missing or unknown, return `undefined` (do not throw, do not half-fill).
- `features`: filter to known ids, dedupe, slice to 3.
- `companion`: drop it if `source` is not `"canon"` or `"custom"`. For `"canon"`, keep `canonId` only when it is a romanceable id in `ELDORIA_NPC_CAST` (`kael_rivervale`, `sera_llerivalen`, `theron_frosthold`, `lyra_silvergale`, `daren_ember`, `isyra_veil`). For `"custom"`, require `name` after `sanitizeField(name, 40)` is non-empty. `look` passes `sanitizeField(look, 80)` and is deleted if `fictionLimitViolation(look)` is non-null (Batch 3 function; until that file exists, delete `look` if it matches the minor-age pattern `\b(1[0-7]|[0-9])\s*years?\s*old\b` — replace that inline check with `fictionLimitViolation` in Batch 3 and do not leave two detectors).

`formatAppearanceSummary` rules:
- If `meta.appearance` is absent, return `formatAppearanceForPrompt(meta)` unchanged in spirit: the existing test meta `{ gender: "woman", pronouns: "she/her", hair: "Auburn", eyes: "Green", style: "Court gown", archetypeTitle: "The Enchantress", loveInterest: "anyone" }` must still make `formatAppearanceForPrompt` contain `"court gown"`.
- If `appearance` is present, return one sentence of at most 320 characters that includes lineage label, vibe label, hair color + style, eye color, attire label, and any feature labels. No JSON, no field names like `lineage:`.
- `formatAppearanceForPrompt` becomes: summary when `appearance` is set, otherwise the current string built from `gender`, `skinTone`, `hair`, `eyes`, `palette`, `style`. Do not break the existing test.

`presetAppearance` returns a full `CharacterAppearance` for each existing archetype id: `enchantress`, `scholar`, `shadow`, `knight`, `wanderer`, `devoted`. Unknown ids return the enchantress preset. Suggested presets (labels the UI shows, ids stored):

| Archetype | Lineage | Attire | Vibe | Features | Hair / eyes (also written to legacy fields) |
|---|---|---|---|---|---|
| enchantress | high-elf | court-gown | playful | pointed-ears | Auburn / Green |
| scholar | high-elf | starlight-robes | guarded | pointed-ears, moonlit-markings | Silver / Violet |
| shadow | half-vampire | shadow-leather | sharp-tongued | moonlit-markings | Raven black / Storm grey |
| knight | human | silver-armor | tender | battle-scars | Chestnut / Warm brown |
| wanderer | fae | travel-cloak | playful | pointed-ears, fae-wings | Golden / Amber |
| devoted | celestial | velvet-corset | tender | moonlit-markings | Auburn / Amber |

Skin tone and palette stay the existing `SKIN_OPTIONS` / `PALETTE_OPTIONS` strings already in `character-creator.tsx`. Move those color maps into `appearance.ts` as `SKIN_SWATCHES` and `PALETTE_SWATCHES`: `{ id: string; label: string; hex: string }[]` using the hex values already in the creator (`Porcelain #f3e0d0`, `Warm beige #d4a574`, `Golden #c68642`, `Deep bronze #8d5524`, `Rich mahogany #3d2314`; palettes `Rose gold #e8b4b8`, `Midnight jewel #4a3f6b`, `Forest sage #5c7a62`, `Sunset ember #c45c3e`, `Moonlit silver #a8b4c4`). Add hair color swatches with the existing names plus two: `Raven black #1c1a22`, `Golden #e0b15a`, `Auburn #8a3e2a`, `Silver #d5d8e0`, `Chestnut #6b3a2a`, `Copper #c46b3a`, `White-gold #f4efe4`.

`characterMetaFromConditions`:
- Keep the early null return when `pronouns`, `hair`, `eyes`, or `style` is missing.
- Set `appearance: parseAppearance(parsed.appearance)` so invalid appearance is dropped rather than throwing.
- A meta written before this wave, with no `appearance` key, still round-trips to the same object the existing test expects.

`encodeCharacterMeta` stays a JSON stringify of the whole meta. Do not invent a second prefix.

- [ ] **Step 1:** Write `tests/game/appearance.test.ts` with the cases below, then the implementation.

```ts
it("round-trips a pre-wave meta with no appearance", () => {
  const meta = {
    gender: "woman" as const,
    pronouns: "she/her",
    hair: "Auburn",
    eyes: "Green",
    style: "Court gown",
    archetypeTitle: "The Enchantress",
    loveInterest: "anyone" as const,
  }
  expect(characterMetaFromConditions(encodeCharacterMeta(["Blessed"], meta))).toEqual(meta)
  expect(visibleConditions(encodeCharacterMeta(["Blessed"], meta))).toEqual(["Blessed"])
})

it("keeps the legacy appearance sentence for metas without the new object", () => {
  const meta = {
    gender: "woman" as const,
    pronouns: "she/her",
    hair: "Auburn",
    eyes: "Green",
    style: "Court gown",
    archetypeTitle: "The Enchantress",
    loveInterest: "anyone" as const,
  }
  expect(formatAppearanceForPrompt(meta)).toContain("court gown")
  expect(formatAppearanceSummary(meta).length).toBeLessThanOrEqual(320)
})

it("maps lineage onto an existing character_race", () => {
  expect(lineageToCharacterRace("fae")).toBe("Elf")
  expect(lineageToCharacterRace("half-vampire")).toBe("Half-Elf")
  expect(lineageToCharacterRace("celestial")).toBe("Aasimar")
  expect(lineageToCharacterRace("shadowborn")).toBe("Human")
  expect(lineageToCharacterRace("tiefling")).toBe("Tiefling")
})

it("drops unknown features and caps at 3", () => {
  const parsed = parseAppearance({
    lineage: "fae",
    presentation: "feminine",
    build: "willowy",
    height: "tall",
    eyeShape: "glowing",
    hairLength: "long",
    hairStyle: "loose-waves",
    features: ["fae-wings", "horns", "freckles", "pointed-ears", "not-a-feature"],
    attire: "travel-cloak",
    vibe: "playful",
  })
  expect(parsed?.features).toEqual(["fae-wings", "horns", "freckles"])
})

it("rejects a broken appearance instead of inventing fields", () => {
  expect(parseAppearance({ lineage: "dragon" })).toBeUndefined()
})

it("summary names hair, eyes, and a feature when appearance is set", () => {
  const appearance = presetAppearance("wanderer")
  const meta = {
    gender: "woman" as const,
    pronouns: "she/her",
    hair: "Golden",
    eyes: "Amber",
    style: "Traveler's cloak",
    archetypeTitle: "The Wanderer",
    loveInterest: "anyone" as const,
    appearance,
  }
  const line = formatAppearanceSummary(meta)
  expect(line.toLowerCase()).toContain("golden")
  expect(line.toLowerCase()).toMatch(/wing|fae/)
  expect(line.length).toBeLessThanOrEqual(320)
  expect(line).not.toContain("lineage:")
})
```

Keep the two existing cases in `tests/game/character-meta.test.ts` passing without edits if possible. If `toEqual` fails because new optional keys appear as `undefined`, omit those keys in the decoder when the parsed value is nullish.

- [ ] **Step 2:** Run `npx vitest run tests/game/appearance.test.ts tests/game/character-meta.test.ts`. Expected: appearance tests fail first, then pass; character-meta stays green.
- [ ] **Step 3:** Commit `feat: add backward-compatible character appearance schema`.

### Task 2: Studio UX (Quick Start + tabs)

**Files:**
- Create: `components/character/appearance-card.tsx`, `components/character/appearance-studio.tsx`
- Modify: `components/character-creator.tsx`, `components/hud/character-panel.tsx`, `app/actions/character-actions.ts`
- Test: the pure helpers from Task 1 cover data. UI is accepted by the checklist in this task (no jsdom).

**Studio props:**

```ts
export interface AppearanceStudioProps {
  meta: CharacterMeta
  onChange: (meta: CharacterMeta) => void
  /** "create" shows Begin. "edit" shows Save look. */
  intent: "create" | "edit"
  onSubmit: (meta: CharacterMeta) => void
  submitting?: boolean
  portraitSlot: React.ReactNode
}
```

**Layout (375px width, also fine at 430):**
- Root: `flex flex-col h-[var(--app-height,100dvh)] max-h-[var(--app-height,100dvh)] overflow-hidden bg-background`.
- Header: safe-area top, title "Customize your character", a text button "Back" with `min-h-11`.
- Tablist: horizontal scroll, `flex gap-2 overflow-x-auto px-4`, no scrollbar jump. Five tabs in this order, each `min-h-11 px-3 rounded-full shrink-0`: Identity, Face & Hair, Features & Attire, Love Interest, Portrait. `role="tab"`, `aria-selected`. Active tab uses the existing primary border treatment, not a new color.
- Panel: `flex-1 overflow-y-auto px-4 py-3`. One tab's fields at a time. Changing tab does not fetch.
- Footer: `shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]`. Primary button full width `min-h-11 text-base`: "Begin adventure" or "Save look".

**Tab contents:**
- Identity: name input (`text-base`, `autoComplete="name"`, `min-h-12`), gender chips (Woman / Man / Nonbinary) at `min-h-11`, pronoun chips (she/her, he/him, they/them) at `min-h-11`, lineage chips (Human, High Elf, Fae, Half-Vampire, Tiefling, Shadowborn, Celestial), presentation, build, height, vibe. Selecting gender sets pronouns only when the player has not picked pronouns themselves (the creator already has `pronounsTouched`).
- Face & Hair: skin swatches, hair color swatches, hair length, hair style, eye color, eye shape. Each swatch button is `min-h-11 min-w-11` with a 28px color disc and a visible label under or beside it. `aria-pressed`. Do not use color as the only label.
- Features & Attire: feature chips multi-select max 3 (a fourth tap does nothing), attire chips, palette swatches. Attire labels: Royal court gown, Shadow rogue leather, Starlight arcane robes, Silver knight armor, Velvet corset & cloak, Traveler's cloak. Those labels map to the `AttireId`s above. Choosing attire also sets legacy `style` to a short phrase the old prompt already understands (`Court gown`, `Leather and lace` for shadow-leather, `Battle regalia` for silver-armor, `Traveler's cloak`, and for starlight-robes / velvet-corset use those display labels as `style` — `formatAppearanceForPrompt` lowercases `style`).
- Love Interest: existing preference chips (Anyone / Women / Men) plus optional companion. Segmented control "Someone from the realm" vs "Someone I describe". Canon list is the six romanceable cast names, each row `min-h-11`. Custom: name input 16px, archetype chips, vibe chips, optional look input `maxLength={80}`. Copy must not say 21+.
- Portrait: `AppearanceCard` on top, then the existing paint button via `portraitSlot`. Helper text: "This sketch updates instantly. Paint once when the look feels right."

**Appearance card:** an `<svg viewBox="0 0 240 320">` inside a `aspect-[3/4] max-h-72` frame. Layers, back to front: palette wash rect, skin-colored bust ellipse, hair mass whose bottom y depends on `hairLength` (cropped y=110, shoulder 150, long 200, waist 250), attire band rect at the bottom in the palette hex, then feature marks only when selected (two horn curves, ear triangles, simple wing paths, three freckle dots, one scar line, a small spiral for tattoos, four pale dots for moonlit markings). `role="img"` and `aria-label` = character name or "Your character". No `<text>` of a prompt. Decorative marks are `aria-hidden`.

**Quick Start in `character-creator.tsx` guided archetype step:**
- Keep the six `STORY_ARCHETYPES` and their art (`archetype.${id}`).
- Each card is a `<div>`, not one big button. Inside: the existing art and titles, then a row of two `min-h-11` buttons: "Play" and "Customize".
- Play calls `submitArchetype(archetype, archetype.preset.label, meta)` where `meta` includes `presetAppearance(archetype.id)` and the preset's legacy hair/eyes/style/palette/skin. No portrait request. This is the one-tap path.
- Customize sets the archetype, applies the same preset into state, and opens `AppearanceStudio` (`intent="create"`). Submitting the studio calls the same `submitArchetype`.
- Remove the two-step "pick card → personalize" as the only path. The advanced `<details>` block stays, with its button raised to `min-h-11`.
- Creator root uses `h-[var(--app-height,100dvh)] overflow-hidden` instead of only `min-h-dvh`, so the keyboard offset cannot grow the page. The studio footer stays in view; the scrolling region is the tab panel.

**Edit later:**
- In `CharacterPanel`, when `compact` is false and `sheetMeta` is non-null, render a "Look" block: `formatAppearanceSummary(sheetMeta)` as one or two lines (`line-clamp-3 text-sm`), and a "Restyle" button `min-h-11`.
- Restyle opens the existing `Drawer` (`components/ui/drawer.tsx`) containing `AppearanceStudio` `intent="edit"`. Save calls `updateCharacterAppearance`.

```ts
export interface UpdateCharacterAppearanceInput {
  session_id: string
  meta: CharacterMeta
}

export async function updateCharacterAppearance(
  input: UpdateCharacterAppearanceInput,
): Promise<{ ok: true } | { ok: false; code: "NOT_FOUND" | "INVALID_META" }>
```

Action behavior:
- `getUserId()`, load the player for `session_id` + user. No row → `NOT_FOUND`.
- Require `meta.pronouns`, `meta.hair`, `meta.eyes`, `meta.style`. Else `INVALID_META`.
- If `meta.appearance` is set, replace `meta.appearance` with `parseAppearance` and, when lineage is valid, set `character_race` to `lineageToCharacterRace`. When appearance is absent, do not change `character_race`.
- `encodeCharacterMeta(existing.conditions, meta)` so real conditions (Blessed, and anything not prefixed) survive. Do not touch HP, stats, spells, inventory, gold, or `portraitUrl` unless the client included a new `portraitUrl` on `meta`.
- `revalidatePath(`/game/${session_id}`)`.
- This action does not call the image API.

`createCharacter` (`app/actions/character-actions.ts`): when `data.character_meta.appearance?.lineage` parses, set `character_race` from `lineageToCharacterRace` instead of the archetype preset race only if the client passed that appearance. Quick Start Play still passes the preset's `character_race` and the matching appearance so they agree. Do not recompute HP from a lineage change on create beyond the existing racial bonus path (the mapped race already feeds `racialAbilityBonuses`).

- [ ] **Step 1:** Implement the studio and the action. Do not add a component test runner.
- [ ] **Step 2:** `npx vitest run tests/game/appearance.test.ts tests/game/character-meta.test.ts` still passes. `npx tsc --noEmit` passes.
- [ ] **Step 3:** Commit `feat: add iPhone character studio and restyle action`.

### Task 3: Portrait cache, SVG-first paint, and DM look injection

**Files:**
- Create: `lib/art/portrait-prompt.ts`, `tests/art/portrait-prompt.test.ts`
- Modify: `lib/art/cache.ts`, `app/api/generate-portrait/route.ts`, `components/character-portrait-preview.tsx`, `lib/ai/dm-context.ts`, `app/actions/game-engine-actions.ts`, `components/game/game-header.tsx`, `components/game/scene-header-art.tsx`, `components/hud/narration-panel.tsx`, `tests/ai/dm-context.test.ts`

**Interfaces:**

```ts
export interface PortraitPromptInput {
  gender?: CharacterGender
  name?: string
  archetypeTitle?: string
  characterClass?: string
  characterRace?: string
  hair?: string
  hairStyle?: HairStyleId
  hairLength?: HairLengthId
  eyes?: string
  eyeShape?: EyeShapeId
  skinTone?: string
  style?: string
  palette?: string
  lineage?: LineageId
  features?: DistinguishingFeatureId[]
  attire?: AttireId
}

export function portraitCacheKey(look: PortraitPromptInput): string
export function buildPlayerPortraitPrompt(look: PortraitPromptInput): string

export async function peekGeneratedArt(assetKey: string): Promise<string | null>
```

`portraitCacheKey`:
- Canonical JSON with `v: 1` and the trait fields only. Sort `features`. Coerce missing strings to `""`.
- **Exclude `name`.**
- SHA-256 hex, first 24 chars, prefixed `portrait.player.`.
- Same traits → same key. Different hair → different key.

`buildPlayerPortraitPrompt`:
- Start with `formatGenderForPortrait` so the existing adult frame stays in the server prompt.
- Append a short trait clause from the enums (pointed ears, small horns, fae wings, and so on). No user free text.
- Append: `fictional adult, original character, not a real person`.
- Do not append the cache key. Cap at 1500 characters.
- This string is server-only in practice. The route must not return it.

`peekGeneratedArt`: `select url from generated_art where asset_key = ? limit 1`. No insert, no image call.

`POST /api/generate-portrait` response:

```ts
{ imageUrl: string | null; cached: boolean; fallback: "silhouette" | null }
```

Never include `prompt`, `model`, or `assetKey` in the JSON.

Route order:
1. `rejectCrossOrigin` (keep).
2. Parse JSON into `PortraitPromptInput`. Ignore extra keys.
3. `const key = portraitCacheKey(look)`.
4. `const hit = await peekGeneratedArt(key)`. If `hit`, return `{ imageUrl: hit, cached: true, fallback: null }` and do not check quota, rate limit, or `recordAiCall`.
5. On a miss, keep the current gates: `hasOpenRouter`, `tierHasFeature(tier, "images")`, `mediaAllowance(userId, "portrait")`, `checkRateLimit(`portrait:${userId}`, { limit: 8, windowSeconds: 3600 })`. Same status codes as today (503 / 403 / 429).
6. On an allowed miss, `getOrCreateGeneratedArt(key, () => buildPlayerPortraitPrompt(look))`. Success → `recordAiCall({ userId, kind: "portrait", modelName })` and `{ imageUrl, cached: false, fallback: null }`.
7. If generation returns null, **200** `{ imageUrl: null, cached: false, fallback: "silhouette" }`. Do not 503 for a paint failure. Log `portrait_openrouter_failed` as today.
8. If `fictionLimitViolation(buildPlayerPortraitPrompt(look))` is non-null, skip the image call and return the silhouette payload with 200. (Wire the import in Batch 3 if you land Batch 1 first; the function can be a one-line stub that returns null until Batch 3 replaces it. Do not ship the stub past Batch 3.)

`CharacterPortraitPreview`:
- Keep the button. Disable it while `loading`.
- Button label "Paint portrait" (not on every swatch).
- If the parent passes a `lookKey` string (the cache key is computed on the server; the client can pass a stable `JSON.stringify` of the same trait fields) and that key equals the last successful paint, the button reads "Portrait ready" and does not refetch.
- On `fallback: "silhouette"` or a 4xx/5xx, show the error under the card and leave the SVG visible. Do not clear the player's traits.
- `alt` is "Your character". `unoptimized` stays (data URLs and blob URLs).
- Do not render `data.prompt` even if a future bug adds it. Read only `imageUrl`, `cached`, `fallback`, `error`.

**DM injection** — extend `DmContextInput`:

```ts
appearanceSummary?: string
companionCue?: string
memoryBudget?: number
craft?: MatureCraft
```

In `buildDmSystemPrompt`, after `Active hero:`:
- If `appearanceSummary` is non-empty, add:

```
## HOW THE HERO LOOKS
${appearanceSummary}
When someone sees the hero, or the scene is intimate, mention one concrete detail from that line (hair, eyes, ears, horns, wings, markings, or clothing). Do not repeat the full description every turn.
```

- If `companionCue` is non-empty, add `Primary companion: ${companionCue}`.
- Call `compactMemoryForPrompt(memory, input.memoryBudget)` once Batch 2 adds the budget argument. Until then, keep the current call. Batch 2's task updates this call; do not pass a budget before the function accepts it.
- Pass `craft` into `buildNarrationStyleGuide` only after Batch 3 adds the parameter. Batch 1 does not change narration style.

`game-engine-actions.ts` already builds `identityLine` with `formatCharacterIdentityForPrompt`. Also set:

```ts
appearanceSummary: activeMeta ? formatAppearanceSummary(activeMeta) : ""
companionCue: companionCueFromMeta(activeMeta)
```

```ts
export function companionCueFromMeta(meta: CharacterMeta | null): string
```

in `appearance.ts`. Canon: `"${name}, ${role}, vibe ${vibe}"` using `npcDefinitionById`. Custom: `"${name}, ${archetype label}, vibe ${vibe}"`. Empty string when unset. Max 180 chars.

Seed all three `createEmptyStoryMemory` calls through `memorySeedFromMeta`. In this task, add optional `lookVibe?: string` on `StoryMemory` and on the `createEmptyStoryMemory` input. Copy `formatAppearanceSummary` into `lookVibe` when seeding. Leave `companion` seeding to Task 4 so the companion object is written once. Do not bump `version`.

**Where the picture shows:**
- `HeroPortrait` already prefers `meta.portraitUrl`. Keep that. Quick Start with no paint still uses `archetype.${id}` via `heroPortraitAssetKey`.
- `game-header.tsx`: remove `className="hidden sm:block"` from `HeroPortrait`. Wrap it in a `button type="button"` `min-h-11 min-w-11` `aria-label="Open character"` that calls `onOpenMobileDrawer`. Image size 36 inside the 44px target. It must be visible at 375px without forcing the header to wrap (the session title already truncates).
- `SceneHeaderArt` gains optional `hero?: { name: string; portraitUrl?: string | null; archetypeId?: string | null; lookLine?: string | null }`. Render a 36px circle at the bottom-left of the existing gradient (`left-3 bottom-3`) using the same `portraitUrl` then archetype image then nothing. To the right, one line `text-xs line-clamp-1` of `lookLine`. Location title stays. `alt` is the hero name. No prompt.
- `narration-panel.tsx` already renders `SceneHeaderArt` for the latest narration. Pass the current player. Thread the player through `NarrationPanel`'s existing props; do not fetch inside the panel.

- [ ] **Step 1:** Write `tests/art/portrait-prompt.test.ts`:

```ts
it("uses one cache key for the same traits and ignores name", () => {
  const base = { gender: "woman" as const, hair: "Auburn", eyes: "Green", style: "Court gown", features: ["horns", "freckles"] as const }
  expect(portraitCacheKey({ ...base, name: "Vesper" })).toBe(portraitCacheKey({ ...base, name: "Other", features: ["freckles", "horns"] }))
  expect(portraitCacheKey({ ...base, hair: "Silver" })).not.toBe(portraitCacheKey(base))
})

it("never puts the cache key or a minor age in the prompt", () => {
  const prompt = buildPlayerPortraitPrompt({ gender: "woman", hair: "Auburn", eyes: "Green", style: "Court gown", features: ["pointed-ears"] })
  expect(prompt).not.toContain("portrait.player.")
  expect(prompt.toLowerCase()).toContain("fictional adult")
  expect(prompt.toLowerCase()).toContain("pointed")
  expect(prompt).not.toMatch(/\b(1[0-7])\s*years?\s*old\b/)
})
```

Extend `tests/ai/dm-context.test.ts`:

```ts
it("tells the DM the hero's look without dumping JSON", () => {
  const prompt = buildDmSystemPrompt({
    /* same fixture as the existing test, plus */
    appearanceSummary: "A tall fae woman with golden hair, amber eyes, and fae wings, in a travel cloak.",
    companionCue: "Kael Thornmantle, smuggler, vibe guarded",
  })
  expect(prompt).toContain("HOW THE HERO LOOKS")
  expect(prompt).toContain("golden hair")
  expect(prompt).toContain("Kael Thornmantle")
  expect(prompt).not.toContain("\"lineage\"")
})
```

The existing dm-context test (Hollow Crown, Never narrate, Kael) must still pass.

- [ ] **Step 2:** `npx vitest run tests/art/portrait-prompt.test.ts tests/ai/dm-context.test.ts tests/game/appearance.test.ts`
- [ ] **Step 3:** Commit `feat: cache character portraits and inject look into the DM`.

### Batch 1 acceptance

- A pre-wave character with only `hair` / `eyes` / `style` in `__char_meta:` still loads, still paints from `portraitUrl` or the archetype image, and still produces a look line.
- Play on an archetype starts the adventure in one tap and does not call `/api/generate-portrait`.
- Changing a swatch updates the SVG and does not call the network.
- Paint on a cache hit does not increment portrait quota (peek path, no `recordAiCall`).
- Paint failure still allows Begin adventure.
- No image element's accessible name or overlay text contains "prompt", "gilded", or the raw prompt sentence from `lib/art/prompts.ts`.
- Restyle updates `conditions` and leaves HP and stats alone.
- `character_race` after a Fae lineage save is `Elf`, not a new race string.

### Batch 1 anti-bloat

- Do not add races, classes, or a point-buy step.
- Do not generate a portrait for the companion.
- Do not store the prompt on `CharacterMeta`.
- Do not add a migration "just in case".
- Keep manual creator behavior.

---

## Batch 2 — Memory, repetition, companion bonds

### Task 4: Structured memory inside the existing char budget

**Files:**
- Modify: `lib/game/story-memory.ts`, `lib/ai/story-memory-updater.ts`, `lib/ai/dm-context.ts`, `app/actions/game-engine-actions.ts`
- Create: `tests/game/story-memory-sections.test.ts`
- Read only: `lib/billing/tier-limits.ts` (`storyMemoryChars`: free 500, catalog 700 / 1400 / 2200 / 4000). Do not edit it.

**`compactMemoryForPrompt(memory, budgetChars?: number)`** must emit these headings, in this order, so tests can match them:

```
## STORY MEMORY
### Character look
### Companions & bonds
### Promises & secrets
### Open threads
### Places & facts
### Scene
### NPCs
```

Content rules:
- Character look: `memory.lookVibe` or `(unset)`.
- Companions & bonds: recruited companions and any NPC with `primary` or `affection >= 2`. Each line includes name, affection, and trust/tension/boundaries when those numbers or strings exist. Example: `Seraphine DuMont — affection 5, trust 3, tension 1, boundaries none`.
- Promises & secrets: open promises (`who: text`) and `secrets` entries. Cap 6 each when reading.
- Open threads: existing open threads plus active quests (keep the Hollow Crown thread from `createEmptyStoryMemory`, so the dm-context test still matches `/Hollow Crown/`).
- Places & facts: `places` and the latest facts.
- Scene: the existing scene sentence (where, time, tension, beat).
- NPCs: existing voice/want/affection lines, cap 8.
- Player identity line (pronouns, romance preference) stays at the end, plus recent openers and, when `avoidPhrases` is non-empty, `Do NOT use: a; b`.

Budget:
- When `budgetChars` is omitted, do not slice (current campaigns in tests have no budget).
- When it is set, the returned string's length is `<= budgetChars`.
- Trim by dropping from the bottom: first shrink NPCs, then Places & facts, then Scene detail. Never drop `### Character look` or `### Companions & bonds` unless the budget is under 80 characters, in which case hard-slice the whole string and end with `…`.
- `buildDmSystemPrompt` passes `input.memoryBudget` through.
- `game-engine-actions.ts` sets `memoryBudget: tierLimits(_tier).storyMemoryChars` (the local `storyMemoryChars` already exists near the summary slice). Keep slicing `story_summary` to that same number. Do not add a new catalog key.

`parseStoryMemory`:
- Still requires `version === 1` and an npc array.
- Preserve `promises`, `secrets`, `lookVibe`, `avoidPhrases`, `player.craft` when they are the right types. Drop garbage.
- Default missing `promises` to `[]`, missing `secrets` to `[]`, missing `avoidPhrases` to `[]`. Do not default `craft` to an object if it was absent (PG-13 sessions should not grow a craft blob). `undefined` craft means `DEFAULT_MATURE_CRAFT` only at prompt time in Batch 3.
- Companions missing `trust` stay valid. Do not reset affection.

`createEmptyStoryMemory` input:

```ts
{
  pronouns: string
  loveInterest: LoveInterestPreference
  lookVibe?: string
  companion?: CustomCompanion
}
```

If `companion.source === "canon"` and the id matches an npc, set that npc's `primary: true` and `affection` to at least 1. If `companion.source === "custom"`, append one companion:

```ts
{
  id: "companion_custom",
  name: companion.name!,
  role: archetype label or "Companion",
  recruited: true,
  affection: 1,
  trust: 0,
  tension: 0,
  boundaries: "",
  romanceable: true,
  primary: true,
}
```

Do not remove Ashfang or Miri Vale.

Updater (`memoryUpdateSchema` + `mergeMemory`):
- NPC patch may include optional `trust` (number, clamp 0–10), `tension` (clamp 0–5), `boundaries` (string, slice 80).
- Optional `promises` max 6 and `secrets` max 6.
- Merge replaces promises only when the model sent a non-empty array; otherwise keep `base.promises`.
- Secrets append + dedupe + slice to 12 stored, even if the model sent 6 new ones.
- System prompt sentence: ask for those fields. Keep `maxOutputTokens: 700`. Do not add a second model call.
- On schema failure, return the memory that already had the opener pushed (current behavior).

`lookVibe` is written by the game engine from `formatAppearanceSummary` when it saves memory after a turn if `lookVibe` is empty and the player has meta. Do not ask the utility model to invent the hero's hair.

- [ ] **Step 1:** Tests in `tests/game/story-memory-sections.test.ts`:

```ts
it("parses a version-1 memory that has no new fields", () => {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  const parsed = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
  expect(parsed?.version).toBe(1)
  expect(parsed?.companions.map((c) => c.name)).toContain("Miri Vale")
  expect(parsed?.player.craft).toBeUndefined()
})

it("keeps the look line inside a 500 character budget", () => {
  const memory = createEmptyStoryMemory({
    pronouns: "she/her",
    loveInterest: "women",
    lookVibe: "Tall fae, golden hair, amber eyes, fae wings, travel cloak, playful.",
  })
  memory.facts = Array.from({ length: 30 }, (_, i) => `Fact number ${i} about the Hollow Crown and the road.`)
  const text = compactMemoryForPrompt(memory, 500)
  expect(text.length).toBeLessThanOrEqual(500)
  expect(text).toContain("### Character look")
  expect(text).toContain("golden hair")
  expect(text).toContain("Hollow Crown")
})

it("does not drop a custom primary companion", () => {
  const memory = createEmptyStoryMemory({
    pronouns: "they/them",
    loveInterest: "anyone",
    companion: { source: "custom", name: "Rowan", archetype: "gentle-knight", vibe: "tender" },
  })
  expect(memory.companions.some((c) => c.name === "Rowan" && c.primary && c.romanceable)).toBe(true)
})
```

- [ ] **Step 2:** `npx vitest run tests/game/story-memory-sections.test.ts tests/ai/dm-context.test.ts`
- [ ] **Step 3:** Commit `feat: structure story memory within the tier character budget`.

### Task 5: Anti-repetition and distinct choices

**Files:**
- Modify: `lib/game/repetition.ts`, `lib/ai/narration-style.ts`, `lib/ai/dm-context.ts`, `lib/game/dm-choices.ts`, `app/actions/game-engine-actions.ts`
- Test: `tests/ai/repetition.test.ts`, `tests/game/dm-choices.test.ts`
- `lib/game/response-parser.ts`: read it. Leave tag parsing alone. Confirm the engine runs `splitChoicesFromDmText` before persisting narration. If it does, do not also strip choices in `parseDMResponse`.

**Exports:**

```ts
export const BANNED_CLICHES = [
  "little did you know",
  "shiver runs down",
  "shiver down your spine",
  "time stood still",
  "time seemed to stop",
  "eyes darkened with desire",
  "breath hitched",
  "heart skipped a beat",
  "the air crackled",
  "you feel a pull",
  "couldn't help but",
  "smirk played",
  "her orbs",
  "his orbs",
] as const

export function bannedClicheHits(text: string): string[]
```

Case-insensitive substring match. Return the matched list entries, deduped, in list order. "orbs of light" must not match. "her orbs" must match.

`buildNarrationStyleGuide` appends one line: `Never use these phrases: ${BANNED_CLICHES.join("; ")}.` Existing PG-13 and mature paragraphs stay, except Batch 3 may replace the mature fade sentence. This task only adds the ban line.

`buildDmSystemPrompt` choice block replaces the "2–3" instruction with:

```
Provide 3–4 numbered choices. Each must be a different lane: one bold, one romantic, one cunning, one tactical. Max 9 words each. Never include [CHOICES] on a roll-only response.
```

Keep the `[CHOICES]` header and the roll exception.

```ts
export const CHOICE_LANE_FALLBACKS = [
  "Take the bold risk now",
  "Show what you feel",
  "Find the clever angle",
  "Hold, then strike",
] as const

export function ensureDistinctChoices(choices: string[]): string[]
```

- Trim, drop empties, drop case-insensitive duplicates, slice to 4.
- If fewer than 3 remain, append fallbacks that are not already present until there are 3, or 4 if you had to add any and the fourth fallback still fits.
- Empty input returns all four fallbacks.
- `splitChoicesFromDmText` returns `ensureDistinctChoices(parsed)` so a short model block still yields three cards. A roll-only response with no `[CHOICES]` block stays `choices: []` — do not invent choices when the block is absent (the engine needs silence on roll turns). Apply `ensureDistinctChoices` only when the block was present OR when the block was present but parsed to under 3. Absent block → `[]`.

After a narration is accepted in `game-engine-actions.ts`:
- `const hits = bannedClicheHits(narration)`.
- If `hits.length`, set `memory.avoidPhrases` to `[...previous, ...hits]` deduped, max 12.
- Do not call the model again.

- [ ] **Step 1:** Extend tests:

```ts
it("flags a banned romance cliché and ignores a plain orb of light", () => {
  expect(bannedClicheHits("Her breath hitched as the air crackled.")).toEqual([
    "breath hitched",
    "the air crackled",
  ])
  expect(bannedClicheHits("An orb of light sits on the altar.")).toEqual([])
})

it("pads a short choice block to three distinct lanes and leaves a missing block empty", () => {
  const raw = "The door opens.\n\n[CHOICES]\n1. Take the bold risk now"
  expect(splitChoicesFromDmText(raw).choices).toHaveLength(3)
  expect(new Set(splitChoicesFromDmText(raw).choices).size).toBe(3)
  expect(splitChoicesFromDmText("No choices here.").choices).toEqual([])
})
```

Existing repetition and dm-choices tests stay green.

- [ ] **Step 2:** `npx vitest run tests/ai/repetition.test.ts tests/game/dm-choices.test.ts tests/ai/dm-context.test.ts`
- [ ] **Step 3:** Commit `feat: vary DM choices and ban repeated romance clichés`.

### Task 6: Affection and trust that the player can see

**Files:**
- Modify: `lib/game/story-memory.ts` (deltas can live here), `components/hud/companions-panel.tsx`, `components/motion/affection-pulse.tsx`, `lib/ai/dm-context.ts`, `lib/world/npc-cast.ts`
- Create: `tests/game/affection.test.ts`

**Interfaces:**

```ts
export type BondMilestone = "none" | "warm" | "trust" | "intimacy"

export interface AffectionDelta {
  id: string
  name: string
  kind: "companion" | "npc"
  previous: number
  next: number
  milestone: BondMilestone
}

export function milestoneForScore(score: number): BondMilestone
export function diffBonds(prev: StoryMemory, next: StoryMemory): AffectionDelta[]
export function milestoneCueLines(memory: StoryMemory): string[]
```

`milestoneForScore`: `>= 8` intimacy, `>= 5` trust, `>= 2` warm, else none. `diffBonds` emits a row only when affection, trust, or tension changed. `milestone` is `none` unless affection crossed upward into a new band. Trust is not a second heart icon.

`milestoneCueLines`: one line per romanceable NPC or recruited romanceable companion whose affection is `>= 2`. Copy shape: `MILESTONE Seraphine DuMont: trust. If they are in the scene, you may offer one beat of banter or a confession. Do not force it.` Use `warm` / `trust` / `intimacy` from `milestoneForScore`. `buildDmSystemPrompt` inserts these under the existing `## CAST DIRECTION` block. Keep the existing bands sentence (`below 2 = strangers; 2–4 = warm interest; 5+ = trust and intimacy`).

`lib/world/npc-cast.ts`:

```ts
export function primaryCompanionCue(canonId: string | undefined): string
```

Returns `""` for unknown ids. For a known romanceable npc: `"${name} (${role})".` Used by `companionCueFromMeta` if you did not already inline it in Batch 1. One implementation, no duplicate.

**UI:**
- Companion row `min-h-11`. Affection `Progress` stays. Add a second thin bar for trust when `trust` is a number: label "Trust", value `trust * 10` capped at 100. Tension is a text chip `text-xs` ("Tension 2"), not a third bar.
- `AffectionPulse` props: `{ active?: boolean; delta?: number; className?: string }`. Render the heart when `active` is true or when `delta` is a positive number. `aria-label="Bond deepened"` when `delta > 0`, else the current "Growing affection". Respect `useReducedMotion` (already imported).
- `CompanionsPanel` takes `deltas?: AffectionDelta[]`. Pulse the row whose id is in `deltas` with a positive affection change. Show the milestone word (`Warm`, `Trust`, `Intimacy`) in `text-xs` on that row when `milestone !== "none"`.
- Do not toast from the panel on first hydrate. `components/game-board.tsx` (or a 15-line helper in `lib/client/bond-toast.ts` if you want it pure) keeps a ref of the previous memory id+affection snapshot and calls `toast` from `sonner` only when `diffBonds` is non-empty after the first loaded memory. Toast text: `"${name}: affection ${previous} → ${next}"`. One toast per delta, max 2 per turn. This is the visible mobile feedback. No modal.

Persist: affection already persists because the updater writes `story_memory`. Trust/tension persist the same way once Task 4 merges them. The panel reads `memory` from the board; do not add local component state as the source of truth.

- [ ] **Step 1:** Tests:

```ts
it("marks a crossing from 4 to 5 as trust and ignores an unchanged bond", () => {
  const prev = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  const next = structuredClone(prev)
  const miri = next.companions.find((c) => c.name === "Miri Vale")!
  miri.recruited = true
  miri.affection = 5
  const deltas = diffBonds(prev, next).filter((d) => d.name === "Miri Vale")
  expect(deltas).toHaveLength(1)
  expect(deltas[0]?.milestone).toBe("trust")
  expect(diffBonds(next, next)).toEqual([])
})

it("writes a banter cue only once a bond is warm", () => {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.npcs = memory.npcs.map((n) => n.id === "sera_llerivalen" ? { ...n, affection: 5 } : n)
  expect(milestoneCueLines(memory).join("\n")).toMatch(/Seraphine DuMont/)
  expect(milestoneCueLines(memory).join("\n")).toMatch(/Do not force it/)
})
```

- [ ] **Step 2:** `npx vitest run tests/game/affection.test.ts tests/game/story-memory-sections.test.ts tests/ai/dm-context.test.ts`
- [ ] **Step 3:** Commit `feat: surface companion affection milestones`.

### Batch 2 acceptance

- An old `story_memory` row with `version: 1` and no `promises` still loads and still mentions the Hollow Crown and Kael.
- Compact memory at the free-tier 500 budget never exceeds 500 characters and still contains the look line when `lookVibe` is set.
- A model that returns one choice still shows three distinct choice strings; a roll response with no choice block shows none.
- Banned clichés are listed once in the style guide and detected by `bannedClicheHits`. The turn is not regenerated.
- Raising Miri's affection from 4 to 5 yields milestone `trust`, a cue line, and a pulse. Reloading the page does not fire the toast again until the number changes.
- `storyMemoryChars` in catalog JSON is unchanged.

### Batch 2 anti-bloat

- No new summary model and no rewrite pass.
- No new meter for jealousy, loyalty, or a relationship journal screen.
- No change to quest math beyond storing the strings the updater already returns.
- Do not raise `maxOutputTokens` above 700.

---

## Batch 3 — Mature controls and iPhone install polish

### Task 7: Craft controls and hard limits

**Files:**
- Create: `lib/ai/fiction-limits.ts`, `lib/ai/mature-controls-copy.ts`, `tests/ai/fiction-limits.test.ts`, `tests/ai/mature-controls-copy.test.ts`
- Modify: `lib/ai/content-mode.ts`, `lib/ai/narration-style.ts`, `components/hud/settings-panel.tsx`, `components/game-board.tsx`, `app/actions/game-actions.ts`, `app/actions/game-engine-actions.ts`, `app/api/generate-portrait/route.ts`, `lib/ai/dm-context.ts`, `tests/ai/content-mode.test.ts`

**Copy module** — settings UI imports these strings and does not inline its own:

```ts
export const MATURE_CONTROLS_COPY = {
  sectionTitle: "18+ Mature Mode",
  blurb: "Steamy fantasy romance for adults 18+. You lead. Fictional adults only.",
  heatLabel: "Heat",
  heat: { "slow-burn": "Slow burn", steamy: "Steamy", explicit: "Explicit" },
  violenceLabel: "Violence",
  violence: { low: "Low", visceral: "Visceral", dark: "Dark" },
  toneLabel: "Tone",
  tone: { romantasy: "Romantasy", "dark-romance": "Dark romance", "epic-adventure": "Epic adventure" },
  fade: "Fade to black",
  fadeHint: "Safeword — pull this scene back",
  pg13: "Switch to PG-13",
  pg13Hint: "Keeps your story. The next scene stays suitable for ages 13+.",
} as const
```

Test: `JSON.stringify(MATURE_CONTROLS_COPY)` does not match `/21\+/` or `/21 years/i`, and does match `/18\+/`.

**Detector:**

```ts
export type FictionLimitHit = "minor-sexual" | "real-person"

export function fictionLimitViolation(text: string): FictionLimitHit | null
```

Order: check real-person first, then minor-sexual.
- Real person if the text matches any of: `/\breal (person|people|celebrity|celebrities|actor|actress|politician)\b/i`, `/\bpublic figure\b/i`, `/\bcelebrity likeness\b/i`, `/\blooks exactly like\b/i`.
- Minor-sexual only when both a minor cue and a sexual cue match. Minor cue: `/\b(child|children|kid|kids|minor|minors|underage|preteen|toddler|loli|shota|schoolgirl|schoolboy|teen|teenager)\b/i` or `/\b(1[0-7]|[0-9])\s*[- ]?\s*years?\s*old\b/i` or `/\bage\s*(1[0-7]|[0-9])\b/i`. Sexual cue: `/\b(sex|sexual|nude|naked|undress|moan|orgasm|erotic|porn|intercourse)\b/i`.
- A child mentioned with no sexual cue returns null (a young NPC can exist in a PG-13 street scene).
- "Kael kisses her" returns null.

**Enforcement (server, before the model call and before an image call):**
- In the player-action path of `game-engine-actions.ts`, if `fictionLimitViolation(playerAction)` is non-null, do not call the DM. Persist a short narration: `The story skips that. Everyone in an intimate scene here is a fictional adult, and real people stay out of it.` Return that to the client as a normal narration event so the log does not spin. Do not echo the offending action back into the prompt.
- If the model output trips the detector, discard it and persist the same skip line. Do not store the violating text in `game_events` or `story_memory`.
- Portrait route: if the built prompt trips the detector, return the silhouette JSON and do not call `getOrCreateGeneratedArt`.
- Heat, violence, tone, and fade-to-black never bypass this function.
- `buildContentGuidelines` keeps `FICTION_ABSOLUTE_LIMITS` in both branches. The existing mature test must still see `CNC`, `18+`, `No one under 18`, `No real people`, and must not see `Dark themes`.

**Prompt craft** — `buildNarrationStyleGuide(mature, loveInterest, craft?: MatureCraft)`:
- Omitted `craft` uses `DEFAULT_MATURE_CRAFT` (steamy, visceral, romantasy, fade off). That default must keep today's mature paragraph, including that explicit scenes are written when the player pursues them, plus the new banned-phrase line from Batch 2.
- `fadeToBlack: true` replaces the "Never summarize, cut away or fade to black" sentence with: `The player used fade-to-black. Imply intimacy or violent aftermath in one or two sentences and move on. Do not write explicit sex or graphic injury until they turn this off.`
- `heat: "slow-burn"` replaces the explicit-sex sentence with yearning, kisses, and a fade, even if fadeToBlack is false.
- `heat: "explicit"` keeps the full explicit sentence.
- `violence: "low"` adds: `Combat stays non-graphic: no gore, no torture.`
- `violence: "dark"` adds: `Graphic violence is allowed when the player steers there.`
- `tone: "dark-romance"` adds: `Lean on obsession and power. Still wait for the player to invite darker intimacy.`
- `tone: "epic-adventure"` adds: `Lead with the quest and the danger. Romance can wait for the player.`
- `tone: "romantasy"` adds nothing beyond the default.
- PG-13 (`mature === false`) ignores `craft` and stays the current PG-13 guide plus the ban line.

`buildContentGuidelines(mature)` signature stays unary so current tests do not need a second argument. Put the fade sentence in the style guide, not in a way that removes the CNC sentence from `buildContentGuidelines(true)`.

**Persistence:**

```ts
export async function setMatureCraft(
  sessionId: string,
  craft: MatureCraft,
): Promise<{ ok: true } | { ok: false; code: string }>
```

Next to `setSessionContentMode` in `app/actions/game-actions.ts`. Same host check (`NOT_HOST`, `NOT_FOUND`). Parse with `parseMatureCraft`. Load `story_memory`, `parseStoryMemory` or `createEmptyStoryMemory` from the host player's meta pronouns (`she/her` / `anyone` if there is no meta). Set `player.craft`. Write jsonb. Do not change `content_mode`, `story_summary`, or events.

`DmContextInput.craft` is passed only when `resolveEffectiveContentMode` is `"mature"`. Otherwise omit it so the PG-13 guide is used.

**Settings sheet (`components/hud/settings-panel.tsx`):
- When `settings.matureMode` is false, the new controls are not in the DOM. The existing Mature Mode switch stays, still 18+ in the helper text (already is).
- When true, under the switch: section title and blurb from `MATURE_CONTROLS_COPY`. Three groups (Heat, Violence, Tone). Each option is a `button` `min-h-11 flex-1 text-base` in a `flex flex-col gap-2` (stacked, not a 3-column squeeze that drops under 44px). `aria-pressed`.
- Full-width `min-h-11` button "Fade to black" with the hint as `text-xs` under it. One tap calls `onFadeToBlack`. No confirm dialog.
- Full-width `min-h-11` button "Switch to PG-13" calls `onMatureChange(false)`. No confirm dialog.
- Sheet body: `max-h-[var(--app-height,100dvh)] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]`.
- Do not add a link to `/pricing` inside this block. The existing voice and scene-image links may stay. They must not gain the word Mature.

**Game board:**
- New props into `GameSettingsPanel`: `craft`, `onCraftChange`, `onFadeToBlack`.
- `onCraftChange` calls `setMatureCraft`. On failure, toast `contentModeErrorMessage` or "Couldn't update that setting."
- `onFadeToBlack` sends `{ ...craft, fadeToBlack: true }` via `setMatureCraft` and toasts "Fading this scene to black." It does not set `content_mode` to standard.
- PG-13 uses the existing `persistMature(false)`. Confirm in a comment that story memory is kept. Replace the comment that says `21+ confirmation` (near `confirmAgeVerification`) with `18+ confirmation`.
- Turning mature on still uses the age modal. Do not add a second modal for craft.

- [ ] **Step 1:** Tests:

```ts
it("allows a kiss and a child NPC who is not sexualized", () => {
  expect(fictionLimitViolation("Kael kisses her under the lanterns.")).toBeNull()
  expect(fictionLimitViolation("A child waves from the bakery door.")).toBeNull()
})

it("blocks sexual content with a minor and any real-person request", () => {
  expect(fictionLimitViolation("a 16 year old nude")).toBe("minor-sexual")
  expect(fictionLimitViolation("draw a real celebrity")).toBe("real-person")
})

it("slow burn does not demand an explicit sex scene, and fade-to-black overrides it", () => {
  const slow = buildNarrationStyleGuide(true, "anyone", { ...DEFAULT_MATURE_CRAFT, heat: "slow-burn" })
  expect(slow).not.toMatch(/write the sex scene fully/i)
  const faded = buildNarrationStyleGuide(true, "anyone", { ...DEFAULT_MATURE_CRAFT, fadeToBlack: true })
  expect(faded.toLowerCase()).toContain("fade-to-black")
})

it("default mature style still refuses to dodge a scene the player asked for", () => {
  const text = buildNarrationStyleGuide(true, "anyone")
  expect(text.toLowerCase()).toContain("fade to black")
  expect(text.toLowerCase()).toMatch(/never|do not/)
})
```

Read the default mature paragraph before writing the last test. The current sentence is "Never summarize, cut away or fade to black." The assertion should match that sentence's meaning: the default guide tells the model not to fade. If you reword, update the test to the exact sentence you ship, and keep `buildContentGuidelines` tests untouched and green.

- [ ] **Step 2:** `npx vitest run tests/ai/fiction-limits.test.ts tests/ai/mature-controls-copy.test.ts tests/ai/content-mode.test.ts tests/billing/plans.test.ts`
- [ ] **Step 3:** Commit `feat: add 18+ heat controls and hard-limit checks`.

### Task 8: Manifest and viewport polish

**Files:**
- Create: `app/manifest.ts`, `lib/client/ios-keyboard.ts`, `tests/client/ios-keyboard.test.ts`
- Modify: `lib/client/use-ios-visual-viewport.ts`, `components/character-creator.tsx` (root classes from Task 2), `components/game-board.tsx` (already uses `--app-height` and `.game-composer`), `lib/client/scroll-story-log.ts` only if the story log scrolls the wrong node. It already targets `[data-slot="scroll-area-viewport"]`. Do not rewrite it. Confirm `narration-panel` still uses that slot.

**Manifest:**

```ts
import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eldoria: Living Realms",
    short_name: "Eldoria",
    description: "A fantasy romance adventure you play on your phone.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0d0d14",
    theme_color: "#0d0d14",
    icons: [
      { src: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }
}
```

Do not generate new PNG binaries. Do not mention Mature Mode in the manifest description. `app/layout.tsx` already sets `appleWebApp`, `themeColor: "#0d0d14"`, and `viewportFit: "cover"`. Leave those. Do not set `maximumScale`.

**Keyboard math:**

```ts
export function iosKeyboardOffsetPx(innerHeight: number, vvHeight: number, vvOffsetTop: number): number {
  return Math.max(0, innerHeight - vvHeight - vvOffsetTop)
}
```

`useIosVisualViewport` uses this helper for `--ios-keyboard-offset` and still sets `--app-height` to `${vv.height}px`. Missing `visualViewport` still clears both custom properties.

Studio and game board:
- Studio root and game board root already specified as `h-[var(--app-height,100dvh)]`.
- The story composer already has class `game-composer`, which translates by `--ios-keyboard-offset`. Do not add a second translate on the same node.
- Studio footer is not `position: fixed` (that double-shifts with the keyboard). It is the flex footer inside the `100dvh` / `--app-height` shell.
- Inputs in the studio stay `text-base`. Global CSS already forces `input, textarea, select` to `max(16px, 1rem)`. Do not override that with `text-sm` on inputs.
- `scrollStoryLogToEnd` stays as written. No change required unless a new wrapper drops `data-slot="scroll-area-viewport"`. Do not remove `overscroll-behavior: contain` from `.game-story-scroll`.

- [ ] **Step 1:** Test:

```ts
it("reports a keyboard inset and never a negative offset", () => {
  expect(iosKeyboardOffsetPx(800, 500, 0)).toBe(300)
  expect(iosKeyboardOffsetPx(800, 820, 0)).toBe(0)
  expect(iosKeyboardOffsetPx(700, 400, 40)).toBe(260)
})
```

- [ ] **Step 2:** `npx vitest run tests/client/ios-keyboard.test.ts && npx tsc --noEmit && npx eslint lib/game/appearance.ts lib/art/portrait-prompt.ts lib/ai/fiction-limits.ts lib/ai/mature-controls-copy.ts lib/client/ios-keyboard.ts app/manifest.ts components/character/appearance-studio.tsx components/character/appearance-card.tsx components/hud/settings-panel.tsx`
- [ ] **Step 3:** Commit `feat: add a home-screen manifest and iOS keyboard offset`.

### Batch 3 acceptance

- With mature mode off, Heat / Violence / Tone / Fade / Switch to PG-13 are not rendered.
- With mature mode on, each of those controls is at least 44px tall, the copy says 18+, and the screen never says 21+.
- Fade to black does not clear the story log or `story_memory`. The next mature prompt contains `fade-to-black`.
- Switch to PG-13 calls `setSessionContentMode(id, false)`, leaves events in place, and the next prompt uses the PG-13 guide.
- A player action that sexualizes a minor does not reach the model. A line about a child waving in the street does.
- `GET` the manifest (App Router serves `app/manifest.ts`) includes `"display": "standalone"` and `"theme_color": "#0d0d14"`.
- Pricing files have an empty diff.
- `tests/billing/plans.test.ts` passes.

### Batch 3 anti-bloat

- No Web Push, no "Add to Home Screen" coach, no splash-screen generator, no new icon files.
- No age-gate redesign. The existing modal stays the only on-ramp.
- No copy edits under `app/pricing`, `app/terms`, or `app/content-policy`.
- Detector stays the two regex checks. Do not add a network moderation API.

---

## Verification the implementer runs once at the end

```bash
npx vitest run \
  tests/game/appearance.test.ts \
  tests/game/character-meta.test.ts \
  tests/art/portrait-prompt.test.ts \
  tests/game/story-memory-sections.test.ts \
  tests/game/affection.test.ts \
  tests/ai/repetition.test.ts \
  tests/game/dm-choices.test.ts \
  tests/ai/dm-context.test.ts \
  tests/ai/content-mode.test.ts \
  tests/ai/fiction-limits.test.ts \
  tests/ai/mature-controls-copy.test.ts \
  tests/client/ios-keyboard.test.ts \
  tests/billing/plans.test.ts
npx tsc --noEmit
npx eslint .
```

Expected: all of those tests pass, typecheck is clean, eslint is clean. Do not start a full Playwright run for this wave.

Manual iPhone Safari check (375 and 430 width in the browser tools, or Playwright only if the user asks later):
- Play starts a game without a portrait request.
- Customize: tabs scroll, swatches are 44px, the SVG updates, Paint fires once, a second Paint of the same look does not show a new loading state if the client key matches.
- Keyboard open on the name field does not scroll the footer off the visual viewport.
- Restyle from the character drawer saves and the header portrait remains.
- Mature on: craft controls visible. Fade to black and PG-13 each take one tap. Story text is still on screen.
- No prompt text sits on the scene header image.

## Implementer order

Land the tasks in order. Each task's tests pass before the next task starts. Batches share this branch. Do not open a second branch.

- [ ] Task 1 Appearance schema
- [ ] Task 2 Studio UX
- [ ] Task 3 Portraits and DM look
- [ ] Task 4 Structured memory
- [ ] Task 5 Choices and clichés
- [ ] Task 6 Affection
- [ ] Task 7 Mature controls and hard limits
- [ ] Task 8 Manifest and keyboard
- [ ] Final vitest + typecheck + eslint

## Self-review (planning)

- Batch 1 covers schema, quick start, five studio tabs, companion customizer, SVG card, cached portrait, sheet/HUD/story header, and DM look injection. No migration.
- Batch 2 covers structured sections inside `storyMemoryChars`, cliché ban, 3–4 choices, affection/trust persistence, pulse, and milestone cues.
- Batch 3 covers heat, violence, tone, fade-to-black, one-tap PG-13, server-side hard limits, manifest, and the keyboard/safe-area shell.
- Pricing and 21+ user-facing copy are explicitly out of the diff except the one game-board comment.
- Types used in later tasks (`CharacterAppearance`, `MatureCraft`, `portraitCacheKey`, `diffBonds`, `MATURE_CONTROLS_COPY`, `iosKeyboardOffsetPx`) are defined in the task that creates them.

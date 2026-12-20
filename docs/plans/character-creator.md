# Character creator rebuild

## Goals

- Live portrait preview from **shipped** cartoon creator layers only (no paid generation on the hot path).
- **Quick start**: one tap per archetype (`Play`) or one tap on **Quick start** for the selected hero.
- **Custom path**: at most three screens after archetype (craft → review → save).
- iOS-first (`390×844`), `min-h-[44px]` controls, safe-area padding, keyboard-friendly name fields.
- Preserve `CreateCharacterData`, `createCharacter`, and existing `CharacterMeta` shape.

## Architecture

| Module | Role |
|--------|------|
| `lib/character-creator/preview-manifest.ts` | Single manifest Lyra extends: shipped layer ids, archetype defaults, `resolveCreatorPreview()`. |
| `components/character-creator/creator-flow.tsx` | Guided flow (replaces bloated `HeroSteps` UI). |
| `components/character-creator/live-portrait-preview.tsx` | Sticky `CartoonPaperDoll` driven by manifest resolver. |
| `components/character-creator/advanced-flow.tsx` | Former six-step manual builder → three steps. |
| `components/character-creator/story-archetypes.ts` | `STORY_ARCHETYPES` / presets shared with orchestrator. |
| `components/character-creator.tsx` | Thin shell: session hints, `submitArchetype`, mode switch. |

## Screens (guided)

1. **Choose your hero** — archetype cards, per-card **Play** (instant `createCharacter`), **Continue** → craft.
2. **Craft your hero** — name, pronouns, lineage, class, appearance chips, soul picks (condensed), live preview.
3. **Review** — paper doll, summary rows, optional Tideglass first-scene block, **Begin**.

## Preview manifest

Lyra adds rows under `CREATOR_PREVIEW_MANIFEST.layers` / `archetypeDefaults` without touching React. Paths stay under `/assets/cartoon/creator/`.

## Out of scope

Age gate, billing, mature mode, schema, play screen, world2d, auth.

## QA (Lyra / prod)

- **Face tab:** `CartoonCreatorPanel` face category shows eye shape/color only (no placeholder copy).
- **Ability scores:** Racial + class bonuses use `abilityScoresWithBonuses` on save and in the advanced UI (`lib/character-creator/ability-scores.ts`). `character_race` from the builder is authoritative (lineage in meta no longer overrides Dragonborn ASI).
- **Advanced steps:** Fixed `ADVANCED_CREATOR_STEP_COUNT = 3`; spells are on step 2, not a hidden sixth step.

## Verification

- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`
- Screenshots: `/dev/hero-preview` at `390×844` and `1280×800` (before/after).
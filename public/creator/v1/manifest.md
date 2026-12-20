# Creator v1 art manifest

Local only. Rights: UNKNOWN. Code ids read from origin/main (4c3ca36), read-only.

## 1. Ancestry cards (3:4, 480x640 WebP) — Advanced rules "Choose your ancestry"

Code list: `CHARACTER_RACES` in `lib/types.ts` (rendered by `components/character-creator.tsx`, step "Choose your ancestry"). Bonus text comes from `RACE_INFO` in code and is not baked into the art. The lower ~28% of each card is a calm dark band for name and bonus.

| File | Code id (CHARACTER_RACES) | Bonus shown by code |
|---|---|---|
| ancestry/ancestry-human.webp | Human | +1 to all ability scores |
| ancestry/ancestry-elf.webp | Elf | +2 Dexterity |
| ancestry/ancestry-dwarf.webp | Dwarf | +2 Constitution |
| ancestry/ancestry-halfling.webp | Halfling | +2 Dexterity |
| ancestry/ancestry-dragonborn.webp | Dragonborn | +2 Strength, +1 Charisma |
| ancestry/ancestry-tiefling.webp | Tiefling | +2 Charisma, +1 Intelligence |
| ancestry/ancestry-half-elf.webp | Half-Elf | +2 Charisma, +1 to two others |
| ancestry/ancestry-half-orc.webp | Half-Orc | +2 Strength, +1 Constitution |
| ancestry/ancestry-gnome.webp | Gnome | +2 Intelligence |
| ancestry/ancestry-goliath.webp | Goliath | +2 Strength, +1 Constitution |
| ancestry/ancestry-aasimar.webp | Aasimar | +2 Charisma |
| ancestry/ancestry-tabaxi.webp | Tabaxi | +2 Dexterity, +1 Charisma |

Note: the Look step uses a different list, `LINEAGES` in `lib/game/appearance.ts` (human, high-elf, fae, half-vampire, tiefling, shadowborn, celestial). Those 7 are covered by small icons (`icons/icon-lineage-*.png`), not by cards.

## 2. Preset thumbnails (square, 256x256 WebP) — hero step 1 archetype cards

Code list: `STORY_ARCHETYPES` in `components/character-creator.tsx` (passed to `HeroSteps`). Outfit follows `presetAppearance()` in `lib/game/appearance.ts`.

| File | Code id | Title | Class | Preset outfit |
|---|---|---|---|---|
| presets/preset-enchantress.webp | enchantress | The Enchantress | Sorcerer | court-gown |
| presets/preset-scholar.webp | scholar | The Scholar | Wizard | starlight-robes |
| presets/preset-shadow.webp | shadow | The Shadow | Rogue | shadow-leather |
| presets/preset-knight.webp | knight | The Knight | Fighter | silver-armor |
| presets/preset-devoted.webp | devoted | The Devoted | Cleric | velvet-corset |
| presets/preset-wanderer.webp | wanderer | The Wanderer | Ranger | travel-cloak |

## 3. Option-pill icons (96x96 RGBA PNG) — `components/character/cartoon-creator-panel.tsx`

| File pattern | Panel group | Code ids |
|---|---|---|
| icons/icon-lineage-{id}.png | Body · Lineage (`LINEAGES`) | human, high-elf, fae, half-vampire, tiefling, shadowborn, celestial |
| icons/icon-presentation-{id}.png | Body · Presentation (`PRESENTATIONS`, text pills) | feminine, masculine, androgynous |
| icons/icon-build-{id}.png | Body · Build (`BUILDS`) | willowy, soft, athletic, statuesque, compact |
| icons/icon-eye-shape-{id}.png | Face · Eye shape (`EYE_SHAPES`) | almond, round, upturned, glowing |
| icons/icon-hair-{layer}.png | Hair · Style (`HAIR_LAYER_OPTIONS`) | loose-waves, braided-crown, long-straight, short-tousled, high-ponytail, bob-bangs (file key = label slug; layerId = hair-{key}-front) |
| icons/icon-outfit-{layer}.png | Outfit (`OUTFIT_LAYER_OPTIONS`) | court-gown, travel-cloak, everyday-tunic, armor-lite, romance-evening, scholar-robe (layerId = outfit-{key}) |
| icons/icon-accessory-{id}.png | Extra (`ACCESSORY_OPTIONS` + None) | none, circlet, earrings, scarf, cape (layerId = acc-{id}, except none) |

Suggested display: 56-64 CSS px icon above the existing label inside each OptionThumb (tile stays ≥72px, so hit area ≥44 CSS px). Color swatches stay as swatches.

## 4. Portrait placeholder (3:4, 480x640 PNG)

| File | Code location |
|---|---|
| portrait-placeholder-frame.png | `components/character-portrait-preview.tsx` empty state (replaces the muted box with wand icon and oil-style copy). Bottom band left empty for caption text drawn by code. |

## Previews

- creator-v1-contact-sheet.webp: all assets.
- creator-v1-mobile-390-mock.png: four 390px-wide screens (Hero, Look/Hair, Advanced ancestry, Review portrait).

# Eldoria art provenance

## MOD-A character models (slice)

### Existing Lyra world sprites reused for the slice

These files were already in the repository. They are used as-is for the slice player and two Rivervale NPCs. Rights remain as recorded in `public/world/sprites/v1/PROVENANCE.md` and `public/world/sprites/v1.1/PROVENANCE.md` (AI-assisted, Rights: UNKNOWN).

- `/world/sprites/v1.1/player-walk-v2.png` — player walk, 256×384, 4×4 grid of 64×96
- `/world/sprites/v1/player-idle.png` — player idle, 256×96, 4×1 grid of 64×96
- `/world/sprites/v1.1/npc-gran-hesk-walk.png` and `npc-gran-hesk-idle.png`
- `/world/sprites/v1.1/npc-prior-aldrin-walk.png` and `npc-prior-aldrin-idle.png`

### Kael Thornmantle slice sheets

- **Files:** `public/game/sprites/characters/kael-thornmantle/{idle,walk,attack,hurt,death}.png` and `atlas.json`
- **Portrait reference:** `public/images/eldoria/portraits/portrait-kael-thornmantle-neutral.webp`
- **Raw painterly refs:** `art-src/sprites/raw/kael-thornmantle/` (chroma-green turnaround, idle, walk, attack, hurt, death)
- **Process:** `art-src/sprites/process_kael_sheets.py` keys the green, despills fringe, fits each figure to a 64×96 frame with feet at y=93, mirrors left-facing combat and walk rows to the right, and writes the atlas
- **Licence:** AI-assisted painterly refs derived from the existing Kael portrait, processed in-repo. Rights follow the portrait provenance already recorded for Eldoria plates.
- **Notes:** adult romanceable companion, age 27. PG-13 clothed figure. Authored frame 64×96, origin (0.5, 1.0), display scale 0.5. Walk cycles use the strongest contact and passing poses from each strip, then the opposite stride, because several source strips repeated the same step.

### Classic Explore sheets

Existing cartoon explore sheets under `public/images/eldoria/cartoon/explore/sprites/` are unchanged. The character registry now records their measured grids so the DOM reader no longer assumes a 3-column, one-row sheet.

### Tiny character images

Two separate readers produced the repeated tiny figures:

- Classic Explore `ExploreSprite` assumed every sheet was 3 columns and 1 row, so a multi-row sheet was squashed into one short strip and several figures appeared inside one actor box.
- Phaser world2d left unbound NPCs, including Kael, on the 64×96 `npc-marker` texture, an orange placeholder block rather than a character sheet. Bound Lyra NPCs already used full 64×96 sheets at scale 0.5.

## WORLD region maps (PR #215)

WORLD region maps reuse the shipped Rivervale/Harbor tilesets under
`public/world/tilesets/`. No new bitmap or audio files were added for the
slice.

| Asset | Source | Licence |
| --- | --- | --- |
| `public/game/maps/rivervale.tmj` | Copy of `public/world/maps/rivervale.tmj` plus west-gate and north Saltcrypt stair spawn/warp objects. Tile art is the existing Rivervale/Harbor pack. | Same as the shipped pack already in this repository. |
| `public/game/maps/whisperwood.tmj` | Procedurally generated Tiled JSON. Ground, trees, and water use gids from the existing Rivervale/Harbor tilesets. | Procedurally generated |
| Ambient day/night tint | Runtime colour multiply / existing overlay PNGs under `public/world/overlays/`. | Existing repository assets |
| Ambient audio | Existing CC0 loops in `public/world/audio/`. See `public/world/audio/CREDITS.md`. Playback stays gated by `WORLD2D_AUDIO_TRACKS_PRESENT`. | CC0 1.0 |

| `public/game/maps/harbor_estuary.tmj` | Copy of `public/world/maps/harbor_estuary.tmj` plus extra spawns and a Whisperwood boat warp. | Same as the shipped pack already in this repository. |
| `public/game/maps/saltcrypt.tmj` | Procedurally generated Tiled JSON. Grass, orchard trees, cobble court, slate roof, stone facade, flagstone hall, and salt pool use gids from the existing Rivervale/Harbor tilesets. | Procedurally generated |

MOD-B creature, prop, and item-icon models for the 2D world.

## Slice assets (this pass)

All slice creature and icon sheets below were modelled in Blender 4.5.18 LTS by script, then rendered with a fixed orthographic 3/4 camera, a three-band illustrated shader, and consistent lantern key / teal fill / wine rim lighting. Frames are downscaled with a plum outline and a light painted grain so they sit with the Rivervale cast. No third-party textures were used. No CC0 downloads were used.

| Asset | Provenance |
| --- | --- |
| `public/game/sprites/creatures/wolf.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_slice.py` (`art-src/blender/lib/creatures.py`) |
| `public/game/sprites/creatures/goblin.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_slice.py` (`art-src/blender/lib/creatures.py`) |
| `public/game/sprites/creatures/creatures-contact-sheet.png` | Contact sheet composited from the wolf and goblin idle frames |
| `public/game/sprites/icons/item-icons.png` | Modelled in Blender 4.5.18 by script `art-src/blender/build_icons.py` |
| `art-src/blender/models/creatures/wolf.blend` | Source scene saved by `art-src/blender/build_slice.py` |
| `art-src/blender/models/creatures/goblin.blend` | Source scene saved by `art-src/blender/build_slice.py` |
| `art-src/blender/models/icons/*.blend` | One source scene per slice icon, saved by `art-src/blender/build_icons.py` |
| `public/world/objects/v1/obj-door-wood.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-chest-oak.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-signpost.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-moored-boat.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/world/objects/v1/obj-lantern-post.png` | Existing project prop sheet, registered by `lib/world2d/models/props/index.ts` |
| `public/game/sprites/props/props-atlas.json` | Engine-neutral atlas for the slice prop registry |

Licence: procedurally generated. Rights held as original project work product. PG-13: clothed adult goblin, no gore on hurt/death.

## Pipeline

- Generator scripts: `art-src/blender/`
- Engine-neutral outputs: PNG sheets + atlas JSON
- Runtime registries: `lib/world2d/models/` (no Phaser imports)
- Phaser adapter only: `lib/world2d/models/phaser-adapter.ts`

## Planned after the slice PR

Eight-plus creatures, new Blender props (campfire, banner, foliage sway), and a 40+ icon atlas, using the same Blender pipeline.

## Kael v3e costume nudge (2026-12-27)

- **Files:** `public/game/sprites/characters/kael-thornmantle/{idle,walk,attack,hurt,death}-v3e.png` (new; originals and -v2/-v2.5 sheets untouched)
- **Source:** derived from the original #220 sheets `kael-thornmantle/{idle,walk,attack,hurt,death}.png`
- **Process:** coat, trousers and boots multiplied by 0.80 toward Kael's own deep tones. Face, skin, hair, light shirt and outline unchanged. No plaque, no halo.
- **Why:** on 308b32f the original walk-up frame (up facing, column 0) read 2.92 mask contrast at iPhone DPR3, under 3:1. v3e is the subtlest variant whose valid readings are all >= 3.0 at desk, iPhone DPR1 and iPhone DPR3.
- **Mapping:** `lib/world2d/models/characters/anims.ts` loads `-v3e` for kael-thornmantle.
- **Evidence:** `/workspace/company/eldoria/evidence-2026-12-26/art-kael-v3f/`

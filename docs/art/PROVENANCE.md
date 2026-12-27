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

# Art provenance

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

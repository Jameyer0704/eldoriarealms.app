# World 2D art specification

Locked with Lyra (art director) and reconciled with the designer world grid.

## Logical grid vs authored pixels

| Layer | Value |
|-------|--------|
| **Logical tile** | **32 × 32** world units (coordinates, collision, pathfinding, camera) |
| **Region size** | **96 × 54** logical tiles = 3×3 grid of **32 × 18** scene cells |
| **Scene interior** | **32 × 18** (unchanged Explore walk grid); interiors stay on DOM Explore |
| **Authored art** | **2×** — tilesheets **64 × 64** px per tile; characters **64 × 96** px per frame |
| **In-engine display** | Render art at **0.5** scale onto the 32 px logical grid (`setScale(0.5)` or equivalent) |
| **Canvas** | Backed at **devicePixelRatio** for crisp 2× screens; **`roundPixels: true`** everywhere |

## Tilemaps (Tiled / region JSON)

| Property | Value |
|----------|--------|
| Map `tileSize` / `tilewidth` | **32** (logical) |
| Tileset image | **64 × 64** cells, spacing **0**, margin **0** |
| Region documents | `public/world/regions/{regionId}.json` (§6: tiles, collision, warps, spawns, hotspots, triggers) |
| Asset manifest | `public/world/manifest.json` |

Phaser may paint procedural tiles in phase 1; production replaces `public/world/tiles/` and map layers without changing logical dimensions.

## Character walk cycles

| Property | Value |
|----------|--------|
| Frame size (authored) | **64 × 96** px |
| Directions | **4**, row order: **down**, **left**, **right**, **up** |
| Frames per direction | **4** |
| Sheet layout | 4 columns × 4 rows → **256 × 384** px |
| Origin | **Bottom center** (feet) |
| Arcade footprint (logical) | **32 × 16** at sprite feet (≈ bottom **64 × 32** art px at 0.5 scale) |

Player: `public/world/sprites/player-walk.png`  
NPC marker (slice): `public/world/sprites/npc-marker.png` (single 64×96 frame).

## Camera

| Property | Value |
|----------|--------|
| Phone reference | **390 × 844** CSS px |
| Mobile visible tiles | **~12** across × **~23** tall |
| Desktop visible tiles | **~20** across × **~11** tall |
| Zoom on logical grid | **`LOGICAL_CAMERA_ZOOM_REFERENCE = 1`** at mobile reference (~32 CSS px per 32px logical tile); see `lib/world2d/camera.ts` |
| User zoom (pinch / wheel) | **0.75×–1.5×** of base viewport zoom (`CAMERA_USER_ZOOM_MIN` / `MAX`); camera still follows player |
| Art on grid | **64px** tiles/sprites at **`ART_SPRITE_SCALE = 0.5`** |
| DPR | Canvas backed at device pixel ratio where supported; **`roundPixels: true`** |
| Hotspot / NPC UI taps | **≥ 44 CSS px** (UI chrome, not tile size) |
| Bounds | Clamped to region **96 × 54** logical tiles |
| Target frame rate | **60 fps** on mid-tier phones |

## Placeholder budget

- Each placeholder PNG **&lt; 250 KB**
- No third-party assets with unclear licenses

## Production drop-in

Replace paths in `public/world/manifest.json`. Bot store drop: `/cursor/stores/bot/eldoria/world-art/` (sync when available).

Do not change logical tile size or region dimensions without updating `lib/world2d/constants.ts`, region JSON, and `docs/plans/world-2d.md`.
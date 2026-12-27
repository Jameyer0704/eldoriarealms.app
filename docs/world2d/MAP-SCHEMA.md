# World 2D map schema (ENG-B spawn + WORLD maps)

Logical play grid is **32 px**. Authored Tiled maps currently ship at **64 px** (`tilewidth: 64`) and render at 0.5 scale. Collision, spawn validation, and pathfinding use the logical grid after that conversion.

Shipped slice maps today live under `public/world/maps/`. WORLD may also publish `public/game/maps/`. Spawn parsing accepts either source when the host passes the JSON in.

## Required layers

| Layer | Type | Role |
|-------|------|------|
| `ground` | tilelayer | Base terrain. Water tileset GIDs 41–60 count as water. |
| `decor` | tilelayer | Props and overlays. Water GIDs here also count as water. |
| `collision` | tilelayer | Non-zero GID = blocked. Hidden at runtime. |
| `above` | tilelayer | Roofs / canopy drawn over the player. |
| `objects` | objectgroup | Spawns, NPCs, doors, warps, hotspots. |
| `water` | tilelayer (optional) | Non-zero GID = water. Used when present. |

## Spawn objects

ENG-B reads spawn points from object layers. WORLD should author:

| Field | Required | Meaning |
|-------|----------|---------|
| `type` / `class` | yes, or `spawn: true` | `spawn`, or any object with property `spawn: true` |
| `spawn` | optional | `true` marks a dynamic spawn candidate |
| `weight` | optional | Relative weight, default `1`. `0` excludes the point. |
| `region` | optional | Region id. Defaults to the map's region. |
| `spawnKey` | optional | Named key for door/warp travel (`default`, `from:loc-harbor-docks`, …) |
| `tile_x` / `tile_y` | optional | Explicit tile. Otherwise Tiled pixel position is converted. |

A spawn is valid only when:

1. The collision layer is walkable on that tile.
2. The tile is not water.
3. The player body at the tile center does not overlap a blocked tile.
4. The tile is not on or next to an NPC, quest giver, or encounter trigger.

Random player spawn is a separate feature from random encounter selection. Spawn uses `PLAYER_SPAWN_CONFIG` and the session spawn seed. Encounters use `LOCAL_ENCOUNTER_CONFIG` and their own seed prefix.

New games pick a seeded walkable start near the authored default. Named `from:` travel keys still land on the door/warp arrival tile when that tile is safe. A persisted tile is kept when it is walkable and dry.

If no authored point is valid, the resolver uses the named `default` spawn when it is safe, then the first safe walkable tile.

## Existing shipped objects

Harbor and Rivervale already contain `type: spawn` objects with `spawnKey`. Those remain valid. New maps should add `spawn: true`, `weight`, and `region` so the session-seeded picker can choose among several safe tiles.

## Interact objects

NPC / quest / items streams register runtime interactables through `createInteractRegistry()`. Map objects still use:

- `npc` → Talk
- `door` / `chest` → Open
- `hotspot` / `sign` → Use

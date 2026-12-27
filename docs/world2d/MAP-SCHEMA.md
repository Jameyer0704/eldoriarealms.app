# World 2D map schema

Shared contract for WORLD region maps and ENG-B movement, spawn, and transitions.
Authored maps live under `public/game/maps/`. The shipped slice maps in
`public/world/maps/` stay the current host source until ENG-A points
`regionMapUrl` at the region registry.

## Files

| Region id | Map URL | Role |
| --- | --- | --- |
| `rivervale` | `/game/maps/rivervale.tmj` | Town. West gate opens onto Whisperwood. |
| `whisperwood` | `/game/maps/whisperwood.tmj` | Forest east gate returns to Rivervale. |
| `harbor_estuary` | `/game/maps/harbor_estuary.tmj` | Harbor Docks. Coast boat to Whisperwood. |
| `saltcrypt` | `/game/maps/saltcrypt.tmj` | Saltcrypt ruin. North stair from Rivervale. |

Tiled JSON (`.tmj`), orthogonal, 96×54 tiles, `tilewidth`/`tileheight` 64.
Runtime draws those 64px tiles at scale `0.5` on the 32px logical grid.

Tilesets are embedded (no external `source`). Image paths are absolute under
`/world/tilesets/`. Collision uses gid `288` (`collision_solid` on
`tiles-v1.4-extras`).

## Layers

Draw and collision layers, in this order:

1. `ground` — every cell filled. No empty gid `0`.
2. `decor` — trunks, props, shoreline clutter. Empty cells are `0`.
3. `above` — canopy, roofs, overhead. Empty cells are `0`.
4. `collision` — `0` walkable, `288` blocked. Layer `visible: false`.
5. `objects` — object group.

Shipped `public/world/maps` Rivervale and Harbor currently list
`ground, decor, above, collision, objects`. New `public/game/maps` files use
`ground, decor, collision, above, objects`. Readers must key layers by name.

## Objects

Tiled object `y` is the **bottom** edge. Tile:

```
tileX = floor(x / 64)
tileY = floor((y - 1) / 64)
```

Also write `tile_x` and `tile_y` properties. Placement:

```
x = tileX * 64
y = (tileY + 1) * 64
width = 64
height = 64
```

### Types

| `type` | Required properties | Notes |
| --- | --- | --- |
| `spawn` | `spawnKey` | At least 3 per region. Tile must be walkable. |
| `warp` | `toRegionId`, `toSpawnKey` | Edge, door, or boat. Stand tile walkable. Destination spawn walkable. |
| `door` | `locationId` or `target_map` | Interior doors may sit on a blocked tile; stand tile is adjacent. |
| `npc` | `npcId` | Id must exist in content when the map is a shipped story map. |
| `hotspot` | `hotspot_id`, `locationId` | Point of interest. |
| `light` | `kind` | Ambient lighting. |
| `poi` | `label` | Named landmark for journal / Codex hooks. |

`spawnKey` `default` is the fallback. Arrival keys use `from:<regionId>`.

Warps must not land the player in a wall: the warp tile (or its stand tile) is
walkable, and the destination `toSpawnKey` tile is walkable.

## Registry

`lib/world2d/regions` is the source of truth for region ids, map URLs, spawns,
and transitions. Host code should call:

- `worldRegionMapUrl(regionId)`
- `loadWorldRegion(regionId)`
- `planWorldRegionTransition(door)`
- `streamWorldRegion(plan, { fade, fetcher })`
- `pickRandomValidSpawn(region, seed)`

Transitions fade through a `RegionFadeAdapter` and swap the tilemap on the live
scene. They do not reload the page. Game rules live in engine-agnostic modules
under `lib/world2d/regions`. Phaser camera fade lives only in
`lib/world2d/regions/phaser-fade-adapter.ts`.

## Day / night

`startAmbient` runs `startLivingWorld`. The clock writes `timeOfDay` onto the
scene registry and calls ENG-A `applyWorldTint` when that hook exists:

```
applyWorldTint(tint: { color: number, alpha: number, timeOfDay: string, hour: number })
```

Lookup order: `scene.applyWorldTint`, `scene.world2d.applyWorldTint`,
`scene.registry.get("applyWorldTint")`, `scene.game.registry.get("applyWorldTint")`.
If the hook is absent, ambient falls back to camera/layer tint plus the existing
dusk/night overlays.

Weather, wildlife, and seeded events stay in engine-agnostic modules:

- `weatherFor(regionId, hour, seed, timeOfDay)` and `publishWorldWeather`
- `wildlifeFor(regionId, timeOfDay, seed, walkable, limit)`
- `rollWorldEvent` / `dispatchWorldEvent` — encounters and merchants go through Codex hooks
- `worldRegionVisual(regionId)` — tileset pack, mood, rain/fog bias

Region maps share the Rivervale/Harbor painterly pack. Saltcrypt is a drowned
stone hall in that same tileset, not a separate placeholder sheet.

## Codex hooks

WORLD does not implement items, save/load, or combat. Subscribe with
`registerWorldRegionHooks`:

- `items.requestPickup`
- `save.readRegionState` / `save.writeRegionState`
- `combat.requestEncounter`

Encounter and merchant rolls emit through those hooks when Codex registers them.

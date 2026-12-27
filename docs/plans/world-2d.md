# World 2D (Phaser) — architecture plan

Phase 1 vertical slice: **Harbor Estuary** and **Rivervale** as linked top-down orthogonal maps on `app/game/[sessionId]`, replacing the room-by-room Explore board as the default play surface when a slice region is active. Explore board code remains for fallback and for locations outside the slice.

**Engine:** Phaser 3 (MIT), client-only dynamic import (`ssr: false`), loaded only on the game route. Arcade physics for player motion; Tiled JSON tilemaps via Phaser’s built-in loader.

**Art grid (locked with Lyra + designer):** documented in `docs/world/art-spec.md` — **32px logical** tiles; **96×54** regions (3×3 × 32×18 scenes); **64×64 / 64×96 authored art at 2×** displayed with **0.5** scale; camera ~**12 logical tiles** across on a 390px-wide phone.

---

## 1. Data flow: authored content → maps

| Source | Role |
|--------|------|
| `lib/world/regions/catalog.ts` + `travel-graph.ts` | Region ids, overland routes (harbor_estuary ↔ rivervale). |
| `lib/game/locations.ts` + `content/eldoria/locations/*.json` | Location graph; explore embeds on location records. |
| `content/eldoria/explore/*.json` + embedded `explore` on locations | `ExploreScene`: 32×18 ASCII `walkable`, `spawns`, `hotspots`, `exits`, NPC schedules. |
| `lib/world2d/map-builder.ts` | Converts walkable grids to collision + Tiled-compatible layers; places entities from hotspots. |
| `public/world/regions/{regionId}.json` | Designer §6 region JSON (collision, warps, spawns, hotspots, triggers). |
| `public/world/manifest.json` | Asset paths, region hubs, region portals (tile coords + DM exit ids). |

**Slice hubs (phase 1):**

- `harbor_estuary` → explore scene `loc-harbor-docks` (runtime location `loc_harbor_docks`).
- `rivervale` → explore scene `loc-lantern-bridge`.

**Harbor spawns (keep distinct):**

- Player spawn is the map `spawnKey=default` tile. Harbor restore uses `(45,28)` when no saved `world2d` position exists. Explore fallback uses `loc-harbor-docks` `spawns.default`.
- The dock-thug encounter is a separate combat spawn (`enemyId: dock-thug`) on the quay. It is not the player start tile and must not be reused as a random player spawn.

Each **scene** walk grid stays **32×18** ASCII (`.` / `#`). A **region** is **96×54** logical tiles, placing scenes on a 3×3 chunk grid. Walkable ASCII maps **1:1** to logical tiles within each chunk.

**Region portals:** Extra object-layer markers on map edges. Crossing triggers the same DM travel flow as Explore `go_through` on `hs-exit-harbor-docks` (rivervale → harbor) or a structured `travel` action toward `loc-lantern-bridge` (harbor → rivervale), then updates `explore.world2d` region + spawn tile.

---

## 2. Runtime architecture

```
GameBoard
  └─ WorldView2D (dynamic, ssr:false)
       ├─ Phaser.Game (WebGL / Canvas)
       │    └─ WorldScene: tilemap, player, NPC markers, camera follow + bounds
       ├─ DOM overlay: interact (≥44px), virtual joystick (touch), E-key
       └─ on failure → logger + ExploreBoardMount fallback
```

**Movement:** WASD / arrows; click/tap path (A* on collision grid); touch joystick or tap-to-move.

**Camera:** `roundPixels: true`; zoom = `(390 / 12) / 64` CSS px per tile at phone reference width; scale with parent size on desktop; `resolution` = devicePixelRatio.

**Interact:** Proximity to hotspot `standAt` (tile distance ≤ 1) → prompt → default action or `talk` via E / interact button. Builds `ExploreActionRequest` identical to `ExploreBoardMount` (`makeHotspotPlayerAction`, `conditionsForLocation`, `patchExploreState` debounce).

**DM handoff:** No changes to DM routes, mature mode, guest cap (`GUEST_TURN_CAP = 4`), or safeguard logic. Reuses `onSubmitExploreTurn` → existing `streamTurn` / `exploreAction` path.

---

## 3. Save format (no schema migration)

Position lives inside existing `game_sessions.story_memory.explore` JSON:

```ts
explore: {
  pos: { ... },           // unchanged per-location norm coords for Explore fallback
  shops, takenLoot, mode,
  world2d?: {
    regionId: "harbor_estuary" | "rivervale",
    tileX: number,
    tileY: number,
    facing?: "down" | "left" | "right" | "up"
  }
}
```

`mergeExploreIntoStoryMemory` shallow-merges `world2d`. No SQL migration. If product later needs server-authoritative world partitioning beyond this blob, propose a column in a follow-up (not phase 1).

**Restore:** On mount, prefer `explore.world2d` when present and valid; else spawn from scene `spawns.default` mapped to tiles; else region hub default.

---

## 4. Fallback

If dynamic `import('phaser')` fails or WebGL/Canvas init throws, `WorldView2D` logs `world2d_phaser_unavailable` and renders `fallback` (Explore board when scene exists, else legacy canvas).

---

## 5. File ownership

| Path | Owner |
|------|--------|
| `lib/world2d/**` | World 2D agent |
| `components/world2d/**` | World 2D agent |
| `public/world/**` | World 2D agent |
| `package.json` (+ lockfile) phaser dep | World 2D agent |
| `app/game/[sessionId]/page.tsx` | Minimal (unchanged if scenes still serialized) |
| `components/game-board.tsx` | **Single mount switch** only |
| `lib/game/explore/parse-state.ts`, `merge-explore-memory.ts` | Small `world2d` field extension |

Do not delete Explore modules; do not change travel engine, character creator, or quest evaluation.

---

## 6. Phases 2 and 3

**Phase 2 — Multi-room regions**

- Stitch multiple `ExploreScene` walk grids into one region map (batch-01 harbor interiors, rivervale quays / flagon / priory).
- In-region doors via `go_through` exits without full region reload.
- Quest markers from quest pack `visit` objectives rendered on map.
- Lyra tilesets/sprites dropped into `public/world/tiles/` and `public/world/sprites/` per manifest.

**Phase 3 — Full overworld**

- All `REGION_CATALOG` regions, `REGION_TRAVEL_ROUTES` as edge portals or sailing lanes.
- Time-of-day tint layers; ambient audio hooks.
- Optional multiplayer presence dots (separate stream).
- Boss/combat arenas as instanced Phaser scenes (reuse explore combat memory).

---

## 7. Real art drop-in

Production art arrives under the bot store `eldoria/world-art/` (when present) and copies into `public/world/` preserving manifest paths. Regenerate maps only if Tiled layer names or tile sizes change; art-spec dimensions are frozen for phase 1.
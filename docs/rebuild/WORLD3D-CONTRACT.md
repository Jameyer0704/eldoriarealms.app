# Eldoria 3D engine — contract (Dec 31, 2026)

Jaden: "I want a different game engine bc the current one is garbage." Decision (Leo, CEO): replace Phaser 3 with **Three.js + React Three Fiber v9** (already in package.json), a stylized 3D isometric/third-person RPG world in the spirit of Baldur's Gate 3, rendered in the browser, phone-capable. See /docs/rebuild/PLAN.md for the game-state-first turn pipeline (WS-1), which stays authoritative: the 3D world is the view + input layer; travel, talk, pickups, combat outcomes go through the existing server actions.

Shared types: `lib/world3d/types.ts` (do not rename/remove fields; add optional ones only).

## Ownership (strict, non-overlapping)
| WS | Owns |
|---|---|
| E1 core | `components/world3d/*`, `lib/world3d/core/*`, `app/dev/world/*` — WorldCanvas, camera rig (iso orbit + zoom, follow player), lighting rig for TimeOfDay/Weather (rain, fog, lanterns), post-processing (bloom, SMAA, tone mapping, vignette) with quality tiers + auto downgrade, input (click/tap-to-move, WASD, virtual joystick), navmesh service (recast-navigation) with `findPath(from,to)`, raycast picking that resolves InteractTarget, perf HUD in dev. |
| E2 actors | `lib/world3d/actors/*`, `public/models/characters/*` — model registry, glTF loader w/ SkeletonUtils clone, animation state machine (crossfade) for AnimState, path-following movement controller that consumes core `findPath`, NPC idle life (look-at player, idle variants), outfit/tint system, nameplates. |
| E3 levels | `lib/world3d/levels/*`, `public/models/env/*`, `public/models/props/*` — props registry, LevelDef JSON per authored location (Harbor Docks first, then Salt Market, Lantern & Lark tavern, Archive, Maren Manor, Tide Observatory, Rivervale), level builder that instances props (InstancedMesh where repeated), navmesh source geometry, hotspots/exits bound to authored ids from content JSON. |
| E4 combat3d | `lib/world3d/combat3d/*`, `components/world3d-combat/*` — BG3-lite turn-based grid combat in the world: grid/move-range overlay, attack range, targeting, enemy spawn, hit/death/cast animations via AnimState, camera framing, damage numbers; all outcomes from `lib/game/combat` `applyAuthoritativeCombat`. |

## Assets: $0, CC0 only
Use CC0 packs only (e.g. KayKit by Kay Lousberg, Quaternius, Kenney). Record every file's source URL + license in `public/models/LICENSES.md`. Optimize to .glb with meshopt/Draco + KTX2 or webp textures; budget ≤ 8 MB for the first level incl. characters, lazy-load the rest. One cohesive stylized look (warm romantasy palette, lantern light), no mixing of clashing art styles. PG-13; romanceable characters are adults.

## Rules
Mature Mode and every safeguard untouched; GUEST_TURN_CAP/IP cap unchanged; no SQL; $0; never call the OpenAI API; commits by Jaden Meyer <jayandrewmeyer@gmail.com>; do not edit package.json (deps already added — ask Leo via PR description if you need one); PRs target `rebuild/scene-stage`. 60 fps on desktop, ≥30 fps on iPhone 13-class at 390x844; WorldCanvas lazy-loaded (dynamic import, ssr:false).

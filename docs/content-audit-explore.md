# Explore content structural audit

Generated from `collectEmbeddedExploreValidationIssues(loadAuthoredLocations())` against the X-S explore schema (`lib/game/explore/schema.ts`). Embedded blocks on **non-`region`** locations only; **Sage source JSON is not edited in-repo** — fix in bot content and re-copy.

**Summary:** 72 locations with ≥1 structural issue (walkable placement, art keys, reachability). **74** scenes ship with Zod parse; structural checks are advisory until Sage re-traces.

**PR context:** [#147](https://github.com/Jameyer0704/eldoriarealms.app/pull/147) (batches 01–08 explore rollout).

## Issue legend

| Code | Meaning |
|------|---------|
| `blocked_hotspot_*` | Hotspot `shape` anchor (x,y) lies on a `#` walk cell |
| `blocked_standAt_*` | Avatar approach point on `#` |
| `blocked_spawn_*` / `npcSpawn` / `arriveAt` | Spawn or exit arrival on `#` |
| `art_key_*` | Layer key does not match `location-<slug>-{time}-{sky\|mid\|fg}` conventions |
| `hotspot_unreachable` | BFS from `spawns.default` cannot reach a hotspot `standAt` |

---

## `loc-harbor-docks`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-tide-observatory` (hotspot) | hotspot (shape anchor) `hs-exit-tide-observatory` maps to walk cell (3, 23), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-nerissa-reef-shrine` (hotspot) | hotspot (shape anchor) `hs-exit-nerissa-reef-shrine` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-lantern-lark`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `day` (layers.midground) | Midground art key `location-lantern-and-lark-day` does not match allowed mid/sky shorthand for this locationId. | Rename to `location-<loc-slug>-day-mid` (Lyra manifest). For Lantern & Lark use slug `lantern-lark`, not `lantern-and-lark`. |
| `night` (layers.midground) | Midground art key `location-lantern-and-lark-night` does not match allowed mid/sky shorthand for this locationId. | Rename to `location-<loc-slug>-night-mid` (Lyra manifest). For Lantern & Lark use slug `lantern-lark`, not `lantern-and-lark`. |
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-salt-market` (hotspot) | hotspot (shape anchor) `hs-exit-salt-market` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-moon-garden`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-npc-mara` (hotspot) | hotspot (shape anchor) `hs-npc-mara` maps to walk cell (2, 14), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-tide-observatory`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-moon-garden` (hotspot) | hotspot (shape anchor) `hs-exit-moon-garden` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-salt-market`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-lantern-lark` (hotspot) | hotspot (shape anchor) `hs-exit-lantern-lark` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-maren-manor`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-salt-market` (hotspot) | hotspot (shape anchor) `hs-exit-salt-market` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-moonpetal-grove`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-moon-garden` (hotspot) | hotspot (shape anchor) `hs-exit-moon-garden` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-salt-archive`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-tide-observatory` (hotspot) | hotspot (shape anchor) `hs-exit-tide-observatory` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-ysras-cove`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-nerissa-reef-shrine`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-harbor-vaults`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-harbor-docks` (hotspot) | hotspot (shape anchor) `hs-exit-harbor-docks` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-lantern-bridge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-rivervale-priory` (hotspot) | hotspot (shape anchor) `hs-exit-rivervale-priory` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-tarnished-flagon`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-lantern-bridge` (hotspot) | hotspot (shape anchor) `hs-exit-lantern-bridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-cider-cellar` (hotspot) | hotspot (shape anchor) `hs-exit-cider-cellar` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-cider-cellar`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-tarnished-flagon` (hotspot) | hotspot (shape anchor) `hs-exit-tarnished-flagon` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-rivervale-quays` (hotspot) | hotspot (shape anchor) `hs-exit-rivervale-quays` maps to walk cell (13, 7), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |
| `hs-copy-room-rack` (hotspot) | hotspot (shape anchor) `hs-copy-room-rack` maps to walk cell (5, 6), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-rivervale-quays`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-hesk-orchard` (hotspot) | hotspot (shape anchor) `hs-exit-hesk-orchard` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-rivervale-priory`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-lantern-bridge` (hotspot) | hotspot (shape anchor) `hs-exit-lantern-bridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-npc-prior-aldrin` (hotspot) | hotspot (shape anchor) `hs-npc-prior-aldrin` maps to walk cell (2, 15), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-hesk-orchard`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-tarnished-flagon` (hotspot) | hotspot (shape anchor) `hs-exit-tarnished-flagon` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-sunken-court`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-llerivalen-queens-stair` (hotspot) | hotspot (shape anchor) `hs-exit-llerivalen-queens-stair` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-npc-high-queen-vespera` (hotspot) | hotspot (shape anchor) `hs-npc-high-queen-vespera` maps to walk cell (2, 15), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-llerivalen-masked-gallery`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-sunken-court` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-llerivalen-queens-stair`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-sunken-court` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-npc-high-queen-vespera` (hotspot) | hotspot (shape anchor) `hs-npc-high-queen-vespera` maps to walk cell (2, 17), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-llerivalen-tide-ledger`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-sunken-court` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-privy-gallery`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-llerivalen-queens-stair` (hotspot) | hotspot (shape anchor) `hs-exit-llerivalen-queens-stair` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-privy-vault`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-llerivalen-tide-ledger` (hotspot) | hotspot (shape anchor) `hs-exit-llerivalen-tide-ledger` maps to walk cell (13, 7), which is `#` (blocked) in walkable. | Adjust coordinates to the nearest `.` cell in the scene walkable mask. |

## `loc-glass-masquerade-balcony`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-sunken-court` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `silvergale-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-sunken-court` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-moon-silver-groves`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silvergale-road` (hotspot) | hotspot (shape anchor) `hs-exit-silvergale-road` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-starfall-academy`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-moon-silver-groves` (hotspot) | hotspot (shape anchor) `hs-exit-moon-silver-groves` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silvergale-archive-stair`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-starfall-academy` (hotspot) | hotspot (shape anchor) `hs-exit-starfall-academy` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silvergale-memory-vault`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silvergale-archive-stair` (hotspot) | hotspot (shape anchor) `hs-exit-silvergale-archive-stair` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-starfall-academy` (hotspot) | hotspot (shape anchor) `hs-exit-starfall-academy` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silvergale-vow-grove`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-moon-silver-groves` (hotspot) | hotspot (shape anchor) `hs-exit-moon-silver-groves` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silvergale-moonwell`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-moon-silver-groves` (hotspot) | hotspot (shape anchor) `hs-exit-moon-silver-groves` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `frosthold-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silvergale-road` (hotspot) | hotspot (shape anchor) `hs-exit-silvergale-road` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-blackmere-castle`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-mead-hall` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-mead-hall` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-iron-hearth` (hotspot) | hotspot (shape anchor) `hs-exit-iron-hearth` maps to walk cell (3, 7), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-blackmere-battlements` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-battlements` maps to walk cell (3, 23), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-iron-gates`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-training-yard` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-training-yard` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-blackmere-training-yard`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-forge` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-forge` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-blackmere-mead-hall`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-castle` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-castle` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-blackmere-forge` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-forge` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-blackmere-forge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-castle` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-castle` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-iron-hearth`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-blackmere-castle` (hotspot) | hotspot (shape anchor) `hs-exit-blackmere-castle` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-blackmere-battlements`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-npc-general-korr` (hotspot) | hotspot (shape anchor) `hs-npc-general-korr` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-korrs-camp`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-iron-gates` (hotspot) | hotspot (shape anchor) `hs-exit-iron-gates` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-frosthold-ridge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-korrs-camp` (hotspot) | hotspot (shape anchor) `hs-exit-korrs-camp` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-hot-spring-lodge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-frosthold-ridge` (hotspot) | hotspot (shape anchor) `hs-exit-frosthold-ridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `emberforge-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-frosthold-ridge` (hotspot) | hotspot (shape anchor) `hs-exit-frosthold-ridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-emberforge-caravan-gate`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-forge-quarter-tavern` (hotspot) | hotspot (shape anchor) `hs-exit-forge-quarter-tavern` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-ironspire`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-emberforge-caravan-gate` (hotspot) | hotspot (shape anchor) `hs-exit-emberforge-caravan-gate` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-ironspire-guild-hall` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire-guild-hall` maps to walk cell (3, 7), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-magma-terrace` (hotspot) | hotspot (shape anchor) `hs-exit-magma-terrace` maps to walk cell (3, 23), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-daren-workshop-loft` (hotspot) | hotspot (shape anchor) `hs-exit-daren-workshop-loft` maps to walk cell (3, 11), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-magma-crucibles`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-ironspire-undercroft` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire-undercroft` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-ironspire-guild-hall`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-magma-terrace`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-ironspire-undercroft`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-magma-crucibles` (hotspot) | hotspot (shape anchor) `hs-exit-magma-crucibles` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-emberforge-back-room-salon`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire-undercroft` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire-undercroft` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-forge-quarter-tavern`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |
| `hs-exit-emberforge-caravan-gate` (hotspot) | hotspot (shape anchor) `hs-exit-emberforge-caravan-gate` maps to walk cell (8, 28), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-daren-workshop-loft`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ironspire` (hotspot) | hotspot (shape anchor) `hs-exit-ironspire` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-obsidian-flats`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-emberforge-road` (hotspot) | hotspot (shape anchor) `hs-exit-emberforge-road` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `silkwood-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-emberforge-caravan-gate` (hotspot) | hotspot (shape anchor) `hs-exit-emberforge-caravan-gate` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silkwood-border`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silkwood-road` (hotspot) | hotspot (shape anchor) `hs-exit-silkwood-road` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-shifting-canopy`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silkwood-border` (hotspot) | hotspot (shape anchor) `hs-exit-silkwood-border` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-weavers-glade`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-shifting-canopy` (hotspot) | hotspot (shape anchor) `hs-exit-shifting-canopy` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-lantern-path`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silkwood-border` (hotspot) | hotspot (shape anchor) `hs-exit-silkwood-border` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-rowan-treehouse`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-shifting-canopy` (hotspot) | hotspot (shape anchor) `hs-exit-shifting-canopy` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-sylva-forest-shrine`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-weavers-glade` (hotspot) | hotspot (shape anchor) `hs-exit-weavers-glade` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silkwood-grotto`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-weavers-glade` (hotspot) | hotspot (shape anchor) `hs-exit-weavers-glade` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-briar-queens-court`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-shifting-canopy` (hotspot) | hotspot (shape anchor) `hs-exit-shifting-canopy` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-silkwood-red-ridge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-briar-queens-court` (hotspot) | hotspot (shape anchor) `hs-exit-briar-queens-court` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `ashbound-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-silkwood-red-ridge` (hotspot) | hotspot (shape anchor) `hs-exit-silkwood-red-ridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-ashbound-border-ridge`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ashbound-road` (hotspot) | hotspot (shape anchor) `hs-exit-ashbound-road` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-cinderwatch`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-mercenary-camps` (hotspot) | hotspot (shape anchor) `hs-exit-mercenary-camps` maps to walk cell (3, 15), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |
| `hs-exit-sunken-dais` (hotspot) | hotspot (shape anchor) `hs-exit-sunken-dais` maps to walk cell (3, 7), which is `#` (blocked) in walkable. | Move door hotspot anchor up/down to a `.` cell on the north edge walkway (row 3 cols often clip into sky/props). |

## `loc-cinderwatch-camp`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-cinderwatch` (hotspot) | hotspot (shape anchor) `hs-exit-cinderwatch` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-mercenary-camps`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-cinderwatch` (hotspot) | hotspot (shape anchor) `hs-exit-cinderwatch` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-command-tent`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-cinderwatch-camp` (hotspot) | hotspot (shape anchor) `hs-exit-cinderwatch-camp` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-garrick-tent`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-cinderwatch-camp` (hotspot) | hotspot (shape anchor) `hs-exit-cinderwatch-camp` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-ashbound-supply-road`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-ashbound-border-ridge` (hotspot) | hotspot (shape anchor) `hs-exit-ashbound-border-ridge` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |

## `loc-sunken-dais`

| Element | Problem | Suggested fix (Sage / Lyra) |
|---------|---------|---------------------------|
| `hs-exit-cinderwatch` (hotspot) | hotspot (shape anchor) `hs-exit-cinderwatch` maps to walk cell (8, 1), which is `#` (blocked) in walkable. | Re-trace per Lyra plate: park door rect anchor on the left/right scene edge walk stripe (row 8 is often the shore/road rim). Nudge `shape.x/y` so `normToWalkCell` lands on `.`. |


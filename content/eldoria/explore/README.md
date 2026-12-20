# Explore blocks for locations (Sage Marlowe, Dec 19 2026)

Fills the optional `explore` object (explore-mode-spec.md §7) on every location record in `content/locations/batch-01-harbor.json` through `batch-06-emberforge.json`: 59 records (Harbor 10 incl. the backfilled Reef Shrine Cove, Rivervale 7, Llerivalen 9, Silvergale 8, Frosthold 13, Emberforge 12). Batch-07 Silkwood is not touched.

## Files
| File | What |
|---|---|
| `src/build-explore.mjs` | Authors the blocks from compact tables (masks, features, NPC presence, exit sides). Writes only `src/blocks/<batch>.json`, never `content/locations`. |
| `src/blocks/<batch>.json` | Generated blocks, keyed by location id. |
| `src/merge-explore.mjs` | **Merge-only patch.** Usage from `content/`: `node explore/src/merge-explore.mjs <batch> [--only loc-id,...]`. Re-reads the location file right before writing, sets or replaces only `explore` on each record, checks every other field is unchanged, and writes atomically (temp + rename) with retry if the file changed in between. Safe alongside the cast backfill. No batch `build.mjs` was run. |
| `src/validate-explore.mjs` | The §7.3 validator (the spec names no validator file). Checks schema 1, 18x32 mask, points in 0-1 and on walkable cells, exit hotspots, label lengths, reachability from `spawns.default` (8-dir, no corner cutting), exits = `connections` (turns, hidden, reveal_flag, locked_until), npcSpawns in record `npc_ids`, loot and shop ids resolve, rating follows record, no "heroine", asset keys exist or are TODO. |
| `src/validate-all-with-explore.mjs` | Copy of `batch-06-emberforge/src/validate-all-with-06.mjs` (batches 01-06), plus the cast-backfill NPC ids and ages, plus the explore validator on batches 01-06. |
| `../explore/shops.json` | ShopDef list (§6.3), 12 shops, referenced by `explore.shops[]` and shop hotspot `refId`. |
| `../explore/templates.json` | Mapping of player-invented places to the 6 templates, with a walk mask per template. |

## Harbor Docks (M1) first
`loc-harbor-docks` was written and validated first (0 errors), then the other Harbor records, then Rivervale, Llerivalen (Privy Vault) and Silvergale. Harbor Docks uses the spec §7.1 mask unchanged, and keeps the spec's hotspot ids for the tide register, dock crates, salt glass bead and rope-seller's stall. It adds Corwin Tamsell (listed in the record's `npc_ids`) and the ferry gangplank.

## Conventions
- Masks: Harbor Docks = spec example; Privy Vault = spec §7.2 cave mask; every other scene uses its template mask (`template` field). Hotspot coordinates are placed on the template layout, not traced from the art plates, so they need an art pass once Lyra's plates are final.
- Exits: one door hotspot per `connections[]` entry, `exitKey` = `from->to`, `turns`/`hidden`/`reveal_flag`/`locked_until` copied; hidden exits are visible only when their reveal flag is set and allow Pick lock. `spawns["from:<id>"]` is placed at that exit.
- NPCs: only ids in the record's `npc_ids`. Presence per time bucket follows cast-roster.md schedules (spec §7.1 examples win where they differ). `"companion"` is not spawned. Region records (`loc-rivervale`, `loc-llerivalen`, `loc-silvergale`) are map nodes and get a block with no NPC spawns.
- Inspect text: second person, present tense, 160 chars max, never "heroine".
- Loot uses `content/items` ids. Quest legendaries (Night-Bloom, Treaty Seal, Glass Rose, Star-Glass) are marked `"questRelevant": true`.
- Art: midground keys point at existing `assets/cartoon/locations` plates where they exist (Harbor only); all other plates and every foreground are `TODO:` keys for Lyra.
- Starfall Academy's scene is labelled "Starfall Conclave" on exits and uses adult-scholar framing only.

## Privy Vault loot
See the final report / below. Loot ids in `loc-privy-vault`: `i-ll-ledger-slip` (vial shelf) and `i-boss-ink-signet` (boss drop, shown after `boss_malcor_done`). Both resolve. The spec's placeholder `i-ink-and-quill` resolves but is a Harbor gift from the Salt Market, so it was not used. The spec's "wet quill" loot hotspot has no item in the catalog, so it is an inspect-only object.

## Cast backfill changes to batches 01-04
The backfill added leads (Nerissa, Tomas, Cassian, Calista, Zephyr, Corvus), renamed `starfall-rector-oren-thalas` to `starfall-archivist-halden-thalas`, added `loc-nerissa-reef-shrine`, and added exits (Harbor Docks to the Reef Shrine, Sunken Court to silvergale-road, silvergale-road to frosthold-road). The blocks for 01-04 were regenerated and re-merged so exits match `connections` again. NPC presence now follows the backfill's `npc_presence` on each record when present. A hidden exit without a `reveal_flag` is shown once its `unlock` quest step is reached.

## Frosthold and Emberforge
- Frosthold 13 and Emberforge 12 records. Boss scenes: Blackmere Battlements (`boss-general-korr`, Korr hidden after `boss_korr_done`, mantle and halberd appear after it) and Magma Crucibles (`boss-arch-artificer-sola`, Crucible Heart and Cindervow appear after `boss_sola_done`).
- `loc-frosthold-ridge` to `emberforge-road` and back: turns 3, `lockedUntil: boss_korr_done`, as added to the records.
- Exits with turns 2 (Silvergale 2, Frosthold 8, Emberforge 3; 13 in all) are copied from `connections` and listed as warnings, since the spec's exit type is 0|1|3.
- 4 new shops: Blackmere Mead Hall stores, Blackmere Forge counter, Caravan Gate supply stall, Forge Quarter Tavern bar.
- Region records (`loc-frosthold`, `loc-emberforge`) are map nodes with no NPC spawns.

## Not done
- batch-07 Silkwood: being written, not touched.

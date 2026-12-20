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

## Wren's canon rulings (round 3, Dec 19 2026)
Applied to batches 01-06 by regenerating src/blocks/ and re-merging with merge-explore.mjs (explore field only; no build.mjs run). batch-07 Silkwood not touched.
- Turns: exits may use turns 0, 1, 2 or 3 (0 = same-district exits already in connections). The 13 turns-2 exits are valid; the turns-2 warning is gone. Anything else is an error.
- Region map nodes: loc-rivervale, loc-llerivalen, loc-silvergale, loc-frosthold, loc-emberforge have no explore block. The merge removes it when the block is null. The validator errors if a region has a block.
- Privy Vault item: new i-ll-privy-vault-vial ("Dated Vault Vial", repo_id i_ll_privy_vault_vial) appended to items/batch-03-llerivalen.json; the vial shelf (hs-vial-shelf) now holds it instead of i-ll-ledger-slip.
- Shop merchants: every shop has a merchantNpcId. New adult, non-romanceable merchants are listed in shops.json merchants[]: Tobin Hale (harbor rope), Sella Quill (Salt Market night trader), Bram Tallow (Rivervale quays bargeman), Lucan Dey (Sunken Court champagne), Ameline Roche (Marble Spires favors), Iven Calder (Starfall Concord), Hesta Keld (Blackmere mead hall), Garrun Holt (Blackmere forge).
- Harbor Docks: the tide register, crates, salt glass bead, Lantern & Lark door and Salt Market exit use Lyra's plate-traced positions (batch-10 §1.5). Ysra, Orren, Corwin and Nerissa, the rope-seller stall, the ferry gangplank and Ysra's Cove exit now sit on the stone quay and gangway planks. The default spawn and dock-thug spawn moved to the quay. The mask opened the left quay edge and the gangway cell 6,11 so Lyra's stands are walkable. Reef Shrine Cove exit still unlocks at q-harbor-nerissa-salt-gold:outwit-crown-divers.
- Harbor Vaults: new location record loc-harbor-vaults (hidden dungeon, Boss 1 Vane arena) in batch-01 with layers location-harbor-vaults-{day,night}-{mid,fg}. It exits to Harbor Docks; Harbor Docks has no connection to it yet, because adding one would change the docks' connections. key_item_id: archive-key ("Key to the Harbor Vaults").
- Art keys: mapped to Lyra's layer names: sky location-<loc>-{time}-sky (background), mid location-<loc>-{time}-mid, fg location-<loc>-{time}-fg. foreground stays a single key (dusk fg if present, else day) and foregroundByTime holds the per-time fg keys. Flat plates stay as mid where no mid layer exists. Missing art uses TODO:location-<loc>-{time}-mid / TODO:location-<loc>-dusk-fg.
- Korr: at Korr's Camp by day (dawn, morning, afternoon) before the fight, talk/inspect only, attack locked (lockedActions.attack.until: boss_korr_fight_started). At Blackmere Castle at dusk and night before the fight (off-hours). On the Battlements only once the fight has started, until boss_korr_done. boss_korr_fight_started is a proposed flag; no canon fight-start flag exists.
- Off-hours spawns: Freya at the Hot-Spring Lodge at dusk (marked offHours: true). Note: her lead schedule puts her at the Mead Hall at dusk and night, so this clashes unless Wren wants the Mead Hall dusk slot moved. Every other listed-but-unscheduled NPC (Orren and Ysra at Moon Garden, Theron, Brenna, Freya at the castle, Theron at the yard and battlements, Torin at the mead hall, Daren, Ignis, Sable) has no free time bucket, so they get no off-hours spawn. They remain warnings.
- Reef Shrine: canon_status now reads "canon: approved by Wren ...". This is the only non-explore field changed on an existing record.
- Validator additions: region rule, turns 0-3, non-door hotspot point on a walkable cell (NPC/enemy point = feet; doors sit on scene edges), shop merchants present, adult and non-romanceable, layer folders searched for art.

## Round 4 (Dec 19 2026): Freya, Harbor Vaults exit, Silkwood and Ashbound
- Freya: her Hot-Spring Lodge off-hours spawn is removed. Her lead schedule covers all five time buckets (forge dawn/morning, Iron Gates afternoon, Mead Hall dusk/night), so no slot is free. Her schedule is unchanged.
- Harbor Vaults: Harbor Docks gains a hidden connection to loc-harbor-vaults (turns 1), added to connections and connection_ids, and a matching explore exit hs-exit-harbor-vaults on the quay. The door shows when the player holds archive-key, or flag archive_key is set (batch-01 quest q-harbor-crown-quiet-copies, step clerk-archive), or during quest step q-harbor-names-that-fade:vane-ambush. The ambush step is included because Vane drops archive-key inside the vaults, so a key-only unlock could never open for the fight.
- Silkwood (batch-07): 10 scene blocks; region loc-silkwood has none. Ashbound (batch-08): 9 scene blocks; region loc-ashbound has none. Templates: wild for outdoor scenes, room for tents and the treehouse, cave for the grotto, street for Cinderwatch. NPC presence follows lead_profile schedules. Marrow Wick, Commander Venn and Corin Marr have no schedule, so they spawn at all times where listed.
- Bosses: Sylphira (Briar Queen's Court, boss-briar-queen-sylphira) is hidden after boss_briar_done; Vespera (Sunken Dais, boss-high-queen-vespera) is hidden after boss_vespera_done. Boss loot appears after the done flag. No fight-start flags exist for these bosses.
- New shops: shop-weavers-glade (merchant Linnea Thorne, 29, weavers-glade-trader-linnea-thorne) and shop-cinderwatch-charter (merchant Maud Ferris, 44, cinderwatch-market-trader-maud-ferris). Both are adults and not romanceable; both names come from the batches' emergent_npc_seeds.
- Off-hours: no listed-but-unscheduled NPC in 07/08 has a free slot, so none were added (8 warnings).
- Links: red-ridge <-> ashbound-road and caravan-gate -> silkwood-road are exits with turns 3 and their locked_until flags.
- Validators cover batches 01-08. validate-all-with-explore.mjs derives NPC ids from the data and ages from lead_profile. The ridge <-> emberforge-road link is reciprocal and now prints "reciprocal OK".

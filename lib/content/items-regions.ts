import type { LibraryItem } from "@/lib/content/library"

/** 442 region items — 63 per region except ashbound_marches (64). */
export const REGION_ITEMS: LibraryItem[] = [
  {
    kind: "item",
    id: "rivervale_cider_token",
    name: "Mill House Cider Token",
    sensory: "A stamped oak chip smells of honest cider and Gran's closing hearth.",
    mechanical: "Turn in at Gran Hesk for shelter, not coin.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_lantern_wick",
    name: "Bridge Lantern Wick",
    sensory: "Hemp wick braided with river resin burns steady through Rivervale mist.",
    mechanical: "Lights one lantern for six hours in damp air.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_toll_chalk",
    name: "Toll Bowl Chalk",
    sensory: "Blue chalk nub marks paid hands where both banks can watch.",
    mechanical: "Leaves a tally only the tollkeeper reads.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_smuggler_sash",
    name: "Thornmantle Smuggler Sash",
    sensory: "Oiled linen sash hides a folded letter seam along the ribs.",
    mechanical: "Hides one letter without a Stealth check.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_mill_flour_sack",
    name: "Spray-Tight Flour Sack",
    sensory: "Wax-lined sack keeps meal dry when the wheel throws cold spray.",
    mechanical: "Preserves one day of rations from water damage.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_river_shingle",
    name: "Lantern Bridge Shingle",
    sensory: "Flat shale from the third pilings still smells of last night's cider.",
    mechanical: "Marks a promise made where both banks watch.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_ferry_bell",
    name: "Lower Ferry Bell",
    sensory: "Small brass bell rings upstream through fog like a patient warning.",
    mechanical: "Signals the ferry once; heard within a mile.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_cider_label",
    name: "Cellar Batch Label",
    sensory: "Paper label dates the barrel that hid smuggled papers, not drink.",
    mechanical: "Names the batch tied to the loose brick.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_inn_charm",
    name: "Tarnished Flagon Charm",
    sensory: "Tin tankard charm stays warm from hearth smoke after taps close.",
    mechanical: "Shows Gran Hesk you drank here before trouble.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_rope_coil",
    name: "Mill Stairs Rope Coil",
    sensory: "River-wet rope carries a faded ribbon tied where lovers meet.",
    mechanical: "Advantage to climb the mill stairs in spray.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_pilgrim_bead",
    name: "Prior's Road Bead",
    sensory: "Clay prayer bead worn smooth by thumbs that know exhausted roads.",
    mechanical: "Marks a traveler Prior Aldrin vouched for.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_veil_thread",
    name: "Veiled Circle Thread",
    sensory: "Single black thread hums when a Crown debt is named aloud nearby.",
    mechanical: "Points toward whoever bought silence this week.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_orchard_knife",
    name: "Orchard Pruning Knife",
    sensory: "Short curved blade sticky with last season's apple sap and pollen.",
    mechanical: "1d4 slashing; finesse and light.",
    regionId: "rivervale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "rivervale_brewers_stub",
    name: "Brewer's Debt Stub",
    sensory: "Torn ledger strip lists a name already thinning at the edges.",
    mechanical: "Proves someone owes the Crown more than coin.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_oarsmans_glove",
    name: "Oarsman's Tar Glove",
    sensory: "Left glove stiff with pitch that grips wet oars before dawn runs.",
    mechanical: "Advantage on one Athletics check rowing.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_waterskin",
    name: "Wheel-Spray Waterskin",
    sensory: "Goatskin flask capped with copper never picks up river mud taste.",
    mechanical: "Holds one day of clean water from the mill race.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_dock_hook",
    name: "Dockside Bill Hook",
    sensory: "Hooked haft built for close quays where currents argue with boots.",
    mechanical: "1d6 slashing; advantage to shove foes into water.",
    regionId: "rivervale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "rivervale_ledger_pin",
    name: "Merchant Ledger Pin",
    sensory: "Bronze pin holds open the ledger page both banks witnessed argued.",
    mechanical: "Shows the exact bargain line on the span.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_candle_stub",
    name: "Cellar Door Candle",
    sensory: "Half-burned candle gutters when a lie passes beneath the mill stairs.",
    mechanical: "Burns one hour; hints at deception once.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_hessian_wrap",
    name: "Hessian Letter Wrap",
    sensory: "Rough cloth sized to hide a folded letter under a traveling shirt.",
    mechanical: "Conceals one letter from casual search.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_fish_salt",
    name: "Bridge Fish Salt",
    sensory: "Coarse salt from kitchens feeding the bridge night watch at tap close.",
    mechanical: "Preserves rations one extra day in humidity.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_horseshoe",
    name: "Toll Horse Shoe",
    sensory: "Iron shoe nailed for luck where toll coins ring like small bells.",
    mechanical: "Wards bad toll luck above a doorway one night.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_map_scrap",
    name: "Riverbend Map Scrap",
    sensory: "Linen scrap inked with eddies only smugglers trust after dark.",
    mechanical: "Advantage on one local navigation check.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_reed_flute",
    name: "Reed Ferry Flute",
    sensory: "Six-hole whistle tuned to the lower ferryman's answering call.",
    mechanical: "Mimics the ferry signal convincingly at dusk.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_leather_pouch",
    name: "Toll Coin Pouch",
    sensory: "Soft pouch hides a false bottom for the second toll coin politely.",
    mechanical: "Hides one extra toll payment from inspection.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_whetstone",
    name: "Millstone Grit Whetstone",
    sensory: "Fine grit stone ground from the wheel groove catches lantern light.",
    mechanical: "Sharpens one blade; +1 damage on next hit only.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_honey_jar",
    name: "Orchard Moss Honey",
    sensory: "Small honey jar darkened by cellar moss tastes like owed favors.",
    mechanical: "Restores 1d4 hp once when shared at the Flagon.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_netted_jar",
    name: "Firefly Catch Jar",
    sensory: "Pierced lid jar traps glimmer along the riverbank after cider steam rises.",
    mechanical: "Provides dim light ten feet for one hour.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_paddle_pin",
    name: "Pilgrim Paddle Pin",
    sensory: "Brass oar pin from Prior Aldrin marks sheltered travelers, not fighters.",
    mechanical: "Identifies you as sheltered to guards at the bridge.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_smoke_twist",
    name: "Hearth Smoke Twist",
    sensory: "Twisted herbs smell like Gran's kitchen when fear needs quieting fast.",
    mechanical: "Calms one frightened NPC in the taproom.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_bucket_ladle",
    name: "Cellar Ladle",
    sensory: "Dented ladle measures pours for tales; skimps when the story lies.",
    mechanical: "Pour matches honesty at the cellar stairs.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_bridge_nail",
    name: "Iron Bridge Nail",
    sensory: "Nail from the third lamp whispers a name when rinsed in running water.",
    mechanical: "Reveals one thinned name to a listener.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_linen_cap",
    name: "Miller's Linen Cap",
    sensory: "Flour-dusted padded cap catches glancing blows near roaring wheels.",
    mechanical: "AC 11 light; disadvantage on Stealth near mills.",
    regionId: "rivervale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "rivervale_boathook",
    name: "Quay Boathook",
    sensory: "Trusted hook pulls boats in currents that would steal unguarded oars.",
    mechanical: "1d6 piercing; shove foes into water on hit.",
    regionId: "rivervale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "rivervale_cork_float",
    name: "Message Cork Float",
    sensory: "Wax-sealed cork carries river notes below bridge lanterns unseen.",
    mechanical: "Delivers a note to a marked night pier.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_sack_clasp",
    name: "Flour Sack Clasp",
    sensory: "Iron clasp seals meal against wheel spray during hurried escapes.",
    mechanical: "Keeps one supply dry through a river chase.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_cider_mug",
    name: "Flagon Tin Mug",
    sensory: "Dented mug etched with the year the inn took its current name.",
    mechanical: "Signals locals you drank here before trouble.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_river_glass",
    name: "Tide-Flat River Glass",
    sensory: "Green glass worn smooth where the river turned back on itself.",
    mechanical: "Gift for someone afraid to cross the bridge.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_twine_spool",
    name: "Smuggler Twine Spool",
    sensory: "Tarred twine leaves a scent only Thornmantle friends follow.",
    mechanical: "Marks a trail readable to Kael's circle.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_spice_sachet",
    name: "Taproom Spice Sachet",
    sensory: "Clove and orange peel mask cellar damp when paper must stay hidden.",
    mechanical: "Hides hidden paper scent for one hour.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_leather_strap",
    name: "Cart Leather Strap",
    sensory: "Strap from a cart lost through bridge rails still smells of panic.",
    mechanical: "Binds gear or wrists with advantage once.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_pitch_pot",
    name: "Dock Pitch Pot",
    sensory: "Warm pitch pot patches hull breaches enough to reach safer banks.",
    mechanical: "Patches one breach enough to reach shore.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_wool_cloak",
    name: "Mist Wool Cloak",
    sensory: "Heavy wool drinks river fog until shoulders disappear in gray light.",
    mechanical: "AC 11; advantage on Stealth in fog once daily.",
    regionId: "rivervale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "rivervale_chalk_line",
    name: "Ledger Chalk Line",
    sensory: "Snapped chalk line marks fair splits witnessed by both river banks.",
    mechanical: "Proves a bargain struck in sight of both banks.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_iron_key",
    name: "Cellar Loose-Brick Key",
    sensory: "Small iron key found behind the third cask clicks without echo.",
    mechanical: "Opens the loose brick niche once without noise.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_oat_cake",
    name: "Stable Oat Cake",
    sensory: "Dense molasses cake survives long ferry waits without crumbling.",
    mechanical: "Counts as one ration; bolsters morale after rain.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_river_quill",
    name: "Debt Quill",
    sensory: "Goose quill cut for ink that resists Hollow Crown fading tricks.",
    mechanical: "Signs a promise the Hollow Crown cannot erase.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_lantern_hook",
    name: "Bullseye Hook Clamp",
    sensory: "Clamp mounts a hooded lamp to wagon rails without steady hands.",
    mechanical: "Aims a cone of light down a road, hands-free.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_ash_pouch",
    name: "Hearth Ash Pouch",
    sensory: "Cold ash from Gran's closing fire smears footprints for confusing trackers.",
    mechanical: "Confuses night trackers studying your trail once.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_willow_switch",
    name: "Willow Discipline Switch",
    sensory: "Flexible switch stings pride more than flesh along the quay.",
    mechanical: "Nonlethal; advantage on one Intimidation check.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_copper_tag",
    name: "Toll Copper Tag",
    sensory: "Stamped copper tag proves fair payment when guards doubt your word.",
    mechanical: "Shows you paid fairly at the toll bowl.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_reed_mat",
    name: "Ferry Reed Mat",
    sensory: "Woven mat keeps boots from sliding on ferry boards slick with spray.",
    mechanical: "Advantage on balance on wet boards once.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_ink_well",
    name: "Bridge Ink Well",
    sensory: "Tiny well of ink sets fast in mist so contracts stay legible.",
    mechanical: "Writes one contract legible through drizzle.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_barge_chain",
    name: "Short Barge Chain",
    sensory: "Three chain links swing tight in quay brawls between tied boats.",
    mechanical: "1d4 bludgeoning; may entangle legs on critical.",
    regionId: "rivervale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "rivervale_sling_bag",
    name: "Courier Sling Bag",
    sensory: "Cross-body bag moves notes across the span without ringing bells.",
    mechanical: "Delivers a note silently across the bridge.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_herb_bundle",
    name: "Riverbank Herb Bundle",
    sensory: "Yarrow and mint bundled for steeping after long river walks.",
    mechanical: "Stabilize once without spending healer's kit charge.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_flagon_sign",
    name: "Painted Flagon Sign",
    sensory: "Mini signboard creaks when Crown agents enter the taproom below.",
    mechanical: "Warns once when Crown agents step inside.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_oak_staff",
    name: "Pilgrim Oak Staff",
    sensory: "Knotted staff worn smooth along the mill road patient with doubters.",
    mechanical: "1d6 bludgeoning; versatile quarterstaff stats.",
    regionId: "rivervale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "rivervale_oil_flask",
    name: "Lamp Oil Flask",
    sensory: "Sealed flask of clean oil fuels hooded lanterns through six damp hours.",
    mechanical: "Fuels one bullseye lantern for six hours.",
    regionId: "rivervale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "rivervale_name_ribbon",
    name: "Fading Name Ribbon",
    sensory: "Embroidered name frays thread by thread while cellar damp watches.",
    mechanical: "Shows whose memory thins in Rivervale.",
    regionId: "rivervale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "rivervale_mill_badge",
    name: "Miller's Union Badge",
    sensory: "Brass badge grants passage past the wheel gate during night repairs.",
    mechanical: "Pass mill guards without a bribe once.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "rivervale_toll_ribbon",
    name: "Third Lamp Ribbon",
    sensory: "Faded ribbon tied where lovers meet smells like river rain.",
    mechanical: "Marks the third lantern meeting place.",
    regionId: "rivervale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "rivervale_flagon_key",
    name: "Flagon Cellar Key",
    sensory: "Iron key bites cold; Gran never loans it to curious guests.",
    mechanical: "Opens the cider cellar when Gran permits.",
    regionId: "rivervale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_mask_pin",
    name: "Mask Pin",
    sensory: "Palace wax clings to Mask Pin; the weapon bites cold.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_fan",
    name: "Gallery Fan",
    sensory: "Gallery Fan carries gallery hush—the weapon bites cold.",
    mechanical: "1d8 piercing; martial.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_court_cloth",
    name: "Court Cloth",
    sensory: "Under velvet corridor, Court Cloth bites cold like a kept oath.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_debt_seal",
    name: "Debt Seal",
    sensory: "Debt ledger dusts Debt Seal; even the weapon bites cold.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_silk_string",
    name: "Silk String",
    sensory: "A armor named Silk String softens steps where mask lacquer gathers.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_marble_glove",
    name: "Marble Glove",
    sensory: "Marble Glove meets marble stair and softens steps without asking.",
    mechanical: "AC 12 light leather.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_chalk",
    name: "Velvet Chalk",
    sensory: "Between court candle and cloth, Velvet Chalk softens steps.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_fan_ribbon",
    name: "Fan Ribbon",
    sensory: "Silk whisper remembers Fan Ribbon; the armor softens steps.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_crown_box",
    name: "Crown Box",
    sensory: "Only fan perfume knows why Crown Box softens steps.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_palace_vial",
    name: "Palace Vial",
    sensory: "Palace Vial answers crown dust when the gear tucks flat.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_mask_knife",
    name: "Mask Knife",
    sensory: "Palace wax clings to Mask Knife; the gear opens clever.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_cane",
    name: "Gallery Cane",
    sensory: "Gallery Cane carries gallery hush—the gear opens clever.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_court_spool",
    name: "Court Spool",
    sensory: "Under velvet corridor, Court Spool opens clever like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_debt_nail",
    name: "Debt Nail",
    sensory: "Debt ledger dusts Debt Nail; even the gear opens clever.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_silk_flask",
    name: "Silk Flask",
    sensory: "A gear named Silk Flask opens clever where mask lacquer gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_marble_sand",
    name: "Marble Sand",
    sensory: "Marble Sand meets marble stair and opens clever without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_deck",
    name: "Velvet Deck",
    sensory: "Court candle remembers Velvet Deck; the gear opens clever.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_fan_case",
    name: "Fan Case",
    sensory: "Silk whisper remembers Fan Case; the gear opens clever.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_crown_chain",
    name: "Crown Chain",
    sensory: "Crown Chain answers fan perfume when the gear opens clever.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_palace_lens",
    name: "Palace Lens",
    sensory: "Palace Lens answers crown dust when the gear opens clever.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_mask_map",
    name: "Mask Map",
    sensory: "Palace wax clings to Mask Map; the gear hums quiet.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_stick",
    name: "Gallery Stick",
    sensory: "Gallery Stick carries gallery hush—the gear hums quiet.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_court_fork",
    name: "Court Fork",
    sensory: "Under velvet corridor, Court Fork hums quiet like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_debt_shear",
    name: "Debt Shear",
    sensory: "Debt ledger dusts Debt Shear; even the gear hums quiet.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_silk_needle",
    name: "Silk Needle",
    sensory: "A gear named Silk Needle hums quiet where mask lacquer gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_marble_wire",
    name: "Marble Wire",
    sensory: "Marble Wire meets marble stair and hums quiet without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_kit",
    name: "Velvet Kit",
    sensory: "Court candle remembers Velvet Kit; the gear hums quiet.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_fan_snuffer",
    name: "Fan Snuffer",
    sensory: "Silk whisper remembers Fan Snuffer; the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_crown_dice",
    name: "Crown Dice",
    sensory: "Crown Dice answers fan perfume when the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_palace_parasol",
    name: "Palace Parasol",
    sensory: "Palace Parasol answers crown dust when the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_mask_cup",
    name: "Mask Cup",
    sensory: "Palace wax clings to Mask Cup; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_badge",
    name: "Gallery Badge",
    sensory: "Gallery Badge carries gallery hush—the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_court_cutter",
    name: "Court Cutter",
    sensory: "Under velvet corridor, Court Cutter dries quick like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_debt_scrap",
    name: "Debt Scrap",
    sensory: "Debt ledger dusts Debt Scrap; even the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_silk_rope",
    name: "Silk Rope",
    sensory: "A supply named Silk Rope dries quick where mask lacquer gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_marble_brush",
    name: "Marble Brush",
    sensory: "Marble Brush meets marble stair and dries quick without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_slate",
    name: "Velvet Slate",
    sensory: "Court candle remembers Velvet Slate; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_fan_cushion",
    name: "Fan Cushion",
    sensory: "Silk whisper remembers Fan Cushion; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_crown_hook",
    name: "Crown Hook",
    sensory: "Crown Hook answers fan perfume when the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_palace_tile",
    name: "Palace Tile",
    sensory: "Palace Tile answers crown dust when the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_mask_tray",
    name: "Mask Tray",
    sensory: "Palace wax clings to Mask Tray; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_comb",
    name: "Gallery Comb",
    sensory: "Gallery Comb carries gallery hush—the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_court_stopper",
    name: "Court Stopper",
    sensory: "Under velvet corridor, Court Stopper labels faint like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_debt_paste",
    name: "Debt Paste",
    sensory: "Debt ledger dusts Debt Paste; even the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_silk_key",
    name: "Silk Key",
    sensory: "A supply named Silk Key labels faint where mask lacquer gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_marble_tab",
    name: "Marble Tab",
    sensory: "Marble Tab meets marble stair and leans trusted without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_flower",
    name: "Velvet Flower",
    sensory: "Court candle remembers Velvet Flower; the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_fan_coin",
    name: "Fan Coin",
    sensory: "Silk whisper remembers Fan Coin; the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_crown_card",
    name: "Crown Card",
    sensory: "Crown Card answers fan perfume when the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_palace_tassel",
    name: "Palace Tassel",
    sensory: "Palace Tassel answers crown dust when the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_mask_bead",
    name: "Mask Bead",
    sensory: "Palace wax clings to Mask Bead; the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_hook",
    name: "Gallery Hook",
    sensory: "Gallery Hook carries gallery hush—the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_court_tile",
    name: "Court Tile",
    sensory: "Under velvet corridor, Court Tile warms palms like a kept oath.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_debt_hinge",
    name: "Debt Hinge",
    sensory: "Debt ledger dusts Debt Hinge; even the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_silk_fragment",
    name: "Silk Fragment",
    sensory: "A keepsake named Silk Fragment warms palms where mask lacquer gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_marble_tray",
    name: "Marble Tray",
    sensory: "Marble Tray meets marble stair and warms palms without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_comb",
    name: "Velvet Comb",
    sensory: "Court candle remembers Velvet Comb; the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_fan_mask",
    name: "Fan Mask",
    sensory: "Silk whisper remembers Fan Mask; the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_crown_shard",
    name: "Crown Shard",
    sensory: "Crown Shard answers fan perfume when the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_palace_brooch",
    name: "Palace Brooch",
    sensory: "Palace Brooch answers crown dust when the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_mask_pin_1",
    name: "Hollow Mask Pin",
    sensory: "A pin shaped like a mourning mask chills when crown ink dries nearby.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_fan_1",
    name: "Silk Gallery Fan",
    sensory: "Painted silk hides a hairline crack only gallery light reveals.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_court_cloth_1",
    name: "Debt Court Cloth",
    sensory: "Velvet scrap still smells of the bench where a name was forgiven.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_tide_compass",
    name: "Tide Compass",
    sensory: "Moon pier dusts Tide Compass; even the weapon sings low.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_concord_glove",
    name: "Concord Glove",
    sensory: "A weapon named Concord Glove sings low where vault lock gathers.",
    mechanical: "1d8 piercing; martial.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_harbor_strip",
    name: "Harbor Strip",
    sensory: "Harbor Strip meets pilot lantern and sings low without asking.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_moon_pin",
    name: "Moon Pin",
    sensory: "Between concord bell and cloth, Moon Pin sings low.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_salt_knife",
    name: "Salt Knife",
    sensory: "Silver tide remembers Salt Knife; the armor holds heat.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_wave_hasp",
    name: "Wave Hasp",
    sensory: "Only wave grit knows why Wave Hasp holds heat.",
    mechanical: "AC 12 light leather.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_fog_lantern",
    name: "Fog Lantern",
    sensory: "Fog Lantern answers fog horn when the armor holds heat.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_pilot_whistle",
    name: "Pilot Whistle",
    sensory: "Salt spray clings to Pilot Whistle; the armor creaks honest.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_vault_pick",
    name: "Vault Pick",
    sensory: "Vault Pick carries harbor fog—the armor creaks honest.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_silver_deposition",
    name: "Silver Deposition",
    sensory: "Under tide rope, Silver Deposition hums quiet like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_tide_clapper",
    name: "Tide Clapper",
    sensory: "Moon pier dusts Tide Clapper; even the gear hums quiet.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_concord_chalk",
    name: "Concord Chalk",
    sensory: "A gear named Concord Chalk hums quiet where vault lock gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_harbor_wax",
    name: "Harbor Wax",
    sensory: "Harbor Wax meets pilot lantern and hums quiet without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_moon_flint",
    name: "Moon Flint",
    sensory: "Concord bell remembers Moon Flint; the gear hums quiet.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_salt_bodkin",
    name: "Salt Bodkin",
    sensory: "Silver tide remembers Salt Bodkin; the gear hums quiet.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_wave_flask",
    name: "Wave Flask",
    sensory: "Wave Flask answers wave grit when the gear hums quiet.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_fog_stamp",
    name: "Fog Stamp",
    sensory: "Fog Stamp answers fog horn when the gear hums quiet.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_pilot_hook",
    name: "Pilot Hook",
    sensory: "Salt spray clings to Pilot Hook; the gear keeps secrets.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_vault_sleeve",
    name: "Vault Sleeve",
    sensory: "Vault Sleeve carries harbor fog—the gear keeps secrets.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_silver_float",
    name: "Silver Float",
    sensory: "Under tide rope, Silver Float keeps secrets like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_tide_weight",
    name: "Tide Weight",
    sensory: "Moon pier dusts Tide Weight; even the gear keeps secrets.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_concord_spool",
    name: "Concord Spool",
    sensory: "A gear named Concord Spool keeps secrets where vault lock gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_harbor_seaweed",
    name: "Harbor Seaweed",
    sensory: "Harbor Seaweed meets pilot lantern and keeps secrets without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_moon_quill",
    name: "Moon Quill",
    sensory: "Concord bell remembers Moon Quill; the gear keeps secrets.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_salt_sandbag",
    name: "Salt Sandbag",
    sensory: "Silver tide remembers Salt Sandbag; the gear keeps secrets.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_wave_lens",
    name: "Wave Lens",
    sensory: "Wave Lens answers wave grit when the gear keeps secrets.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_fog_iron",
    name: "Fog Iron",
    sensory: "Fog Iron answers fog horn when the gear keeps secrets.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_pilot_patch",
    name: "Pilot Patch",
    sensory: "Salt spray clings to Pilot Patch; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_vault_scale",
    name: "Vault Scale",
    sensory: "Vault Scale carries harbor fog—the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_silver_cord",
    name: "Silver Cord",
    sensory: "Under tide rope, Silver Cord labels faint like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_tide_casing",
    name: "Tide Casing",
    sensory: "Moon pier dusts Tide Casing; even the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_concord_slate",
    name: "Concord Slate",
    sensory: "A supply named Concord Slate labels faint where vault lock gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_harbor_coin",
    name: "Harbor Coin",
    sensory: "Harbor Coin meets pilot lantern and labels faint without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_moon_gauge",
    name: "Moon Gauge",
    sensory: "Concord bell remembers Moon Gauge; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_salt_scrap",
    name: "Salt Scrap",
    sensory: "Silver tide remembers Salt Scrap; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_wave_tab",
    name: "Wave Tab",
    sensory: "Wave Tab answers wave grit when the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_fog_plug",
    name: "Fog Plug",
    sensory: "Fog Plug answers fog horn when the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_pilot_jar",
    name: "Pilot Jar",
    sensory: "Salt spray clings to Pilot Jar; the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_vault_saber",
    name: "Vault Saber",
    sensory: "Vault Saber carries harbor fog—the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_silver_vambrace",
    name: "Silver Vambrace",
    sensory: "Under tide rope, Silver Vambrace runs out honest like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_tide_pen",
    name: "Tide Pen",
    sensory: "Moon pier dusts Tide Pen; even the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_concord_tube",
    name: "Concord Tube",
    sensory: "A supply named Concord Tube runs out honest where vault lock gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_harbor_satchel",
    name: "Harbor Satchel",
    sensory: "Harbor Satchel meets pilot lantern and runs out honest without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_moon_needle",
    name: "Moon Needle",
    sensory: "Concord bell remembers Moon Needle; the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_salt_tool",
    name: "Salt Tool",
    sensory: "Silver tide remembers Salt Tool; the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_wave_cask",
    name: "Wave Cask",
    sensory: "Wave Cask answers wave grit when the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_fog_whistle",
    name: "Fog Whistle",
    sensory: "Fog Whistle answers fog horn when the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_pilot_map",
    name: "Pilot Map",
    sensory: "Salt spray clings to Pilot Map; the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_vault_chalk",
    name: "Vault Chalk",
    sensory: "Vault Chalk carries harbor fog—the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_silver_brooch",
    name: "Silver Brooch",
    sensory: "Under tide rope, Silver Brooch outlives gossip like a kept oath.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_tide_shell",
    name: "Tide Shell",
    sensory: "Moon pier dusts Tide Shell; even the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_concord_goggles",
    name: "Concord Goggles",
    sensory: "A keepsake named Concord Goggles outlives gossip where vault lock gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_harbor_pot",
    name: "Harbor Pot",
    sensory: "Harbor Pot meets pilot lantern and outlives gossip without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_moon_cord",
    name: "Moon Cord",
    sensory: "Concord bell remembers Moon Cord; the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_salt_hammer",
    name: "Salt Hammer",
    sensory: "Silver tide remembers Salt Hammer; the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_wave_key",
    name: "Wave Key",
    sensory: "Wave Key answers wave grit when the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_fog_pin",
    name: "Fog Pin",
    sensory: "Fog Pin answers fog horn when the keepsake outlives gossip.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_pilot_bandana",
    name: "Pilot Bandana",
    sensory: "Salt spray clings to Pilot Bandana; the relic dims crowns.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_vault_silencer",
    name: "Vault Silencer",
    sensory: "Vault Silencer carries harbor fog—the relic dims crowns.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_silver_flag",
    name: "Silver Flag",
    sensory: "Under tide rope, Silver Flag dims crowns like a kept oath.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_tide_hook",
    name: "Tide Hook",
    sensory: "Moon pier dusts Tide Hook; even the relic dims crowns.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_concord_locket",
    name: "Concord Locket",
    sensory: "A relic named Concord Locket dims crowns where vault lock gathers.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_harbor_keepsake",
    name: "Harbor Keepsake",
    sensory: "Harbor Keepsake meets pilot lantern and dims crowns without asking.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_sash",
    name: "Ashvein Sash",
    sensory: "Between hearth coal and cloth, Ashvein Sash waits sheathed.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_exile_cloak",
    name: "Exile Cloak",
    sensory: "Exile trail remembers Exile Cloak; the weapon waits sheathed.",
    mechanical: "1d8 piercing; martial.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_glacier_pick",
    name: "Glacier Pick",
    sensory: "Only frost chalk knows why Glacier Pick waits sheathed.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_frost_chalk",
    name: "Frost Chalk",
    sensory: "Frost Chalk answers hollow rime when the weapon waits sheathed.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_rime_binding",
    name: "Rime Binding",
    sensory: "Rime breath clings to Rime Binding; the armor roots steady.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_honor_awl",
    name: "Honor Awl",
    sensory: "Honor Awl carries glacier echo—the armor roots steady.",
    mechanical: "AC 12 light leather.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_snow_skillet",
    name: "Snow Skillet",
    sensory: "Under ashvein wind, Snow Skillet roots steady like a kept oath.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_ice_iron",
    name: "Ice Iron",
    sensory: "Honor frost dusts Ice Iron; even the armor roots steady.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_hearth_tooth",
    name: "Hearth Tooth",
    sensory: "A armor named Hearth Tooth roots steady where snow grit gathers.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_ash_gorget",
    name: "Ash Gorget",
    sensory: "Ash Gorget meets ice hinge and keeps secrets without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_knife",
    name: "Ashvein Knife",
    sensory: "Hearth coal remembers Ashvein Knife; the gear keeps secrets.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_exile_flare",
    name: "Exile Flare",
    sensory: "Exile trail remembers Exile Flare; the gear keeps secrets.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_glacier_fragment",
    name: "Glacier Fragment",
    sensory: "Glacier Fragment answers frost chalk when the gear keeps secrets.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_frost_marker",
    name: "Frost Marker",
    sensory: "Frost Marker answers hollow rime when the gear keeps secrets.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_rime_brick",
    name: "Rime Brick",
    sensory: "Rime breath clings to Rime Brick; the gear warms slow.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_honor_wire",
    name: "Honor Wire",
    sensory: "Honor Wire carries glacier echo—the gear warms slow.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_snow_goggles",
    name: "Snow Goggles",
    sensory: "Under ashvein wind, Snow Goggles warms slow like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ice_rope",
    name: "Ice Rope",
    sensory: "Honor frost dusts Ice Rope; even the gear warms slow.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_hearth_stone",
    name: "Hearth Stone",
    sensory: "A gear named Hearth Stone warms slow where snow grit gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ash_tin",
    name: "Ash Tin",
    sensory: "Ash Tin meets ice hinge and warms slow without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_ledger",
    name: "Ashvein Ledger",
    sensory: "Hearth coal remembers Ashvein Ledger; the gear warms slow.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_exile_boots",
    name: "Exile Boots",
    sensory: "Exile trail remembers Exile Boots; the gear warms slow.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_glacier_lantern",
    name: "Glacier Lantern",
    sensory: "Glacier Lantern answers frost chalk when the gear warms slow.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_frost_manacles",
    name: "Frost Manacles",
    sensory: "Frost Manacles answers hollow rime when the gear warms slow.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_rime_maul",
    name: "Rime Maul",
    sensory: "Rime breath clings to Rime Maul; the gear tucks flat.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_honor_chisel",
    name: "Honor Chisel",
    sensory: "Honor Chisel carries glacier echo—the gear tucks flat.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_snow_peg",
    name: "Snow Peg",
    sensory: "Under ashvein wind, Snow Peg tucks flat like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ice_seal",
    name: "Ice Seal",
    sensory: "Honor frost dusts Ice Seal; even the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_hearth_pelt",
    name: "Hearth Pelt",
    sensory: "A supply named Hearth Pelt runs out honest where snow grit gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ash_horn",
    name: "Ash Horn",
    sensory: "Ash Horn meets ice hinge and runs out honest without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_shield",
    name: "Ashvein Shield",
    sensory: "Hearth coal remembers Ashvein Shield; the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_exile_bundle",
    name: "Exile Bundle",
    sensory: "Exile trail remembers Exile Bundle; the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_glacier_salt",
    name: "Glacier Salt",
    sensory: "Glacier Salt answers frost chalk when the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_frost_stone",
    name: "Frost Stone",
    sensory: "Frost Stone answers hollow rime when the supply runs out honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_rime_plate",
    name: "Rime Plate",
    sensory: "Rime breath clings to Rime Plate; the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_honor_paste",
    name: "Honor Paste",
    sensory: "Honor Paste carries glacier echo—the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_snow_whistle",
    name: "Snow Whistle",
    sensory: "Under ashvein wind, Snow Whistle stacks neat like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ice_ribbon",
    name: "Ice Ribbon",
    sensory: "Honor frost dusts Ice Ribbon; even the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_hearth_crampon",
    name: "Hearth Crampon",
    sensory: "A supply named Hearth Crampon stacks neat where snow grit gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ash_flask",
    name: "Ash Flask",
    sensory: "Ash Flask meets ice hinge and stacks neat without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_shard",
    name: "Ashvein Shard",
    sensory: "Hearth coal remembers Ashvein Shard; the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_exile_stylus",
    name: "Exile Stylus",
    sensory: "Exile trail remembers Exile Stylus; the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_glacier_kit",
    name: "Glacier Kit",
    sensory: "Glacier Kit answers frost chalk when the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_frost_pick",
    name: "Frost Pick",
    sensory: "Frost Pick answers hollow rime when the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_rime_cable",
    name: "Rime Cable",
    sensory: "Rime breath clings to Rime Cable; the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_honor_token",
    name: "Honor Token",
    sensory: "Honor Token carries glacier echo—the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_snow_shroud",
    name: "Snow Shroud",
    sensory: "Under ashvein wind, Snow Shroud fades never like a kept oath.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ice_map",
    name: "Ice Map",
    sensory: "Honor frost dusts Ice Map; even the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_hearth_respirator",
    name: "Hearth Respirator",
    sensory: "A keepsake named Hearth Respirator fades never where snow grit gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ash_mirror",
    name: "Ash Mirror",
    sensory: "Ash Mirror meets ice hinge and fades never without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_spice",
    name: "Ashvein Spice",
    sensory: "Hearth coal remembers Ashvein Spice; the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_exile_staff",
    name: "Exile Staff",
    sensory: "Exile trail remembers Exile Staff; the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_glacier_blade",
    name: "Glacier Blade",
    sensory: "Glacier Blade answers frost chalk when the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_frost_net",
    name: "Frost Net",
    sensory: "Frost Net answers hollow rime when the keepsake fades never.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_rime_cape",
    name: "Rime Cape",
    sensory: "Rime breath clings to Rime Cape; the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_honor_keepsake",
    name: "Honor Keepsake",
    sensory: "Honor Keepsake carries glacier echo—the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_snow_reliquary",
    name: "Snow Reliquary",
    sensory: "Under ashvein wind, Snow Reliquary remembers names like a kept oath.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ice_mask",
    name: "Ice Mask",
    sensory: "Honor frost dusts Ice Mask; even the relic roots deep.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_hearth_nail",
    name: "Hearth Nail",
    sensory: "A relic named Hearth Nail roots deep where snow grit gathers.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ash_splinter",
    name: "Ash Splinter",
    sensory: "Ash Splinter meets ice hinge and roots deep without asking.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_bell",
    name: "Ashvein Bell",
    sensory: "Hearth coal remembers Ashvein Bell; the relic roots deep.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_exile_sash",
    name: "Exile Sash",
    sensory: "Exile trail remembers Exile Sash; the relic roots deep.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_glacier_cloak",
    name: "Glacier Cloak",
    sensory: "Glacier Cloak answers frost chalk when the relic roots deep.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_tongs",
    name: "Coalhand Tongs",
    sensory: "Coalhand Tongs answers cinder thread when the weapon remembers blood.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_ember_brand",
    name: "Ember Brand",
    sensory: "Forge spark clings to Ember Brand; the weapon gleams shy.",
    mechanical: "1d8 piercing; martial.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_forge_jar",
    name: "Forge Jar",
    sensory: "Forge Jar carries coal heat—the weapon gleams shy.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_artificer_hammer",
    name: "Artificer Hammer",
    sensory: "Under hammer ring, Artificer Hammer gleams shy like a kept oath.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_quench_skin",
    name: "Quench Skin",
    sensory: "Slag scent dusts Quench Skin; even the armor dims in rain.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_slag_mold",
    name: "Slag Mold",
    sensory: "A armor named Slag Mold dims in rain where bellows ash gathers.",
    mechanical: "AC 12 light leather.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_heat_gun",
    name: "Heat Gun",
    sensory: "Heat Gun meets brass tong and dims in rain without asking.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_anvil_scraper",
    name: "Anvil Scraper",
    sensory: "Between anvil grit and cloth, Anvil Scraper dims in rain.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_memory_rod",
    name: "Memory Rod",
    sensory: "Kiln glow remembers Memory Rod; the armor dims in rain.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_blade_apron",
    name: "Blade Apron",
    sensory: "Only iron sweat knows why Blade Apron warms slow.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_hook",
    name: "Coalhand Hook",
    sensory: "Coalhand Hook answers cinder thread when the gear warms slow.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_ember_valve",
    name: "Ember Valve",
    sensory: "Forge spark clings to Ember Valve; the gear tucks flat.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_forge_needle",
    name: "Forge Needle",
    sensory: "Forge Needle carries coal heat—the gear tucks flat.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_artificer_box",
    name: "Artificer Box",
    sensory: "Under hammer ring, Artificer Box tucks flat like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_quench_block",
    name: "Quench Block",
    sensory: "Slag scent dusts Quench Block; even the gear tucks flat.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_slag_file",
    name: "Slag File",
    sensory: "A gear named Slag File tucks flat where bellows ash gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_heat_wire",
    name: "Heat Wire",
    sensory: "Heat Wire meets brass tong and tucks flat without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_anvil_nail",
    name: "Anvil Nail",
    sensory: "Anvil grit remembers Anvil Nail; the gear tucks flat.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_memory_lens",
    name: "Memory Lens",
    sensory: "Kiln glow remembers Memory Lens; the gear tucks flat.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_blade_gauge",
    name: "Blade Gauge",
    sensory: "Blade Gauge answers iron sweat when the gear tucks flat.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_chalk",
    name: "Coalhand Chalk",
    sensory: "Coalhand Chalk answers cinder thread when the gear tucks flat.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_ember_guard",
    name: "Ember Guard",
    sensory: "Forge spark clings to Ember Guard; the gear opens clever.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_forge_catcher",
    name: "Forge Catcher",
    sensory: "Forge Catcher carries coal heat—the gear opens clever.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_artificer_runefile",
    name: "Artificer Runefile",
    sensory: "Under hammer ring, Artificer Runefile opens clever like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_quench_respirator",
    name: "Quench Respirator",
    sensory: "Slag scent dusts Quench Respirator; even the gear opens clever.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_slag_lid",
    name: "Slag Lid",
    sensory: "A gear named Slag Lid opens clever where bellows ash gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_heat_marker",
    name: "Heat Marker",
    sensory: "Heat Marker meets brass tong and opens clever without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_anvil_goggles",
    name: "Anvil Goggles",
    sensory: "Anvil grit remembers Anvil Goggles; the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_memory_flare",
    name: "Memory Flare",
    sensory: "Kiln glow remembers Memory Flare; the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_blade_dagger",
    name: "Blade Dagger",
    sensory: "Blade Dagger answers iron sweat when the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_gloves",
    name: "Coalhand Gloves",
    sensory: "Coalhand Gloves answers cinder thread when the supply stacks neat.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_ember_punch",
    name: "Ember Punch",
    sensory: "Forge spark clings to Ember Punch; the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_forge_wire",
    name: "Forge Wire",
    sensory: "Forge Wire carries coal heat—the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_artificer_ring",
    name: "Artificer Ring",
    sensory: "Under hammer ring, Artificer Ring smells useful like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_quench_cloak",
    name: "Quench Cloak",
    sensory: "Slag scent dusts Quench Cloak; even the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_slag_stone",
    name: "Slag Stone",
    sensory: "A supply named Slag Stone smells useful where bellows ash gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_heat_bell",
    name: "Heat Bell",
    sensory: "Heat Bell meets brass tong and smells useful without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_anvil_stitcher",
    name: "Anvil Stitcher",
    sensory: "Anvil grit remembers Anvil Stitcher; the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_memory_boots",
    name: "Memory Boots",
    sensory: "Kiln glow remembers Memory Boots; the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_blade_tongs",
    name: "Blade Tongs",
    sensory: "Blade Tongs answers iron sweat when the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_hood",
    name: "Coalhand Hood",
    sensory: "Coalhand Hood answers cinder thread when the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_ember_pick",
    name: "Ember Pick",
    sensory: "Forge spark clings to Ember Pick; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_forge_shard",
    name: "Forge Shard",
    sensory: "Forge Shard carries coal heat—the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_artificer_pin",
    name: "Artificer Pin",
    sensory: "Under hammer ring, Artificer Pin dries quick like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_quench_nail",
    name: "Quench Nail",
    sensory: "Slag scent dusts Quench Nail; even the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_slag_ladle",
    name: "Slag Ladle",
    sensory: "A keepsake named Slag Ladle remembers names where bellows ash gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_heat_whistle",
    name: "Heat Whistle",
    sensory: "Heat Whistle meets brass tong and remembers names without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_anvil_saber",
    name: "Anvil Saber",
    sensory: "Anvil grit remembers Anvil Saber; the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_memory_plate",
    name: "Memory Plate",
    sensory: "Kiln glow remembers Memory Plate; the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_blade_net",
    name: "Blade Net",
    sensory: "Blade Net answers iron sweat when the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_brush",
    name: "Coalhand Brush",
    sensory: "Coalhand Brush answers cinder thread when the keepsake remembers names.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_ember_tin",
    name: "Ember Tin",
    sensory: "Forge spark clings to Ember Tin; the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_forge_slip",
    name: "Forge Slip",
    sensory: "Forge Slip carries coal heat—the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_artificer_hammer_1",
    name: "Apprentice Sigil Hammer",
    sensory: "A dented bench hammer bears a sigil filed off but not forgotten.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_quench_chisel",
    name: "Quench Chisel",
    sensory: "Slag scent dusts Quench Chisel; even the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_slag_relic",
    name: "Slag Relic",
    sensory: "A keepsake named Slag Relic leans trusted where bellows ash gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_heat_hook",
    name: "Heat Hook",
    sensory: "Heat Hook meets brass tong and leans trusted without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_anvil_mask",
    name: "Anvil Mask",
    sensory: "Anvil grit remembers Anvil Mask; the relic waits witness.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_memory_ash",
    name: "Memory Ash",
    sensory: "Kiln glow remembers Memory Ash; the relic waits witness.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_blade_keepsake",
    name: "Blade Keepsake",
    sensory: "Blade Keepsake answers iron sweat when the relic waits witness.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_rose",
    name: "Coalhand Rose",
    sensory: "Coalhand Rose answers cinder thread when the relic waits witness.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_ember_nail",
    name: "Ember Nail",
    sensory: "Forge spark clings to Ember Nail; the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_forge_edge",
    name: "Forge Edge",
    sensory: "Forge Edge carries coal heat—the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_wick_lantern",
    name: "Wick Lantern",
    sensory: "Under root resin, Wick Lantern bites cold like a kept oath.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_story_bead",
    name: "Story Bead",
    sensory: "Fern shade dusts Story Bead; even the weapon bites cold.",
    mechanical: "1d8 piercing; martial.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_vial",
    name: "Silkwood Vial",
    sensory: "A weapon named Silkwood Vial bites cold where thorn petal gathers.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_moss_carving",
    name: "Moss Carving",
    sensory: "Moss Carving meets stream lint and bites cold without asking.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_path_cloak",
    name: "Path Cloak",
    sensory: "Between bark braid and cloth, Path Cloak softens steps.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_guide_reed",
    name: "Guide Reed",
    sensory: "Glow moth remembers Guide Reed; the armor softens steps.",
    mechanical: "AC 12 light leather.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_sap_twig",
    name: "Sap Twig",
    sensory: "Only sap bead knows why Sap Twig softens steps.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_forest_rope",
    name: "Forest Rope",
    sensory: "Forest Rope answers leaf lace when the armor softens steps.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_root_torch",
    name: "Root Torch",
    sensory: "Moss damp clings to Root Torch; the armor holds heat.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_marrow_knife",
    name: "Marrow Knife",
    sensory: "Marrow Knife carries canopy hush—the gear opens clever.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_wick_ledger",
    name: "Wick Ledger",
    sensory: "Under root resin, Wick Ledger opens clever like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_story_cap",
    name: "Story Cap",
    sensory: "Fern shade dusts Story Cap; even the gear opens clever.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_boots",
    name: "Silkwood Boots",
    sensory: "A gear named Silkwood Boots opens clever where thorn petal gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_moss_bowl",
    name: "Moss Bowl",
    sensory: "Moss Bowl meets stream lint and opens clever without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_path_satchel",
    name: "Path Satchel",
    sensory: "Bark braid remembers Path Satchel; the gear opens clever.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_guide_striker",
    name: "Guide Striker",
    sensory: "Glow moth remembers Guide Striker; the gear opens clever.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_sap_armor",
    name: "Sap Armor",
    sensory: "Sap Armor answers sap bead when the gear opens clever.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_forest_chalk",
    name: "Forest Chalk",
    sensory: "Forest Chalk answers leaf lace when the gear opens clever.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_root_oil",
    name: "Root Oil",
    sensory: "Moss damp clings to Root Oil; the gear hums quiet.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_marrow_necklace",
    name: "Marrow Necklace",
    sensory: "Marrow Necklace carries canopy hush—the gear hums quiet.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_wick_cup",
    name: "Wick Cup",
    sensory: "Under root resin, Wick Cup hums quiet like a kept oath.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_story_net",
    name: "Story Net",
    sensory: "Fern shade dusts Story Net; even the gear hums quiet.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_mask",
    name: "Silkwood Mask",
    sensory: "A gear named Silkwood Mask hums quiet where thorn petal gathers.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_moss_ladder",
    name: "Moss Ladder",
    sensory: "Moss Ladder meets stream lint and hums quiet without asking.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_path_feather",
    name: "Path Feather",
    sensory: "Bark braid remembers Path Feather; the gear hums quiet.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_guide_ribbon",
    name: "Guide Ribbon",
    sensory: "Glow moth remembers Guide Ribbon; the gear hums quiet.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_sap_dice",
    name: "Sap Dice",
    sensory: "Sap Dice answers sap bead when the gear hums quiet.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_forest_bundle",
    name: "Forest Bundle",
    sensory: "Forest Bundle answers leaf lace when the supply smells useful.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_root_spear",
    name: "Root Spear",
    sensory: "Moss damp clings to Root Spear; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_marrow_bark",
    name: "Marrow Bark",
    sensory: "Marrow Bark carries canopy hush—the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_wick_matchbox",
    name: "Wick Matchbox",
    sensory: "Under root resin, Wick Matchbox dries quick like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_story_splinter",
    name: "Story Splinter",
    sensory: "Fern shade dusts Story Splinter; even the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_bottle",
    name: "Silkwood Bottle",
    sensory: "A supply named Silkwood Bottle dries quick where thorn petal gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_moss_flint",
    name: "Moss Flint",
    sensory: "Moss Flint meets stream lint and dries quick without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_path_staff",
    name: "Path Staff",
    sensory: "Bark braid remembers Path Staff; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_guide_sign",
    name: "Guide Sign",
    sensory: "Glow moth remembers Guide Sign; the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_sap_hook",
    name: "Sap Hook",
    sensory: "Sap Hook answers sap bead when the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_forest_pin",
    name: "Forest Pin",
    sensory: "Forest Pin answers leaf lace when the supply dries quick.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_root_token",
    name: "Root Token",
    sensory: "Moss damp clings to Root Token; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_marrow_hammock",
    name: "Marrow Hammock",
    sensory: "Marrow Hammock carries canopy hush—the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_wick_dagger",
    name: "Wick Dagger",
    sensory: "Under root resin, Wick Dagger labels faint like a kept oath.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_story_bracers",
    name: "Story Bracers",
    sensory: "Fern shade dusts Story Bracers; even the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_shard",
    name: "Silkwood Shard",
    sensory: "A supply named Silkwood Shard labels faint where thorn petal gathers.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_moss_cloak",
    name: "Moss Cloak",
    sensory: "Moss Cloak meets stream lint and labels faint without asking.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_path_shell",
    name: "Path Shell",
    sensory: "Bark braid remembers Path Shell; the supply labels faint.",
    mechanical: "One ration day or single kit charge.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_guide_relic",
    name: "Guide Relic",
    sensory: "Glow moth remembers Guide Relic; the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_sap_ribbon",
    name: "Sap Ribbon",
    sensory: "Sap Ribbon answers sap bead when the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_forest_relic",
    name: "Forest Relic",
    sensory: "Forest Relic answers leaf lace when the keepsake leans trusted.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_root_mask",
    name: "Root Mask",
    sensory: "Moss damp clings to Root Mask; the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_marrow_splinter",
    name: "Marrow Splinter",
    sensory: "Marrow Splinter carries canopy hush—the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_wick_bell",
    name: "Wick Bell",
    sensory: "Under root resin, Wick Bell warms palms like a kept oath.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_story_keepsake",
    name: "Story Keepsake",
    sensory: "Fern shade dusts Story Keepsake; even the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_relic",
    name: "Silkwood Relic",
    sensory: "A keepsake named Silkwood Relic warms palms where thorn petal gathers.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_moss_relic",
    name: "Moss Relic",
    sensory: "Moss Relic meets stream lint and warms palms without asking.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_path_nail",
    name: "Path Nail",
    sensory: "Bark braid remembers Path Nail; the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_guide_hook",
    name: "Guide Hook",
    sensory: "Glow moth remembers Guide Hook; the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_sap_token",
    name: "Sap Token",
    sensory: "Sap Token answers sap bead when the keepsake warms palms.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_forest_splinter",
    name: "Forest Splinter",
    sensory: "Forest Splinter answers leaf lace when the relic hums wrong.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_root_relic",
    name: "Root Relic",
    sensory: "Moss damp clings to Root Relic; the relic chills bone.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_marrow_nail",
    name: "Marrow Nail",
    sensory: "Marrow Nail carries canopy hush—the relic chills bone.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_wick_crown",
    name: "Wick Crown",
    sensory: "Under root resin, Wick Crown chills bone like a kept oath.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_story_relic",
    name: "Story Relic",
    sensory: "Fern shade dusts Story Relic; even the relic chills bone.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_nail",
    name: "Silkwood Nail",
    sensory: "A relic named Silkwood Nail chills bone where thorn petal gathers.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_saber",
    name: "Venn Saber",
    sensory: "Venn Saber meets banner grit and sings low without asking.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_scroll",
    name: "Ashbound Scroll",
    sensory: "Along the Ashbound Marches, Ashbound Scroll remembers who paid in ink when hands are hones",
    mechanical: "1d8 piercing; martial.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_mouthpiece",
    name: "Mercenary Mouthpiece",
    sensory: "Along the Ashbound Marches, Mercenary Mouthpiece hides a crack from Crown eyes when hands ",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_goggles",
    name: "March Goggles",
    sensory: "Along the Ashbound Marches, March Goggles smells like work done honestly when hands are ho",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_book",
    name: "Company Book",
    sensory: "Between crown silence and cloth, Company Book holds heat.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_chalk",
    name: "Scar Chalk",
    sensory: "Along the Ashbound Marches, Scar Chalk refuses to outlive its promise when hands are hones",
    mechanical: "AC 12 light leather.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_spikes",
    name: "Border Spikes",
    sensory: "Along the Ashbound Marches, Border Spikes keeps quiet when names fade when hands are hones",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_bedroll",
    name: "Campaign Bedroll",
    sensory: "Along the Ashbound Marches, Campaign Bedroll warms only for trusted hands when hands are h",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_wax",
    name: "Ash Wax",
    sensory: "Along the Ashbound Marches, Ash Wax carries river-cold into the room when hands are honest",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_drumstick",
    name: "War Drumstick",
    sensory: "Name wind remembers War Drumstick; the gear opens clever.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_head",
    name: "Venn Head",
    sensory: "Along the Ashbound Marches, Venn Head dims when debt collectors pass when hands are honest",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_kit",
    name: "Ashbound Kit",
    sensory: "Along the Ashbound Marches, Ashbound Kit shivers at hollow crown talk when hands are hones",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_brick",
    name: "Mercenary Brick",
    sensory: "Along the Ashbound Marches, Mercenary Brick softens the boots of fugitives when hands are ",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_bracer",
    name: "March Bracer",
    sensory: "Along the Ashbound Marches, March Bracer outlasts the parade's perfume when hands are hone",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_whistle",
    name: "Company Whistle",
    sensory: "Along the Ashbound Marches, Company Whistle ticks like a contract overdue when hands are h",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_caltrops",
    name: "Scar Caltrops",
    sensory: "Along the Ashbound Marches, Scar Caltrops roots itself in stubborn earth when hands are ho",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_shield",
    name: "Border Shield",
    sensory: "Along the Ashbound Marches, Border Shield crows at dawn along the border when hands are ho",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_key",
    name: "Campaign Key",
    sensory: "Along the Ashbound Marches, Campaign Key still owes someone a favor when hands are honest.",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_gorget_1",
    name: "Ash Gorget 1",
    sensory: "Along the Ashbound Marches, Ash Gorget 1 has a story no ledger kept when hands are honest.",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_hammer",
    name: "War Hammer",
    sensory: "Along the Ashbound Marches, War Hammer remembers who paid in ink when hands are honest.",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_coin",
    name: "Venn Coin",
    sensory: "Along the Ashbound Marches, Venn Coin hides a crack from Crown eyes when hands are honest.",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_resin",
    name: "Ashbound Resin",
    sensory: "Along the Ashbound Marches, Ashbound Resin smells like work done honestly when hands are h",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_balm",
    name: "Mercenary Balm",
    sensory: "Along the Ashbound Marches, Mercenary Balm waits for the right confession when hands are h",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_nail",
    name: "March Nail",
    sensory: "Along the Ashbound Marches, March Nail refuses to outlive its promise when hands are hones",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_standard",
    name: "Company Standard",
    sensory: "Along the Ashbound Marches, Company Standard keeps quiet when names fade when hands are ho",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_cloak",
    name: "Scar Cloak",
    sensory: "Along the Ashbound Marches, Scar Cloak warms only for trusted hands when hands are honest.",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_chit",
    name: "Border Chit",
    sensory: "Along the Ashbound Marches, Border Chit carries river-cold into the room when hands are ho",
    mechanical: "Advantage on one local scene check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_tin",
    name: "Campaign Tin",
    sensory: "Along the Ashbound Marches, this supply carries river-cold into the room; travelers call i",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_flint",
    name: "Ash Flint",
    sensory: "Along the Ashbound Marches, Ash Flint dims when debt collectors pass when hands are honest",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_mask",
    name: "War Mask",
    sensory: "Along the Ashbound Marches, War Mask shivers at hollow crown talk when hands are honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_charm",
    name: "Venn Charm",
    sensory: "Along the Ashbound Marches, Venn Charm softens the boots of fugitives when hands are hones",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_stove",
    name: "Ashbound Stove",
    sensory: "Along the Ashbound Marches, Ashbound Stove outlasts the parade's perfume when hands are ho",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_bolt",
    name: "Mercenary Bolt",
    sensory: "Along the Ashbound Marches, Mercenary Bolt ticks like a contract overdue when hands are ho",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_boss",
    name: "March Boss",
    sensory: "Along the Ashbound Marches, March Boss roots itself in stubborn earth when hands are hones",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_pilum",
    name: "Company Pilum",
    sensory: "Along the Ashbound Marches, Company Pilum crows at dawn along the border when hands are ho",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_spade",
    name: "Scar Spade",
    sensory: "Along the Ashbound Marches, Scar Spade still owes someone a favor when hands are honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_tag",
    name: "Border Tag",
    sensory: "Along the Ashbound Marches, Border Tag has a story no ledger kept when hands are honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_brandy",
    name: "Campaign Brandy",
    sensory: "Along the Ashbound Marches, Campaign Brandy remembers who paid in ink when hands are hones",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_case",
    name: "Ash Case",
    sensory: "Along the Ashbound Marches, Ash Case hides a crack from Crown eyes when hands are honest.",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_starter",
    name: "War Starter",
    sensory: "Along the Ashbound Marches, War Starter smells like work done honestly when hands are hone",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_knife",
    name: "Venn Knife",
    sensory: "Along the Ashbound Marches, Venn Knife waits for the right confession when hands are hones",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_dice",
    name: "Ashbound Dice",
    sensory: "Along the Ashbound Marches, Ashbound Dice refuses to outlive its promise when hands are ho",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_cord",
    name: "Mercenary Cord",
    sensory: "Along the Ashbound Marches, Mercenary Cord keeps quiet when names fade when hands are hone",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_slate",
    name: "March Slate",
    sensory: "Along the Ashbound Marches, March Slate warms only for trusted hands when hands are honest",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_maul",
    name: "Company Maul",
    sensory: "Along the Ashbound Marches, Company Maul carries river-cold into the room when hands are h",
    mechanical: "One ration day or single kit charge.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_chain",
    name: "Scar Chain",
    sensory: "Along the Ashbound Marches, this keepsake carries river-cold into the room; travelers call",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_relic",
    name: "Border Relic",
    sensory: "Along the Ashbound Marches, Border Relic dims when debt collectors pass when hands are hon",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_mask",
    name: "Campaign Mask",
    sensory: "Along the Ashbound Marches, Campaign Mask shivers at hollow crown talk when hands are hone",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_relic",
    name: "Ash Relic",
    sensory: "Along the Ashbound Marches, Ash Relic softens the boots of fugitives when hands are honest",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_hook",
    name: "War Hook",
    sensory: "Along the Ashbound Marches, War Hook outlasts the parade's perfume when hands are honest.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_relic",
    name: "Venn Relic",
    sensory: "Along the Ashbound Marches, Venn Relic ticks like a contract overdue when hands are honest",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_relic",
    name: "Ashbound Relic",
    sensory: "Along the Ashbound Marches, Ashbound Relic roots itself in stubborn earth when hands are h",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_relic",
    name: "Mercenary Relic",
    sensory: "Along the Ashbound Marches, Mercenary Relic crows at dawn along the border when hands are ",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_relic",
    name: "March Relic",
    sensory: "Along the Ashbound Marches, March Relic still owes someone a favor when hands are honest.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_relic",
    name: "Company Relic",
    sensory: "Along the Ashbound Marches, Company Relic has a story no ledger kept when hands are honest",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_keepsake",
    name: "Scar Keepsake",
    sensory: "Along the Ashbound Marches, Scar Keepsake remembers who paid in ink when hands are honest.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_relic_1",
    name: "Border Relic 1",
    sensory: "Border Relic 1 from the Ashbound Marches waits for the right confession; mark 434.",
    mechanical: "Story token only; no combat bonus.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_relic",
    name: "Campaign Relic",
    sensory: "Only march grit knows why Campaign Relic chills bone.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_nail",
    name: "Ash Nail",
    sensory: "Along the Ashbound Marches, Ash Nail waits for the right confession when hands are honest.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_relic",
    name: "War Relic",
    sensory: "Along the Ashbound Marches, War Relic refuses to outlive its promise when hands are honest",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_relic_1",
    name: "Venn Relic 1",
    sensory: "Venn Relic 1 from the Ashbound Marches carries river-cold into the room; mark 438.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_relic_1",
    name: "Ashbound Relic 1",
    sensory: "Ashbound Relic 1 from the Ashbound Marches gleams after the lie is spoken; mark 439.",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_keepsake",
    name: "Mercenary Keepsake",
    sensory: "Along the Ashbound Marches, Mercenary Keepsake carries river-cold into the room when hands",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_crown",
    name: "March Crown",
    sensory: "Along the Ashbound Marches, March Crown gleams after the lie is spoken when hands are hone",
    mechanical: "Scene relic; no paid stat bonus.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
]

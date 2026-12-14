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
    sensory: "Before dawn, Mask Pin ticks, scented with rice powder.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_fan",
    name: "Gallery Fan",
    sensory: "Gallery Fan holds paper dust along one hush-still side.",
    mechanical: "1d8 piercing; martial.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_court_cloth",
    name: "Court Cloth",
    sensory: "Court Cloth wears a film of linen dust and stays weave-soft.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_debt_seal",
    name: "Debt Seal",
    sensory: "Under lamplight, Debt Seal clicks and shows a disc-smooth side.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "llerivalen",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "llerivalen_silk_string",
    name: "Silk String",
    sensory: "Silk String catches lamplight, sheen-soft, with thread oil in the creases.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_marble_glove",
    name: "Marble Glove",
    sensory: "Marble Glove stays stair-cool, and kid leather clings there.",
    mechanical: "AC 12 light leather.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_chalk",
    name: "Velvet Chalk",
    sensory: "Across worn cloth, Velvet Chalk feels nap-soft and leaves drawer cedar.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_fan_ribbon",
    name: "Fan Ribbon",
    sensory: "Fan Ribbon whispers, rib-thin and scented with paper dust.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_crown_box",
    name: "Crown Box",
    sensory: "Crown Box feels lid-tight and gives off gilt dust.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "llerivalen",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "llerivalen_palace_vial",
    name: "Palace Vial",
    sensory: "Between pack straps, Palace Vial clinks, touched with floor wax.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_mask_knife",
    name: "Mask Knife",
    sensory: "Mask Knife leaves rice powder on the fingers, still edge-thin.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_cane",
    name: "Gallery Cane",
    sensory: "Gallery Cane taps once, then settles, touched with varnish.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_court_spool",
    name: "Court Spool",
    sensory: "Behind the buckle, Court Spool rests flange-smooth, smelling of violet oil.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_debt_nail",
    name: "Debt Nail",
    sensory: "Debt Nail holds iron dust along one wax-stiff side.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_silk_flask",
    name: "Silk Flask",
    sensory: "Silk Flask wears a film of cork oil and stays glass-thin.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_marble_sand",
    name: "Marble Sand",
    sensory: "Beside a low fire, Marble Sand hisses and gives off stone dust.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_deck",
    name: "Velvet Deck",
    sensory: "Velvet Deck catches lamplight, nap-soft, with drawer cedar in the creases.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_fan_case",
    name: "Fan Case",
    sensory: "Fan Case stays rib-thin, and leather oil clings there.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_crown_chain",
    name: "Crown Chain",
    sensory: "Above the bench, Crown Chain rests link-cold, scented with gilt dust.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_palace_lens",
    name: "Palace Lens",
    sensory: "Palace Lens glints, gilt-warm and scented with floor wax.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_mask_map",
    name: "Mask Map",
    sensory: "Mask Map feels crease-soft and gives off rice powder.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_stick",
    name: "Gallery Stick",
    sensory: "Along the seam, Gallery Stick feels shaft-smooth where frame oil lingers.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_court_fork",
    name: "Court Fork",
    sensory: "Court Fork leaves violet oil on the fingers, still tine-cool.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_debt_shear",
    name: "Debt Shear",
    sensory: "Debt Shear snips once, then settles, touched with steel oil.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_silk_needle",
    name: "Silk Needle",
    sensory: "Around midnight, Silk Needle pings, still eye-fine with thread oil.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_marble_wire",
    name: "Marble Wire",
    sensory: "Marble Wire holds copper oil along one stair-cool side.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_kit",
    name: "Velvet Kit",
    sensory: "Velvet Kit wears a film of waxed cloth and stays pouch-stiff.",
    mechanical: "Holds one secret without a roll.",
    regionId: "llerivalen",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "llerivalen_fan_snuffer",
    name: "Fan Snuffer",
    sensory: "Near the lamp, Fan Snuffer clicks and smells of paper dust.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_crown_dice",
    name: "Crown Dice",
    sensory: "Crown Dice catch lamplight, band-bright, with gilt dust in the creases.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_palace_parasol",
    name: "Palace Parasol",
    sensory: "Palace Parasol stays gilt-warm, and paper oil clings there.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_mask_cup",
    name: "Mask Cup",
    sensory: "From the pack, Mask Cup comes out rim-thin and scented with rice powder.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_badge",
    name: "Gallery Badge",
    sensory: "Gallery Badge clinks, hush-still and scented with frame oil.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_court_cutter",
    name: "Court Cutter",
    sensory: "Court Cutter feels edge-keen and gives off violet oil.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_debt_scrap",
    name: "Debt Scrap",
    sensory: "On close look, Debt Scrap is wax-stiff and smells of inked vellum.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_silk_rope",
    name: "Silk Rope",
    sensory: "Silk Rope leaves thread oil on the fingers, still fiber-rough.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_marble_brush",
    name: "Marble Brush",
    sensory: "Marble Brush swishes once, then settles, touched with bristle oil.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_slate",
    name: "Velvet Slate",
    sensory: "At arm's length, Velvet Slate taps, carrying drawer cedar.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_fan_cushion",
    name: "Fan Cushion",
    sensory: "Fan Cushion holds down dust along one rib-thin side.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_crown_hook",
    name: "Crown Hook",
    sensory: "Crown Hook wears a film of iron oil and stays barb-cool.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_palace_tile",
    name: "Palace Tile",
    sensory: "Against the light, Palace Tile looks glaze-cool and smells of floor wax.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_mask_tray",
    name: "Mask Tray",
    sensory: "Mask Tray catches lamplight, lacquered, with rice powder in the creases.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_comb",
    name: "Gallery Comb",
    sensory: "Gallery Comb stays hush-still, and hair oil clings there.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_court_stopper",
    name: "Court Stopper",
    sensory: "Inside a pack, Court Stopper stays candle-warm beside a trace of violet oil.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_debt_paste",
    name: "Debt Paste",
    sensory: "Debt Paste sticks, wax-stiff and scented with inked vellum.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_silk_key",
    name: "Silk Key",
    sensory: "Silk Key feels bit-cold and gives off thread oil.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "llerivalen",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "llerivalen_marble_tab",
    name: "Marble Tab",
    sensory: "After rain, Marble Tab feels edge-thin and smells of chip dust.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_flower",
    name: "Velvet Flower",
    sensory: "Velvet Flower leaves drawer cedar on the fingers, still petal-soft.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_fan_coin",
    name: "Fan Coin",
    sensory: "Fan Coin spins once, then settles, touched with pocket tin.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_crown_card",
    name: "Crown Card",
    sensory: "Before dawn, Crown Card flicks, scented with gilt dust.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_palace_tassel",
    name: "Palace Tassel",
    sensory: "Palace Tassel holds silk dust along one gilt-warm side.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_mask_bead",
    name: "Mask Bead",
    sensory: "Mask Bead wears a film of glass dust and stays seed-round.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_hook",
    name: "Gallery Hook",
    sensory: "Under lamplight, Gallery Hook clinks and shows a barb-cool side.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_court_tile",
    name: "Court Tile",
    sensory: "Court Tile catches lamplight, candle-warm, with violet oil in the creases.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_debt_hinge",
    name: "Debt Hinge",
    sensory: "Debt Hinge stays wax-stiff, and machine oil clings there.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_silk_fragment",
    name: "Silk Fragment",
    sensory: "Across worn cloth, Silk Fragment feels sheen-soft and leaves thread oil.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_marble_tray",
    name: "Marble Tray",
    sensory: "Marble Tray rattles, stair-cool and scented with stone dust.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_velvet_comb",
    name: "Velvet Comb",
    sensory: "Velvet Comb feels tooth-fine and gives off drawer cedar.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "llerivalen",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "llerivalen_fan_mask",
    name: "Fan Mask",
    sensory: "Between pack straps, Fan Mask clicks, touched with paper dust.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_crown_shard",
    name: "Crown Shard",
    sensory: "Crown Shard leaves gilt dust on the fingers, still edge-sharp.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_palace_brooch",
    name: "Palace Brooch",
    sensory: "Palace Brooch clinks once, then settles, touched with jewel oil.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_mask_pin_1",
    name: "Hollow Mask Pin",
    sensory: "Behind the buckle, Hollow Mask Pin rests needle-cool, smelling of rice powder.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_gallery_fan_1",
    name: "Silk Gallery Fan",
    sensory: "Silk Gallery Fan holds paper dust along one sheen-soft side.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "llerivalen_court_cloth_1",
    name: "Debt Court Cloth",
    sensory: "Debt Court Cloth wears a film of linen dust and stays weave-soft.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "llerivalen",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_tide_compass",
    name: "Tide Compass",
    sensory: "Beside a low fire, Tide Compass ticks and gives off wet rope.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_concord_glove",
    name: "Concord Glove",
    sensory: "Concord Glove catches lamplight, salt-pale, with salt paper in the creases.",
    mechanical: "1d8 piercing; martial.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_harbor_strip",
    name: "Harbor Strip",
    sensory: "Harbor Strip stays rope-damp, and sail cloth clings there.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_moon_pin",
    name: "Moon Pin",
    sensory: "Above the bench, Moon Pin rests needle-cool, scented with night oil.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "silvergale",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silvergale_salt_knife",
    name: "Salt Knife",
    sensory: "Salt Knife ticks, crystal-sharp and scented with dry brine.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_wave_hasp",
    name: "Wave Hasp",
    sensory: "Wave Hasp feels hinge-stiff and gives off sea spray.",
    mechanical: "AC 12 light leather.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_fog_lantern",
    name: "Fog Lantern",
    sensory: "Along the seam, Fog Lantern feels glass-warm where wool damp lingers.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_pilot_whistle",
    name: "Pilot Whistle",
    sensory: "Pilot Whistle leaves tarred rope on the fingers, still reed-bright.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_vault_pick",
    name: "Vault Pick",
    sensory: "Vault Pick pings once, then settles, touched with steel oil.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "silvergale",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silvergale_silver_deposition",
    name: "Silver Deposition",
    sensory: "Around midnight, Silver Deposition crackles, still page-crisp with coin soap.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_tide_clapper",
    name: "Tide Clapper",
    sensory: "Tide Clapper holds bronze dust along one brine-cold side.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_concord_chalk",
    name: "Concord Chalk",
    sensory: "Concord Chalk wears a film of lime dust and stays powder-dry.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_harbor_wax",
    name: "Harbor Wax",
    sensory: "Near the lamp, Harbor Wax dents and smells of tar rope.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_moon_flint",
    name: "Moon Flint",
    sensory: "Moon Flint catches lamplight, silver-pale, with night oil in the creases.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_salt_bodkin",
    name: "Salt Bodkin",
    sensory: "Salt Bodkin stays crystal-sharp, and linen dust clings there.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_wave_flask",
    name: "Wave Flask",
    sensory: "From the pack, Wave Flask comes out glass-thin and scented with sea spray.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_fog_stamp",
    name: "Fog Stamp",
    sensory: "Fog Stamp thuds, mist-cold and scented with wool damp.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_pilot_hook",
    name: "Pilot Hook",
    sensory: "Pilot Hook feels barb-cool and gives off tarred rope.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_vault_sleeve",
    name: "Vault Sleeve",
    sensory: "On close look, Vault Sleeve is lock-cold and smells of old coin.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_silver_float",
    name: "Silver Float",
    sensory: "Silver Float leaves coin soap on the fingers, still bob-light.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_tide_weight",
    name: "Tide Weight",
    sensory: "Tide Weight thuds once, then settles, touched with lead dust.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_concord_spool",
    name: "Concord Spool",
    sensory: "At arm's length, Concord Spool spins, carrying salt paper.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_harbor_seaweed",
    name: "Harbor Seaweed",
    sensory: "Harbor Seaweed holds tide mud along one rope-damp side.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_moon_quill",
    name: "Moon Quill",
    sensory: "Moon Quill wears a film of gall ink and stays nib-sharp.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_salt_sandbag",
    name: "Salt Sandbag",
    sensory: "Against the light, Salt Sandbag looks seam-heavy and smells of dry brine.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_wave_lens",
    name: "Wave Lens",
    sensory: "Wave Lens catches lamplight, foam-cool, with sea spray in the creases.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_fog_iron",
    name: "Fog Iron",
    sensory: "Fog Iron stays mist-cold, and wet rust clings there.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silvergale",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silvergale_pilot_patch",
    name: "Pilot Patch",
    sensory: "Inside a pack, Pilot Patch stays salt-stiff beside a trace of tarred rope.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_vault_scale",
    name: "Vault Scale",
    sensory: "Vault Scale tips, lock-cold and scented with old coin.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_silver_cord",
    name: "Silver Cord",
    sensory: "Silver Cord feels braid-tight and gives off coin soap.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_tide_casing",
    name: "Tide Casing",
    sensory: "After rain, Tide Casing feels cap-snug and smells of oil cloth.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_concord_slate",
    name: "Concord Slate",
    sensory: "Concord Slate leaves salt paper on the fingers, still board-cool.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_harbor_coin",
    name: "Harbor Coin",
    sensory: "Harbor Coin spins once, then settles, touched with pocket tin.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_moon_gauge",
    name: "Moon Gauge",
    sensory: "Before dawn, Moon Gauge ticks, scented with night oil.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_salt_scrap",
    name: "Salt Scrap",
    sensory: "Salt Scrap holds dry brine along one crystal-sharp side.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_wave_tab",
    name: "Wave Tab",
    sensory: "Wave Tab wears a film of chip dust and stays edge-thin.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_fog_plug",
    name: "Fog Plug",
    sensory: "Under lamplight, Fog Plug squeaks and shows a stop-tight side.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_pilot_jar",
    name: "Pilot Jar",
    sensory: "Pilot Jar catches lamplight, salt-stiff, with tarred rope in the creases.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_vault_saber",
    name: "Vault Saber",
    sensory: "Vault Saber stays lock-cold, and oil cloth clings there.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_silver_vambrace",
    name: "Silver Vambrace",
    sensory: "Across worn cloth, Silver Vambrace feels bright-cold and leaves coin soap.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_tide_pen",
    name: "Tide Pen",
    sensory: "Tide Pen scratches, brine-cold and scented with wet rope.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_concord_tube",
    name: "Concord Tube",
    sensory: "Concord Tube feels roll-stiff and gives off salt paper.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_harbor_satchel",
    name: "Harbor Satchel",
    sensory: "Between pack straps, Harbor Satchel creaks, touched with tar rope.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_moon_needle",
    name: "Moon Needle",
    sensory: "Moon Needle leaves night oil on the fingers, still eye-fine.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_salt_tool",
    name: "Salt Tool",
    sensory: "Salt Tool clinks once, then settles, touched with dry brine.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silvergale",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silvergale_wave_cask",
    name: "Wave Cask",
    sensory: "Behind the buckle, Wave Cask rests stave-damp, smelling of sea spray.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_fog_whistle",
    name: "Fog Whistle",
    sensory: "Fog Whistle holds cork dust along one mist-cold side.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_pilot_map",
    name: "Pilot Map",
    sensory: "Pilot Map wears a film of ink stain and stays crease-soft.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_vault_chalk",
    name: "Vault Chalk",
    sensory: "Beside a low fire, Vault Chalk squeaks and gives off old coin.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_silver_brooch",
    name: "Silver Brooch",
    sensory: "Silver Brooch catches lamplight, bright-cold, with coin soap in the creases.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_tide_shell",
    name: "Tide Shell",
    sensory: "Tide Shell stays brine-cold, and pale grit clings there.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_concord_goggles",
    name: "Concord Goggles",
    sensory: "Above the bench, Concord Goggles rest glass-cold, scented with salt paper.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_harbor_pot",
    name: "Harbor Pot",
    sensory: "Harbor Pot clinks, rope-damp and scented with tar rope.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_moon_cord",
    name: "Moon Cord",
    sensory: "Moon Cord feels braid-tight and gives off night oil.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_salt_hammer",
    name: "Salt Hammer",
    sensory: "Along the seam, Salt Hammer feels face-worn where dry brine lingers.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_wave_key",
    name: "Wave Key",
    sensory: "Wave Key leaves sea spray on the fingers, still bit-cold.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_fog_pin",
    name: "Fog Pin",
    sensory: "Fog Pin ticks once, then settles, touched with brass oil.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "silvergale",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silvergale_pilot_bandana",
    name: "Pilot Bandana",
    sensory: "Around midnight, Pilot Bandana flutters, still sun-faded with tarred rope.",
    mechanical: "Spends an open promise to act once.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_vault_silencer",
    name: "Vault Silencer",
    sensory: "Vault Silencer holds felt oil along one lock-cold side.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_silver_flag",
    name: "Silver Flag",
    sensory: "Silver Flag wears a film of dye water and stays cloth-thin.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_tide_hook",
    name: "Tide Hook",
    sensory: "Near the lamp, Tide Hook clinks and smells of wet rope.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_concord_locket",
    name: "Concord Locket",
    sensory: "Concord Locket catches lamplight, salt-pale, with salt paper in the creases.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silvergale_harbor_keepsake",
    name: "Harbor Keepsake",
    sensory: "Harbor Keepsake stays rope-damp, and cloth dust clings there.",
    mechanical: "Spends an open promise to act once.",
    regionId: "silvergale",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_sash",
    name: "Ashvein Sash",
    sensory: "From the pack, Ashvein Sash comes out band-soft and scented with clove ash.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_exile_cloak",
    name: "Exile Cloak",
    sensory: "Exile Cloak flaps, wind-stiff and scented with trail ash.",
    mechanical: "1d8 piercing; martial.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_glacier_pick",
    name: "Glacier Pick",
    sensory: "Glacier Pick feels point-bright and gives off melt water.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_frost_chalk",
    name: "Frost Chalk",
    sensory: "On close look, Frost Chalk is frost-pale and smells of rime dust.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "frosthold",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "frosthold_rime_binding",
    name: "Rime Binding",
    sensory: "Rime Binding leaves frost salt on the fingers, still strap-tight.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_honor_awl",
    name: "Honor Awl",
    sensory: "Honor Awl ticks once, then settles, touched with tallow.",
    mechanical: "AC 12 light leather.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_snow_skillet",
    name: "Snow Skillet",
    sensory: "At arm's length, Snow Skillet rings, carrying cold wool.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_ice_iron",
    name: "Ice Iron",
    sensory: "Ice Iron holds wet rust along one glass-hard side.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_hearth_tooth",
    name: "Hearth Tooth",
    sensory: "Hearth Tooth wears a film of iron tang and stays point-hard.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "frosthold",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "frosthold_ash_gorget",
    name: "Ash Gorget",
    sensory: "Against the light, Ash Gorget looks collar-stiff and smells of cold cinder.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_knife",
    name: "Ashvein Knife",
    sensory: "Ashvein Knife catches lamplight, cord-warm, with clove ash in the creases.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_exile_flare",
    name: "Exile Flare",
    sensory: "Exile Flare stays wind-stiff, and burnt resin clings there.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_glacier_fragment",
    name: "Glacier Fragment",
    sensory: "Inside a pack, Glacier Fragment stays ice-blue beside a trace of melt water.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_frost_marker",
    name: "Frost Marker",
    sensory: "Frost Marker squeaks, frost-pale and scented with rime dust.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_rime_brick",
    name: "Rime Brick",
    sensory: "Rime Brick feels edge-grit and gives off frost salt.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_honor_wire",
    name: "Honor Wire",
    sensory: "After rain, Honor Wire feels strand-thin and smells of copper oil.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_snow_goggles",
    name: "Snow Goggles",
    sensory: "Snow Goggles leave cold wool on the fingers, still glass-cold.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ice_rope",
    name: "Ice Rope",
    sensory: "Ice Rope creaks once, then settles, touched with hemp oil.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_hearth_stone",
    name: "Hearth Stone",
    sensory: "Before dawn, Hearth Stone knocks, scented with hearth grease.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ash_tin",
    name: "Ash Tin",
    sensory: "Ash Tin holds tin oil along one powder-dry side.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_ledger",
    name: "Ashvein Ledger",
    sensory: "Ashvein Ledger wears a film of old ink and stays page-stiff.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_exile_boots",
    name: "Exile Boots",
    sensory: "Under lamplight, Exile Boots creak and show a leather-worn side.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_glacier_lantern",
    name: "Glacier Lantern",
    sensory: "Glacier Lantern catches lamplight, ice-blue, with melt water in the creases.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_frost_manacles",
    name: "Frost Manacles",
    sensory: "Frost Manacles stay frost-pale, and cold iron clings there.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_rime_maul",
    name: "Rime Maul",
    sensory: "Across worn cloth, Rime Maul feels rime-white and leaves frost salt.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_honor_chisel",
    name: "Honor Chisel",
    sensory: "Honor Chisel rings, ribbon-frayed and scented with medal oil.",
    mechanical: "Holds one secret without a roll.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_snow_peg",
    name: "Snow Peg",
    sensory: "Snow Peg feels point-blunt and gives off cold wool.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "frosthold",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "frosthold_ice_seal",
    name: "Ice Seal",
    sensory: "Between pack straps, Ice Seal clicks, touched with melt water.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_hearth_pelt",
    name: "Hearth Pelt",
    sensory: "Hearth Pelt leaves hearth grease on the fingers, still nap-thick.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ash_horn",
    name: "Ash Horn",
    sensory: "Ash Horn hums once, then settles, touched with ash resin.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_shield",
    name: "Ashvein Shield",
    sensory: "Behind the buckle, Ashvein Shield rests face-dented, smelling of clove ash.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_exile_bundle",
    name: "Exile Bundle",
    sensory: "Exile Bundle holds twine dust along one wind-stiff side.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_glacier_salt",
    name: "Glacier Salt",
    sensory: "Glacier Salt wears a film of dry brine and stays crystal-sharp.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_frost_stone",
    name: "Frost Stone",
    sensory: "Beside a low fire, Frost Stone knocks and gives off rime dust.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_rime_plate",
    name: "Rime Plate",
    sensory: "Rime Plate catches lamplight, rime-white, with frost salt in the creases.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_honor_paste",
    name: "Honor Paste",
    sensory: "Honor Paste stays ribbon-frayed, and pine tar clings there.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_snow_whistle",
    name: "Snow Whistle",
    sensory: "Above the bench, Snow Whistle rests reed-bright, scented with cold wool.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ice_ribbon",
    name: "Ice Ribbon",
    sensory: "Ice Ribbon whispers, glass-hard and scented with melt water.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_hearth_crampon",
    name: "Hearth Crampon",
    sensory: "Hearth Crampon feels spike-cold and gives off hearth grease.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ash_flask",
    name: "Ash Flask",
    sensory: "Along the seam, Ash Flask feels glass-thin where cold cinder lingers.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_shard",
    name: "Ashvein Shard",
    sensory: "Ashvein Shard leaves clove ash on the fingers, still edge-sharp.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_exile_stylus",
    name: "Exile Stylus",
    sensory: "Exile Stylus scratches once, then settles, touched with gall ink.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_glacier_kit",
    name: "Glacier Kit",
    sensory: "Around midnight, Glacier Kit rattles, still pouch-stiff with melt water.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_frost_pick",
    name: "Frost Pick",
    sensory: "Frost Pick holds steel oil along one frost-pale side.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_rime_cable",
    name: "Rime Cable",
    sensory: "Rime Cable wears a film of tarred hemp and stays strand-stiff.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "frosthold",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "frosthold_honor_token",
    name: "Honor Token",
    sensory: "Near the lamp, Honor Token clicks and smells of medal oil.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_snow_shroud",
    name: "Snow Shroud",
    sensory: "Snow Shroud catches lamplight, snow-soft, with cold wool in the creases.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ice_map",
    name: "Ice Map",
    sensory: "Ice Map stays glass-hard, and ink stain clings there.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_hearth_respirator",
    name: "Hearth Respirator",
    sensory: "From the pack, Hearth Respirator comes out valve-damp and scented with hearth grease.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ash_mirror",
    name: "Ash Mirror",
    sensory: "Ash Mirror glints, powder-dry and scented with cold cinder.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_spice",
    name: "Ashvein Spice",
    sensory: "Ashvein Spice feels grain-warm and gives off clove ash.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_exile_staff",
    name: "Exile Staff",
    sensory: "On close look, Exile Staff is wind-stiff and smells of trail ash.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_glacier_blade",
    name: "Glacier Blade",
    sensory: "Glacier Blade leaves melt water on the fingers, still edge-keen.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_frost_net",
    name: "Frost Net",
    sensory: "Frost Net swishes once, then settles, touched with tarred cord.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_rime_cape",
    name: "Rime Cape",
    sensory: "At arm's length, Rime Cape flaps, carrying frost salt.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_honor_keepsake",
    name: "Honor Keepsake",
    sensory: "Honor Keepsake holds cloth dust along one ribbon-frayed side.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_snow_reliquary",
    name: "Snow Reliquary",
    sensory: "Snow Reliquary wears a film of incense ash and stays clasp-cold.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "frosthold",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "frosthold_ice_mask",
    name: "Ice Mask",
    sensory: "Against the light, Ice Mask looks lacquered and smells of melt water.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_hearth_nail",
    name: "Hearth Nail",
    sensory: "Hearth Nail catches lamplight, fire-warm, with hearth grease in the creases.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ash_splinter",
    name: "Ash Splinter",
    sensory: "Ash Splinter stays powder-dry, and char wood clings there.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_ashvein_bell",
    name: "Ashvein Bell",
    sensory: "Inside a pack, Ashvein Bell stays cord-warm beside a trace of clove ash.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_exile_sash",
    name: "Exile Sash",
    sensory: "Exile Sash whispers, wind-stiff and scented with trail ash.",
    mechanical: "Spends an open promise to act once.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "frosthold_glacier_cloak",
    name: "Glacier Cloak",
    sensory: "Glacier Cloak feels hem-damp and gives off melt water.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "frosthold",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_tongs",
    name: "Coalhand Tongs",
    sensory: "After rain, Coalhand Tongs feel grip-rough and smell of hot scale.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_ember_brand",
    name: "Ember Brand",
    sensory: "Ember Brand leaves live coal on the fingers, still stamp-hot.",
    mechanical: "1d8 piercing; martial.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_forge_jar",
    name: "Forge Jar",
    sensory: "Forge Jar clinks once, then settles, touched with pitch oil.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_artificer_hammer",
    name: "Artificer Hammer",
    sensory: "Before dawn, Artificer Hammer thuds, scented with ozone oil.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "emberforge",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "emberforge_quench_skin",
    name: "Quench Skin",
    sensory: "Quench Skin holds quench oil along one water-cold side.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_slag_mold",
    name: "Slag Mold",
    sensory: "Slag Mold wears a film of wet clay and stays grit-rough.",
    mechanical: "AC 12 light leather.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_heat_gun",
    name: "Heat Gun",
    sensory: "Under lamplight, Heat Gun whirs and shows a grip-warm side.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_anvil_scraper",
    name: "Anvil Scraper",
    sensory: "Anvil Scraper catches lamplight, face-hard, with hot scale in the creases.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_memory_rod",
    name: "Memory Rod",
    sensory: "Memory Rod stays thumb-worn, and ozone clings there.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "emberforge",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "emberforge_blade_apron",
    name: "Blade Apron",
    sensory: "Across worn cloth, Blade Apron feels edge-keen and leaves oil stone.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_hook",
    name: "Coalhand Hook",
    sensory: "Coalhand Hook clinks, glove-rough and scented with cinder dust.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_ember_valve",
    name: "Ember Valve",
    sensory: "Ember Valve feels wheel-hot and gives off live coal.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_forge_needle",
    name: "Forge Needle",
    sensory: "Between pack straps, Forge Needle pings, touched with hot flux.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_artificer_box",
    name: "Artificer Box",
    sensory: "Artificer Box leaves ozone oil on the fingers, still lid-tight.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_quench_block",
    name: "Quench Block",
    sensory: "Quench Block thuds once, then settles, touched with quench oil.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_slag_file",
    name: "Slag File",
    sensory: "Behind the buckle, Slag File rests tooth-rough, smelling of hot slag.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_heat_wire",
    name: "Heat Wire",
    sensory: "Heat Wire holds copper oil along one ember-warm side.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_anvil_nail",
    name: "Anvil Nail",
    sensory: "Anvil Nail wears a film of iron dust and stays shaft-rough.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_memory_lens",
    name: "Memory Lens",
    sensory: "Beside a low fire, Memory Lens glints and gives off paper ash.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_blade_gauge",
    name: "Blade Gauge",
    sensory: "Blade Gauge catches lamplight, edge-keen, with oil stone in the creases.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_chalk",
    name: "Coalhand Chalk",
    sensory: "Coalhand Chalk stays glove-rough, and lime dust clings there.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_ember_guard",
    name: "Ember Guard",
    sensory: "Above the bench, Ember Guard rests plate-warm, scented with live coal.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_forge_catcher",
    name: "Forge Catcher",
    sensory: "Forge Catcher clinks, scale-hot and scented with hot flux.",
    mechanical: "Holds one secret without a roll.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_artificer_runefile",
    name: "Artificer Runefile",
    sensory: "Artificer Runefile feels glyph-bright and gives off ozone oil.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_quench_respirator",
    name: "Quench Respirator",
    sensory: "Along the seam, Quench Respirator feels valve-damp where steam oil lingers.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_slag_lid",
    name: "Slag Lid",
    sensory: "Slag Lid leaves hot slag on the fingers, still rim-hot.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_heat_marker",
    name: "Heat Marker",
    sensory: "Heat Marker squeaks once, then settles, touched with paint oil.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "emberforge",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "emberforge_anvil_goggles",
    name: "Anvil Goggles",
    sensory: "Around midnight, Anvil Goggles fog, still glass-cold with hot scale.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_memory_flare",
    name: "Memory Flare",
    sensory: "Memory Flare holds burnt resin along one thumb-worn side.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_blade_dagger",
    name: "Blade Dagger",
    sensory: "Blade Dagger wears a film of oil stone and stays point-slim.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_gloves",
    name: "Coalhand Gloves",
    sensory: "Near the lamp, Coalhand Gloves flex and smell of cinder dust.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_ember_punch",
    name: "Ember Punch",
    sensory: "Ember Punch catches lamplight, spark-hot, with live coal in the creases.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_forge_wire",
    name: "Forge Wire",
    sensory: "Forge Wire stays scale-hot, and copper oil clings there.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_artificer_ring",
    name: "Artificer Ring",
    sensory: "From the pack, Artificer Ring comes out band-smooth and scented with ozone oil.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_quench_cloak",
    name: "Quench Cloak",
    sensory: "Quench Cloak flaps, water-cold and scented with steam oil.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_slag_stone",
    name: "Slag Stone",
    sensory: "Slag Stone feels palm-cold and gives off hot slag.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_heat_bell",
    name: "Heat Bell",
    sensory: "On close look, Heat Bell is ember-warm and smells of hot oil.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_anvil_stitcher",
    name: "Anvil Stitcher",
    sensory: "Anvil Stitcher leaves hot scale on the fingers, still needle-warm.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_memory_boots",
    name: "Memory Boots",
    sensory: "Memory Boots creak once, then settle, touched with boot leather.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_blade_tongs",
    name: "Blade Tongs",
    sensory: "At arm's length, Blade Tongs clack, carrying oil stone.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_hood",
    name: "Coalhand Hood",
    sensory: "Coalhand Hood holds smoke wool along one glove-rough side.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_ember_pick",
    name: "Ember Pick",
    sensory: "Ember Pick wears a film of steel oil and stays point-bright.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_forge_shard",
    name: "Forge Shard",
    sensory: "Against the light, Forge Shard looks edge-sharp and smells of hot flux.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_artificer_pin",
    name: "Artificer Pin",
    sensory: "Artificer Pin catches lamplight, glyph-warm, with ozone oil in the creases.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_quench_nail",
    name: "Quench Nail",
    sensory: "Quench Nail stays water-cold, and iron dust clings there.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "emberforge",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "emberforge_slag_ladle",
    name: "Slag Ladle",
    sensory: "Inside a pack, Slag Ladle stays grit-hot beside a trace of hot slag.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_heat_whistle",
    name: "Heat Whistle",
    sensory: "Heat Whistle peeps, ember-warm and scented with hot oil.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_anvil_saber",
    name: "Anvil Saber",
    sensory: "Anvil Saber feels edge-bright and gives off hot scale.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_memory_plate",
    name: "Memory Plate",
    sensory: "After rain, Memory Plate feels rim-cool and smells of metal oil.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_blade_net",
    name: "Blade Net",
    sensory: "Blade Net leaves oil stone on the fingers, still mesh-soft.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_brush",
    name: "Coalhand Brush",
    sensory: "Coalhand Brush swishes once, then settles, touched with bristle oil.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_ember_tin",
    name: "Ember Tin",
    sensory: "Before dawn, Ember Tin rattles, scented with live coal.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_forge_slip",
    name: "Forge Slip",
    sensory: "Forge Slip holds paper ash along one scale-hot side.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_artificer_hammer_1",
    name: "Apprentice Sigil Hammer",
    sensory: "Apprentice Sigil Hammer smells of hot ink and feels face-worn from the forge.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_quench_chisel",
    name: "Quench Chisel",
    sensory: "Under lamplight, Quench Chisel rings and shows an edge-bright side.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_slag_relic",
    name: "Slag Relic",
    sensory: "Slag Relic catches lamplight, grit-hot, with hot slag in the creases.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_heat_hook",
    name: "Heat Hook",
    sensory: "Heat Hook stays ember-warm, and iron oil clings there.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "emberforge",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "emberforge_anvil_mask",
    name: "Anvil Mask",
    sensory: "Across worn cloth, Anvil Mask feels face-hard and leaves hot scale.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_memory_ash",
    name: "Memory Ash",
    sensory: "Memory Ash shifts, thumb-worn and scented with paper ash.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_blade_keepsake",
    name: "Blade Keepsake",
    sensory: "Blade Keepsake feels clasp-warm and gives off oil stone.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_coalhand_rose",
    name: "Coalhand Rose",
    sensory: "Between pack straps, Coalhand Rose chimes, touched with cinder dust.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_ember_nail",
    name: "Ember Nail",
    sensory: "Ember Nail leaves live coal on the fingers, still shaft-rough.",
    mechanical: "Spends an open promise to act once.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "emberforge_forge_edge",
    name: "Forge Edge",
    sensory: "Forge Edge rings once, then settles, touched with hone oil.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "emberforge",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_wick_lantern",
    name: "Wick Lantern",
    sensory: "Behind the buckle, Wick Lantern rests glass-warm, smelling of lamp oil.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_story_bead",
    name: "Story Bead",
    sensory: "Story Bead holds glass dust along one page-soft side.",
    mechanical: "1d8 piercing; martial.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_vial",
    name: "Silkwood Vial",
    sensory: "Silkwood Vial wears a film of sweet oil and stays glass-slim.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_moss_carving",
    name: "Moss Carving",
    sensory: "Beside a low fire, Moss Carving knocks and gives off leaf water.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "silkwood",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "silkwood_path_cloak",
    name: "Path Cloak",
    sensory: "Path Cloak catches lamplight, trail-soft, with leaf dust in the creases.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_guide_reed",
    name: "Guide Reed",
    sensory: "Guide Reed stays path-worn, and river sap clings there.",
    mechanical: "AC 12 light leather.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_sap_twig",
    name: "Sap Twig",
    sensory: "Above the bench, Sap Twig rests snap-green, scented with fresh sap.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_forest_rope",
    name: "Forest Rope",
    sensory: "Forest Rope creaks, bark-damp and scented with leaf mold.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_root_torch",
    name: "Root Torch",
    sensory: "Root Torch feels resin-hot and gives off earth damp.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "silkwood",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "silkwood_marrow_knife",
    name: "Marrow Knife",
    sensory: "Along the seam, Marrow Knife feels edge-thin where green pith lingers.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_wick_ledger",
    name: "Wick Ledger",
    sensory: "Wick Ledger leaves lamp oil on the fingers, still page-stiff.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_story_cap",
    name: "Story Cap",
    sensory: "Story Cap rustles once, then settles, touched with wool oil.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_boots",
    name: "Silkwood Boots",
    sensory: "Around midnight, Silkwood Boots creak, still leather-worn with thorn sap.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_moss_bowl",
    name: "Moss Bowl",
    sensory: "Moss Bowl holds clay dust along one sponge-soft side.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_path_satchel",
    name: "Path Satchel",
    sensory: "Path Satchel wears a film of wet canvas and stays flap-heavy.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_guide_striker",
    name: "Guide Striker",
    sensory: "Near the lamp, Guide Striker clicks and smells of trail sap.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_sap_armor",
    name: "Sap Armor",
    sensory: "Sap Armor catches lamplight, sap-sticky, with fresh sap in the creases.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_forest_chalk",
    name: "Forest Chalk",
    sensory: "Forest Chalk stays bark-damp, and lime dust clings there.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_root_oil",
    name: "Root Oil",
    sensory: "From the pack, Root Oil comes out slick-warm and scented with earth damp.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_marrow_necklace",
    name: "Marrow Necklace",
    sensory: "Marrow Necklace chimes, sap-damp and scented with green pith.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_wick_cup",
    name: "Wick Cup",
    sensory: "Wick Cup feels rim-thin and gives off lamp oil.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_story_net",
    name: "Story Net",
    sensory: "On close look, Story Net is page-soft and smells of inked paper.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_mask",
    name: "Silkwood Mask",
    sensory: "Silkwood Mask leaves thorn sap on the fingers, still lacquered.",
    mechanical: "Reveals a hidden latch on inspection.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_moss_ladder",
    name: "Moss Ladder",
    sensory: "Moss Ladder creaks once, then settles, touched with moss wood.",
    mechanical: "Advantage on one scene skill check.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_path_feather",
    name: "Path Feather",
    sensory: "At arm's length, Path Feather stirs, carrying leaf dust.",
    mechanical: "Holds one secret without a roll.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_guide_ribbon",
    name: "Guide Ribbon",
    sensory: "Guide Ribbon holds silk dust along one path-worn side.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_sap_dice",
    name: "Sap Dice",
    sensory: "Sap Dice wear a film of cube varnish and stay cube-warm.",
    mechanical: "Cancels one forced march penalty.",
    regionId: "silkwood",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "silkwood_forest_bundle",
    name: "Forest Bundle",
    sensory: "Against the light, Forest Bundle looks wrap-tight and smells of leaf mold.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_root_spear",
    name: "Root Spear",
    sensory: "Root Spear catches lamplight, bark-wet, with earth damp in the creases.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_marrow_bark",
    name: "Marrow Bark",
    sensory: "Marrow Bark stays sap-damp, and green wood clings there.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_wick_matchbox",
    name: "Wick Matchbox",
    sensory: "Inside a pack, Wick Matchbox stays char-tipped beside a trace of lamp oil.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_story_splinter",
    name: "Story Splinter",
    sensory: "Story Splinter pricks, page-soft and scented with inked paper.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_bottle",
    name: "Silkwood Bottle",
    sensory: "Silkwood Bottle feels neck-cool and gives off thorn sap.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_moss_flint",
    name: "Moss Flint",
    sensory: "After rain, Moss Flint feels knap-sharp and smells of spark dust.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_path_staff",
    name: "Path Staff",
    sensory: "Path Staff leaves leaf dust on the fingers, still grip-worn.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_guide_sign",
    name: "Guide Sign",
    sensory: "Guide Sign creaks once, then settles, touched with painted wood.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_sap_hook",
    name: "Sap Hook",
    sensory: "Before dawn, Sap Hook clinks, scented with fresh sap.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_forest_pin",
    name: "Forest Pin",
    sensory: "Forest Pin holds brass oil along one bark-damp side.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_root_token",
    name: "Root Token",
    sensory: "Root Token wears a film of stamped tin and stays disc-warm.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_marrow_hammock",
    name: "Marrow Hammock",
    sensory: "Under lamplight, Marrow Hammock creaks and shows a net-slack side.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_wick_dagger",
    name: "Wick Dagger",
    sensory: "Wick Dagger catches lamplight, char-tipped, with lamp oil in the creases.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_story_bracers",
    name: "Story Bracers",
    sensory: "Story Bracers stay page-soft, and boiled hide clings there.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_shard",
    name: "Silkwood Shard",
    sensory: "Across worn cloth, Silkwood Shard feels petal-damp and leaves thorn sap.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_moss_cloak",
    name: "Moss Cloak",
    sensory: "Moss Cloak flaps, sponge-soft and scented with leaf water.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_path_shell",
    name: "Path Shell",
    sensory: "Path Shell feels rim-pale and gives off leaf dust.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "silkwood",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "silkwood_guide_relic",
    name: "Guide Relic",
    sensory: "Between pack straps, Guide Relic hums, touched with trail sap.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_sap_ribbon",
    name: "Sap Ribbon",
    sensory: "Sap Ribbon leaves fresh sap on the fingers, still edge-fray.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_forest_relic",
    name: "Forest Relic",
    sensory: "Forest Relic hums once, then settles, touched with old incense.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_root_mask",
    name: "Root Mask",
    sensory: "Behind the buckle, Root Mask rests lacquered, smelling of earth damp.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_marrow_splinter",
    name: "Marrow Splinter",
    sensory: "Marrow Splinter holds char wood along one sap-damp side.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_wick_bell",
    name: "Wick Bell",
    sensory: "Wick Bell wears a film of bronze dust and stays rim-bright.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_story_keepsake",
    name: "Story Keepsake",
    sensory: "Beside a low fire, Story Keepsake hums and gives off inked paper.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_relic",
    name: "Silkwood Relic",
    sensory: "Silkwood Relic catches lamplight, petal-damp, with thorn sap in the creases.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_moss_relic",
    name: "Moss Relic",
    sensory: "Moss Relic stays sponge-soft, and old incense clings there.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_path_nail",
    name: "Path Nail",
    sensory: "Above the bench, Path Nail rests shaft-rough, scented with leaf dust.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_guide_hook",
    name: "Guide Hook",
    sensory: "Guide Hook clinks, path-worn and scented with trail sap.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_sap_token",
    name: "Sap Token",
    sensory: "Sap Token feels disc-warm and gives off fresh sap.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "silkwood",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "silkwood_forest_splinter",
    name: "Forest Splinter",
    sensory: "Along the seam, Forest Splinter feels sliver-sharp where leaf mold lingers.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_root_relic",
    name: "Root Relic",
    sensory: "Root Relic leaves earth damp on the fingers, still crack-lined.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_marrow_nail",
    name: "Marrow Nail",
    sensory: "Marrow Nail pings once, then settles, touched with iron dust.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_wick_crown",
    name: "Wick Crown",
    sensory: "Around midnight, Wick Crown rings, still band-bright with lamp oil.",
    mechanical: "Spends an open promise to act once.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_story_relic",
    name: "Story Relic",
    sensory: "Story Relic holds old incense along one page-soft side.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "silkwood_silkwood_nail",
    name: "Silkwood Nail",
    sensory: "Silkwood Nail wears a film of iron dust and stays shaft-rough.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "silkwood",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_saber",
    name: "Venn Saber",
    sensory: "Near the lamp, Venn Saber rings and smells of old copper.",
    mechanical: "1d6 slashing; finesse and light.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_scroll",
    name: "Ashbound Scroll",
    sensory: "Ashbound Scroll catches lamplight, grit-rough, with road ash in the creases.",
    mechanical: "1d8 piercing; martial.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_mouthpiece",
    name: "Mercenary Mouthpiece",
    sensory: "Mercenary Mouthpiece stays coin-rough, and brass tarnish clings there.",
    mechanical: "1d4 bludgeoning; thrown.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_goggles",
    name: "March Goggles",
    sensory: "From the pack, March Goggles come out glass-cold and scented with boot dust.",
    mechanical: "1d6 bludgeoning; versatile.",
    regionId: "ashbound_marches",
    itemType: "weapon"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_book",
    name: "Company Book",
    sensory: "Company Book thumps, banner-rough and scented with lamp oil.",
    mechanical: "+2 AC shield; wooden boss.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_chalk",
    name: "Scar Chalk",
    sensory: "Scar Chalk feels powder-dry and gives off iron wool.",
    mechanical: "AC 12 light leather.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_spikes",
    name: "Border Spikes",
    sensory: "On close look, Border Spikes are ditch-rough and smell of wet wool.",
    mechanical: "AC 13 medium; max Dex +2.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_bedroll",
    name: "Campaign Bedroll",
    sensory: "Campaign Bedroll leaves camp spice on the fingers, still blanket-thick.",
    mechanical: "AC 14 medium; stealth penalty.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_wax",
    name: "Ash Wax",
    sensory: "Ash Wax dents once, then settles, touched with soft tallow.",
    mechanical: "AC 11 padded; cheap and quiet.",
    regionId: "ashbound_marches",
    itemType: "armor"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_drumstick",
    name: "War Drumstick",
    sensory: "At arm's length, War Drumstick taps, carrying banner smoke.",
    mechanical: "Grants darkvision 10 ft for one hour.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_head",
    name: "Venn Head",
    sensory: "Venn Head holds steel oil along one coin-smooth side.",
    mechanical: "Hides one note without a roll.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_kit",
    name: "Ashbound Kit",
    sensory: "Ashbound Kit wears a film of waxed cloth and stays pouch-stiff.",
    mechanical: "Reveals a latch on a careful look.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_brick",
    name: "Mercenary Brick",
    sensory: "Against the light, Mercenary Brick looks edge-grit and smells of road tar.",
    mechanical: "Cancels one forced-march penalty.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_bracer",
    name: "March Bracer",
    sensory: "March Bracer catches lamplight, dust-caked, with boot dust in the creases.",
    mechanical: "Darkvision 10 ft for one hour.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_whistle",
    name: "Company Whistle",
    sensory: "Company Whistle stays banner-rough, and cork dust clings there.",
    mechanical: "Advantage on one local skill check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_caltrops",
    name: "Scar Caltrops",
    sensory: "Inside a pack, Scar Caltrops stay line-rough beside a trace of iron wool.",
    mechanical: "Hides one note without a roll.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_shield",
    name: "Border Shield",
    sensory: "Border Shield thuds, ditch-rough and scented with wet wool.",
    mechanical: "Reveals a latch on a careful look.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_key",
    name: "Campaign Key",
    sensory: "Campaign Key feels bit-cold and gives off camp spice.",
    mechanical: "Cancels one forced-march penalty.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_gorget_1",
    name: "Field Ash Gorget",
    sensory: "Field Ash Gorget feels gritty and warm, cinder caught in the cloth.",
    mechanical: "Darkvision 10 ft for one hour.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_hammer",
    name: "War Hammer",
    sensory: "War Hammer leaves banner smoke on the fingers, still face-worn.",
    mechanical: "Advantage on one local skill check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_coin",
    name: "Venn Coin",
    sensory: "Venn Coin spins once, then settles, touched with pocket tin.",
    mechanical: "Hides one note without a roll.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_resin",
    name: "Ashbound Resin",
    sensory: "Before dawn, Ashbound Resin sticks, scented with road ash.",
    mechanical: "Reveals a latch on a careful look.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_balm",
    name: "Mercenary Balm",
    sensory: "Mercenary Balm holds herb oil along one coin-rough side.",
    mechanical: "Cancels one forced-march penalty.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_nail",
    name: "March Nail",
    sensory: "March Nail wears a film of iron dust and stays shaft-rough.",
    mechanical: "Darkvision 10 ft for one hour.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_standard",
    name: "Company Standard",
    sensory: "Under lamplight, Company Standard flaps and shows a banner-heavy side.",
    mechanical: "Advantage on one local skill check.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_cloak",
    name: "Scar Cloak",
    sensory: "Scar Cloak catches lamplight, line-rough, with iron wool in the creases.",
    mechanical: "Hides one note without a roll.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_chit",
    name: "Border Chit",
    sensory: "Border Chit stays ditch-rough, and paper dust clings there.",
    mechanical: "Reveals a latch on a careful look.",
    regionId: "ashbound_marches",
    itemType: "gear"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_tin",
    name: "Campaign Tin",
    sensory: "Across worn cloth, Campaign Tin feels wool-warm and leaves camp spice.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_flint",
    name: "Ash Flint",
    sensory: "Ash Flint clicks, powder-dry and scented with cold cinder.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_mask",
    name: "War Mask",
    sensory: "War Mask feels lacquered and gives off banner smoke.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_charm",
    name: "Venn Charm",
    sensory: "Between pack straps, Venn Charm chimes, touched with old copper.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_stove",
    name: "Ashbound Stove",
    sensory: "Ashbound Stove leaves road ash on the fingers, still iron-hot.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_bolt",
    name: "Mercenary Bolt",
    sensory: "Mercenary Bolt clicks once, then settles, touched with iron oil.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_boss",
    name: "March Boss",
    sensory: "Behind the buckle, March Boss rests dome-hard, smelling of boot dust.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_pilum",
    name: "Company Pilum",
    sensory: "Company Pilum holds ash wood along one banner-rough side.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_spade",
    name: "Scar Spade",
    sensory: "Scar Spade wears a film of soil damp and stays blade-worn.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_tag",
    name: "Border Tag",
    sensory: "Beside a low fire, Border Tag clinks and gives off wet wool.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_brandy",
    name: "Campaign Brandy",
    sensory: "Campaign Brandy catches lamplight, wool-warm, with camp spice in the creases.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_case",
    name: "Ash Case",
    sensory: "Against the light, Ash Case looks hinge-snug and smells of cold cinder.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_starter",
    name: "War Starter",
    sensory: "Above the bench, War Starter rests flint-rough, scented with banner smoke.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_knife",
    name: "Venn Knife",
    sensory: "Venn Knife ticks, coin-smooth and scented with old copper.",
    mechanical: "Restores 1d4 HP once, out of a fight.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_dice",
    name: "Ashbound Dice",
    sensory: "Ashbound Dice feel cube-warm and give off road ash.",
    mechanical: "Lights a fire in wet weather.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_cord",
    name: "Mercenary Cord",
    sensory: "Along the seam, Mercenary Cord feels braid-tight where road tar lingers.",
    mechanical: "Repairs one strap without a kit.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_slate",
    name: "March Slate",
    sensory: "March Slate leaves boot dust on the fingers, still board-cool.",
    mechanical: "Marks a trail that lasts until noon.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_maul",
    name: "Company Maul",
    sensory: "Company Maul thuds once, then settles, touched with oiled ash.",
    mechanical: "Feeds one person until the next dawn.",
    regionId: "ashbound_marches",
    itemType: "supply"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_chain",
    name: "Scar Chain",
    sensory: "Around midnight, Scar Chain clinks, still link-cold with iron wool.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_relic",
    name: "Border Relic",
    sensory: "Border Relic holds old incense along one ditch-rough side.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_mask",
    name: "Campaign Mask",
    sensory: "Campaign Mask wears a film of rice powder and stays lacquered.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_relic",
    name: "Ash Relic",
    sensory: "Inside a pack, Ash Relic stays powder-dry beside a trace of cold cinder.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_hook",
    name: "War Hook",
    sensory: "War Hook catches lamplight, ash-dry, with banner smoke in the creases.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_relic",
    name: "Venn Relic",
    sensory: "Venn Relic stays coin-smooth, and old incense clings there.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_relic",
    name: "Ashbound Relic",
    sensory: "Near the lamp, Ashbound Relic hums and smells of road ash.",
    mechanical: "Proves you belong to local guards once.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_relic",
    name: "Mercenary Relic",
    sensory: "Mercenary Relic hums, coin-rough and scented with road tar.",
    mechanical: "Worth a favor, never a coin price.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_relic",
    name: "March Relic",
    sensory: "March Relic feels crack-lined and gives off boot dust.",
    mechanical: "Advantage on one memory or history check.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_company_relic",
    name: "Company Relic",
    sensory: "From the pack, Company Relic comes out crack-lined and scented with lamp oil.",
    mechanical: "Opens one trusted door without a roll.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_scar_keepsake",
    name: "Scar Keepsake",
    sensory: "Scar Keepsake leaves iron wool on the fingers, still clasp-warm.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_border_relic_1",
    name: "Border Listening Stone",
    sensory: "Border Listening Stone ticks, cold and damp, when a boot scuffs near.",
    mechanical: "Calms one frightened ally in the scene.",
    regionId: "ashbound_marches",
    itemType: "keepsake"
  },
  {
    kind: "item",
    id: "ashbound_marches_campaign_relic",
    name: "Campaign Relic",
    sensory: "On close look, Campaign Relic is wool-warm and smells of camp spice.",
    mechanical: "Negates one hollow-crown lie in the scene.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_ash_nail",
    name: "Ash Nail",
    sensory: "After rain, Ash Nail feels shaft-rough and smells of iron dust.",
    mechanical: "Points torchlight at a hidden seam.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_war_relic",
    name: "War Relic",
    sensory: "War Relic wears a film of old incense and stays crack-lined.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_venn_relic_1",
    name: "Venn's Quiet Relic",
    sensory: "Venn's Quiet Relic hums, pocket-warm, with a muted ring of old copper.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_ashbound_relic_1",
    name: "Ashbound Name Shard",
    sensory: "Ashbound Name Shard glints, ink-dark and gritty, on a chipped edge.",
    mechanical: "Speaks one true name, then goes quiet.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_mercenary_keepsake",
    name: "Mercenary Keepsake",
    sensory: "Mercenary Keepsake stays coin-rough, and cloth dust clings there.",
    mechanical: "Spends an open promise to act once.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
  {
    kind: "item",
    id: "ashbound_marches_march_crown",
    name: "March Crown",
    sensory: "March Crown sits close, band-bright, smelling of boot dust.",
    mechanical: "Shows one buried memory at dusk.",
    regionId: "ashbound_marches",
    itemType: "relic"
  },
]
